// Mesure de la détection sur le corpus privé CFA (tests/photos/corpus-cfa).
// Deux parcours de l'application sont reproduits :
//  - automatique : photo entière réduite à 1100 px, analyzeFacades, propositions >= 0,75 ;
//  - guidé : rangée encadrée approximativement, extraite en pleine résolution
//    (1400 x 1000 au plus) puis analyzeSelectedRow avec le total de modules.
// Les propositions sont comparées aux annotations par recouvrement de surface (IoU).
// Les photos privées ne sont pas versionnées : sans corpus, le script s'arrête.
// Usage : node tests/mesure-corpus-cfa.mjs [--json sortie.json]   (MESURE_MAX=2000 pour changer la réduction)
import {readFile,writeFile,access} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {analyzeFacades,analyzeSelectedRow} from '../app/segmentation/analyse.js';
import {detectPeriodicRows} from '../app/segmentation/periodique.js';
const DETECTEUR=process.env.MESURE_DETECTEUR==='periodique'?detectPeriodicRows:analyzeFacades;

const racine=new URL('./photos/corpus-cfa/',import.meta.url);
const python=fileURLToPath(new URL('../.local/python/python.exe',import.meta.url));
const MAX=Number(process.env.MESURE_MAX??1100),SEUIL_APP=.75,MARGE_GUIDE=.15;

try{await access(new URL('annotations.json',racine));}
catch{console.log('Corpus privé absent : mesure ignorée.');process.exit(0);}
const annotations=JSON.parse(await readFile(new URL('annotations.json',racine),'utf8'));

// Décodage JPEG, recadrage éventuel et réduction par Pillow (moteur local déjà
// autorisé sur le PC). La réduction du navigateur peut différer légèrement.
function decoder(chemin,{boite=null,maxW=MAX,maxH=MAX}={}){
  const code='import sys,json;from PIL import Image,ImageOps;im=ImageOps.exif_transpose(Image.open(sys.argv[1])).convert("RGBA");b=json.loads(sys.argv[2])\n'+
    'if b: im=im.crop(tuple(b))\n'+
    's=min(1,'+maxW+'/im.width,'+maxH+'/im.height);w,h=max(1,round(im.width*s)),max(1,round(im.height*s))\n'+
    'im=im.resize((w,h),Image.BILINEAR) if s<1 else im\nsys.stdout.buffer.write(w.to_bytes(4,"little")+h.to_bytes(4,"little")+im.tobytes())';
  const out=execFileSync(python,['-c',code,chemin,JSON.stringify(boite)],{maxBuffer:64*1024*1024});
  const width=out.readUInt32LE(0),height=out.readUInt32LE(4);
  return {width,height,data:new Uint8ClampedArray(out.buffer,out.byteOffset+8,width*height*4)};
}

// Géométrie des polygones convexes.
const aire=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a.x*b.y-b.x*a.y;},0))/2;
function orienter(p){const s=p.reduce((t,a,i)=>{const b=p[(i+1)%p.length];return t+a.x*b.y-b.x*a.y;},0);return s<0?[...p].reverse():p;}
function intersection(sujet,clip){
  let sortie=orienter(sujet);const c=orienter(clip);
  for(let i=0;i<c.length&&sortie.length;i++){
    const a=c[i],b=c[(i+1)%c.length],dedans=p=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)>=0;
    const coupe=(p,q)=>{const a1=b.y-a.y,b1=a.x-b.x,c1=a1*a.x+b1*a.y,a2=q.y-p.y,b2=p.x-q.x,c2=a2*p.x+b2*p.y,d=a1*b2-a2*b1;return {x:(b2*c1-b1*c2)/d,y:(a1*c2-a2*c1)/d};};
    const entree=sortie;sortie=[];
    for(let j=0;j<entree.length;j++){
      const p=entree[j],q=entree[(j+1)%entree.length];
      if(dedans(q)){if(!dedans(p))sortie.push(coupe(p,q));sortie.push(q);}else if(dedans(p))sortie.push(coupe(p,q));
    }
  }
  return sortie.length>2?aire(sortie):0;
}
const iou=(a,b)=>{const i=intersection(a,b);return i/(aire(a)+aire(b)-i);};
const demi=v=>Math.round(v*2)/2;

