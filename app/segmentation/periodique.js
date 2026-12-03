// Détection en deux temps fondée sur la répétition du pas modulaire.
// 1. Les rangées sont les bandes claires et peu colorées où les traits verticaux
//    se répètent à un pas régulier (joints entre appareils).
// 2. Dans chaque rangée, les coupes sont choisies sur de vrais joints visibles,
//    espacés de multiples du demi-module. Aucune coupe n'est inventée sans joint.
// Le pas est une estimation visuelle : il ne fixe pas à lui seul des millimètres.

const LARGEURS=[1,1.5,2,2.5,3,4];   // largeurs admises, en modules
// Coût a priori des largeurs : 1 et 2 modules sont courants (disjoncteurs,
// différentiels), 2,5 pour les prises ; 1,5, 3 et 4 sont plus rares.
const COUT_LARGEUR={1:0,1.5:.8,2:0,2.5:.3,3:.8,4:.6};
const demi=v=>Math.round(v*2)/2;

export function niveaux(image){
  const {width:w,height:h,data}=image,gris=new Float32Array(w*h),clair=new Uint8Array(w*h);
  for(let i=0,p=0;i<w*h;i++,p+=4){
    const r=data[p],g=data[p+1],b=data[p+2],max=Math.max(r,g,b),min=Math.min(r,g,b);
    gris[i]=.299*r+.587*g+.114*b;
    // Plastique d'appareil : clair et peu saturé (blanc, gris clair).
    clair[i]=max>=110&&(max-min)<=.28*max?1:0;
  }
  return {gris,clair};
}

/** Réponse « trait vertical » : sombre par rapport aux deux côtés, ou bord net. */
export function traits(gris,w,h,d){
  const t=new Float32Array(w*h);
  for(let y=0;y<h;y++){
    const o=y*w;
    for(let x=d;x<w-d;x++){
      const g=gris[o+x],a=gris[o+x-d],b=gris[o+x+d];
      const creux=Math.max(0,Math.min(a,b)-g),bord=Math.abs(a-b)*.5;
      t[o+x]=Math.min(60,Math.max(creux,bord));
    }
  }
  return t;
}

function autocorrelation(profil,minLag,maxLag){
  const n=profil.length;let m=0;for(const v of profil)m+=v;m/=n;
  const c=Float32Array.from(profil,v=>v-m);let e=0;for(const v of c)e+=v*v;
  const ac=new Float32Array(maxLag+1);
  if(e<=1e-6)return ac;
  for(let lag=minLag;lag<=maxLag;lag++){let s=0;for(let x=0;x+lag<n;x++)s+=c[x]*c[x+lag];ac[lag]=s/e*n/(n-lag);}
  return ac;
}

/** Pas dominant d'un profil : pic d'autocorrélation confirmé par son double. */
function pasDominant(profil,minLag,maxLag){
  const ac=autocorrelation(profil,minLag,Math.min(profil.length>>1,maxLag*2+2));
  let best=0,score=0;
  for(let lag=minLag+1;lag<maxLag;lag++){
    if(ac[lag]<ac[lag-1]||ac[lag]<ac[lag+1])continue;
    const double=2*lag<ac.length?ac[2*lag-1]+ac[2*lag]+ac[2*lag+1]:0;
    const s=ac[lag]+.3*Math.max(0,double/3);
    if(s>score){score=s;best=lag;}
  }
  if(!best)return {pas:0,score:0};
  // Interpolation parabolique du pic.
  const a=ac[best-1],b=ac[best],c=ac[best+1],den=a-2*b+c,dx=den<0?.5*(a-c)/den:0;
  return {pas:best+Math.max(-.5,Math.min(.5,dx)),score:ac[best]};
}

function moyenneColonnes(t,w,y0,y1,x0=0,x1=w){
  const p=new Float32Array(x1-x0);
  for(let y=y0;y<y1;y++){const o=y*w;for(let x=x0;x<x1;x++)p[x-x0]+=t[o+x];}
  const n=Math.max(1,y1-y0);for(let i=0;i<p.length;i++)p[i]/=n;return p;
}

