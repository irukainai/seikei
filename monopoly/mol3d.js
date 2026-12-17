/* PIGMENT MONOPOLY ― 立体構造ビューア（シュガーラボ風） */
(()=>{
let T;/* THREE */
/* ---------- 元素 ---------- */
/* [色, 球棒の半径, 空間充填の半径(イオン半径・ファンデルワールス半径), 名前, 金属] */
const EL={H:[0xf2eee8,.22,1.1,'水素'],C:[0x3d4450,.34,1.6,'炭素'],N:[0x3a5cf0,.33,1.5,'窒素'],O:[0xd8261f,.32,1.4,'酸素'],S:[0xf0c020,.42,1.8,'硫黄'],P:[0xff8c1a,.4,1.8,'リン'],
  Cl:[0x2fbf45,.42,1.75,'塩素'],Br:[0xa8321e,.46,1.9,'臭素'],I:[0x8a3fd1,.52,2.1,'ヨウ素'],
  Ag:[0xc9ced6,.5,1.15,'銀',1],Cu:[0xc8794a,.44,.73,'銅',1],Zn:[0x9aa8bb,.44,.74,'亜鉛',1],Al:[0xc6b2bc,.4,.54,'アルミニウム',1],Fe:[0xd07a48,.44,.7,'鉄',1],Co:[0x5a6fd8,.44,.72,'コバルト',1],
  Ni:[0x6fb07c,.44,.69,'ニッケル',1],Cr:[0x8fb0a0,.42,.62,'クロム',1],Mn:[0xa678c8,.44,.7,'マンガン',1],Pb:[0x6a7896,.54,1.19,'鉛',1],Hg:[0xb6c2e0,.5,1.1,'水銀',1],Ca:[0x7fd38a,.5,1.0,'カルシウム',1],
  Sr:[0x5fd0b0,.54,1.18,'ストロンチウム',1],Ba:[0x2fc4c4,.58,1.35,'バリウム',1],Cd:[0xf2c94c,.5,.95,'カドミウム',1],K:[0x9b6bff,.6,1.38,'カリウム',1],Mg:[0x8ae08a,.44,.72,'マグネシウム',1],Sn:[0x9fa6b2,.5,.8,'スズ',1]};
const isM=e=>!!(EL[e]&&EL[e][4]);
/* ---------- 小道具 ---------- */
let V;const P3=(x,y,z)=>new T.Vector3(x,y,z);
function Mdl(){const A=[],B=[];return{A,B,add(el,p,x){A.push(Object.assign({el,p:p.clone()},x||{}));return A.length-1},bond(i,j,o=1,t='c'){B.push([i,j,o,t])}}}
const perp=u=>{const r=Math.abs(u.y)<.9?P3(0,1,0):P3(1,0,0);return r.addScaledVector(u,-r.dot(u)).normalize()};
let TET,OCT,SQ,LIN;
function dirs(){TET=[P3(1,1,1),P3(-1,-1,1),P3(-1,1,-1),P3(1,-1,-1)].map(v=>v.normalize());OCT=[P3(1,0,0),P3(-1,0,0),P3(0,0,1),P3(0,0,-1),P3(0,1,0),P3(0,-1,0)];SQ=OCT.slice(0,4);LIN=[P3(1,0,0),P3(-1,0,0)]}
/* 配位子：u 方向、中心金属 mi から距離 d */
function lig(m,mi,u,k,d){const c=m.A[mi].p,p=perp(u),w=P3(0,0,0).crossVectors(u,p),at=t=>c.clone().addScaledVector(u,t),
  rot=(t,cs,sn,L)=>u.clone().multiplyScalar(cs).addScaledVector(p,Math.cos(t)*sn).addScaledVector(w,Math.sin(t)*sn).multiplyScalar(L);
  let a;
  if(k==='NH3'){a=m.add('N',at(d||2.1));for(let i=0;i<3;i++)m.bond(a,m.add('H',m.A[a].p.clone().add(rot(i*2.094+.5,.34,.94,1.01))))}
  else if(k==='H2O'){a=m.add('O',at(d||2.08));for(const s of[1,-1])m.bond(a,m.add('H',m.A[a].p.clone().add(u.clone().multiplyScalar(.57).addScaledVector(p,.82*s).multiplyScalar(.96))))}
  else if(k==='OH'){a=m.add('O',at(d||1.95));m.bond(a,m.add('H',m.A[a].p.clone().add(u.clone().multiplyScalar(.34).addScaledVector(p,.94).multiplyScalar(.96))))}
  else if(k==='CN'){a=m.add('C',at(d||1.95));m.bond(a,m.add('N',at((d||1.95)+1.16)),3)}
  else if(k==='Cl'){a=m.add('Cl',at(d||2.28))}
  else if(k==='SCN'){a=m.add('N',at(d||2.05));const c2=m.add('C',at((d||2.05)+1.17));m.bond(a,c2,2);m.bond(c2,m.add('S',at((d||2.05)+2.8)),2)}
  else if(k==='S2O3'){a=m.add('S',at(d||2.5));const s2=at((d||2.5)+2.0),sc=m.add('S',s2);m.bond(a,sc);for(let i=0;i<3;i++)m.bond(sc,m.add('O',s2.clone().add(rot(i*2.094,.33,.94,1.47))),i<2?2:1)}
  m.bond(a,mi,1,'co');return a}
function cpx(M,ligs,geo,o={}){const m=Mdl(),mi=m.add(M,P3(0,0,0),{cen:1});const D={lin:LIN,tet:TET,sq:SQ,oct:OCT}[geo];
  ligs.forEach((k,i)=>lig(m,mi,D[i].clone(),k,i>=4&&o.ax?o.ax:o.d));m.geo=geo;return m}
/* オキソ酸イオンなど（原子団） */
function tet(m,c,X,d,q,x,od){const i=m.add(X,c,x),O=od||(X==='P'?[2,1,1,1]:[2,2,1,1]);TET.forEach((v,n)=>{const j=m.add('O',c.clone().addScaledVector(v.clone().applyQuaternion(q||new T.Quaternion()),d),{gx:1});m.bond(i,j,O[n])});return i}
function tri(m,c,X,d,n,x){const i=m.add(X,c,x),p=perp(n),w=P3(0,0,0).crossVectors(n,p);for(let k=0;k<3;k++){const t=k*2.094;m.bond(i,m.add('O',c.clone().addScaledVector(p,Math.cos(t)*d).addScaledVector(w,Math.sin(t)*d),{gx:1}),k?1:2)}return i}
function nh4(m,c){const i=m.add('N',c);TET.forEach(v=>m.bond(i,m.add('H',c.clone().addScaledVector(v,1.02))));return i}
function cr2o7(m){const ax=P3(1,0,0),up=P3(0,1,0),br=P3(0,-.6,0),b=m.add('O',br,{gx:1});
  [-1,1].forEach(s=>{const c=P3(s*1.42,.35,0),n=m.add('Cr',c,{cen:1});m.bond(b,n);const dB=br.clone().sub(c).normalize(),p1=P3(0,0,0).crossVectors(dB,ax).normalize(),p2=dB.clone().cross(p1).normalize();
    for(let k=0;k<3;k++){const t=k*2.094+(s>0?0:1.047),d=dB.clone().multiplyScalar(-1/3).addScaledVector(p1,.943*Math.cos(t)).addScaledVector(p2,.943*Math.sin(t));m.bond(n,m.add('O',c.clone().addScaledVector(d,1.63),{gx:1}),k<2?2:1)}});return m}
/* ---------- 結晶 ---------- */
const FCC=[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]],TH=[];for(const x of[.25,.75])for(const y of[.25,.75])for(const z of[.25,.75])TH.push([x,y,z]);
const sh=(L,d)=>L.map(f=>[f[0]+d[0],f[1]+d[1],f[2]+d[2]]);
/* sites: {f:[a,b,c], el, g:原子団, flt:(site,i,j,k)=>bool}  cell: {a,b,c,hex} ― c 軸を縦(y)にとる */
function cryst(cell,sites,n,o={}){const m=Mdl(),a=cell.a,b=cell.b||a,c=cell.c||a,
  e1=P3(a,0,0),e2=cell.hex?P3(-a/2,0,a*.8660254):P3(0,0,b),e3=P3(0,c,0),
  pos=(x,y,z)=>e1.clone().multiplyScalar(x).addScaledVector(e2,y).addScaledVector(e3,z),cen=pos(n[0]/2,n[1]/2,n[2]/2),E=.02;
  for(const s of sites)for(let i=-1;i<=n[0];i++)for(let j=-1;j<=n[1];j++)for(let k=-1;k<=n[2];k++){const f=[s.f[0]+i,s.f[1]+j,s.f[2]+k];
    if(f[0]<-E||f[1]<-E||f[2]<-E||f[0]>n[0]+E||f[1]>n[1]+E||f[2]>n[2]+E)continue;if(s.flt&&!s.flt(f))continue;
    const p=pos(...f).sub(cen);if(s.g)GRP[s.g](m,p,s);else m.add(s.el,p,s.x)}
  /* 単位格子の枠 */
  const o0=pos(0,0,0).sub(cen),ed=[];const C=[[0,0,0],[1,0,0],[0,1,0],[0,0,1],[1,1,0],[1,0,1],[0,1,1],[1,1,1]].map(q=>pos(...q).sub(cen));
  [[0,1],[0,2],[0,3],[1,4],[1,5],[2,4],[2,6],[3,5],[3,6],[4,7],[5,7],[6,7]].forEach(([p,q])=>ed.push(C[p],C[q]));m.cell=ed;
  if(!o.noIon)ionic(m,o.cut);m.cry=1;return m}
/* 陽イオンと単原子陰イオンの間に細い棒（いちばん近い距離の 1.18 倍まで） */
function ionic(m,cut){const An=m.A.map((a,i)=>[a,i]).filter(([a])=>!a.gx&&['O','S','Cl','Br','I'].includes(a.el)),Ca=m.A.map((a,i)=>[a,i]).filter(([a])=>isM(a.el)&&!a.cov);
  if(!An.length||!Ca.length)return;let d0=1e9;for(const[c]of Ca)for(const[a]of An)d0=Math.min(d0,c.p.distanceTo(a.p));const L=cut||d0*1.18;
  for(const[c,i]of Ca)for(const[a,j]of An)if(c.p.distanceTo(a.p)<L)m.bond(i,j,1,'i')}
const QI=()=>new T.Quaternion();
const GRP={
  so4:(m,p)=>tet(m,p,'S',1.49),cro4:(m,p)=>tet(m,p,'Cr',1.66),po4:(m,p)=>tet(m,p,'P',1.54),
  co3:(m,p,s)=>tri(m,p,'C',1.29,s.n?s.n.clone():P3(1,1,1).normalize()),
  oh:(m,p,s)=>{const i=m.add('O',p);m.bond(i,m.add('H',p.clone().add(P3(0,s.up*.97,0))))},
  hg:(m,p)=>{const y=[-3.69,-1.265,1.265,3.69],el=['Cl','Hg','Hg','Cl'],ix=y.map((v,k)=>m.add(el[k],p.clone().add(P3(0,v,0)),{cov:1}));for(let k=0;k<3;k++)m.bond(ix[k],ix[k+1])}};
const rs=(A,B,a,gA,gB)=>({cell:{a},sites:[...FCC.map(f=>({f,el:A,g:gA})),...sh(FCC,[.5,0,0]).map(f=>({f,el:B,g:gB}))]});
const zb=(A,B,a)=>({cell:{a},sites:[...FCC.map(f=>({f,el:A})),...sh(FCC,[.25,.25,.25]).map(f=>({f,el:B}))]});
const flu=(A,B,a,gA)=>({cell:{a},sites:[...FCC.map(f=>({f,el:A,g:gA})),...TH.map(f=>({f,el:B}))]});
const cup=(M,a)=>({cell:{a},sites:[{f:[0,0,0],el:'O'},{f:[.5,.5,.5],el:'O'},...[[.25,.25,.25],[.75,.75,.25],[.75,.25,.75],[.25,.75,.75]].map(f=>({f,el:M}))]});
const rut=(M,a,c,u=.305)=>({cell:{a,c},sites:[{f:[0,0,0],el:M},{f:[.5,.5,.5],el:M},...[[u,u,0],[1-u,1-u,0],[.5+u,.5-u,.5],[.5-u,.5+u,.5]].map(f=>({f,el:'O'}))]});
const wz=(A,B,a,c,u=.38)=>({cell:{a,c,hex:1},sites:[{f:[1/3,2/3,0],el:A},{f:[2/3,1/3,.5],el:A},{f:[1/3,2/3,u],el:B},{f:[2/3,1/3,.5+u],el:B}],n:[2,2,1],big:[3,3,2]});
const nias=(M,X,a,c)=>({cell:{a,c,hex:1},sites:[{f:[0,0,0],el:M},{f:[0,0,.5],el:M},{f:[1/3,2/3,.25],el:X},{f:[2/3,1/3,.75],el:X}],n:[2,2,1],big:[3,3,2]});
/* ブルース石型（CdI₂ 型）の層。vac で 1/3 を空ける（ギブス石型） */
const bru=(M,a,c,o={})=>{const z=o.z||.22,flt=o.vac?f=>((Math.round(f[0])-Math.round(f[1]))%3+3)%3!==0:null;
  const S=[{f:[0,0,0],el:M,flt}];if(o.X)S.push({f:[1/3,2/3,o.z||.25],el:o.X},{f:[2/3,1/3,-(o.z||.25)],el:o.X});else S.push({f:[1/3,2/3,z],g:'oh',up:1},{f:[2/3,1/3,-z],g:'oh',up:-1});
  return{cell:{a,c,hex:1},sites:S,n:[3,3,1],big:[4,4,2]}};
const calc=(M,a)=>rs(M,'C',a,null,'co3');
/* コランダム型：O の六方最密充填のすき間（八面体）の 2/3 に陽イオン */
function corundum(M,big){const m=Mdl(),a0=2.9,h=2.29,N=big?4:3,L=big?4:3,lay=[[0,0],[1/3,2/3]];
  const xy=(i,j,s)=>P3((i+s[0])*a0-(j+s[1])*a0/2,0,(j+s[1])*a0*.866);const off=xy(N/2,N/2,[0,0]);
  for(let k=0;k<=L;k++)for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const p=xy(i,j,lay[k%2]).sub(off);p.y=(k-L/2)*h;m.add('O',p)}
  for(let k=0;k<L;k++)for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){if(((i+2*j+k)%3+3)%3===0)continue;const p=xy(i,j,[2/3,1/3]).sub(off);p.y=(k+.5-L/2)*h;m.add(M,p)}
  ionic(m);m.cry=1;return m}
