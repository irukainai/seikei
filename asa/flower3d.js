/* 6時の約束 — 花の3D描画（Three.js） */
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const S=0.0115,TAU=Math.PI*2,D2R=Math.PI/180,GA=2.39996;
const C=h=>new THREE.Color(h);
const mixC=(a,b,t)=>C(a).lerp(C(b),t);
const hash=s=>{let h=2166136261>>>0;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)>>>0}return h};
const rng=seed=>()=>{seed=(seed+0x6D2B79F5)>>>0;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
const RB=['#ff4d4d','#ff9a3d','#ffe14a','#5be37a','#4fb4ff','#7d6bff','#d66bff'];
const RC={R:['#c9d4ea','#8fa3c4'],SR:['#6cc4ff','#2f8cff'],SSR:['#ffd36b','#ffb21e'],UR:['#e48bff','#a85bff'],LR:['#fff1b8','#ffcf5a']};
const PED={R:['#9aa8c4','#2e3446'],SR:['#4fb4ff','#16305a'],SSR:['#ffd36b','#4a3412'],UR:['#e48bff','#331a50'],LR:['#fff1b8','#4a3614']};
const BLOOM={none:.16,R:.2,SR:.32,SSR:.45,UR:.55,LR:.65};
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- テクスチャ ---------- */
function canvasTex(size,draw,w){const c=document.createElement('canvas');c.width=w||size;c.height=size;draw(c.getContext('2d'),c.width,c.height);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const TEX={};
const glowTex=()=>TEX.glow||(TEX.glow=canvasTex(128,(g,w)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.55)');r.addColorStop(.6,'rgba(255,255,255,.12)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)}));
const starTex=()=>TEX.star||(TEX.star=canvasTex(128,g=>{const r=g.createRadialGradient(64,64,0,64,64,22);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);g.fillStyle='#fff';g.beginPath();g.moveTo(64,0);g.quadraticCurveTo(68,60,128,64);g.quadraticCurveTo(68,68,64,128);g.quadraticCurveTo(60,68,0,64);g.quadraticCurveTo(60,60,64,0);g.fill()}));
const rayTex=()=>TEX.ray||(TEX.ray=canvasTex(128,(g,w,h)=>{const l=g.createLinearGradient(0,h,0,0);l.addColorStop(0,'rgba(255,255,255,1)');l.addColorStop(.35,'rgba(255,255,255,.5)');l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(0,0,w,h);const s=g.createLinearGradient(0,0,w,0);s.addColorStop(0,'rgba(0,0,0,1)');s.addColorStop(.5,'rgba(0,0,0,0)');s.addColorStop(1,'rgba(0,0,0,1)');g.globalCompositeOperation='destination-out';g.fillStyle=s;g.fillRect(0,0,w,h)},32));
const shadowTex=()=>TEX.sh||(TEX.sh=canvasTex(128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(0,0,0,.75)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128)}));
function bgTex(R){const k='bg'+R;return TEX[k]||(TEX[k]=canvasTex(256,(g,w,h)=>{const tint=R?RC[R][1]:'#ffb547',mid='#'+mixC('#3a2f7a',tint,R?.28:.12).getHexString(THREE.SRGBColorSpace);
  const r=g.createRadialGradient(128,104,0,128,128,190);r.addColorStop(0,mid);r.addColorStop(.5,'#1d1650');r.addColorStop(1,'#0b0826');g.fillStyle=r;g.fillRect(0,0,w,h)}))}

/* ---------- 花びら ---------- */
const PROF={round:u=>u**.5*(1-u)**.3,point:u=>u**.6*(1-u)**.8,ray:u=>u**.25*(1-u)**.2,heart:u=>u**.5*(1-u*.88)**.35,notch:u=>u**.5*(1-u*.9)**.3,ruffle:u=>u**.45*(1-u)**.22,blade:u=>u**.7*(1-u)**.6,leaf:u=>u**.55*(1-u)**.75};
const PMAX={};for(const k in PROF){let m=0;for(let i=0;i<=200;i++)m=Math.max(m,PROF[k](i/200));PMAX[k]=m}
const prof=(s,u)=>PROF[s](Math.min(1,Math.max(0,u)))/PMAX[s];
const LEN=(s,v)=>s==='heart'?1-.16*Math.exp(-((v/.3)**2)):s==='notch'?1-.07*Math.abs(Math.sin(v*Math.PI*1.5)):s==='ruffle'?1-.04*Math.abs(Math.sin(v*Math.PI*2)):1;
function petalGeo(o){
  const s=PROF[o.s]?o.s:'round',len=o.len,wid=o.wid,nu=o.nu||16,nv=o.nv||10,cup=o.cup??.35,ruff=o.ruff||0;
  const th0=(o.open??20)*D2R,cu=(o.curl??0)*D2R,N=48,cz=[0],cy=[0],ct=[];let z=0,y=0;
  for(let i=0;i<=N;i++){const u=i/N,th=th0+cu*u*u;ct.push(th);if(i<N){z+=Math.cos(th)*len/N;y+=Math.sin(th)*len/N;cz.push(z);cy.push(y)}}
  const at=u=>{const f=Math.min(N-1e-6,Math.max(0,u*N)),i=Math.floor(f),t=f-i;return[cz[i]+(cz[i+1]-cz[i])*t,cy[i]+(cy[i+1]-cy[i])*t,ct[i]+(ct[i+1]-ct[i])*t]};
  const c1=C(o.c1),c2=C(o.c2),tc=new THREE.Color(),pos=[],col=[],idx=[],vein=o.vein??.12;
  for(let i=0;i<=nu;i++){const u0=i/nu;for(let j=0;j<=nv;j++){
    const v=j/nv*2-1,u=u0*LEN(s,v),w=prof(s,u)*wid*(s==='blade'&&v<0?.55:1),x=v*w,[pz,py,th]=at(u);
    const off=cup*v*v*w+(ruff?ruff*len*Math.sin(u*13+v*5)*v*v*u:0);
    pos.push(x,py+Math.cos(th)*off,pz-Math.sin(th)*off);
    tc.copy(c1).lerp(c2,Math.pow(u0,o.gp||.9));
    const sh=(.6+.4*Math.min(1,u0*2.5))*(1-.14*Math.abs(v)**4)*(1-vein*Math.exp(-((v/.07)**2))*(1-u0*.6));
    col.push(tc.r*sh,tc.g*sh,tc.b*sh)}}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
const petalMat=(o={})=>new THREE.MeshPhysicalMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:o.rough??.48,metalness:0,sheen:(o.sheen??.8)*.35,sheenRoughness:.5,sheenColor:C(o.sheenC||'#ffffff'),clearcoat:o.cc||0,clearcoatRoughness:.15,emissive:C(o.em||'#000000'),emissiveIntensity:(o.ei??1)*.8,iridescence:o.iri||0,iridescenceIOR:1.4,envMapIntensity:o.env??1});
const basic=(c,o={})=>new THREE.MeshBasicMaterial({color:c,transparent:!!o.op,opacity:o.op??1,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending,depthWrite:!o.add,side:o.ds?THREE.DoubleSide:THREE.FrontSide});
const sprite=(tex,c,op=1)=>new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:c,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false}));
function ringOf(geo,mat,n,place){const g=new THREE.Group();for(let j=0;j<n;j++){const m=new THREE.Mesh(geo,mat);place(m,j);g.add(m)}return g}