/** Repère les bandes horizontales périodiques et claires. */
export function bandes(image,t,clair){
  const {width:w,height:h}=image,hauteur=Math.max(6,Math.round(h/70)),pasY=Math.max(3,hauteur>>1);
  const minLag=Math.max(6,Math.round(w/45)),maxLag=Math.round(w/6),bandesTrouvees=[];
  for(let y=0;y+hauteur<=h;y+=pasY){
    const profil=moyenneColonnes(t,w,y,y+hauteur),{pas,score}=pasDominant(profil,minLag,maxLag);
    let c=0;for(let yy=y;yy<y+hauteur;yy++){const o=yy*w;for(let x=0;x<w;x++)c+=clair[o+x];}
    bandesTrouvees.push({y0:y,y1:y+hauteur,pas,score,clair:c/(w*hauteur)});
  }
  return {bandes:bandesTrouvees,hauteur};
}

/** Groupe les bandes périodiques consécutives au pas compatible. */
function rangees(liste,{seuil=.28,minClair=.18}={}){
  const groupes=[];let courant=null;
  for(const b of liste){
    const ok=b.pas>0&&b.score>=seuil&&b.clair>=minClair;
    if(ok&&courant&&Math.abs(b.pas-courant.pasMedian)/courant.pasMedian<=.15&&b.y0<=courant.y1+2){
      courant.y1=b.y1;courant.membres.push(b);courant.pasMedian=median(courant.membres.map(m=>m.pas));
    }else if(ok){courant={y0:b.y0,y1:b.y1,membres:[b],pasMedian:b.pas};groupes.push(courant);}
    else if(courant&&b.y0>courant.y1+2)courant=null;
  }
  return groupes;
}
const median=v=>{const s=[...v].sort((a,b)=>a-b);return s[s.length>>1];};

/** Choisit les coupes d'une rangée par programmation dynamique sur les joints. */
function coupes(profil,texture,clairCol,pas,persistance){
  const chaines=coupesAuPas(profil,texture,clairCol,pas,persistance);
  // Affiner le pas sur les appareils d'un module trouvés, puis recommencer.
  const simples=chaines.flatMap(c=>c.slice(1).flatMap((v,i)=>v.modules===1?[v.x-c[i].x]:[]));
  if(simples.length>=3){
    const affine=median(simples);
    if(Math.abs(affine-pas)/pas>.02){
      const autres=coupesAuPas(profil,texture,clairCol,affine,persistance),couverture=l=>l.reduce((s,c)=>s+c.length,0);
      if(couverture(autres)>=couverture(chaines))return autres;
    }
  }
  return chaines;
}