/* スピネル型：O²⁻ の立方最密充填の 1/8 の四面体すき間と 1/2 の八面体すき間に陽イオン（a=8.4Å） */
const SPO=[];for(let i=0;i<8;i++)for(let j=0;j<8;j++)for(let k=0;k<8;k++){const d=[i,j,k].map(v=>v/2-1.5);if(d.every(x=>Math.abs(x-Math.round(x))<1e-6)&&((d.reduce((s,x)=>s+Math.round(x),0))%2+2)%2===0)SPO.push([i/8,j/8,k/8])}
const spinel=big=>cryst({a:8.4},[...SPO.map(f=>({f,el:'O'})),...FCC.flatMap(f=>[[0,0,0],[.25,.25,.25]].map(d=>({f:[(f[0]+d[0])%1,(f[1]+d[1])%1,(f[2]+d[2])%1],el:'Fe'}))),
  ...FCC.flatMap(f=>[[.625,.625,.625],[.625,.875,.875],[.875,.625,.875],[.875,.875,.625]].map(d=>({f:[(f[0]+d[0])%1,(f[1]+d[1])%1,(f[2]+d[2])%1],el:'Fe'})))],[1,1,1]);
/* プルシアンブルー：Fe²⁺–C≡N–Fe³⁺ の立方格子、すき間に K⁺ */
function prussian(big){const m=Mdl(),a=10.2,n=big?2:1,h=a/2,c=n*h,id={};
  for(let i=0;i<=2*n;i++)for(let j=0;j<=2*n;j++)for(let k=0;k<=2*n;k++){id[i+','+j+','+k]=m.add('Fe',P3(i*h/1-c,j*h-c,k*h-c),{cen:(i+j+k)%2?0:1})}
  for(let i=0;i<=2*n;i++)for(let j=0;j<=2*n;j++)for(let k=0;k<=2*n;k++){const ii=[i,j,k];if((i+j+k)%2)continue;
    for(let ax=0;ax<3;ax++)for(const s of[1,-1]){const q=ii.slice();q[ax]+=s;if(q.some(v=>v<0||v>2*n))continue;const A=m.A[id[ii]],B=m.A[id[q]],u=B.p.clone().sub(A.p).normalize();
      const C=m.add('C',A.p.clone().addScaledVector(u,1.92)),N=m.add('N',A.p.clone().addScaledVector(u,3.07));m.bond(C,N,3);m.bond(C,id[ii],1,'co');m.bond(N,id[q.join(',')],1,'co')}}
  for(let i=0;i<2*n;i++)for(let j=0;j<2*n;j++)for(let k=0;k<2*n;k++)if((i+j+k)%2===0)m.add('K',P3((i+.5)*h-c,(j+.5)*h-c,(k+.5)*h-c));
  m.cry=1;const C=[[0,0,0],[1,0,0],[0,1,0],[0,0,1],[1,1,0],[1,0,1],[0,1,1],[1,1,1]].map(q=>P3(q[0]*a-c,q[1]*a-c,q[2]*a-c)),ed=[];
  [[0,1],[0,2],[0,3],[1,4],[1,5],[2,4],[2,6],[3,5],[3,6],[4,7],[5,7],[6,7]].forEach(([p,q])=>ed.push(C[p],C[q]));m.cell=ed;return m}