function appareilsAnnotes(photo){
  const liste=[];
  photo.rangees.forEach((r,ri)=>{
    const [tl,tr,br,bl]=r.quad.map(([x,y])=>({x,y}));
    const sur=(p,q,x)=>({x,y:p.y+(q.y-p.y)*(x-p.x)/(q.x-p.x)});
    // Largeur modulaire déduite des annotations : pas médian des appareils les plus étroits.
    const largeurs=r.separations.slice(1).map((x,k)=>x-r.separations[k]);
    // Pas : médiane des largeurs proches de la plus petite (une rangée peut ne compter que des appareils de 2 modules).
    const min=Math.min(...largeurs),proches=largeurs.filter(l=>l<=min*1.3).sort((a,b)=>a-b),pas=proches[proches.length>>1];
    r.appareils.forEach(([famille,marquage],k)=>{
      const a=r.separations[k],b=r.separations[k+1];
      liste.push({rangee:ri,rang:k+1,famille,marquage,modules:Math.max(.5,demi((b-a)/pas)),quad:[sur(tl,tr,a),sur(tl,tr,b),sur(bl,br,b),sur(bl,br,a)]});
    });
  });
  return liste;
}

/** Écarte les propositions situées surtout dans une zone ignorée (rangée partielle, appareil coupé par le bord). */
function horsZonesIgnorees(photo,propositions){
  const zones=(photo.ignorer??[]).map(z=>[{x:z.x0,y:z.y0},{x:z.x1,y:z.y0},{x:z.x1,y:z.y1},{x:z.x0,y:z.y1}]);
  return propositions.filter(p=>zones.reduce((s,z)=>s+intersection(p.quad,z),0)/aire(p.quad)<.5);
}

/** Appariement un à un par IoU décroissant, fusions et propositions hors appareil. */
function comparer(attendus,propositions){
  const paires=[];
  attendus.forEach((a,i)=>propositions.forEach((p,j)=>{const v=iou(a.quad,p.quad);if(v>.05)paires.push({i,j,v});}));
  paires.sort((a,b)=>b.v-a.v);
  const pris=new Set(),utilises=new Set(),meilleur=new Array(attendus.length).fill(0);
  for(const {i,j,v} of paires){if(pris.has(i)||utilises.has(j))continue;pris.add(i);utilises.add(j);meilleur[i]=v;}
  let fusions=0,horsAppareil=0;
  for(const p of propositions){
    if(attendus.filter(a=>intersection(a.quad,p.quad)/aire(a.quad)>=.5).length>=2)fusions++;
    if(attendus.reduce((s,a)=>s+intersection(a.quad,p.quad),0)/aire(p.quad)<.3)horsAppareil++;
  }
  // Utilisable pour la lecture : contient l'essentiel de la façade sans trop déborder,
  // même si la découpe inclut les bornes (critère distinct de l'IoU, plus tolérant en hauteur).
  const etendue=q=>({x0:Math.min(...q.map(p=>p.x)),x1:Math.max(...q.map(p=>p.x)),y0:Math.min(...q.map(p=>p.y)),y1:Math.max(...q.map(p=>p.y))});
  const libres=new Set(propositions.keys());let utilisables=0;
  for(const a of attendus){
    const A=etendue(a.quad);
    for(const j of libres){
      const P=etendue(propositions[j].quad),ix=Math.max(0,Math.min(A.x1,P.x1)-Math.max(A.x0,P.x0)),ux=Math.max(A.x1,P.x1)-Math.min(A.x0,P.x0);
      const couvreY=Math.max(0,Math.min(A.y1,P.y1)-Math.max(A.y0,P.y0))/(A.y1-A.y0);
      if(ix/ux>=.6&&couvreY>=.8&&(P.y1-P.y0)<=2.5*(A.y1-A.y0)){utilisables++;libres.delete(j);break;}
    }
  }
  return {attendus:attendus.length,propositions:propositions.length,trouves:meilleur.filter(v=>v>=.5).length,precis:meilleur.filter(v=>v>=.75).length,utilisables,fusions,horsAppareil,meilleur};
}
const ligne=(nom,r,ms,extra='')=>console.log(`${nom.padEnd(30)} ${String(ms).padStart(5)} ms | attendus ${String(r.attendus).padStart(3)} | proposés ${String(r.propositions).padStart(3)} | trouvés ${String(r.trouves).padStart(3)} (${String(Math.round(100*r.trouves/r.attendus)).padStart(3)} %) | précis ${String(r.precis).padStart(3)} | utilisables ${String(r.utilisables).padStart(3)} | fusions ${r.fusions} | hors appareil ${r.horsAppareil}${extra}`);
const somme=(liste,k)=>liste.reduce((s,r)=>s+r[k],0);
const bilan=(nom,liste)=>console.log(`TOTAL ${nom} : ${somme(liste,'trouves')}/${somme(liste,'attendus')} trouvés (IoU >= 0,5), ${somme(liste,'precis')} précis (IoU >= 0,75), ${somme(liste,'utilisables')} utilisables pour la lecture, ${somme(liste,'propositions')} propositions, ${somme(liste,'fusions')} fusions, ${somme(liste,'horsAppareil')} hors appareil.\n`);