/* ---------- 花の中心 ---------- */
function centerOf(c,few){
  const g=new THREE.Group(),r=c.r*S;
  const geo=new THREE.SphereGeometry(r,32,16);geo.scale(1,.5,1);
  g.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:mixC(c.c1,c.c2,.45),roughness:.65,emissive:c.sun?C('#ffcf6a'):C('#000000'),emissiveIntensity:c.sun?1.4:0})));
  if(c.dots){const n=Math.min(320,Math.max(40,Math.round(c.r*c.r*.8))),im=new THREE.InstancedMesh(new THREE.SphereGeometry(r*.055+.002,6,4),new THREE.MeshStandardMaterial({color:c.dots,roughness:.55}),n),M=new THREE.Matrix4();
    for(let j=0;j<n;j++){const a=j*GA,rr=r*.95*Math.sqrt((j+.5)/n);M.makeTranslation(Math.cos(a)*rr,Math.sqrt(Math.max(0,r*r-rr*rr))*.5+.006,Math.sin(a)*rr);im.setMatrixAt(j,M)}g.add(im)}
  if(c.stamen){const n=few?6:14,len=few?.3:r+.07,sg=new THREE.CylinderGeometry(.0035,.005,len,5);sg.translate(0,len/2,0);const ag=new THREE.SphereGeometry(few?.022:.013,10,6);ag.scale(1.7,.7,.8);
    const sm=new THREE.MeshStandardMaterial({color:c.stamen,roughness:.5}),am=new THREE.MeshStandardMaterial({color:few?'#b8481a':c.stamen,roughness:.6,emissive:C(c.stamen),emissiveIntensity:.15});
    for(let j=0;j<n;j++){const p=new THREE.Group(),q=new THREE.Group();p.rotation.y=j/n*TAU+.3;q.rotation.z=-(few?.55:.75);q.add(new THREE.Mesh(sg,sm));const a=new THREE.Mesh(ag,am);a.position.y=len;q.add(a);p.add(q);g.add(p)}}
  return g;
}
/* ---------- 種類ごとの花 ---------- */
function radialHead(f,ctx,mo){
  const g=new THREE.Group(),n=f.L.length,mat=petalMat(mo);
  f.L.forEach((l,i)=>{const t=n>1?i/(n-1):0;
    const open=l.s==='ray'?5+i*16:10+t*40+(n===1?6:0);
    const geo=petalGeo({s:l.s,len:l.L*S,wid:l.W*S,cup:l.s==='ray'?.25:.42,open,curl:l.s==='ray'?-14:l.s==='point'&&n<=2?-35:-22+i*10,c1:l.c1,c2:l.c2,ruff:l.s==='ruffle'?.035:0});
    for(let j=0;j<l.n;j++){const m=new THREE.Mesh(geo,mat);m.rotation.y=(l.rot+j*360/l.n)*D2R;m.rotation.z=((j*7)%5-2)*.03;m.position.y=i*.012;g.add(m)}});
  const ce=centerOf(f.ctr,f.L[0].n<=3);ce.position.y=n*.01;g.add(ce);return g;
}
function roseHead(f){
  const k=f.k,g=new THREE.Group(),N=34,mat=petalMat({sheen:1,sheenC:k.edge,rough:.42});
  for(let i=0;i<N;i++){const t=i/(N-1),len=.12+.36*t**.85,open=84-72*t**.8,curl=t<.55?32*(1-t/.55):-60*(t-.55)/.45;
    const geo=petalGeo({s:'round',len,wid:len*.64,cup:.9-.45*t,open,curl,c1:mixC(k.deep,k.mid,t*.85),c2:mixC(k.mid,k.lite,.3+.6*t),ruff:.015,gp:.7,vein:.05});
    const m=new THREE.Mesh(geo,mat),a=i*137.5*D2R,r0=.015+.06*t;m.rotation.y=a;m.position.set(Math.sin(a)*r0,-.05*t,Math.cos(a)*r0);g.add(m)}
  const sg=petalGeo({s:'leaf',len:.2,wid:.05,cup:.4,open:-20,curl:-30,c1:'#145c34',c2:'#4fd685',vein:-.2}),sm=petalMat({sheen:.2});
  for(let j=0;j<5;j++){const m=new THREE.Mesh(sg,sm);m.rotation.y=(j*72+36)*D2R;m.position.y=-.06;g.add(m)}
  return g;
}
function tulipHead(f){
  const k=f.k,g=new THREE.Group(),mat=petalMat({sheen:.6,cc:k.rainbow?1:.4,iri:k.rainbow?1:0});
  for(let j=0;j<6;j++){const inner=j%2,c1=k.rainbow?RB[j]:k.c1,c2=k.rainbow?mixC(RB[(j+1)%7],'#ffffff',.25):(inner?k.c3:k.c2);
    const geo=petalGeo({s:'round',len:.58,wid:.25,cup:1.15,open:76-(inner?5:0),curl:12,c1,c2,gp:1.2,vein:.04,nu:18,nv:12});
    const m=new THREE.Mesh(geo,mat),a=j*60*D2R,r0=inner?0:.03;m.rotation.y=a;m.position.set(Math.sin(a)*r0,0,Math.cos(a)*r0);g.add(m)}
  return g;
}
const M4=new THREE.Matrix4(),QQ=new THREE.Quaternion(),PP=new THREE.Vector3(),SC=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),ZZ=new THREE.Vector3(0,0,1);
function floretGeo(n,sz,shape='round',open=8,c1='#c4c4c4',c2='#ffffff'){const parts=[];for(let q=0;q<n;q++){const p=petalGeo({s:shape,len:sz,wid:sz*(shape==='heart'?.66:.62),cup:.35,open,curl:-10,c1,c2,nu:6,nv:4,vein:.04});p.rotateY(q*TAU/n);parts.push(p)}return mergeGeometries(parts)}
function clusterHead(f){
  const k=f.k,g=new THREE.Group(),n=Math.round(k.n*2.6),sz=k.sz*S*.85,R=k.R*S,r=rng(hash(f.n));
  const im=new THREE.InstancedMesh(floretGeo(4,sz),petalMat({sheen:.9}),n),dm=new THREE.InstancedMesh(new THREE.SphereGeometry(sz*.2,8,6),new THREE.MeshStandardMaterial({color:k.dot,roughness:.5}),n),cc=new THREE.Color();
  for(let j=0;j<n;j++){const a=j*GA,rr=R*Math.sqrt((j+.5)/n);PP.set(Math.cos(a)*rr,Math.sqrt(Math.max(0,R*R-rr*rr))*.75,Math.sin(a)*rr);
    const nr=new THREE.Vector3(PP.x,PP.y+R*.5,PP.z).normalize();QQ.setFromUnitVectors(UP,nr).multiply(new THREE.Quaternion().setFromAxisAngle(UP,r()*TAU));
    const s=.8+r()*.35;SC.set(s,s,s);M4.compose(PP,QQ,SC);im.setMatrixAt(j,M4);dm.setMatrixAt(j,M4);
    cc.set(k.c1).lerp(C(k.c2),Math.min(1,Math.max(0,j/n+(r()-.5)*.25)));im.setColorAt(j,cc)}
  const base=new THREE.Mesh(new THREE.SphereGeometry(R*.85,24,12,0,TAU,0,Math.PI/2),new THREE.MeshStandardMaterial({color:mixC(k.c2,'#000000',.6),roughness:.9}));base.scale.y=.55;
  g.add(base,im,dm);return g;
}
function pomHead(f){
  const k=f.k,n=k.n*2,g=new THREE.Group(),R=k.R*S*.45,geo=petalGeo({s:'point',len:k.len*S*1.15,wid:3*S,cup:.5,open:0,curl:18,c1:'#ffffff',c2:'#ffffff',nu:8,nv:4,vein:0});
  const im=new THREE.InstancedMesh(geo,petalMat({sheen:1}),n),cc=new THREE.Color();
  for(let j=0;j<n;j++){const ph=Math.acos(1-1.7*(j+.5)/n),a=j*GA,d=new THREE.Vector3(Math.sin(ph)*Math.cos(a),Math.cos(ph),Math.sin(ph)*Math.sin(a));
    QQ.setFromUnitVectors(ZZ,d);PP.copy(d).multiplyScalar(R*.5);SC.set(1,1,1);M4.compose(PP,QQ,SC);im.setMatrixAt(j,M4);cc.set(k.c1).lerp(C(k.c2),Math.min(1,ph/2.2));im.setColorAt(j,cc)}
  const core=new THREE.Mesh(new THREE.SphereGeometry(R*.9,20,14),new THREE.MeshStandardMaterial({color:k.c2,roughness:.9}));
  g.add(core,im);g.position.y=R;return g;
}
function trumpetHead(f){
  const k=f.k,R=k.R*S*1.05,np=100,ns=20,pos=[],col=[],idx=[],c1=C(k.c1),c2=C(k.c2),wh=C('#ffffff'),st=C(k.star),tc=new THREE.Color();
  for(let i=0;i<=ns;i++){const s=i/ns;for(let j=0;j<=np;j++){const a=j/np*TAU,rm=1+.08*Math.cos(5*a)*s**3,r=R*(.07+.93*s**1.9)*rm,y=-R*.75*(1-s)**1.5+.05*R*Math.sin(5*a)*s**4;
    pos.push(Math.cos(a)*r,y,Math.sin(a)*r);
    if(s<.22)tc.copy(wh).lerp(c2,s/.22);else tc.copy(c2).lerp(c1,Math.min(1,(s-.22)/.45));
    tc.lerp(st,Math.max(0,Math.cos(5*a))**40*Math.min(1,s*1.4)*.85);const sh=.7+.3*s;col.push(tc.r*sh,tc.g*sh,tc.b*sh)}}
  for(let i=0;i<ns;i++)for(let j=0;j<np;j++){const a=i*(np+1)+j,b=a+np+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();
  const g=new THREE.Group(),m=new THREE.Mesh(geo,petalMat({sheen:1,sheenC:'#c8d6ff'}));m.position.y=R*.75;g.add(m);
  const th=new THREE.Mesh(new THREE.SphereGeometry(.035,12,8),basic(new THREE.Color(1.6,1.6,1.3)));th.position.y=.02;g.add(th);
  const cx=new THREE.Mesh(new THREE.ConeGeometry(.05,.14,12),new THREE.MeshStandardMaterial({color:'#2f9a5a',roughness:.6}));cx.rotation.x=Math.PI;cx.position.y=-.04;g.add(cx);
  return g;
}
function spikeHead(f){
  const k=f.k,n=k.n*5,H=.62,g=new THREE.Group(),geo=new THREE.SphereGeometry(.024,10,8);geo.scale(1,1.35,1);
  const im=new THREE.InstancedMesh(geo,new THREE.MeshPhysicalMaterial({roughness:.5,sheen:1,sheenColor:C('#ffffff')}),n),cc=new THREE.Color();
  for(let j=0;j<n;j++){const t=j/n,a=j*GA,r=.045*(1-.55*t);PP.set(Math.cos(a)*r,t*H,Math.sin(a)*r);QQ.setFromAxisAngle(new THREE.Vector3(-Math.sin(a),0,Math.cos(a)),.5);const s=1-.5*t;SC.set(s,s,s);M4.compose(PP,QQ,SC);im.setMatrixAt(j,M4);cc.set(k.c1).lerp(C(k.c2),t);im.setColorAt(j,cc)}
  const st=new THREE.Mesh(new THREE.CylinderGeometry(.008,.014,H,8),new THREE.MeshStandardMaterial({color:'#4f8a5a'}));st.position.y=H/2;g.add(st,im);return g;
}
/* ---------- 特別な花 ---------- */
function orchidBloom(k,sc){
  const g=new THREE.Group(),mat=petalMat({sheen:1,sheenC:'#f0e0ff',rough:.4});
  const sep=petalGeo({s:'point',len:.38,wid:.1,cup:.3,open:-6,curl:-10,c1:k.vein,c2:k.p2,vein:.1}),pet=petalGeo({s:'round',len:.4,wid:.26,cup:.25,open:-4,curl:-14,c1:'#e8c8f5',c2:k.p2,vein:.12});
  [0,130,230].forEach(a=>{const m=new THREE.Mesh(sep,mat);m.rotation.y=Math.PI-a*D2R;g.add(m)});
  [-68,68].forEach(a=>{const m=new THREE.Mesh(pet,mat);m.rotation.y=Math.PI-a*D2R;m.position.y=.01;g.add(m)});
  const lip=new THREE.Mesh(petalGeo({s:'heart',len:.22,wid:.13,cup:1,open:30,curl:20,c1:'#7a0838',c2:k.lip}),petalMat({sheen:.6,cc:.6}));lip.position.y=.02;g.add(lip);
  const col=new THREE.Mesh(new THREE.SphereGeometry(.035,12,8),new THREE.MeshStandardMaterial({color:k.c,roughness:.4,emissive:C(k.c),emissiveIntensity:.3}));col.position.set(0,.04,-.03);g.add(col);
  g.rotation.x=Math.PI/2-.25;const w=new THREE.Group();w.add(g);w.scale.setScalar(sc);return w;
}
const SPECIAL={
  dawn(f,ctx){
    const g=new THREE.Group(),mat=petalMat({em:'#ff4a1a',ei:.32,sheen:.6,sheenC:'#ffe08a'});
    [[14,'blade',.64,.13,'#ff2f6e','#ffb547',4,-12],[12,'blade',.52,.11,'#ff6a3d','#ffe08a',22,-8],[10,'point',.36,.09,'#ffc86b','#fffbe6',46,6]].forEach(([n,s,len,wid,c1,c2,open,curl],i)=>{
      const geo=petalGeo({s,len,wid,cup:.3,open,curl,c1,c2,vein:-.3});for(let j=0;j<n;j++){const m=new THREE.Mesh(geo,mat);m.rotation.y=(i*15+j*360/n)*D2R;m.position.y=i*.015;g.add(m)}});
    const core=new THREE.Mesh(new THREE.SphereGeometry(.1,32,16),basic(new THREE.Color(2.4,1.6,.6)));core.position.y=.06;g.add(core);
    const halo=sprite(glowTex(),'#ffb547',.55);halo.scale.setScalar(.6);halo.position.y=.07;g.add(halo);
    const rays=new THREE.Group(),rg=new THREE.PlaneGeometry(1,1);rg.translate(0,.5,0);rg.rotateX(-Math.PI/2);rg.rotateY(Math.PI);
    for(let j=0;j<24;j++){const m=new THREE.Mesh(rg,new THREE.MeshBasicMaterial({map:rayTex(),color:'#ffb547',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,opacity:.55}));m.scale.set(.035,1,j%3?.85:1.15);m.rotation.y=j*15*D2R;rays.add(m)}
    rays.position.y=.005;g.add(rays);
    const orb=new THREE.Group();for(let j=0;j<3;j++){const s=new THREE.Mesh(new THREE.SphereGeometry(.018,10,8),basic(new THREE.Color(3,2.6,2)));const a=j*TAU/3;s.position.set(Math.cos(a)*.34,.08,Math.sin(a)*.34);orb.add(s)}g.add(orb);
    ctx.ups.push((t,dt)=>{rays.rotation.y+=dt*.15;orb.rotation.y-=dt*.6;const p=1+.12*Math.sin(t*2);core.scale.setScalar(p);halo.scale.setScalar(.6*p)});
    return g;
  },
  tree(f,ctx){
    const g=new THREE.Group(),r=rng(hash('sakura3d'));
    const bark=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.35});
    const tube=(pts,rad)=>{const cv=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),geo=new THREE.TubeGeometry(cv,24,rad,8),uv=geo.attributes.uv,cl=[],a=C('#3a2018'),b=C('#f0c070'),t=new THREE.Color();
      for(let i=0;i<uv.count;i++){t.copy(a).lerp(b,uv.getX(i)**1.4*.85);cl.push(t.r,t.g,t.b)}geo.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.add(new THREE.Mesh(geo,bark))};
    tube([[0,-.02,0],[.03,.35,0],[-.02,.7,.02],[0,.98,0]],.065);
    const fl=new THREE.Mesh(new THREE.ConeGeometry(.14,.16,12,1,true),new THREE.MeshStandardMaterial({color:'#3a2018',roughness:.8,side:THREE.DoubleSide}));fl.position.y=.06;g.add(fl);
    [[[[0,.6,0],[-.25,.85,.05],[-.5,1.05,.1],[-.66,1.2,.05]],.03],[[[0,.65,0],[.25,.9,-.05],[.5,1.08,-.08],[.66,1.18,0]],.03],[[[0,.9,0],[-.1,1.15,.05],[-.25,1.4,.08],[-.3,1.56,0]],.025],[[[0,.9,0],[.12,1.15,-.05],[.25,1.38,-.05],[.32,1.52,.02]],.025],[[[0,.95,0],[0,1.25,.1],[.02,1.55,.12],[0,1.7,.05]],.02],[[[-.3,.95,.05],[-.45,1,.3],[-.55,1.05,.45]],.016],[[[.3,.98,-.05],[.45,1.02,.3],[.5,1.1,.42]],.016],[[[0,.8,0],[0,.95,-.3],[.05,1.1,-.5]],.018]].forEach(([p,rd])=>tube(p,rd));
    const n=340,im=new THREE.InstancedMesh(floretGeo(5,.06,'heart',28,'#ff86b0','#fff5f9'),petalMat({sheen:1,sheenC:'#fff'}),n),cc=new THREE.Color(),ctr=new THREE.Vector3(0,1.3,.02);
    for(let j=0;j<n;j++){const d=new THREE.Vector3(r()*2-1,r()*2-1,r()*2-1);if(d.lengthSq()>1||d.lengthSq()<.01){j--;continue}d.normalize();const rr=.6+.4*Math.sqrt(r());
      PP.set(ctr.x+d.x*.8*rr,ctr.y+d.y*.44*rr,ctr.z+d.z*.58*rr);if(PP.y<.92)PP.y=.92+r()*.1;QQ.setFromUnitVectors(UP,d.clone().add(new THREE.Vector3(0,.6,0)).normalize());const s=.85+r()*.6;SC.set(s,s,s);M4.compose(PP,QQ,SC);im.setMatrixAt(j,M4);
      cc.set(j%11===0?'#ffc94d':r()<.4?'#ff7fae':r()<.5?'#ffb3cf':'#ffe2ec');im.setColorAt(j,cc)}
    g.add(im);
    const glow=sprite(glowTex(),'#ff6fa3',.3);glow.scale.set(2.2,1.4,1);glow.position.set(0,1.3,-.3);g.add(glow);
    const pg=petalGeo({s:'heart',len:.055,wid:.036,cup:.3,open:0,c1:'#ffb3cf',c2:'#ffffff',nu:5,nv:4}),fn=26,fall=new THREE.InstancedMesh(pg,petalMat(),fn),st=[];
    for(let j=0;j<fn;j++)st.push({x:(r()-.5)*1.5,y:.1+r()*1.6,z:(r()-.5)*1.2,p:r()*TAU,s:.15+r()*.15,rx:r()*TAU,ry:r()*TAU});
    const upd=(t,dt)=>{st.forEach((q,j)=>{q.y-=dt*q.s;q.x+=Math.sin(t+q.p)*dt*.12;q.rx+=dt*1.3;q.ry+=dt*.9;if(q.y<.03){q.y=1.55;q.x=(r()-.5)*1.4}PP.set(q.x,q.y,q.z);QQ.setFromEuler(new THREE.Euler(q.rx,q.ry,0));SC.set(1,1,1);M4.compose(PP,QQ,SC);fall.setMatrixAt(j,M4)});fall.instanceMatrix.needsUpdate=true};
    upd(0,0);g.add(fall);ctx.ups.push(upd);ctx.worldFx=fall;
    return g;
  },
  crystal(f,ctx){
    const g=new THREE.Group(),mat=new THREE.MeshPhysicalMaterial({color:'#c8f6ff',metalness:.05,roughness:.04,iridescence:1,iridescenceIOR:1.6,iridescenceThicknessRange:[200,900],clearcoat:1,clearcoatRoughness:.05,flatShading:true,transparent:true,opacity:.9,emissive:C('#2cbcff'),emissiveIntensity:.22,envMapIntensity:2.4,side:THREE.DoubleSide});
    const fac=(L,W,h,open)=>{const P=[[0,0,0],[-W,0,.42*L],[0,0,L],[W,0,.42*L],[0,h,.45*L],[0,-h*.4,.45*L]],F=[[0,3,4],[3,2,4],[2,1,4],[1,0,4],[0,5,3],[3,5,2],[2,5,1],[1,5,0]],p=[];F.forEach(t=>t.forEach(i=>p.push(...P[i])));
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.computeVertexNormals();geo.rotateX(-open*D2R);return geo};
    [[.62,.19,.08,6,0],[.4,.13,.06,24,30],[.22,.075,.045,50,0]].forEach(([L,W,h,o,rot])=>{const geo=fac(L,W,h,o);for(let j=0;j<6;j++){const m=new THREE.Mesh(geo,mat);m.rotation.y=(rot+j*60)*D2R;g.add(m)}});
    const core=new THREE.Mesh(new THREE.OctahedronGeometry(.07),basic(new THREE.Color(2.2,2.8,3.2)));core.position.y=.05;g.add(core);
    const sp=[];for(let j=0;j<6;j++){const s=sprite(starTex(),'#d8fbff',1);const a=j*60*D2R;s.position.set(Math.sin(a)*.62,.07,Math.cos(a)*.62);s.scale.setScalar(.12);g.add(s);sp.push(s)}
    ctx.ups.push((t,dt)=>{core.rotation.y+=dt*.8;sp.forEach((s,j)=>s.scale.setScalar(.05+.1*Math.max(0,Math.sin(t*2.2+j*1.7))))});
    return g;
  },
  lotus(f,ctx){
    const g=new THREE.Group(),mat=petalMat({sheen:1,sheenC:'#ffd6ea',rough:.4});
    [[10,.6,.17,14,'#fff8fc','#ff78b8',0],[8,.5,.15,42,'#ffffff','#ff9ccf',22],[6,.38,.12,66,'#ffffff','#ffc2e0',0]].forEach(([n,len,wid,open,c1,c2,rot],i)=>{
      const geo=petalGeo({s:'point',len,wid,cup:.75,open,curl:10,c1,c2,gp:1.3,vein:.06});for(let j=0;j<n;j++){const m=new THREE.Mesh(geo,mat);m.rotation.y=(rot+j*360/n)*D2R;m.position.y=i*.012;g.add(m)}});
    const rc=new THREE.Mesh(new THREE.CylinderGeometry(.075,.05,.06,24),new THREE.MeshStandardMaterial({color:'#ffd84d',roughness:.5,emissive:C('#ffb000'),emissiveIntensity:.25}));rc.position.y=.07;g.add(rc);
    const sg=new THREE.CylinderGeometry(.003,.003,.07,4);sg.translate(0,.035,0);g.add(ringOf(sg,new THREE.MeshStandardMaterial({color:'#ffe680'}),26,(m,j)=>{const a=j/26*TAU;m.position.set(Math.cos(a)*.085,.06,Math.sin(a)*.085);m.rotation.set(Math.sin(a)*.5,0,-Math.cos(a)*.5)}));
    ctx.water=1;return g;
  },
  spray(f,ctx){
    const k=f.k,g=new THREE.Group(),cv=new THREE.CatmullRomCurve3([[-.38,0,0],[-.36,.75,0],[-.2,1.35,.05],[.18,1.62,.1],[.5,1.45,.14]].map(p=>new THREE.Vector3(...p)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(cv,40,.018,8),new THREE.MeshStandardMaterial({color:'#3f8a5a',roughness:.5})));
    [[.5,.95],[.68,.78],[.84,.62],[.97,.42]].forEach(([t,s],i)=>{const p=cv.getPoint(t);const b=i<3?orchidBloom(k,s):(()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.05,12,8),new THREE.MeshStandardMaterial({color:'#e8f6dc',roughness:.5}));m.scale.set(1,1.3,1);return m})();b.position.copy(p).add(new THREE.Vector3(0,-.05,.08));b.rotation.z=(i-1)*.12;g.add(b)});
    const lg=petalGeo({s:'leaf',len:.62,wid:.2,cup:.35,open:6,curl:-25,c1:'#0f5c32',c2:'#4fd685',vein:-.25}),lm=petalMat({sheen:.3,cc:.5});
    [[-.35,.4],[.9,-.2],[2.4,0]].forEach(([a,x])=>{const m=new THREE.Mesh(lg,lm);m.rotation.y=a;m.position.set(x*.1-.38,.02,0);g.add(m)});
    ctx.noStem=1;return g;
  },
  moonflower(f,ctx){ctx.moon=1;return radialHead(f,ctx,{em:'#cfe8ff',ei:.22,sheen:1})}
};
function headOf(f,ctx){
  if(f.sp)return SPECIAL[f.sp](f,ctx);
  switch(f.t){case'rose':return roseHead(f);case'tulip':return tulipHead(f);case'cluster':return clusterHead(f);case'pom':return pomHead(f);case'trumpet':return trumpetHead(f);case'spike':return spikeHead(f);default:return radialHead(f,ctx)}
}