/* 結晶の定義を組み立てる */
const X=(d,o={})=>big=>cryst(d.cell,d.sites,big?(d.big||[2,2,2]):(d.n||[1,1,1]),o);
/* ---------- 分子・イオン ---------- */
function mol(fn){return()=>{const m=Mdl();fn(m);return m}}
const aqua=(M,ax)=>()=>cpx(M,Array(6).fill('H2O'),'oct',{ax});
/* ---------- 物質ごとのデータ ---------- */
/* [組み立て, 種類, 説明, イオン表示] */
const ION=(o)=>o;
const DB={
'[Ag(NH₃)₂]⁺':[()=>cpx('Ag',['NH3','NH3'],'lin'),'錯イオン','直線形：Ag⁺ に NH₃ 2個が配位。配位数 2。',{Ag:'Ag⁺'}],
'[Zn(NH₃)₄]²⁺':[()=>cpx('Zn',['NH3','NH3','NH3','NH3'],'tet'),'錯イオン','正四面体形：Zn²⁺ に NH₃ 4個。配位数 4。',{Zn:'Zn²⁺'}],
'[Al(OH)₄]⁻':[()=>cpx('Al',['OH','OH','OH','OH'],'tet'),'錯イオン','正四面体形：Al³⁺ に OH⁻ 4個。',{Al:'Al³⁺'}],
'[Zn(OH)₄]²⁻':[()=>cpx('Zn',['OH','OH','OH','OH'],'tet'),'錯イオン','正四面体形：Zn²⁺ に OH⁻ 4個。',{Zn:'Zn²⁺'}],
'[Cr(OH)₄]⁻':[()=>cpx('Cr',['OH','OH','OH','OH','H2O','H2O'],'oct'),'錯イオン','式では OH⁻ 4個だが、実際は上下に H₂O 2個も配位した正八面体形 [Cr(OH)₄(H₂O)₂]⁻。',{Cr:'Cr³⁺'}],
'[Fe(CN)₆]⁴⁻':[()=>cpx('Fe',Array(6).fill('CN'),'oct'),'錯イオン','正八面体形：Fe²⁺ に CN⁻ 6個が C 側で配位。',{Fe:'Fe²⁺'}],
'[Fe(CN)₆]³⁻':[()=>cpx('Fe',Array(6).fill('CN'),'oct'),'錯イオン','正八面体形：Fe³⁺ に CN⁻ 6個が C 側で配位。',{Fe:'Fe³⁺'}],
'[Cu(NH₃)₄]²⁺':[()=>cpx('Cu',['NH3','NH3','NH3','NH3'],'sq',{d:2.03}),'錯イオン','正方形：Cu²⁺ に NH₃ 4個。同じ配位数 4 でも Zn²⁺（正四面体）とは形が違う。',{Cu:'Cu²⁺'}],
'[Ni(NH₃)₆]²⁺':[()=>cpx('Ni',Array(6).fill('NH3'),'oct'),'錯イオン','正八面体形：Ni²⁺ に NH₃ 6個。',{Ni:'Ni²⁺'}],
'[Fe(SCN)]²⁺':[()=>cpx('Fe',['SCN','H2O','H2O','H2O','H2O','H2O'],'oct'),'錯イオン','チオシアン酸イオン SCN⁻ が N 側で Fe³⁺ に配位（残りは H₂O）。血赤色で Fe³⁺ の検出に使う。',{Fe:'Fe³⁺'}],
'[Co(H₂O)₆]²⁺':[aqua('Co'),'錯イオン','正八面体形：Co²⁺ に H₂O 6個。桃色。',{Co:'Co²⁺'}],
'[CoCl₄]²⁻':[()=>cpx('Co',['Cl','Cl','Cl','Cl'],'tet'),'錯イオン','正四面体形：Co²⁺ に Cl⁻ 4個。青色。',{Co:'Co²⁺',Cl:'Cl⁻'}],
'[CuCl₄]²⁻':[()=>cpx('Cu',['Cl','Cl','Cl','Cl'],'tet',{d:2.25}),'錯イオン','四面体形（実際は少しつぶれた四面体）：Cu²⁺ に Cl⁻ 4個。',{Cu:'Cu²⁺',Cl:'Cl⁻'}],
'[Co(NH₃)₆]³⁺':[()=>cpx('Co',Array(6).fill('NH3'),'oct',{d:1.97}),'錯イオン','正八面体形：Co³⁺ に NH₃ 6個。',{Co:'Co³⁺'}],
'[Ag(CN)₂]⁻':[()=>cpx('Ag',['CN','CN'],'lin',{d:2.05}),'錯イオン','直線形：Ag⁺ に CN⁻ 2個が C 側で配位。',{Ag:'Ag⁺'}],
'[Ag(S₂O₃)₂]³⁻':[()=>cpx('Ag',['S2O3','S2O3'],'lin'),'錯イオン','直線形：Ag⁺ にチオ硫酸イオン 2個が S 側で配位。',{Ag:'Ag⁺'}],
'KFe[Fe(CN)₆]':[big=>prussian(big),'結晶','プルシアンブルー（ベルリン青）：Fe²⁺ と Fe³⁺ が –C≡N– でつながった立方体の骨組み。すき間に K⁺。',{Fe:'Fe²⁺(C側)・Fe³⁺(N側)',K:'K⁺'}],
'Fe²⁺':[aqua('Fe'),'水和イオン','水溶液中では H₂O 6個が配位した [Fe(H₂O)₆]²⁺（正八面体形）として存在。淡緑色。',{Fe:'Fe²⁺'}],
'Fe³⁺':[aqua('Fe'),'水和イオン','水溶液中では [Fe(H₂O)₆]³⁺（正八面体形）。黄褐色は一部が OH⁻ に変わったイオンの色。',{Fe:'Fe³⁺'}],
'Cr³⁺':[aqua('Cr'),'水和イオン','水溶液中では [Cr(H₂O)₆]³⁺（正八面体形）。',{Cr:'Cr³⁺'}],
'Ni²⁺':[aqua('Ni'),'水和イオン','水溶液中では [Ni(H₂O)₆]²⁺（正八面体形）。緑色。',{Ni:'Ni²⁺'}],
'Cu²⁺':[aqua('Cu',2.38),'水和イオン','水溶液中では [Cu(H₂O)₆]²⁺。上下の2本が長いゆがんだ八面体。青色。',{Cu:'Cu²⁺'}],
'Mn²⁺':[aqua('Mn'),'水和イオン','水溶液中では [Mn(H₂O)₆]²⁺（正八面体形）。ごく淡い桃色。',{Mn:'Mn²⁺'}],
'CrO₄²⁻':[mol(m=>tet(m,P3(0,0,0),'Cr',1.66,null,{cen:1})),'オキソ酸イオン','正四面体形：Cr（酸化数 +6）を O 4個が囲む。',{Cr:'Cr(+6)'}],
'Cr₂O₇²⁻':[()=>cr2o7(Mdl()),'オキソ酸イオン','CrO₄ 四面体 2個が O を 1個共有してつながった形。',{Cr:'Cr(+6)'}],
'MnO₄⁻':[mol(m=>tet(m,P3(0,0,0),'Mn',1.63,null,{cen:1},[2,2,2,1])),'オキソ酸イオン','正四面体形：Mn（酸化数 +7）を O 4個が囲む。赤紫色。',{Mn:'Mn(+7)'}],
'MnO₄²⁻':[mol(m=>tet(m,P3(0,0,0),'Mn',1.66,null,{cen:1})),'オキソ酸イオン','正四面体形：Mn（酸化数 +6）。MnO₄⁻ より O–Mn が少し長い。緑色。',{Mn:'Mn(+6)'}],
/* ハロゲン化物 */
'AgCl':[X(rs('Ag','Cl',5.55)),'結晶','岩塩型（NaCl 型）：Ag⁺ と Cl⁻ がそれぞれ 6個に囲まれる。',{Ag:'Ag⁺',Cl:'Cl⁻'}],
'AgBr':[X(rs('Ag','Br',5.77)),'結晶','岩塩型（NaCl 型）。',{Ag:'Ag⁺',Br:'Br⁻'}],
'AgI':[X(zb('Ag','I',6.5)),'結晶','閃亜鉛鉱型（γ-AgI）：Ag⁺ を I⁻ 4個が正四面体で囲む。',{Ag:'Ag⁺',I:'I⁻'}],
'PbCl₂':[X(flu('Pb','Cl',5.9)),'結晶','Pb²⁺ : Cl⁻ = 1 : 2 の並び（実際は直方晶。ここではホタル石型で模式的に）。',{Pb:'Pb²⁺',Cl:'Cl⁻'},1],
'PbBr₂':[X(flu('Pb','Br',6.1)),'結晶','Pb²⁺ : Br⁻ = 1 : 2 の並び（模式的にホタル石型で）。',{Pb:'Pb²⁺',Br:'Br⁻'},1],
'Hg₂Cl₂':[X({cell:{a:4.48,c:10.9},sites:[{f:[0,0,0],g:'hg'},{f:[.5,.5,.5],g:'hg'}],n:[2,2,1],big:[3,3,1]},{noIon:1}),'結晶','直線形の Cl–Hg–Hg–Cl 分子が並んだ結晶。水銀(I) は Hg–Hg 結合をもつ Hg₂²⁺。',{Hg:'Hg₂²⁺',Cl:'Cl⁻'}],
/* 硫酸塩・クロム酸塩・炭酸塩・リン酸塩 */
'CaSO₄':[X(rs('Ca','S',6.9,null,'so4')),'結晶','Ca²⁺ と正四面体の SO₄²⁻ が 1 : 1（並びは模式的に岩塩型で）。',{Ca:'Ca²⁺',S:'SO₄²⁻ の S'},1],
'SrSO₄':[X(rs('Sr','S',7.1,null,'so4')),'結晶','Sr²⁺ と SO₄²⁻ が 1 : 1（並びは模式的）。',{Sr:'Sr²⁺',S:'SO₄²⁻ の S'},1],
'BaSO₄':[X(rs('Ba','S',7.2,null,'so4')),'結晶','Ba²⁺ と SO₄²⁻ が 1 : 1（並びは模式的）。',{Ba:'Ba²⁺',S:'SO₄²⁻ の S'},1],
'PbSO₄':[X(rs('Pb','S',7.0,null,'so4')),'結晶','Pb²⁺ と SO₄²⁻ が 1 : 1（並びは模式的）。',{Pb:'Pb²⁺',S:'SO₄²⁻ の S'},1],
'BaCrO₄':[X(rs('Ba','Cr',7.4,null,'cro4')),'結晶','Ba²⁺ と正四面体の CrO₄²⁻ が 1 : 1（並びは模式的）。',{Ba:'Ba²⁺',Cr:'CrO₄²⁻ の Cr'},1],
'PbCrO₄':[X(rs('Pb','Cr',7.3,null,'cro4')),'結晶','Pb²⁺ と CrO₄²⁻ が 1 : 1（並びは模式的）。',{Pb:'Pb²⁺',Cr:'CrO₄²⁻ の Cr'},1],
'SrCrO₄':[X(rs('Sr','Cr',7.3,null,'cro4')),'結晶','Sr²⁺ と CrO₄²⁻ が 1 : 1（並びは模式的）。',{Sr:'Sr²⁺',Cr:'CrO₄²⁻ の Cr'},1],
'Ag₂CrO₄':[X(flu('Cr','Ag',8.6,'cro4')),'結晶','Ag⁺ : CrO₄²⁻ = 2 : 1（並びは模式的）。',{Ag:'Ag⁺',Cr:'CrO₄²⁻ の Cr'},1],
'CaCO₃':[X(calc('Ca',6.4)),'結晶','平面三角形の CO₃²⁻ と Ca²⁺（方解石は岩塩型をななめにひずませた並び）。',{Ca:'Ca²⁺',C:'CO₃²⁻ の C'}],
'BaCO₃':[X(calc('Ba',6.9)),'結晶','Ba²⁺ と平面三角形の CO₃²⁻ が 1 : 1（並びは模式的）。',{Ba:'Ba²⁺',C:'CO₃²⁻ の C'},1],
'Ag₂CO₃':[X(flu('C','Ag',7.6,'co3')),'結晶','Ag⁺ : CO₃²⁻ = 2 : 1（並びは模式的）。',{Ag:'Ag⁺',C:'CO₃²⁻ の C'},1],
'Ag₃PO₄':[X({cell:{a:6.0},sites:[{f:[0,0,0],g:'po4'},{f:[.5,.5,.5],g:'po4'},...[[.25,0,.5],[.75,0,.5],[.5,.25,0],[.5,.75,0],[0,.5,.25],[0,.5,.75]].map(f=>({f,el:'Ag'}))]}),'結晶','立方晶：正四面体の PO₄³⁻ のまわりに Ag⁺。Ag⁺ : PO₄³⁻ = 3 : 1。',{Ag:'Ag⁺',P:'PO₄³⁻ の P'}],
/* 酸化物 */
'ZnO':[X(wz('Zn','O',3.25,5.21)),'結晶','ウルツ鉱型：Zn²⁺ を O²⁻ 4個が正四面体で囲む（六方晶）。',{Zn:'Zn²⁺',O:'O²⁻'}],
'CuO':[X(rs('Cu','O',4.25)),'結晶','Cu²⁺ と O²⁻ が 1 : 1（実際は Cu²⁺ が平面4配位の単斜晶。並びは模式的）。',{Cu:'Cu²⁺',O:'O²⁻'},1],
'FeO':[X(rs('Fe','O',4.33)),'結晶','岩塩型。',{Fe:'Fe²⁺',O:'O²⁻'}],
'Cu₂O':[X(cup('Cu',4.27)),'結晶','赤銅鉱型：O²⁻ と O²⁻ の間を Cu⁺ が直線でつなぐ。',{Cu:'Cu⁺',O:'O²⁻'}],
'Ag₂O':[X(cup('Ag',4.72)),'結晶','赤銅鉱型（Cu₂O と同じ形）。',{Ag:'Ag⁺',O:'O²⁻'}],
'MnO₂':[X(rut('Mn',4.40,2.87),{}),'結晶','ルチル型：Mn⁴⁺ を O²⁻ 6個が八面体で囲む（正方晶）。',{Mn:'Mn⁴⁺',O:'O²⁻'}],
'PbO₂':[X(rut('Pb',4.96,3.39)),'結晶','ルチル型：Pb⁴⁺ を O²⁻ 6個が八面体で囲む。',{Pb:'Pb⁴⁺',O:'O²⁻'}],
'PbO':[X({cell:{a:3.97,c:5.02},sites:[{f:[0,0,0],el:'O'},{f:[.5,.5,0],el:'O'},{f:[0,.5,.2385],el:'Pb'},{f:[.5,0,-.2385],el:'Pb'}],n:[2,2,1],big:[3,3,2]}),'結晶','層状（正方晶）：O²⁻ の層の上下に Pb²⁺ がピラミッドの頂点のように出る。',{Pb:'Pb²⁺',O:'O²⁻'}],
'Pb₃O₄':[X({cell:{a:4.96,c:3.39},sites:[...rut('Pb',4.96,3.39).sites,{f:[0,.5,0],el:'Pb'},{f:[.5,0,.5],el:'Pb'}]}),'結晶','Pb⁴⁺ の八面体の鎖を Pb²⁺ がつなぐ（Pb²⁺ : Pb⁴⁺ = 2 : 1、並びは模式的）。',{Pb:'Pb²⁺・Pb⁴⁺',O:'O²⁻'},1],
'Fe₂O₃':[big=>corundum('Fe',big),'結晶','コランダム型：O²⁻ の六方最密充填の八面体のすき間の 2/3 に Fe³⁺。',{Fe:'Fe³⁺',O:'O²⁻'}],
'Cr₂O₃':[big=>corundum('Cr',big),'結晶','コランダム型：O²⁻ の六方最密充填の八面体のすき間の 2/3 に Cr³⁺。',{Cr:'Cr³⁺',O:'O²⁻'}],
'Fe₃O₄':[big=>spinel(big),'結晶','スピネル型（逆スピネル）：O²⁻ の立方最密充填のすき間のうち、四面体すき間に Fe³⁺、八面体すき間に Fe²⁺ と Fe³⁺ が入る。Fe²⁺ : Fe³⁺ = 1 : 2。',{Fe:'Fe²⁺・Fe³⁺',O:'O²⁻'}],
/* 水酸化物 */
'Mg(OH)₂':[X(bru('Mg',3.14,4.77)),'結晶','ブルース石型（層状）：Mg²⁺ を OH⁻ がはさんだ層が重なる。',{Mg:'Mg²⁺',O:'OH⁻ の O'}],
'Fe(OH)₂':[X(bru('Fe',3.26,4.60)),'結晶','ブルース石型（層状）。',{Fe:'Fe²⁺',O:'OH⁻ の O'}],
'Ni(OH)₂':[X(bru('Ni',3.13,4.61)),'結晶','ブルース石型（層状）。',{Ni:'Ni²⁺',O:'OH⁻ の O'}],
'Zn(OH)₂':[X(bru('Zn',3.2,4.7)),'結晶','Zn²⁺ と OH⁻ が 1 : 2（層状で模式的に）。',{Zn:'Zn²⁺',O:'OH⁻ の O'},1],
'Cu(OH)₂':[X(bru('Cu',3.2,4.7)),'結晶','Cu²⁺ と OH⁻ が 1 : 2（層状で模式的に）。',{Cu:'Cu²⁺',O:'OH⁻ の O'},1],
'Pb(OH)₂':[X(bru('Pb',3.6,5.0)),'結晶','Pb²⁺ と OH⁻ が 1 : 2（層状で模式的に）。',{Pb:'Pb²⁺',O:'OH⁻ の O'},1],
'Sn(OH)₂':[X(bru('Sn',3.5,5.0)),'結晶','Sn²⁺ と OH⁻ が 1 : 2（層状で模式的に）。',{Sn:'Sn²⁺',O:'OH⁻ の O'},1],
'Al(OH)₃':[X(bru('Al',2.94,4.9,{vac:1})),'結晶','ギブス石型（層状）：ブルース石型の層の陽イオンの 1/3 が空いている。',{Al:'Al³⁺',O:'OH⁻ の O'}],
'Cr(OH)₃':[X(bru('Cr',3.0,4.9,{vac:1})),'結晶','Cr³⁺ と OH⁻ が 1 : 3（実際は水を含む無定形。層状で模式的に）。',{Cr:'Cr³⁺',O:'OH⁻ の O'},1],
'Fe(OH)₃':[X(bru('Fe',3.0,4.9,{vac:1})),'結晶','Fe³⁺ と OH⁻ が 1 : 3（実際は FeO(OH) などの無定形。層状で模式的に）。',{Fe:'Fe³⁺',O:'OH⁻ の O'},1],
/* 硫化物 */
'ZnS':[X(zb('Zn','S',5.41)),'結晶','閃亜鉛鉱型：Zn²⁺ を S²⁻ 4個が正四面体で囲む。',{Zn:'Zn²⁺',S:'S²⁻'}],
'CdS':[X(wz('Cd','S',4.14,6.71,.377)),'結晶','ウルツ鉱型（六方晶）。',{Cd:'Cd²⁺',S:'S²⁻'}],
'PbS':[X(rs('Pb','S',5.94)),'結晶','岩塩型（方鉛鉱）。',{Pb:'Pb²⁺',S:'S²⁻'}],
'MnS':[X(rs('Mn','S',5.22)),'結晶','岩塩型。',{Mn:'Mn²⁺',S:'S²⁻'}],
'CuS':[X(nias('Cu','S',3.79,5.5)),'結晶','Cu と S が 1 : 1（実際の銅藍はもっと複雑。六方晶で模式的に）。',{Cu:'Cu',S:'S'},1],
'Ag₂S':[X(flu('S','Ag',6.27)),'結晶','逆ホタル石型：S²⁻ のすき間に Ag⁺（模式的）。',{Ag:'Ag⁺',S:'S²⁻'},1],
'FeS':[X(nias('Fe','S',3.45,5.88)),'結晶','ヒ化ニッケル型（六方晶）：Fe²⁺ を S²⁻ 6個が八面体で囲む。',{Fe:'Fe²⁺',S:'S²⁻'}],
'CoS':[X(nias('Co','S',3.37,5.16)),'結晶','ヒ化ニッケル型（六方晶）。',{Co:'Co²⁺',S:'S²⁻'}],
'NiS':[X(nias('Ni','S',3.44,5.35)),'結晶','ヒ化ニッケル型（六方晶）。',{Ni:'Ni²⁺',S:'S²⁻'}],
'SnS₂':[X(bru('Sn',3.65,5.9,{X:'S',z:.25})),'結晶','ヨウ化カドミウム型（層状）：Sn⁴⁺ を S²⁻ の層がはさむ。',{Sn:'Sn⁴⁺',S:'S²⁻'}],
'SnS':[X(rs('Sn','S',5.8)),'結晶','Sn²⁺ と S²⁻ が 1 : 1（実際はゆがんだ岩塩型）。',{Sn:'Sn²⁺',S:'S²⁻'},1],
/* 試薬 */
'HCl':[mol(m=>m.bond(m.add('H',P3(-.64,0,0)),m.add('Cl',P3(.64,0,0)))),'分子','H–Cl の極性分子。水に溶けて H⁺ と Cl⁻ に電離する（強酸）。'],
'H₂S':[mol(m=>{const s=m.add('S',P3(0,.3,0));for(const k of[1,-1])m.bond(s,m.add('H',P3(k*.96,-.63,0)))}),'分子','折れ線形（H–S–H 約 92°）。水に少し溶けて弱酸性。'],
'NH₃水':[mol(m=>{const n=m.add('N',P3(0,.12,0));for(let k=0;k<3;k++){const t=k*2.094;m.bond(n,m.add('H',P3(.94*Math.cos(t),-.26,.94*Math.sin(t))))}}),'分子','三角錐形の NH₃。N の非共有電子対で H⁺ や金属イオンと結びつく（配位結合）。'],
'(NH₄)₂CO₃':[mol(m=>{tri(m,P3(0,0,0),'C',1.29,P3(0,0,1));nh4(m,P3(-3.6,-.4,0));nh4(m,P3(3.6,-.4,0))}),'イオン','正四面体形の NH₄⁺ 2個と、平面三角形の CO₃²⁻ 1個。']};
/* ---------- 電子雲（シュガーラボのリアル電子雲：量子モンテカルロ） ---------- */
const VAL={H:1,C:4,N:3,O:2,S:2,P:3,Cl:1,Br:1,I:1},VE={H:1,C:4,N:5,O:6,S:6,P:5,Cl:7,Br:7,I:7},
  ENEG={H:2.2,C:2.55,N:3.04,O:3.44,S:2.58,P:2.19,Cl:3.16,Br:2.96,I:2.66,Ag:1.93,Cu:1.9,Zn:1.65,Al:1.61,Fe:1.83,Co:1.88,Ni:1.91,Cr:1.66,Mn:1.55,Pb:2.33,Hg:2,Ca:1,Sr:.95,Ba:.89,Cd:1.69,K:.82,Mg:1.31,Sn:1.96};