const auto=[],guide=[];
console.log(`--- Parcours automatique [${DETECTEUR.name}] (photo réduite à ${MAX} px) ---`);
for(const photo of annotations.photos){
  const chemin=fileURLToPath(new URL(photo.fichier,racine)),image=decoder(chemin);
  const sx=photo.width/image.width,sy=photo.height/image.height,attendus=appareilsAnnotes(photo);
  const debut=performance.now();let analyse,erreur=null;
  try{analyse=DETECTEUR(image);}catch(e){erreur=e.message;analyse={candidates:[],rows:[],warnings:[]};}
  const ms=Math.round(performance.now()-debut);
  const propositions=analyse.candidates.filter(c=>(c.confiance??1)>=SEUIL_APP&&c.points?.length===4).map(c=>({quad:c.points.map(p=>({x:p.x*sx,y:p.y*sy}))}));
  const r=comparer(attendus,horsZonesIgnorees(photo,propositions));
  auto.push({photo:photo.fichier,seance:photo.seance,ms,erreur,...r,meilleur:undefined,
    iouParAppareil:attendus.map((a,i)=>({rangee:a.rangee+1,rang:a.rang,famille:a.famille,iou:+r.meilleur[i].toFixed(2)})),
    propositionsSource:propositions.map(p=>p.quad.map(q=>[Math.round(q.x),Math.round(q.y)]))});
  ligne(photo.seance,r,ms,erreur?' | ERREUR '+erreur:'');
}
bilan('automatique',auto);

console.log(`--- Parcours guidé (rangée encadrée avec ${MARGE_GUIDE*100} % de marge, total de modules saisi) ---`);
for(const photo of annotations.photos){
  const chemin=fileURLToPath(new URL(photo.fichier,racine)),tous=appareilsAnnotes(photo);
  photo.rangees.forEach((rangee,ri)=>{
    const attendus=tous.filter(a=>a.rangee===ri),total=attendus.reduce((s,a)=>s+a.modules,0);
    const xs=rangee.quad.map(p=>p[0]),ys=rangee.quad.map(p=>p[1]),h=Math.max(...ys)-Math.min(...ys),m=h*MARGE_GUIDE;
    const boite=[Math.max(0,Math.min(...xs)-m),Math.max(0,Math.min(...ys)-m),Math.min(photo.width,Math.max(...xs)+m),Math.min(photo.height,Math.max(...ys)+m)].map(Math.round);
    const image=decoder(chemin,{boite,maxW:1400,maxH:1000}),rx=(boite[2]-boite[0])/image.width,ry=(boite[3]-boite[1])/image.height;
    const debut=performance.now();let analyse,erreur=null;
    try{analyse=analyzeSelectedRow(image,{modules:total});}catch(e){erreur=e.message;analyse={candidates:[],rows:[],warnings:[]};}
    const ms=Math.round(performance.now()-debut);
    const propositions=analyse.candidates.filter(c=>c.points?.length===4||Number.isFinite(c.left)).map(c=>({
      quad:(c.points??[{x:c.left,y:c.top},{x:c.right,y:c.top},{x:c.right,y:c.bottom},{x:c.left,y:c.bottom}]).map(p=>({x:boite[0]+p.x*rx,y:boite[1]+p.y*ry})),modules:c.modules}));
    const r=comparer(attendus,horsZonesIgnorees(photo,propositions));
    const largeursOk=attendus.filter((a,i)=>r.meilleur[i]>=.5).length;
    guide.push({photo:photo.fichier,seance:photo.seance,rangee:ri+1,modulesSaisis:total,ms,erreur,...r,meilleur:undefined,avertissements:analyse.warnings,
      propositionsSource:propositions.map(p=>p.quad.map(q=>[Math.round(q.x),Math.round(q.y)]))});
    ligne(`${photo.seance} R${ri+1} (${total} mod.)`,r,ms,erreur?' | ERREUR '+erreur:'');
  });
}
bilan('guidé',guide);

const i=process.argv.indexOf('--json');
if(i>0)await writeFile(process.argv[i+1],JSON.stringify({date:new Date().toISOString(),seuilConfiance:SEUIL_APP,tailleMax:MAX,margeGuide:MARGE_GUIDE,automatique:auto,guide},null,1));
