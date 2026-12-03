import test from 'node:test';
import assert from 'node:assert/strict';
import {detectPeriodicRows} from '../app/segmentation/periodique.js';
import {analyzeFacades} from '../app/segmentation/analyse.js';

// Image synthétique : fond sombre coloré (fils), une rangée de façades claires
// séparées par des joints sombres, avec un levier noir et du texte par appareil.
function tableau({largeurs=[2,1,1,1,1,1,1,1,2.5],pas=40,x0=60,y0=120,hauteur=110,w=700,h=420,fond=[150,60,40]}={}){
  const data=new Uint8ClampedArray(w*h*4);
  const poser=(x,y,c)=>{if(x<0||y<0||x>=w||y>=h)return;const p=(y*w+x)*4;data[p]=c[0];data[p+1]=c[1];data[p+2]=c[2];data[p+3]=255;};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)poser(x,y,(x>>3)%2?fond:fond.map(v=>v*.8));
  let x=x0;const joints=[x];
  for(const l of largeurs){
    const x1=Math.round(x+l*pas);
    for(let y=y0;y<y0+hauteur;y++)for(let xx=x;xx<x1;xx++)poser(xx,y,[232,232,228]);
    // Levier sombre et deux traits de texte au centre de chaque appareil.
    const c=Math.round((x+x1)/2);
    for(let y=y0+30;y<y0+55;y++)for(let xx=c-8;xx<c+8;xx++)poser(xx,y,[30,30,30]);
    for(const ty of [y0+75,y0+85])for(let xx=c-10;xx<c+10;xx+=3)for(let y=ty;y<ty+5;y++)poser(xx,y,[60,60,60]);
    x=x1;joints.push(x);
  }
  // Joints : trait sombre de 2 px sur toute la hauteur.
  for(const j of joints)for(let y=y0;y<y0+hauteur;y++)for(const dx of [-1,0])poser(j+dx,y,[70,70,70]);
  return {image:{width:w,height:h,data},joints,y0,hauteur};
}

test('Une rangée à joints réguliers donne ses appareils et leurs largeurs en modules', () => {
  const {image,joints,y0,hauteur}=tableau();
  const r=detectPeriodicRows(image);
  assert.equal(r.rows.length,1);
  const c=r.candidates;
  assert.deepEqual(c.map(v=>v.modules),[2,1,1,1,1,1,1,1,2.5]);
  c.forEach((v,i)=>{assert.ok(Math.abs(v.left-joints[i])<=3,`bord gauche ${i}`);assert.ok(Math.abs(v.right-joints[i+1])<=3,`bord droit ${i}`);});
  // Marge de 5 % voulue autour de la façade, pour l'OCR.
  assert.ok(c.every(v=>v.top>=y0-hauteur*.05-4&&v.bottom<=y0+hauteur*1.05+4),'hauteur limitée à la façade claire et sa marge');
  assert.ok(Math.abs(r.rows[0].pixelsPerModule-40)<2);
});

test('Aucune rangée inventée sur un fond uniforme ou une texture sans façade claire', () => {
  const w=500,h=300,uni=new Uint8ClampedArray(w*h*4).fill(235);
  assert.equal(detectPeriodicRows({width:w,height:h,data:uni}).candidates.length,0);
  const {image}=tableau({largeurs:[]});
  assert.equal(detectPeriodicRows(image).candidates.length,0);
});

test('Le parcours utilise la rangée périodique et fournit des coupes découpables', () => {
  const {image}=tableau();
  const r=analyzeFacades(image);
  assert.equal(r.source,'pas-repete');
  assert.equal(r.rows.length,1);
  const row=r.rows[0];
  assert.equal(row.cuts[0],0);assert.equal(row.cuts.at(-1),row.modules);assert.equal(row.modules,11.5);
  assert.ok(r.candidates.every(c=>c.scale?.source==='separations-visibles'&&Number.isFinite(c.modules)));
  // Un total imposé par l'utilisateur garde le détecteur de contours historique.
  assert.notEqual(analyzeFacades(image,{modules:11.5}).source,'pas-repete');
});