const QZ={H:1,C:6,N:7,O:8,Mg:12,Al:13,P:15,S:16,Cl:17,K:19,Ca:20,Cr:24,Mn:25,Fe:26,Co:27,Ni:28,Cu:29,Zn:30,Br:35,Sr:38,Ag:47,Cd:48,Sn:50,I:53,Ba:56,Hg:80,Pb:82},A0=.529;
function lgam(x){const g=7,c=[.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
  if(x<.5)return Math.log(Math.PI/Math.sin(Math.PI*x))-lgam(1-x);x-=1;let a=c[0];const t=x+g+.5;for(let i=1;i<9;i++)a+=c[i]/(x+i);return .5*Math.log(2*Math.PI)+(x+.5)*Math.log(t)-t+Math.log(a)}
/* スレーター則：殻ごとの有効主量子数と軌道指数 */
const QSUB=[[1,0,2],[2,0,2],[2,1,6],[3,0,2],[3,1,6],[4,0,2],[3,2,10],[4,1,6],[5,0,2],[4,2,10],[5,1,6],[6,0,2],[4,3,14],[5,2,10],[6,1,6]];
const QGRP=['1s','2sp','3sp','3d','4sp','4d','4f','5sp','5d','6sp'],NST=[0,1,2,3,3.7,4,4.2];
function qShells(Z,q){const cnt={};let e=Z;for(const[n,l,c]of QSUB){if(e<=0)break;const k=n===1?'1s':l<2?n+'sp':n+'spdf'[l],m=Math.min(c,e);cnt[k]=(cnt[k]||0)+m;e-=m}
  if([24,29,47].includes(Z)){const ns=Z===47?'5sp':'4sp',nd=Z===47?'4d':'3d';cnt[ns]--;cnt[nd]++}
  for(let r=q;r>0;r--){let best=null;for(const k of QGRP)if(cnt[k]&&(!best||+k[0]>+best[0]||(+k[0]===+best[0]&&!k.endsWith('sp'))))best=k;if(!best)break;cnt[best]--;if(!cnt[best])delete cnt[best]}
  const ks=QGRP.filter(k=>cnt[k]),out=[];
  ks.forEach((k,gi)=>{const n=+k[0],sp=k.endsWith('sp')||k==='1s';let S=0;
    if(sp)ks.forEach((k2,gj)=>{const c2=cnt[k2],n2=+k2[0];if(gj===gi)S+=(c2-1)*(k==='1s'?.3:.35);else if(n2===n&&gj>gi)S+=0;else if(n2===n-1)S+=c2*.85;else if(n2<n-1)S+=c2;else if(n2===n)S+=c2*.35});
    else ks.forEach((k2,gj)=>{const c2=cnt[k2];if(gj===gi)S+=(c2-1)*.35;else if(gj<gi)S+=c2});
    const ns=NST[n],z=Math.max(.6,(Z-S)/ns);out.push({k,n:ns,z,c:cnt[k],N:Math.exp((ns+.5)*Math.log(2*z)-.5*lgam(2*ns+1))})});
  return out}
const QSH={};function shellsOf(el,q){const key=el+(q||0);if(!QSH[key]){let s=qShells(QZ[el]||6,Math.max(0,q||0));if(el==='H')s=[{k:'1s',n:1,z:1.24,c:1,N:Math.exp(1.5*Math.log(2*1.24)-.5*lgam(3))}];QSH[key]=s}return QSH[key]}
/* 波動関数の振幅 */
const rad=(g,r)=>{const rb=r/A0;return g.N*Math.pow(rb,g.n-1)*Math.exp(-g.z*rb)};
function hyb(a,g,x,y,z,ux,uy,uz,sp){const dx=x-a.p.x,dy=y-a.p.y,dz=z-a.p.z,r=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9,Rr=rad(g,r);if(g.n<1.5||sp)return Rr;return Rr*(.5+.866*(dx*ux+dy*uy+dz*uz)/r)}
function psi(o,x,y,z){const a=o.A;
  if(o.t==='S'){const dx=x-a.p.x,dy=y-a.p.y,dz=z-a.p.z;return rad(o.g,Math.sqrt(dx*dx+dy*dy+dz*dz))}
  if(o.t==='H')return hyb(a,o.g,x,y,z,o.u.x,o.u.y,o.u.z);
  const c=o.C;
  if(o.t==='B'){const ux=c.p.x-a.p.x,uy=c.p.y-a.p.y,uz=c.p.z-a.p.z,L=Math.sqrt(ux*ux+uy*uy+uz*uz)+1e-9;
    return hyb(a,o.ga,x,y,z,ux/L,uy/L,uz/L,a.metal)+o.w*hyb(c,o.gc,x,y,z,-ux/L,-uy/L,-uz/L,c.metal)}
  const pa=(g,b)=>{const dx=x-b.p.x,dy=y-b.p.y,dz=z-b.p.z,r=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9;return rad(g,r)*(dx*o.u.x+dy*o.u.y+dz*o.u.z)/r};
  return pa(o.ga,a)+pa(o.gc,c)}
/* メトロポリス法：各電子が確率密度 |ψ|² に従って飛び回る */
function qStep1(o){const a=o.A.p;if(o.ld===null){const v=psi(o,a.x+o.off.x,a.y+o.off.y,a.z+o.off.z);o.ld=v*v}
  const h=o.st,nx=o.off.x+(Math.random()+Math.random()+Math.random()-1.5)*h,ny=o.off.y+(Math.random()+Math.random()+Math.random()-1.5)*h,nz=o.off.z+(Math.random()+Math.random()+Math.random()-1.5)*h;
  const v=psi(o,a.x+nx,a.y+ny,a.z+nz),d=v*v;if(d>=o.ld||Math.random()*o.ld<d){o.off.set(nx,ny,nz);o.ld=d}}
const pOf=(v,r)=>{const p=r.clone().addScaledVector(v,-r.dot(v));if(p.lengthSq()<1e-4)p.set(v.y+.3,-v.x,v.z+.1).addScaledVector(v,-v.dot(p));return p.normalize()};
/* 分子のつながり（電荷・非共有電子対の向き） */
function graph(m,ion){const A=m.A.map(a=>({a,p:a.p,el:a.el,metal:isM(a.el),nb:[],nco:0,bs:0,dbl:0,tri:0,q:0})),B=[];
  for(const[i,j,o,t]of m.B){if(t==='i')continue;const a=A[i],b=A[j];a.nb.push({x:b,o,co:t==='co'});b.nb.push({x:a,o,co:t==='co'});B.push({a,b,o,co:t==='co'});
    if(t==='co'){a.nco++;continue}a.bs+=o;b.bs+=o;if(o===2)a.dbl=b.dbl=1;if(o===3)a.tri=b.tri=1}
  const SUP='⁰¹²³⁴⁵⁶⁷⁸⁹';
  for(const a of A){if(a.metal){const s=(ion||{})[a.el]||'';let mm=s.match(/\(\+(\d)\)/);if(mm)a.q=+mm[1];else if((mm=s.match(/([¹²³⁴⁵⁶⁷]?)⁺/)))a.q=mm[1]?SUP.indexOf(mm[1]):1;else a.q=2;continue}
    const V0=VAL[a.el]||0;a.q=a.bs-V0;if((a.el==='S'||a.el==='P')&&a.bs>V0)a.q=0;if(a.el==='C'&&a.q>0)a.q=0;
    a.lp=VE[a.el]&&a.el!=='H'&&!(a.el==='C'&&a.q>=0)?Math.max(0,Math.floor((VE[a.el]-a.bs-a.q)/2))-a.nco:0;if(a.lp<0)a.lp=0}
  return[A,B]}
function lpDirs(a){const UPv=P3(0,1,0),v=a.nb.map(n=>n.x.p.clone().sub(a.p).normalize()),n=v.length,ds=[],nd=a.tri?2:a.dbl?3:4;
  if(nd===2)ds.push(v[0].clone().negate());
  else if(nd===3&&n===1){const C=a.nb[0].x,w=C.nb.find(z=>z.x!==a),p=pOf(v[0],w?w.x.p.clone().sub(C.p):UPv);ds.push(v[0].clone().multiplyScalar(-.5).addScaledVector(p,.866),v[0].clone().multiplyScalar(-.5).addScaledVector(p,-.866))}
  else if(n===1){const p=pOf(v[0],UPv),w=P3(0,0,0).crossVectors(v[0],p);for(let g=0;g<3;g++){const th=g*2.094;ds.push(v[0].clone().multiplyScalar(-1/3).addScaledVector(p,Math.cos(th)*.943).addScaledVector(w,Math.sin(th)*.943))}}
  else if(n===2){const bb=v[0].clone().add(v[1]).negate(),mm=P3(0,0,0).crossVectors(v[0],v[1]);if(bb.lengthSq()<1e-3)bb.copy(pOf(v[0],UPv));bb.normalize();mm.normalize();if(nd===3)ds.push(bb);else ds.push(bb.clone().multiplyScalar(.577).addScaledVector(mm,.816),bb.clone().multiplyScalar(.577).addScaledVector(mm,-.816))}
  else{const s=v.reduce((s,x)=>s.add(x),P3(0,0,0)).negate();if(s.lengthSq()<.09)s.crossVectors(v[0],v[1]);ds.push(s.normalize())}
  return ds}
/* 電子を1個ずつ「軌道」に割り当てる（内殻・非共有電子対・σ結合・π結合） */
function orbitals(m,ion,skipCore){const[A,B]=graph(m,ion),orb=[];
  const sh=a=>shellsOf(a.el,a.metal?a.q:a.q),val=a=>{const s=sh(a);return s[s.length-1]};
  for(const a of A){const s=sh(a);
    if(a.metal||!VE[a.el]){s.forEach((g,gi)=>{if(skipCore&&gi<s.length-2)return;for(let i=0;i<g.c;i++)orb.push({t:'S',A:a,g})});continue}
    if(!skipCore)s.slice(0,-1).forEach(g=>{for(let i=0;i<g.c;i++)orb.push({t:'S',A:a,g})});
    if(!a.nb.length&&a.el!=='H'){/* 結晶中の陰イオン：閉殻の8電子 */for(let i=0;i<8;i++)orb.push({t:'S',A:a,g:val(a)});continue}
    const ds=a.lp?lpDirs(a).slice(0,a.lp):[];ds.forEach(u=>{for(let e=0;e<2;e++)orb.push({t:'H',A:a,g:val(a),u})});
    const rem=VE[a.el]-a.q-a.bs-2*ds.length-2*a.nco;for(let i=0;i<rem;i++)orb.push({t:'S',A:a,g:val(a)})}
  for(const b of B){const a=b.a,c=b.b,pol=b.co?.25:Math.exp(.9*((ENEG[c.el]||1.9)-(ENEG[a.el]||1.9)));
    for(let e=0;e<2;e++)orb.push({t:'B',A:a,C:c,ga:val(a),gc:val(c),w:pol});
    if(!b.co&&b.o>1){const d=c.p.clone().sub(a.p).normalize(),nb=a.nb.find(n=>n.x!==c&&!n.co)||c.nb.find(n=>n.x!==a&&!n.co),p=pOf(d,nb?nb.x.p.clone().sub(a.p):P3(0,1,0)),n1=P3(0,0,0).crossVectors(d,p).normalize();
      for(let k=1;k<Math.min(3,b.o);k++)for(let e=0;e<2;e++)orb.push({t:'P',A:a,C:c,ga:val(a),gc:val(c),u:k===1?n1:p})}}
  return orb}
const QVS=`uniform float uPx,uA;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uPx;vA=uA;}`;
const QFS=`uniform vec3 uC;varying float vA;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d)*4.;if(r>1.)discard;float a=exp(-r*3.)*vA;gl_FragColor=vec4(uC*a,a);}`;
const QMAX=70000;let QHz,QEl,QS=null;
function qPts(n,col){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));
  const m=new T.Points(g,new T.ShaderMaterial({uniforms:{uPx:{value:3},uA:{value:.1},uC:{value:new T.Color(col)}},vertexShader:QVS,fragmentShader:QFS,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));m.frustumCulled=false;g.setDrawRange(0,0);return m}