/* ---------- 茎・葉・つぼみ ---------- */
function colorTube(cv,rad,a,b,seg=40){const geo=new THREE.TubeGeometry(cv,seg,rad,8),uv=geo.attributes.uv,cl=[],t=new THREE.Color();for(let i=0;i<uv.count;i++){t.copy(C(a)).lerp(C(b),uv.getX(i));cl.push(t.r,t.g,t.b)}geo.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));return geo}
const leafGeo=(sz,dead)=>petalGeo({s:'leaf',len:.36*sz,wid:.1*sz,cup:.55,open:dead?-10:28,curl:dead?-90:-40,c1:dead?'#4a3524':'#13663a',c2:dead?'#9a7a52':'#7cf0a6',vein:-.35});
function budMesh(f,big){
  const h=big?.4:.3,w=big?.12:.085,pts=[];for(let i=0;i<=24;i++){const t=i/24;pts.push(new THREE.Vector2(w*Math.sin(Math.PI*t**.85)**.9*(1-.35*t)+.001,t*h))}
  const geo=new THREE.LatheGeometry(pts,40),uv=geo.attributes.uv,cl=[],g1=C('#2fae63'),cf=C(f.col),t=new THREE.Color();
  for(let i=0;i<uv.count;i++){const a=uv.getX(i)*TAU,v=uv.getY(i),m=Math.min(1,Math.max(0,(v-(big?.25:.55))/(big?.45:.45)));t.copy(g1).lerp(cf,m);const seam=1-.25*Math.max(0,Math.cos(a*5))**30*v;cl.push(t.r*seam,t.g*seam,t.b*seam)}
  geo.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));geo.computeVertexNormals();
  const g=new THREE.Group();g.add(new THREE.Mesh(geo,petalMat({sheen:.5,cc:.4})));
  const sg=petalGeo({s:'leaf',len:h*.45,wid:w*.45,cup:.6,open:68,curl:-10,c1:'#13663a',c2:'#4fd685'}),sm=petalMat({sheen:.2});
  for(let j=0;j<5;j++){const m=new THREE.Mesh(sg,sm);m.rotation.y=j*72*D2R;g.add(m)}
  return g;
}