function coupesAuPas(profil,texture,clairCol,pas,persistance){
  const n=profil.length,moy=profil.reduce((s,v)=>s+v,0)/n;
  const ecart=Math.sqrt(profil.reduce((s,v)=>s+(v-moy)**2,0)/n)||1;
  // Candidats : maxima locaux nettement au-dessus du niveau moyen.
  const rayon=Math.max(2,Math.round(pas*.2)),cand=[];
  for(let x=1;x<n-1;x++){
    let max=true;for(let k=-rayon;k<=rayon&&max;k++)if(x+k>=0&&x+k<n&&profil[x+k]>profil[x])max=false;
    const z=(profil[x]-moy)/ecart;
    // Un vrai joint reste visible sur la majeure partie de la hauteur de la façade.
    if(max&&z>=.6&&persistance[x]>=.3)cand.push({x,force:z*(.5+persistance[x]),persistance:persistance[x]});
  }
  if(cand.length<2)return [];
  // Intervalle plausible : largeur multiple du demi-module, contenu clair et texturé.
  const prefT=new Float64Array(n+1),prefC=new Float64Array(n+1);
  for(let i=0;i<n;i++){prefT[i+1]=prefT[i]+texture[i];prefC[i+1]=prefC[i]+clairCol[i];}
  // Joints francs : forts et visibles sur presque toute la hauteur.
  const forces=cand.map(c=>c.force).sort((a,b)=>a-b),forceFranche=forces[Math.floor(forces.length*.5)];
  const francs=cand.filter(c=>c.persistance>=.55&&c.force>=forceFranche).map(c=>c.x);
  const intervalle=(a,b)=>{
    // Demi-module le plus proche : on essaie ±½ module jusqu'à ce que la largeur tombe juste.
    const m=(b-a)/pas,k=demi(m);
    if(!LARGEURS.includes(k)||Math.abs(m-k)>(k===1?.15:.22))return null;
    const c=(prefC[b]-prefC[a])/(b-a),tx=(prefT[b]-prefT[a])/(b-a);
    if(c<.35||tx<2.5)return null;
    // Un appareil large ne doit pas contenir de joint franc : sinon ce sont plusieurs appareils.
    if(k>=2&&francs.some(x=>x-a>=pas*.8&&b-x>=pas*.8))return null;
    return {modules:k,erreur:Math.abs(m-k)/k};
  };
  // best[j] : meilleur enchaînement finissant à la coupe j.
  const best=cand.map(c=>({score:c.force,prec:-1,modules:null}));
  for(let j=0;j<cand.length;j++)for(let i=0;i<j;i++){
    const d=cand[j].x-cand[i].x;if(d>pas*4.6)continue;
    const iv=intervalle(cand[i].x,cand[j].x);if(!iv)continue;
    // Récompense la couverture (modules) et la force des joints ; pénalise l'écart au pas.
    const s=best[i].score+cand[j].force+1.2*iv.modules-6*iv.erreur-COUT_LARGEUR[iv.modules];
    if(s>best[j].score){best[j]={score:s,prec:i,modules:iv.modules};}
  }
  // Plusieurs chaînes disjointes possibles (tableaux en deux blocs) : on extrait
  // les meilleures tant qu'elles comptent au moins deux appareils.
  const resultat=[],utilise=new Array(cand.length).fill(false);
  for(let tour=0;tour<4;tour++){
    let fin=-1,sc=-Infinity;
    best.forEach((b,j)=>{if(!utilise[j]&&b.prec>=0&&b.score>sc){sc=b.score;fin=j;}});
    if(fin<0)break;
    const chaine=[];let j=fin,conflit=false;
    while(j>=0){if(utilise[j])conflit=true;chaine.unshift({x:cand[j].x,modules:best[j].modules,force:cand[j].force,persistance:cand[j].persistance});j=best[j].prec;}
    chaine.forEach(c=>{const k=cand.findIndex(v=>v.x===c.x);utilise[k]=true;});
    if(conflit||chaine.length<3)continue;
    resultat.push(chaine);
  }
  return resultat;
}

/** Rogne en haut et en bas les lignes peu claires (fils colorés, ombres). */
function rogner(clair,w,x0,x1,y0,y1){
  const frac=y=>{let c=0;const o=y*w;for(let x=x0;x<x1;x++)c+=clair[o+x];return c/Math.max(1,x1-x0);};
  let top=y0,bottom=y1;
  while(bottom-top>4&&frac(top)<.6)top++;
  while(bottom-top>4&&frac(bottom-1)<.6)bottom--;
  return {top,bottom};
}

/** Étend une bande aux lignes claires voisines de même luminosité que la façade. */
function etendre(gris,clair,w,x0,x1,top,bottom,haut,bas,retrecir=true){
  // Médiane de luminosité : insensible au texte imprimé, clairsemé sur la ligne.
  const ligne=y=>{let c=0;const o=y*w,v=[];for(let x=x0;x<x1;x++){c+=clair[o+x];if(!((x-x0)&1))v.push(gris[o+x]);}v.sort((p,q)=>p-q);return {c:c/Math.max(1,x1-x0),g:v[v.length>>1]??0};};
  // Référence prise sur la moitié centrale : les bords peuvent déborder sur le fond.
  const q=Math.floor((bottom-top)/4),centre=[];for(let y=top+q;y<bottom-q;y++)centre.push(ligne(y).g);centre.sort((p,r)=>p-r);
  const ref=centre[centre.length>>1]??ligne(top).g;
  const ok=y=>{const l=ligne(y);return l.c>=.6&&Math.abs(l.g-ref)<=15;};
  // Rétrécir les bords qui ne ressemblent pas à la façade, puis étendre.
  if(retrecir){
    while(bottom-top>4&&!ok(top))top++;
    while(bottom-top>4&&!ok(bottom-1))bottom--;
  }
  while(top>haut&&ok(top-1))top--;
  while(bottom<bas&&ok(bottom))bottom++;
  return {top,bottom};
}