function qBuild(){const m=st.m,ion=st.d[3];let orb=orbitals(m,ion,false);if(orb.length>12000)orb=orbitals(m,ion,true);if(orb.length>12000)orb.length=12000;
  const ne=orb.length,K=Math.max(1,Math.min(4000,Math.floor(QMAX/Math.max(1,ne))));
  orb.forEach(o=>{const g=o.g||o.ga;o.st=.55*g.n/g.z*A0;o.off=P3(0,0,0);o.ld=null;o.ri=0;
    if(o.t==='B')o.off.subVectors(o.C.p,o.A.p).multiplyScalar(.35+Math.random()*.3);else o.off.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(o.st*2)});
  QS={orb,K,ne,ptr:0,steps:0,m};for(let s=0;s<(ne>3000?12:30);s++)for(const o of orb)qStep1(o);
  /* 残像を最初から満たしておく */const hp=QHz.geometry.attributes.position.array;
  for(let k=0;k<K;k++)orb.forEach((o,i)=>{qStep1(o);qStep1(o);const a=o.A.p,j=(k*ne+i)*3;hp[j]=a.x+o.off.x;hp[j+1]=a.y+o.off.y;hp[j+2]=a.z+o.off.z;o.ri=k+1});QS.steps=ne*K;
  QHz.geometry.attributes.position.needsUpdate=true;QEl.geometry.setDrawRange(0,ne);G.add(QHz,QEl)}