/* ---------- 舞台 ---------- */
function stage3(f,stage,o){
  const scene=new THREE.Scene(),ups=[],ctx={ups},bloom=stage>=6&&!o.dead&&!o.empty,R=bloom?f.r:null;
  scene.background=bgTex(R);scene.environmentIntensity=.32;
  scene.add(new THREE.HemisphereLight('#cfd8ff','#2a1a30',.35));
  const key=new THREE.DirectionalLight('#fff1dc',2.0);key.position.set(2.5,4,3.5);scene.add(key);
  const rim=new THREE.DirectionalLight(R?RC[R][0]:'#ffc98a',R==='R'||!R?1.2:2);rim.position.set(-3,2.2,-2.5);scene.add(rim);
  const fill=new THREE.PointLight('#ffd9b0',1.2,6);fill.position.set(0,.6,2);scene.add(fill);
  const pc=R?PED[R]:['#c9a06a','#2a2030'];
  const body=new THREE.Mesh(new THREE.CylinderGeometry(1.08,1.13,.24,72),new THREE.MeshStandardMaterial({color:mixC(pc[1],pc[0],.22),metalness:.85,roughness:.32}));body.position.y=-.12;scene.add(body);
  const foot=new THREE.Mesh(new THREE.CylinderGeometry(1.17,1.19,.07,72),new THREE.MeshStandardMaterial({color:mixC(pc[1],'#000000',.3),metalness:.8,roughness:.4}));foot.position.y=-.275;scene.add(foot);
  const rimC=C(pc[0]).multiplyScalar(R&&R!=='R'?2.2:.9);
  [[1.085,0],[1.14,-.24]].forEach(([rr,y])=>{const t=new THREE.Mesh(new THREE.TorusGeometry(rr,.011,8,120),basic(rimC));t.rotation.x=Math.PI/2;t.position.y=y;scene.add(t)});
  const plant=new THREE.Group();scene.add(plant);
  let head=null,hy=1.45;
  if(bloom){head=headOf(f,ctx)}
  if(ctx.water){const w=new THREE.Mesh(new THREE.CylinderGeometry(1.0,1.0,.02,72),new THREE.MeshPhysicalMaterial({color:'#123a63',roughness:.06,metalness:.2,clearcoat:1,envMapIntensity:1.6}));w.position.y=.0;scene.add(w);
    const pad=(x,z,r,a)=>{const m=new THREE.Mesh(new THREE.CircleGeometry(r,40,.3,TAU-.3),new THREE.MeshPhysicalMaterial({color:'#2f9a5a',roughness:.35,clearcoat:.8,side:THREE.DoubleSide}));m.rotation.set(-Math.PI/2,0,a);m.position.set(x,.016,z);plant.add(m)};
    pad(-.45,.3,.32,.4);pad(.5,-.25,.22,2);pad(.3,.55,.16,4);
    const rings=[];for(let j=0;j<3;j++){const m=new THREE.Mesh(new THREE.TorusGeometry(.3,.004,6,80),basic('#bfe6ff',{op:.6,add:1}));m.rotation.x=Math.PI/2;m.position.y=.015;scene.add(m);rings.push(m)}
    ups.push(t=>rings.forEach((m,j)=>{const p=((t*.22+j/3)%1);m.scale.setScalar(.6+2.4*p);m.material.opacity=.6*(1-p)}));
  }else{
    const soil=new THREE.Mesh(new THREE.CylinderGeometry(1.0,1.0,.025,72),new THREE.MeshStandardMaterial({color:'#241a2a',roughness:1}));soil.position.y=-.005;scene.add(soil);
    const pr=rng(7),pb=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.025,0),new THREE.MeshStandardMaterial({color:'#4a3a52',roughness:.8,flatShading:true}),22);
    for(let j=0;j<22;j++){const a=pr()*TAU,r=.3+pr()*.62;PP.set(Math.cos(a)*r,.01,Math.sin(a)*r);QQ.setFromEuler(new THREE.Euler(pr()*3,pr()*3,0));const s=.5+pr();SC.set(s,s*.6,s);M4.compose(PP,QQ,SC);pb.setMatrixAt(j,M4)}scene.add(pb);
  }
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:shadowTex(),transparent:true,depthWrite:false,opacity:.8}));sh.rotation.x=-Math.PI/2;sh.position.y=.012;sh.scale.setScalar(bloom?1.1:.6);scene.add(sh);

  if(!o.empty){
    const dead=o.dead;
    if(stage===0){
      const seed=new THREE.Mesh(new THREE.SphereGeometry(.06,20,14),new THREE.MeshPhysicalMaterial({color:dead?'#4a3a2e':'#c8945a',roughness:.35,clearcoat:.8}));seed.scale.set(1.3,.8,1);seed.position.y=.05;plant.add(seed);
      const mound=new THREE.Mesh(new THREE.SphereGeometry(.17,24,12,0,TAU,0,Math.PI/2),new THREE.MeshStandardMaterial({color:'#2e2232',roughness:1}));mound.scale.y=.28;plant.add(mound);
      if(!dead){const s=sprite(starTex(),'#ffe8b0',1);s.position.set(.16,.32,0);plant.add(s);ups.push(t=>s.scale.setScalar(.06+.08*Math.max(0,Math.sin(t*2.4))))}
      hy=.3;
    }else if(dead){
      const h=[0,.3,.6,.9,1.2,1.3][Math.min(5,stage)];
      const cv=new THREE.CatmullRomCurve3([[0,0,0],[.02,h*.45,0],[.1,h*.82,.02],[.26,h*.8,.05],[.34,h*.58,.06]].map(p=>new THREE.Vector3(...p)));
      plant.add(new THREE.Mesh(colorTube(cv,.02,'#4a3524','#9a7a52'),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9})));
      const lm=petalMat({sheen:.1,rough:.8});[.2,.4,.55].slice(0,stage>=2?3:1).forEach((t,i)=>{const m=new THREE.Mesh(leafGeo(.8,1),lm);m.position.copy(cv.getPoint(t));m.rotation.y=i*2.4+.4;plant.add(m)});
      if(stage>=4){const b=budMesh({col:'#6b4a3a'},false);b.position.copy(cv.getPoint(1));b.rotation.z=2.6;b.traverse(x=>{if(x.material)x.material=new THREE.MeshStandardMaterial({color:'#6b4a3a',roughness:.9})});plant.add(b)}
      for(let j=0;j<3;j++){const m=new THREE.Mesh(leafGeo(.5,1),lm);m.position.set(-.3+j*.3,.01,.25-j*.2);m.rotation.y=j*2;m.rotation.z=.1;plant.add(m)}
      hy=h*.6;
    }else{
      const top=bloom?(f.t==='spike'?1.02:1.42):[0,.28,.62,.92,1.22,1.3][stage];
      if(!(bloom&&(ctx.water||f.sp==='tree'||ctx.noStem))){
        const cv=new THREE.CatmullRomCurve3([[0,0,0],[.05,top*.33,.02],[-.05,top*.66,-.01],[0,top,0]].map(p=>new THREE.Vector3(...p)));
        plant.add(new THREE.Mesh(colorTube(cv,stage>=4?.024:.02,'#17703c','#5fdc8f'),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45})));
        const lm=petalMat({sheen:.35,cc:.5});
        if(stage===1){const cg=petalGeo({s:'round',len:.15,wid:.075,cup:.5,open:25,curl:-10,c1:'#1f8a4c',c2:'#8ef5b4',vein:-.2});[0,Math.PI].forEach(a=>{const m=new THREE.Mesh(cg,lm);m.rotation.y=a+.6;m.position.y=top;plant.add(m)})}
        else{const ts=[.14,.3,.46,.6,.72].slice(0,stage>=3?5:3);ts.forEach((t,i)=>{if(t*top>top-.1)return;const m=new THREE.Mesh(leafGeo(1-i*.06,0),lm);m.position.copy(cv.getPoint(t));m.rotation.y=i*2.4+.6;plant.add(m)})}
        if(stage===4||stage===5){const b=budMesh(f,stage===5);b.position.y=top;plant.add(b);
          if(stage===5){const s=sprite(starTex(),'#ffffff',1);s.position.set(.2,top+.3,0);plant.add(s);ups.push(t=>s.scale.setScalar(.05+.07*Math.max(0,Math.sin(t*2))))}}
      }
      if(head){const hg=new THREE.Group();hg.add(head);
        if(ctx.water){hg.position.y=.03;hy=.35}
        else if(f.sp==='tree'||ctx.noStem){hy=1.25}
        else{hg.position.y=top;hg.rotation.x=f.t==='spike'?0:f.t==='tulip'?.18:f.t==='rose'?.38:.5;hg.scale.setScalar((f.z||1)*1.35);hy=top+.1;if(f.t==='spike')hy=top+.3}
        plant.add(hg)}
      else hy=top*.75+.1;
    }
  }
  // ガラスドーム
  const glass=new THREE.MeshPhysicalMaterial({color:'#ffffff',metalness:0,roughness:.03,transparent:true,opacity:.035,clearcoat:0,specularIntensity:.35,envMapIntensity:.6,depthWrite:false});
  const dome=new THREE.Group(),cyl=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1.2,72,1,true),glass),cap=new THREE.Mesh(new THREE.SphereGeometry(1,72,36,0,TAU,0,Math.PI/2),glass);cyl.position.y=.6;cap.position.y=1.2;dome.add(cyl,cap);
  const sm=basic('#ffffff',{op:.4,add:1}),arc=new THREE.CatmullRomCurve3([...Array(9)].map((_,i)=>{const a=-.2+i*.17;return new THREE.Vector3(-Math.sin(.8)*Math.cos(a)*1.004,1.2+Math.sin(a)*1.004,Math.cos(.8)*Math.cos(a)*1.004)}));
  dome.add(new THREE.Mesh(new THREE.TubeGeometry(arc,30,.012,6),sm));
  const ln=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.7,6),basic('#ffffff',{op:.14,add:1}));ln.position.set(-Math.sin(.8)*1.004,.6,Math.cos(.8)*1.004);dome.add(ln);
  const dr=new THREE.Mesh(new THREE.TorusGeometry(1.005,.014,8,120),new THREE.MeshStandardMaterial({color:pc[0],metalness:.9,roughness:.25}));dr.rotation.x=Math.PI/2;dr.position.y=.01;dome.add(dr);
  dome.traverse(m=>{m.renderOrder=10});scene.add(dome);
  // 演出
  const bill=new THREE.Group();scene.add(bill);const c=new THREE.Vector3(0,hy,0);
  if(bloom)fxOf(f,R,ctx,scene,bill,c);
  else{const s=sprite(glowTex(),'#ffb547',.18);s.scale.setScalar(2.4);s.position.set(0,.9,-.6);scene.add(s)}
  return{scene,ups,plant,bill,R,hy,ctx};
}
function points(n,cols,r,spread,down){const pos=new Float32Array(n*3),col=new Float32Array(n*3),st=[],cc=new THREE.Color();
  for(let j=0;j<n;j++){const a=r()*TAU,rr=Math.sqrt(r())*spread;st.push({x:Math.cos(a)*rr,z:Math.sin(a)*rr,y:r()*2.1,s:.12+r()*.2});cc.set(cols[j%cols.length]);col.set([cc.r,cc.g,cc.b],j*3)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  const p=new THREE.Points(geo,new THREE.PointsMaterial({size:.05,opacity:.8,map:glowTex(),vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  const upd=(t,dt)=>{st.forEach((q,j)=>{q.y+=(down?-1:1)*dt*q.s;if(q.y>2.15)q.y=.05;if(q.y<.03)q.y=1.9;pos[j*3]=q.x+Math.sin(t*.7+j)*.03;pos[j*3+1]=q.y;pos[j*3+2]=q.z});geo.attributes.position.needsUpdate=true};upd(0,0);return{p,upd}}
function fxOf(f,R,ctx,scene,bill,c){
  const ups=ctx.ups,col=RC[R],r=rng(hash(f.n+'fx3'));
  const aura=sprite(glowTex(),col[0],R==='R'?.12:R==='SR'?.22:R==='LR'?.32:.28);aura.scale.setScalar({R:2,SR:2.4,SSR:2.8,UR:3,LR:3.6}[R]);aura.position.copy(c).add(new THREE.Vector3(0,0,-.4));scene.add(aura);
  if(ctx.moon){const m=new THREE.Mesh(new THREE.SphereGeometry(.3,32,16),new THREE.MeshStandardMaterial({color:'#fff6d8',emissive:C('#fff1c0'),emissiveIntensity:.85,roughness:1}));m.position.set(-.72,2.05,-1.6);scene.add(m);const h=sprite(glowTex(),'#fff4cf',.35);h.scale.setScalar(1.2);h.position.copy(m.position);scene.add(h)}
  const sparks=[],spc=R==='UR'?['#5dfcff','#ff5df0','#ffffff']:R==='LR'?['#fff6c4','#ffb547','#ff9ac1','#ffffff']:R==='SR'?['#bfe6ff','#ffffff']:['#ffe08a','#fff6c4'];
  if(R!=='R'){const n=R==='SR'?5:8;for(let j=0;j<n;j++){const s=sprite(starTex(),spc[j%spc.length],1);s.position.set((r()-.5)*1.6,.3+r()*1.8,(r()-.5)*1.2);scene.add(s);sparks.push([s,r()*TAU,.12+r()*.12])}
    ups.push(t=>sparks.forEach(([s,p,z])=>s.scale.setScalar(z*Math.max(0,Math.sin(t*1.8+p))**2)))}
  bill.position.copy(c);
  if(R==='SSR'||R==='LR'){const rg=new THREE.PlaneGeometry(1,1);rg.translate(0,.5,0);
    const mk=(n,len,w,cl,op)=>{const g=new THREE.Group();for(let j=0;j<n;j++){const m=new THREE.Mesh(rg,new THREE.MeshBasicMaterial({map:rayTex(),color:cl,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false}));m.scale.set(w,len*(j%2?.75:1),1);m.rotation.z=j*TAU/n;g.add(m)}g.position.z=-.5;bill.add(g);return g};
    const a=mk(R==='LR'?18:12,R==='LR'?1.9:1.5,R==='LR'?.11:.09,col[1],R==='LR'?.42:.3),b=R==='LR'?mk(12,1.4,.035,'#fff6d8',.35):null;
    ups.push((t,dt)=>{a.rotation.z+=dt*.12;if(b)b.rotation.z-=dt*.2})}
  if(R==='UR'){const mk=(y,amp,ph,th)=>{const geo=new THREE.PlaneGeometry(3.4,th,80,1),cl=[],ca=C('#5dfcff'),cb=C('#ff5df0'),tc=new THREE.Color(),P=geo.attributes.position;
      for(let i=0;i<P.count;i++){const x=P.getX(i),u=(x+1.7)/3.4;tc.copy(ca).lerp(cb,u).multiplyScalar(Math.sin(Math.PI*u));cl.push(tc.r,tc.g,tc.b)}
      geo.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));const base=Float32Array.from(P.array);
      const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.38,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));m.position.set(0,y,-.7);bill.add(m);
      ups.push(t=>{for(let i=0;i<P.count;i++){const x=base[i*3];P.setY(i,base[i*3+1]+amp*Math.sin(x*1.8+t*.9+ph)+.08*Math.sin(x*4-t*1.3))}P.needsUpdate=true})};
    mk(.35,.22,0,.32);mk(-.05,.16,2,.18);
    const ring=new THREE.Group();ring.position.copy(c);ring.rotation.x=1.25;scene.add(ring);
    const tor=new THREE.Mesh(new THREE.TorusGeometry(.92,.005,6,160),basic(new THREE.Color(1.3,.9,2),{op:.75,add:1}));ring.add(tor);
    const orb=new THREE.Group();ring.add(orb);['#5dfcff','#ff5df0','#ffffff'].forEach((cl,j)=>{const s=new THREE.Mesh(new THREE.SphereGeometry(j?.022:.03,12,8),basic(C(cl).multiplyScalar(2.5)));const a=j*TAU/3;s.position.set(Math.cos(a)*.92,Math.sin(a)*.92,0);orb.add(s);const h=sprite(glowTex(),cl,.8);h.scale.setScalar(.22);h.position.copy(s.position);orb.add(h)});
    ups.push((t,dt)=>{orb.rotation.z+=dt*.9})}
  if(R==='LR'){const halo=new THREE.Group();halo.position.z=-.3;bill.add(halo);
    const t1=new THREE.Mesh(new THREE.TorusGeometry(.78,.004,6,160),basic(new THREE.Color(2,1.7,1),{op:.8,add:1}));halo.add(t1);
    const dg=new THREE.BoxGeometry(.06,.012,.004),dm=basic(new THREE.Color(1.8,1.5,.9),{op:.9,add:1});for(let j=0;j<24;j++){const m=new THREE.Mesh(dg,dm);const a=j/24*TAU;m.position.set(Math.cos(a)*.86,Math.sin(a)*.86,0);m.rotation.z=a+Math.PI/2;halo.add(m)}
    const fl=sprite(glowTex(),'#ffffff',.6);fl.scale.set(4.2,.05,1);fl.position.z=.2;bill.add(fl);const fl2=sprite(glowTex(),'#fff1b8',.5);fl2.scale.set(1.5,.16,1);fl2.position.z=.2;bill.add(fl2);
    ups.push((t,dt)=>{halo.rotation.z+=dt*.25;fl.material.opacity=.45+.2*Math.sin(t*1.5)})}
  if(R==='SSR'||R==='UR'||R==='LR'){const pt=points(R==='LR'?90:R==='UR'?60:40,spc,r,.88);scene.add(pt.p);ups.push(pt.upd)}
  if(f.fall){const pt=points(26,[f.fall],r,.7,1);pt.p.material.size=.045;scene.add(pt.p);ups.push(pt.upd)}
}