/** Part des lignes de la bande où un trait vertical passe par chaque colonne. */
function persistances(t,w,y0,y1,profil){
  const n=profil.length,moy=profil.reduce((s,v)=>s+v,0)/n,ecart=Math.sqrt(profil.reduce((s,v)=>s+(v-moy)**2,0)/n);
  const seuil=moy+ecart,p=new Float32Array(w);
  for(let y=y0;y<y1;y++){const o=y*w;for(let x=1;x<w-1;x++)if(Math.max(t[o+x-1],t[o+x],t[o+x+1])>=seuil)p[x]++;}
  for(let x=0;x<w;x++)p[x]/=Math.max(1,y1-y0);
  return p;
}

/** Part de pixels nettement sombres (levier, texte) dans une zone. */
function partSombre(gris,w,x0,x1,y0,y1){
  const vals=[];for(let y=y0;y<y1;y+=2){const o=y*w;for(let x=x0;x<x1;x+=2)vals.push(gris[o+x]);}
  if(!vals.length)return 0;
  vals.sort((a,b)=>a-b);const med=vals[vals.length>>1];let n=0;for(const v of vals)if(v<med*.55)n++;
  return n/vals.length;
}

/** Rangées et appareils proposés par la répétition du pas modulaire. */
export function detectPeriodicRows(image){
  const {width:w,height:h}=image;
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<40||h<40)return {rows:[],candidates:[],warnings:['Image trop petite pour chercher un pas modulaire.']};
  const {gris,clair}=niveaux(image),d=Math.max(1,Math.round(Math.min(w,h)/500)),t=traits(gris,w,h,d);
  const {bandes:liste}=bandes(image,t,clair),groupes=rangees(liste);
  // Sans plastron, une rangée de bornes à vis au-dessus et une autre au-dessous,
  // au même pas (ou au demi-pas : deux vis par module), encadrent la façade.
  // Ces bandes très régulières deviennent alors un appui, pas une fausse rangée.
  const piles=[];
  for(const A of groupes)for(const B of groupes){
    if(B.y0<=A.y1)continue;
    for(const pas of [A.pasMedian,2*A.pasMedian]){
      const accord=[pas,pas/2].some(p=>Math.abs(B.pasMedian-p)/p<=.12);
      const ecart=(B.y0-A.y1)/pas;
      if(accord&&ecart>=1.6&&ecart<=4.5&&A.y1-A.y0<pas*2.5&&B.y1-B.y0<pas*2.5){
        piles.push({y0:A.y0,y1:B.y1,face:[A.y1,B.y0],pasMedian:pas,membres:[...A.membres,...B.membres],pile:true});break;
      }
    }
  }
  const proposees=[];
  for(const g of [...groupes,...piles]){
    const pas=g.pasMedian;
    // Une façade mesure environ 2,5 modules de haut (45 mm) ; une bande de
    // bornes à vis, plus fine, donne souvent un demi-pas trompeur.
    if(!g.pile&&g.y1-g.y0<pas*1.5)continue;
    const profil=moyenneColonnes(t,w,g.y0,g.y1);
    // Texture (écart local) et part claire par colonne, sur la bande.
    const texture=new Float32Array(w),clairCol=new Float32Array(w);
    for(let y=g.y0;y<g.y1;y++){const o=y*w;for(let x=1;x<w;x++){texture[x]+=Math.abs(gris[o+x]-gris[o+x-1]);clairCol[x]+=clair[o+x];}}
    for(let x=0;x<w;x++){texture[x]/=g.y1-g.y0;clairCol[x]/=g.y1-g.y0;}
    const persistance=persistances(t,w,g.y0,g.y1,profil),chaines=coupes(profil,texture,clairCol,pas,persistance);
    if(globalThis.DEBUG_PERIODIQUE)console.log('groupe',g.y0,g.y1,'pas',pas.toFixed(1),'chaines',chaines.map(c=>c.map(v=>v.x+':'+v.modules+'/'+v.persistance.toFixed(2)).join(' ')));
    const periodicite=Math.min(1,median(g.membres.map(m=>m.score))*2);
    for(const chaine of chaines){
      // Une pile doit encadrer une façade claire, pas la zone des fils entre deux rangées.
      if(g.pile){
        const x0=chaine[0].x,x1=chaine.at(-1).x;let c=0;
        for(let y=g.face[0];y<g.face[1];y++){const o=y*w;for(let x=x0;x<x1;x++)c+=clair[o+x];}
        if(c/((x1-x0)*(g.face[1]-g.face[0]))<.55)continue;
      }
      // Un appareil porte des éléments nettement sombres ; un mur crépi, non.
      {const [fy0,fy1]=g.pile?g.face:[g.y0,g.y1];if(partSombre(gris,w,chaine[0].x,chaine.at(-1).x,fy0,fy1)<.015)continue;}
      const devices=chaine.length-1,force=chaine.reduce((s,c)=>s+c.force,0)/chaine.length;
      const persistance=chaine.reduce((s,c)=>s+c.persistance,0)/chaine.length,score=+(periodicite*Math.min(1,persistance/.55)).toFixed(3);
      // Une pile (bornes + façade + bornes) sert de recours : une rangée ordinaire passe avant.
      proposees.push({g,pas,chaine,score,qualite:devices*score*Math.min(4,(g.y1-g.y0)/pas)*Math.min(2,force)*(g.pile?.5:1)});
    }
  }
  // Une rangée forte écarte les propositions qui chevauchent sa zone ou ses
  // bornes voisines (moins d'un pas au-dessus ou au-dessous).
  proposees.sort((a,b)=>b.qualite-a.qualite);
  const retenues=[];
  for(const p of proposees){
    const x0=p.chaine[0].x,x1=p.chaine.at(-1).x;
    const conflit=retenues.some(r=>{
      const rx0=r.chaine[0].x,rx1=r.chaine.at(-1).x,recouvreX=Math.max(0,Math.min(x1,rx1)-Math.max(x0,rx0))/Math.min(x1-x0,rx1-rx0);
      const marge=r.pas*1.2;
      return recouvreX>.3&&p.g.y1>r.g.y0-marge&&p.g.y0<r.g.y1+marge;
    });
    if(!conflit)retenues.push(p);
  }
  retenues.sort((a,b)=>a.g.y0-b.g.y0||a.chaine[0].x-b.chaine[0].x);
  const rows=[],candidates=[];
  for(const {g,pas,chaine,score} of retenues){
    const x0=chaine[0].x,x1=chaine.at(-1).x;
    if(g.pile){
      const [top,bottom]=g.face;pushRow(g,pas,chaine,score,top,bottom);continue;
    }
    let {top,bottom}=rogner(clair,w,x0,x1,g.y0,g.y1);
    // Après rognage, une bande de moins de 1,8 pas ne correspond pas à une façade (≈ 2,5 modules de haut).
    if(bottom-top<pas*1.8)continue;
    // Étendre aux lignes claires voisines (marque imprimée en haut, au motif
    // différent du pas), sans dépasser une demi-bande de chaque côté.
    const limite=Math.round((bottom-top)*.5);
    ({top,bottom}=etendre(gris,clair,w,x0,x1,top,bottom,Math.max(0,top-limite),Math.min(h,bottom+limite)));
    pushRow(g,pas,chaine,score,top,bottom);
  }
  function pushRow(g,pas,chaine,score,top,bottom){
    const x0=chaine[0].x,x1=chaine.at(-1).x;
    if(partSombre(gris,w,x0,x1,top,bottom)<.015)return;
    // Une marge de 5 % garde un liseré autour des marquages : l'OCR lit mal un texte collé au bord.
    // Elle ne s'étend que sur des lignes texturées (suite de la façade), jamais sur un fond uni.
    const marge=Math.round((bottom-top)*.05);
    const texturee=y=>{let tx=0;const o=y*w;for(let x=x0+1;x<x1;x++)tx+=Math.abs(gris[o+x]-gris[o+x-1]);return tx/Math.max(1,x1-x0)>=3;};
    for(let k=0;k<marge&&top>0&&texturee(top-1);k++)top--;
    for(let k=0;k<marge&&bottom<h&&texturee(bottom);k++)bottom++;
    rows.push({left:x0,right:x1,top,bottom,pixelsPerModule:pas,modules:chaine.slice(1).reduce((s,c)=>s+c.modules,0),cuts:chaine.map(c=>c.x),confiance:score,niveau:'geometrie',
      points:[{x:x0,y:top},{x:x1,y:top},{x:x1,y:bottom},{x:x0,y:bottom}]});
    for(let k=1;k<chaine.length;k++){
      const a=chaine[k-1].x,b=chaine[k].x;
      candidates.push({id:`periodique-${rows.length}-${k}`,left:a,right:b,top,bottom,points:[{x:a,y:top},{x:b,y:top},{x:b,y:bottom},{x:a,y:bottom}],
        modules:chaine[k].modules,confiance:score,confidence:score,niveau:'geometrie',famille:'inconnu',status:'proposition',rowIndex:rows.length-1,
        reason:g.pile?'Façade encadrée par deux rangées de bornes au même pas ; joints visibles, largeur à confirmer.':'Joints visibles espacés d’un multiple du demi-module ; largeur estimée sur le pas répété de la rangée, à confirmer.'});
    }
  }
  const warnings=rows.length?['Pas modulaire estimé sur la répétition des joints : largeurs à confirmer.']:['Aucune rangée à pas régulier repérée.'];
  return {rows,candidates,warnings};
}