/* 雲＝電子がいた場所の残像、点＝いまの電子 */
function qFrame(on){QHz.visible=QEl.visible=on;if(!on)return;if(!QS||QS.m!==st.m)qBuild();
  const{K,ne,orb}=QS,hp=QHz.geometry.attributes.position.array,ep=QEl.geometry.attributes.position.array;let steps=0;const MAX=Math.min(45000,ne*8);
  while(steps<MAX){const i=QS.ptr;QS.ptr=(i+1)%ne;const o=orb[i];qStep1(o);steps++;QS.steps++;const a=o.A.p,j=((o.ri++%K)*ne+i)*3;hp[j]=a.x+o.off.x;hp[j+1]=a.y+o.off.y;hp[j+2]=a.z+o.off.z}
  QHz.geometry.setDrawRange(0,Math.min(K,Math.floor(QS.steps/Math.max(1,ne)))*ne);
  for(let i=0;i<ne;i++){const o=orb[i],a=o.A.p;ep[i*3]=a.x+o.off.x;ep[i*3+1]=a.y+o.off.y;ep[i*3+2]=a.z+o.off.z}
  QHz.geometry.attributes.position.needsUpdate=true;QEl.geometry.attributes.position.needsUpdate=true;
  const PR=R.getPixelRatio(),zf=Math.min(1,Math.max(0,(cam.position.z-2.5)/12)),fade=Math.min(1,(performance.now()-st.t0)/600);
  QHz.material.uniforms.uPx.value=(2.2+3.2*zf)*PR;QHz.material.uniforms.uA.value=(.95-.55*zf)*fade;
  QEl.material.uniforms.uPx.value=3.6*PR;QEl.material.uniforms.uA.value=fade}