/* ---------- 描画 ---------- */
function setup(r){r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=.92;r.outputColorSpace=THREE.SRGBColorSpace;const pm=new THREE.PMREMGenerator(r);r.__env=pm.fromScene(new RoomEnvironment(),.04).texture;pm.dispose()}
function composer(r,w,h){const c=new EffectComposer(r);const rp=new RenderPass(new THREE.Scene(),new THREE.PerspectiveCamera());const bp=new UnrealBloomPass(new THREE.Vector2(w,h),.5,.5,.9);c.addPass(rp);c.addPass(bp);c.addPass(new OutputPass());c.setSize(w,h);return{c,rp,bp}}
function camera(){const cam=new THREE.PerspectiveCamera(26,200/234,.1,50);cam.position.set(0,1.75,6.5);cam.lookAt(0,1.08,0);return cam}
function disposeScene(s){s.traverse(o=>{if(o.geometry)o.geometry.dispose();const m=o.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>x.dispose())})}
const views=new Set();let clock=new THREE.Clock();
function frame(){
  const dt=Math.min(.05,clock.getDelta()),t=clock.elapsedTime;
  views.forEach(v=>{
    if(!v.cv.isConnected){v.kill();return}
    if(!v.vis||document.hidden)return;
    const d=REDUCED?0:dt;v.t+=d;v.ups.forEach(u=>u(v.t,d));
    if(!v.drag)v.st.plant.rotation.y+=d*.35;
    if(v.ctl)v.ctl.update();
    v.st.bill.quaternion.copy(v.cam.quaternion);
    v.comp.c.render();
  });
  requestAnimationFrame(frame);
}
function mount(el,f,stage,o={}){
  const key=[f.id,stage,!!o.dead,!!o.empty,!!o.interactive].join('|'),old=el.querySelector('canvas.f3');
  if(old&&old.dataset.k===key)return true;
  const cv=document.createElement('canvas');cv.className='f3';cv.dataset.k=key;
  let r;try{r=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}catch(e){return false}
  setup(r);r.setPixelRatio(Math.min(2,devicePixelRatio||1));
  const st=stage3(f,stage,o);st.scene.environment=r.__env;
  const cam=camera(),W=el.clientWidth||260,H=Math.round(W*1.17);r.setSize(W,H,false);
  const comp=composer(r,W,H);comp.rp.scene=st.scene;comp.rp.camera=cam;comp.bp.strength=BLOOM[st.R||'none'];
  el.innerHTML='';el.appendChild(cv);
  const v={cv,r,st,cam,comp,ups:st.ups,t:Math.random()*10,vis:true};
  if(o.interactive){v.ctl=new OrbitControls(cam,cv);v.ctl.target.set(0,1.08,0);v.ctl.enableZoom=false;v.ctl.enablePan=false;v.ctl.enableDamping=true;v.ctl.minPolarAngle=1.05;v.ctl.maxPolarAngle=1.72;v.ctl.rotateSpeed=.8;if(o.scroll)cv.style.touchAction='pan-y';v.ctl.addEventListener('start',()=>v.drag=1);v.ctl.addEventListener('end',()=>v.drag=0)}
  const io=new IntersectionObserver(es=>es.forEach(e=>v.vis=e.isIntersecting));io.observe(cv);
  const ro=new ResizeObserver(()=>{const w=el.clientWidth;if(!w)return;const h=Math.round(w*1.17);r.setSize(w,h,false);comp.c.setSize(w,h)});ro.observe(el);
  v.kill=()=>{views.delete(v);io.disconnect();ro.disconnect();if(v.ctl)v.ctl.dispose();disposeScene(st.scene);r.__env.dispose();comp.c.dispose();r.dispose();r.forceContextLoss()};
  v.ups.forEach(u=>u(v.t,0));views.add(v);return true;
}
/* 図鑑用の静止画 */
let SR=null;const cache=new Map(),q=[];let busy=false;
function snapR(){if(!SR){const cv=document.createElement('canvas');SR=new THREE.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true});setup(SR);SR.setPixelRatio(1);SR.setSize(300,351,false);SR.__c=composer(SR,300,351)}return SR}
function snapNow(f,stage,o){const r=snapR(),st=stage3(f,stage,o||{});st.scene.environment=r.__env;const cam=camera();st.ups.forEach(u=>u(3.1,0));st.plant.rotation.y=.35;st.bill.quaternion.copy(cam.quaternion);
  r.__c.rp.scene=st.scene;r.__c.rp.camera=cam;r.__c.bp.strength=BLOOM[st.R||'none'];r.__c.c.render();const url=r.domElement.toDataURL('image/png');disposeScene(st.scene);return url}
function pump(){if(busy||!q.length)return;busy=true;const [k,f,stage,o,res]=q.shift();setTimeout(()=>{let u=null;try{u=cache.get(k)||snapNow(f,stage,o);cache.set(k,u)}catch(e){console.warn(e)}res(u);busy=false;pump()},16)}
function snap(f,stage=6,o){const k=f.id+'|'+stage+'|'+(o&&o.dead?1:0);if(cache.has(k))return Promise.resolve(cache.get(k));return new Promise(res=>{q.push([k,f,stage,o,res]);pump()})}
const cached=(f,stage=6)=>cache.get(f.id+'|'+stage+'|0')||null;

let ok=false;try{const t=document.createElement('canvas');ok=!!(t.getContext('webgl2')||t.getContext('webgl'))}catch(e){}
window.F3={ok,mount,snap,cached};
if(ok){requestAnimationFrame(frame);window.dispatchEvent(new Event('f3ready'))}