/**
 * Rangée encadrée par l'utilisateur avec son total de modules confirmé.
 * Le pas attendu (largeur / total) guide la recherche des joints. Sans chaîne
 * de joints suffisante, des coupes sont placées au pas régulier puis recalées
 * sur le joint visible le plus proche (choix accepté par l'utilisateur le
 * 2 décembre 2026), avec un avertissement explicite.
 */
export function segmentGuidedRow(image,modules){
  const {width:w,height:h}=image;
  if(!Number.isFinite(modules)||modules<.5||w<20||h<10)return null;
  const {gris,clair}=niveaux(image),d=Math.max(1,Math.round(Math.min(w,h)/500)),t=traits(gris,w,h,d);
  const attendu=w/modules,minLag=Math.max(4,Math.floor(attendu*.7)),maxLag=Math.ceil(attendu*1.05);
  // Bande verticale : bandes claires dont la périodicité tombe près du pas attendu.
  const hauteur=Math.max(4,Math.round(h/30)),pasY=Math.max(2,hauteur>>1),retenues=[];
  for(let y=0;y+hauteur<=h;y+=pasY){
    const profil=moyenneColonnes(t,w,y,y+hauteur),{pas,score}=pasDominant(profil,minLag,maxLag);
    let c=0;for(let yy=y;yy<y+hauteur;yy++){const o=yy*w;for(let x=0;x<w;x++)c+=clair[o+x];}
    if(pas>0&&score>=.15&&c/(w*hauteur)>=.3)retenues.push({y0:y,y1:y+hauteur,pas,score});
  }
  // La zone tracée par l'utilisateur EST la rangée : garder toute sa hauteur
  // (sans chercher une bande plus régulière, souvent celle des bornes), et
  // seulement rogner les lignes peu claires (fils, fond coloré).
  let {top:y0,bottom:y1}=rogner(clair,w,Math.round(w*.05),Math.round(w*.95),0,h);
  if(y1-y0<h*.3){y0=0;y1=h;}
  // Rétrécir seulement : retirer les bandes de fond comprises dans le cadre (luminosité différente de la façade).
  {
    const a=Math.round(w*.1),b=Math.round(w*.9);
    const ligne=y=>{const o=y*w,v=[];let tx=0;for(let x=a;x<b;x++){if(!((x-a)&1))v.push(gris[o+x]);if(x>a)tx+=Math.abs(gris[o+x]-gris[o+x-1]);}v.sort((p,q)=>p-q);return {g:v[v.length>>1],tx:tx/(b-a)};};
    const q=Math.floor((y1-y0)/4),centre=[];for(let y=y0+q;y<y1-q;y++)centre.push(ligne(y).g);centre.sort((p,r)=>p-r);
    const ref=centre[centre.length>>1],fond=y=>{const l=ligne(y);return Math.abs(l.g-ref)>15&&l.tx<3;};
    let t=y0,u=y1;while(u-t>4&&fond(t))t++;while(u-t>4&&fond(u-1))u--;
    if(u-t>=(y1-y0)*.6){y0=t;y1=u;}
  }
  // Pas : bandes de la zone dont la périodicité tombe près du pas attendu.
  const pasBandes=retenues.filter(b=>b.y0>=y0&&b.y1<=y1).map(b=>b.pas);
  const pas=pasBandes.length>=3?median(pasBandes):attendu*.95;
  const profil=moyenneColonnes(t,w,y0,y1),texture=new Float32Array(w),clairCol=new Float32Array(w);
  for(let y=y0;y<y1;y++){const o=y*w;for(let x=1;x<w;x++){texture[x]+=Math.abs(gris[o+x]-gris[o+x-1]);clairCol[x]+=clair[o+x];}}
  for(let x=0;x<w;x++){texture[x]/=y1-y0;clairCol[x]/=y1-y0;}
  const persistance=persistances(t,w,y0,y1,profil);
  const chaines=coupes(profil,texture,clairCol,pas,persistance);
  const total=c=>c.slice(1).reduce((s,v)=>s+v.modules,0);
  const chaine=chaines.filter(c=>total(c)<=modules+.5).sort((a,b)=>total(b)-total(a))[0];
  const warnings=[];let coupesX,largeurs,source;
  if(chaine&&total(chaine)>=modules-1){
    coupesX=chaine.map(c=>c.x);largeurs=chaine.slice(1).map(c=>c.modules);source='joints';
    if(total(chaine)!==modules)warnings.push(`Joints trouvés pour ${total(chaine)} modules sur les ${modules} indiqués : vérifiez les bords de la rangée.`);
  }else{
    // Repli : étendue claire de la rangée, coupes au pas régulier recalées sur les joints.
    let gauche=0,droite=w-1;
    while(gauche<w-1&&clairCol[gauche]<.5)gauche++;
    while(droite>gauche&&clairCol[droite]<.5)droite--;
    const p=(droite-gauche)/modules,rayon=Math.max(1,Math.round(p*.3));
    if(droite-gauche<w*.3)return null;
    const n=profil.length,moy=profil.reduce((s,v)=>s+v,0)/n,ecart=Math.sqrt(profil.reduce((s,v)=>s+(v-moy)**2,0)/n);
    let tx=0;for(let x=gauche;x<=droite;x++)tx+=texture[x];
    // Une zone uniforme ou sans aucun joint visible reste indécidable : pas de coupe inventée.
    if(ecart<=1e-6||tx/(droite-gauche+1)<2.5)return null;
    coupesX=[gauche];let appuyees=0;
    for(let k=1;k<Math.round(modules);k++){
      const cible=Math.round(gauche+k*p);let best=cible;
      for(let x=Math.max(0,cible-rayon);x<=Math.min(w-1,cible+rayon);x++)if(profil[x]*persistance[x]>profil[best]*persistance[best])best=x;
      if((profil[best]-moy)/ecart>=.6&&persistance[best]>=.3)appuyees++;
      coupesX.push(best);
    }
    if(Math.round(modules)>1&&appuyees<(Math.round(modules)-1)*.3)return null;
    coupesX.push(droite);largeurs=coupesX.slice(1).map((x,i)=>Math.max(.5,demi((x-coupesX[i])/p)));source='grille';
    warnings.push('Joints peu visibles : coupes placées tous les modules puis recalées sur les traits visibles. Regroupez les appareils larges (différentiels, prises) avant de valider.');
  }
  const somme=largeurs.reduce((s,v)=>s+v,0),pasMesure=(coupesX.at(-1)-coupesX[0])/somme;
  const scale={moduleMillimeters:18,pixelsPerModule:pasMesure,pixelsPerMillimeter:pasMesure/18,confidence:source==='joints'?.85:.6,source:'nombre-confirme',plane:'rangee-selectionnee'};
  const x0=coupesX[0],x1=coupesX.at(-1),cuts=[0];largeurs.forEach(l=>cuts.push(cuts.at(-1)+l));
  const row={left:x0,right:x1,top:y0,bottom:y1,points:[{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1}],modules:somme,cuts,calibrationConfirmed:true,scale,confiance:scale.confidence,niveau:'geometrie'};
  const candidates=largeurs.map((l,i)=>{
    const a=coupesX[i],b=coupesX[i+1];
    return {id:`guidee-${i+1}`,left:a,right:b,top:y0,bottom:y1,points:[{x:a,y:y0},{x:b,y:y0},{x:b,y:y1},{x:a,y:y1}],modules:l,scale,
      confiance:scale.confidence,confidence:scale.confidence,niveau:'geometrie',famille:'inconnu',status:'proposition',rowIndex:0,groupId:'zone-guidee',
      reason:source==='joints'?'Joint visible retrouvé au pas déduit du total confirmé.':'Coupe au pas régulier recalée sur le trait le plus proche : à vérifier.'};
  });
  return {rows:[row],candidates,warnings,bands:[],source:'guide-'+source};
}