/* ---------- 3D の舞台 ---------- */
let R,S,cam,G,ov,st={};
const CSS=`#m3d{position:fixed;inset:0;z-index:300;display:flex;flex-direction:column;color:#fbf1e7;font-family:var(--maru,"M PLUS Rounded 1c",system-ui,sans-serif);background:#2a1812;opacity:0;transition:opacity .25s;touch-action:none;user-select:none;-webkit-user-select:none}
#m3d.on{opacity:1}#m3d canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#m3d .m3top{position:relative;z-index:2;margin:calc(10px + env(safe-area-inset-top)) 12px 0;display:flex;gap:8px;align-items:flex-start}
#m3d .m3card{flex:1;min-width:0;background:#fbf1e7;color:#2a1812;border-radius:22px;padding:12px 16px;box-shadow:0 10px 30px #0006}
#m3d .m3card small{display:block;font-weight:800;font-size:12px;color:#8a5a44}#m3d .m3card b{display:block;font-size:26px;line-height:1.2;font-weight:900;letter-spacing:.01em}
#m3d .m3card .m3nm{font-weight:800;color:#8a5a44;margin-top:0}#m3d .m3card p{margin:4px 0 0;font-size:13.5px;line-height:1.5;font-weight:600}
#m3d .m3card .m3tg{display:inline-block;margin-left:6px;padding:2px 8px;border-radius:99px;background:#2a181218;font-size:11px;vertical-align:2px}
#m3d .m3x{flex:none;width:46px;height:46px;border-radius:50%;border:0;background:#fbf1e7;color:#2a1812;font-size:20px;font-weight:900;box-shadow:0 6px 18px #0006;cursor:pointer}
#m3d .m3vt{position:absolute;z-index:2;right:12px;top:50%;transform:translateY(-50%);display:grid;gap:10px}
#m3d .m3vt button{width:52px;height:52px;border-radius:50%;border:2px solid #fbf1e733;background:#1a0e0acc;color:#fbf1e7;font-weight:800;font-size:13px;cursor:pointer;backdrop-filter:blur(6px)}
#m3d .m3vt button[aria-pressed=true]{background:#f2b45a;color:#2a1812;border-color:#f2b45a}#m3d .m3vt button[hidden]{display:none}
#m3d .m3leg{position:absolute;z-index:2;left:0;right:0;bottom:calc(12px + env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:0 12px;pointer-events:none}
#m3d .m3leg span{display:flex;align-items:center;gap:6px;background:#1a0e0acc;border:1px solid #fbf1e722;border-radius:99px;padding:4px 10px 4px 4px;font-size:12.5px;font-weight:800;backdrop-filter:blur(6px)}
#m3d .m3leg i{width:22px;height:22px;border-radius:50%;box-shadow:inset -3px -4px 6px #0007,inset 2px 2px 5px #fff5}
#m3d .m3leg em{font-style:normal;color:#f2b45a}#m3d .m3leg .cl{background:#06161bcc;border-color:#7fc4ff33;padding:5px 12px 5px 8px}#m3d .m3leg .cl i{width:10px;height:10px;margin:0 2px;box-shadow:0 0 8px #7fc4ff,0 0 3px #fff}#m3d .m3leg .sm{font-size:11px;color:#bfe3f0;padding-left:12px}#m3d.qm .m3hint{color:#cfeaf3aa}
#m3d .m3hint{position:absolute;z-index:2;left:0;right:0;bottom:calc(52px + env(safe-area-inset-bottom));text-align:center;font-size:12px;font-weight:700;color:#fbf1e7aa;pointer-events:none;transition:opacity .6s}
#m3d .m3ld{position:absolute;inset:0;display:grid;place-items:center;font-weight:800;color:#fbf1e7aa}
@media(min-width:760px){#m3d .m3top{max-width:720px;margin-left:auto;margin-right:auto;width:calc(100% - 24px)}}`;
function loadThree(){return window.THREE?Promise.resolve():new Promise((ok,ng)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';s.onload=ok;s.onerror=ng;document.head.appendChild(s)})}
function tex(draw){const c=document.createElement('canvas');c.width=c.height=64;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t}
let glowT,shT,sph,cyl,cone,mats={},dust,shadow,coMat,lineMat,bondMat;
const lin=h=>new T.Color(h).convertSRGBToLinear();
function init(){if(R)return;T=window.THREE;dirs();
  R=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.95;
  S=new T.Scene();cam=new T.PerspectiveCamera(38,1,.1,400);S.fog=new T.Fog(0x2a160e,10,60);
  S.add(new T.HemisphereLight(0xfff1e0,0x4a2418,.35));const dl=new T.DirectionalLight(0xfff4e6,.85);dl.position.set(-4,7,9);S.add(dl);const rim=new T.DirectionalLight(0xffb070,.55);rim.position.set(5,1,-8);S.add(rim);
  {/* 写真スタジオ風の映り込み */const pm=new T.PMREMGenerator(R),es=new T.Scene(),eg=new T.SphereGeometry(10,32,16),pa=eg.attributes.position,cs=[],lo=new T.Color(0x120804),hi=new T.Color(0x5e4e44),c=new T.Color();
    for(let i=0;i<pa.count;i++){c.copy(lo).lerp(hi,Math.pow((pa.getY(i)/10+1)/2,1.6));cs.push(c.r,c.g,c.b)}eg.setAttribute('color',new T.Float32BufferAttribute(cs,3));es.add(new T.Mesh(eg,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
    const box=(x,y,z,w,h,r,g,b)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(r,g,b),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};
    box(-4,7,5,5,3,3.2,3,2.7);box(7,1,2,2,6,.8,.95,1.2);box(0,-7,-4,9,2,.9,.45,.22);S.environment=pm.fromScene(es,.02).texture;pm.dispose()}
  glowT=tex(g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
  shT=tex(g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(0,0,0,.6)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
  sph=new T.SphereGeometry(1,32,22);cyl=new T.CylinderGeometry(1,1,1,14);cone=new T.ConeGeometry(1,1,18);
  for(const e in EL)mats[e]=new T.MeshStandardMaterial({color:lin(EL[e][0]),roughness:EL[e][4]?.24:e==='H'?.34:.3,metalness:EL[e][4]?.55:0,envMapIntensity:EL[e][4]?1.25:.7});
  coMat=new T.MeshStandardMaterial({color:lin(0xffcf5a),emissive:lin(0x6a4a10),roughness:.4,transparent:true,opacity:.92});
  lineMat=new T.LineBasicMaterial({color:0xffe6a8,transparent:true,opacity:.42});
  shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shT,transparent:true,depthWrite:false,fog:false}));shadow.renderOrder=-1;S.add(shadow);
  const NB=80,bp=new Float32Array(NB*3);for(let i=0;i<NB;i++)bp.set([(Math.random()-.5)*60,(Math.random()-.5)*40,-10-Math.random()*30],i*3);const bg=new T.BufferGeometry();bg.setAttribute('position',new T.BufferAttribute(bp,3));
  dust=new T.Points(bg,new T.PointsMaterial({map:glowT,color:0xffd2a0,size:1,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending,fog:false}));dust.frustumCulled=false;S.add(dust);
  G=new T.Group();S.add(G);QHz=qPts(QMAX,0x7fc4ff);QEl=qPts(12000,0xeafcff);QHz.renderOrder=6;QEl.renderOrder=7}
const ease=x=>x<=0?0:x>=1?1:1+2.70158*Math.pow(x-1,3)+1.70158*Math.pow(x-1,2);
const UP=()=>P3(0,1,0);
function place(m,a,b,r){const d=b.clone().sub(a),L=d.length()||1e-3;m.position.addVectors(a,b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(UP(),d.divideScalar(L));m.scale.set(r,L,r)}
/* モデルを組み立てて描く */
function build(){G.clear();while(G.children.length)G.remove(G.children[0]);const d=st.d,m=d[0](st.big);st.m=m;const t0=performance.now(),n=m.A.length,ks=m.cry?1.05:1.1;
  let r=0;m.A.forEach(a=>r=Math.max(r,a.p.length()));st.r=Math.max(2.2,r);st.r0=r;
  st.atoms=m.A.map((a,i)=>{const me=new T.Mesh(sph,a.cen?mats[a.el]:mats[a.el]);me.position.copy(a.p);G.add(me);return{a,me,born:t0+(m.cry?a.p.length()/st.r*700:i*Math.min(60,900/n)),br:EL[a.el][1]*ks*(a.cen&&!m.cry?1.15:1),fr:EL[a.el][2]}});
  st.bonds=[];m.B.forEach(([i,j,o,t])=>{const A=m.A[i],B=m.A[j];
    if(t==='co'){/* 配位結合：矢印 */const c=new T.Mesh(cyl,coMat),k=new T.Mesh(cone,coMat);G.add(c,k);st.bonds.push({t,A,B,c,k,i,j});return}
    const ms=[];const off=o===2?[.1,-.1]:o===3?[.13,0,-.13]:[0];off.forEach(()=>{const p=new T.Mesh(cyl,mats[A.el]),q=new T.Mesh(cyl,mats[B.el]);G.add(p,q);ms.push(p,q)});st.bonds.push({t,A,B,o,ms,off,i,j})});
  if(m.cell){const g=new T.BufferGeometry().setFromPoints(m.cell);st.cell=new T.LineSegments(g,lineMat);G.add(st.cell)}else st.cell=null;
  /* 中心金属の光 */
  st.glow=null;const ci=m.A.findIndex(a=>a.cen);if(!m.cry&&ci>=0&&st.col){const s=new T.Sprite(new T.SpriteMaterial({map:glowT,color:new T.Color(st.col),blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.0,fog:false}));s.position.copy(m.A[ci].p);s.scale.setScalar(6);G.add(s);st.glow=s}
  QS=null;legend();$('.m3vt [data-k=big]').hidden=!m.cry}
const $=s=>ov.querySelector(s);
function legend(){const m=st.m,ion=st.d[3]||{},els=[...new Set(m.A.map(a=>a.el))].sort((a,b)=>(isM(b)-isM(a))),cl=st.cloud&&!st.fill;
  ov.classList.toggle('qm',cl);bg();
  $('.m3leg').innerHTML=cl?`<span class="cl"><i style="background:#eafcff"></i>電子（確率的に飛び回る）</span><span class="cl"><i style="background:#7fc4ff"></i>雲＝電子がいた場所</span><span class="cl sm">明るい塊＝原子核のまわりの内殻電子</span>`
   :els.map(e=>`<span><i style="background:#${new T.Color(EL[e][0]).getHexString()}"></i>${ion[e]||EL[e][3]}</span>`).join('')+(m.B.some(b=>b[3]==='co')?'<span><i style="background:#ffcf5a;border-radius:4px;height:6px;width:22px;box-shadow:none"></i><em>→ 配位結合</em></span>':'');
  const hb=$('.m3hint');if(hb)hb.style.bottom=`calc(${$('.m3leg').offsetHeight+20}px + env(safe-area-inset-bottom))`}
function bg(){const c=/^#[0-9a-f]{6}$/i.test(st.col||'')?st.col:null;
  if(st.cloud&&!st.fill){ov.style.background='radial-gradient(ellipse at 50% 46%,#1d5260 0%,#123844 45%,#0a1c22 100%)';S.fog.color.set(0x0e2a33);return}
  S.fog.color.set(0x2a160e);const lum=c?[1,3,5].reduce((s,k,n)=>s+parseInt(c.substr(k,2),16)*[.3,.59,.11][n],0)/255:0,A=lum>.8?['40','14']:['77','26'];
  ov.style.background=c?`radial-gradient(ellipse at 50% 48%,${c}${A[0]} 0%,${c}${A[1]} 38%,#2a1812 76%),#2a1812`:'radial-gradient(ellipse at 50% 45%,#5a3424 0%,#2a1812 70%),#2a1812'}
/* 毎フレーム */
const Q=new (function(){})();
function frame(t){if(!st.open)return;st.raf=requestAnimationFrame(frame);const dt=Math.min(50,t-(st.lt||t));st.lt=t;const T0=performance.now(),fill=st.fill,cl=st.cloud&&!fill;
  qFrame(cl);shadow.visible=!cl;dust.material.size=cl?.45:1;dust.material.color.set(cl?0xcfefff:0xffd2a0);
  for(const o of st.atoms){const k=ease((T0-o.born)/380);o.me.scale.setScalar(Math.max(1e-4,(fill?o.fr:o.br)*k));o.me.visible=k>0&&!cl}
  const vis=o=>T0-o.born>160;
  for(const b of st.bonds){const show=!fill&&!cl&&vis(st.atoms[b.i])&&vis(st.atoms[b.j]);
    if(b.t==='co'){b.c.visible=b.k.visible=show;if(!show)continue;const d=b.B.p.clone().sub(b.A.p).normalize(),rb=st.atoms[b.j].br,tip=b.B.p.clone().addScaledVector(d,-(rb+.05)),base=tip.clone().addScaledVector(d,-.42);
      place(b.c,b.A.p,base,.06);b.k.position.addVectors(base,tip).multiplyScalar(.5);b.k.quaternion.setFromUnitVectors(UP(),d);b.k.scale.set(.16,.42,.16);continue}
    b.ms.forEach(x=>x.visible=show);if(!show)continue;const D=b.B.p.clone().sub(b.A.p).normalize();let off=P3(0,0,0);
    if(b.o>1){off.crossVectors(D,Math.abs(D.y)<.9?UP():P3(1,0,0)).normalize()}
    const r=(b.t==='i'?.075:b.o>2?.05:b.o>1?.065:.1)
    b.off.forEach((s,n)=>{const p1=b.A.p.clone().addScaledVector(off,s),p2=b.B.p.clone().addScaledVector(off,s),mid=p1.clone().add(p2).multiplyScalar(.5);place(b.ms[n*2],p1,mid,r);place(b.ms[n*2+1],mid,p2,r)})}
  if(st.cell)st.cell.visible=!fill&&!cl&&T0-st.t0>600;
  if(st.glow)st.glow.visible=!cl;if(st.glow)st.glow.material.opacity=Math.min(.55,(T0-st.t0)/1500)*(.85+.15*Math.sin(t*.003));
  if(st.spin&&!st.drag){const q=new T.Quaternion().setFromAxisAngle(UP(),dt*.0005);G.quaternion.premultiply(q)}
  const w=ov.clientWidth,h=ov.clientHeight;if(st.w!==w||st.h!==h){st.w=w;st.h=h;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
  const top=$('.m3top').offsetHeight+10;cam.setViewOffset(w,h,0,-top*.35,w,h);
  const r=cl?Math.max(1.5,st.r0+1.1):st.r*(st.fill?1.12:1)+.4,hv=Math.tan(cam.fov*Math.PI/360),fit=Math.max(cl?2.5:6,r*1.12/Math.min(hv*(1-top/h*.7),hv*cam.aspect)+r*.5)*st.z;cam.position.z+=(fit-cam.position.z)*(1-Math.exp(-dt/120));
  S.fog.near=cam.position.z-2;S.fog.far=cam.position.z+r*2.4+8;shadow.position.set(0,-r*1.1-.5,-r*.3);shadow.scale.set(r*2.8,r*.75,1);
  dust.rotation.y+=dt*.00002;R.render(S,cam)}
/* 操作 */
function bindInput(cv){const P=new Map();let pin=null,down=null;
  const rot=(dx,dy)=>{const ax=P3(dy,dx,0),a=ax.length()*.009;if(a<1e-5)return;G.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(ax.normalize(),a))};
  cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch(_){}P.set(e.pointerId,{x:e.clientX,y:e.clientY});st.drag=true;hideHint();
    if(P.size===2){const[a,b]=[...P.values()];pin={d:Math.hypot(a.x-b.x,a.y-b.y),z:st.z,ang:Math.atan2(b.y-a.y,b.x-a.x)}}});
  cv.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(P.size===1)rot(dx,dy);else if(P.size===2&&pin){const[a,b]=[...P.values()];st.z=Math.min(2.5,Math.max(.3,pin.z*pin.d/Math.max(10,Math.hypot(a.x-b.x,a.y-b.y))));
      const ang=Math.atan2(b.y-a.y,b.x-a.x);let da=ang-pin.ang;da=Math.atan2(Math.sin(da),Math.cos(da));pin.ang=ang;G.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(P3(0,0,1),-da))}});
  const up=e=>{P.delete(e.pointerId);if(P.size<2)pin=null;if(!P.size)st.drag=false};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();st.z=Math.min(2.5,Math.max(.3,st.z*Math.exp(e.deltaY*.001)))},{passive:false});
  cv.addEventListener('dblclick',()=>{G.quaternion.identity();st.z=1})}
function hideHint(){const h=$('.m3hint');if(h)h.style.opacity=0}
function sync(){ov.querySelectorAll('.m3vt [data-k]').forEach(b=>b.setAttribute('aria-pressed',!!st[b.dataset.k]))}
function close(){if(!st.open)return;st.open=false;cancelAnimationFrame(st.raf);ov.classList.remove('on');removeEventListener('keydown',kd);setTimeout(()=>{if(!st.open)ov.remove()},260)}
const kd=e=>{if(e.key==='Escape')close()};
async function open(f,o={}){const d=DB[f];if(!d)return;
  if(!document.getElementById('m3dcss')){const s=document.createElement('style');s.id='m3dcss';s.textContent=CSS;document.head.appendChild(s)}
  ov=document.getElementById('m3d')||document.createElement('div');ov.id='m3d';
  ov.innerHTML=`<div class="m3ld">読み込み中…</div><div class="m3top"><div class="m3card"><small>立体構造<span class="m3tg">${d[1]}</span>${d[4]?'<span class="m3tg">模式図</span>':''}</small><b>${f}</b>${o.name?`<p class="m3nm">${o.name}</p>`:''}<p>${d[2]}</p></div><button class="m3x" aria-label="閉じる">✕</button></div>
  <div class="m3vt"><button data-k="cloud" title="電子雲モード（量子モンテカルロ）">電子雲</button><button data-k="spin" title="自動回転">回転</button><button data-k="fill" title="空間充填モデル">充填</button><button data-k="big" title="範囲を広げる">広く</button></div><div class="m3hint">ドラッグで回転・ピンチで拡大</div><div class="m3leg"></div>`;
  document.body.appendChild(ov);requestAnimationFrame(()=>ov.classList.add('on'));$('.m3x').onclick=close;addEventListener('keydown',kd);
  /* 物質の色で背景をほんのり染める（シュガーラボの錯イオンラボと同じ） */
    try{await loadThree()}catch(e){$('.m3ld').textContent='3D の読み込みに失敗しました（通信を確認してください）';return}
  init();$('.m3ld').remove();ov.prepend(R.domElement);if(!R.domElement._b){bindInput(R.domElement);R.domElement._b=1}
  st={open:true,d,f,col:o.col,spin:true,cloud:true,fill:false,big:false,z:1,t0:performance.now()};G.quaternion.setFromEuler(new T.Euler(.35,-.5,0));
  ov.querySelector('.m3vt').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;st[k]=!st[k];if(k==='cloud'&&st[k])st.fill=false;if(k==='fill'&&st[k])st.cloud=false;if(k==='big'){st.t0=performance.now();build()}if(k==='cloud'||k==='fill')st.t0=performance.now()-500;legend();sync()};
  build();sync();cancelAnimationFrame(st.raf);st.raf=requestAnimationFrame(frame)}
window.Mol3D={open,has:f=>!!DB[f],list:()=>Object.keys(DB)};
})();
