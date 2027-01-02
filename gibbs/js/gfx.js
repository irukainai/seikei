// 描画エンジン。原子はレイで球を切り出すガラス玉、結合はガラス棒、粒子と文字は1枚の板で描く
import * as THREE from 'three';
import { MOLS } from './mols.js';
import { RxGL } from './rxgl.js';
import { DBF, drawDbf } from './dbf.js';
import { AT } from './attr.js';
import { THEMES, GACHA_T, SCENES, sceneOf, sceneId, sceneTint, buildWorlds, makeScenes, drift } from './world.js';
import { buildGacha } from './gacha.js';

const V3 = THREE.Vector3, lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const rgb = lin;
export const elCol = e => lin((EL[e] || EL.C)[0]);

// 元素の色と球棒モデル用の半径(Å)。m=金属らしさ
export const EL = {
  H: ['#d5e6ff', .33, 0], C: ['#454d63', .46, .15], N: ['#2f62ff', .46, 0], O: ['#ff2f24', .45, 0], F: ['#c8ff5c', .42, 0],
  Na: ['#b388ff', .62, .1], Al: ['#c9cfdd', .70, .9], S: ['#ffcf1f', .56, 0], Cl: ['#35e85a', .55, 0], Br: ['#a82a12', .68, .05], K: ['#9a5cff', .72, .1],
  Ca: ['#7de0a8', .68, .15], Mn: ['#c86bff', .60, .4], Fe: ['#e2703a', .64, .7], Cu: ['#ff8a4a', .62, .85], Ag: ['#dfe6f2', .74, 1], I: ['#9b35ff', .78, .1], Pt: ['#fff0cf', .74, 1], P: ['#ff9a2a', .58, 0], Cr: ['#ffb04a', .60, .3], Au: ['#ffbe2e', .74, 1],
  He: ['#ffc4a0', .62, 0], Hg: ['#aab6c6', .86, 1.2],
  Ba: ['#8fe6a8', .80, .15], Pb: ['#9aa2bb', .82, .8], Zn: ['#b9c9e6', .62, .85], Ga: ['#b4c2da', .72, 1.2], Xe: ['#8fb4ff', .74, 0], Ne: ['#ff5a24', .64, 0], Mg: ['#e6ff5a', .68, .3], F3: ['#1d3fd8', .66, .6], D: ['#6fe0ff', .39, 0], Od: ['#ff2f24', .47, 0], Ow: ['#3fb0ff', .46, 0], Hw: ['#e4f4ff', .31, 0],
  e: ['#dff4ff', .10, 0], p1: ['#2fd8c0', .36, 0], p2: ['#5fe86a', .36, 0], p3: ['#c8f04a', .36, 0], p4: ['#ffc23a', .36, 0], hF: ['#ff5a2a', .30, .7], hN: ['#3f7dff', .17, 0], hC: ['#c21c34', .17, 0], // 酵素の略図：ポリペプチド鎖と、中央のヘム
  bP: ['#ff9a2a', .36, 0], bS: ['#c4d4f0', .25, 0], bA: ['#4affa0', .29, 0], bT: ['#ff4f7a', .29, 0], bG: ['#4f9bff', .29, 0], bC: ['#ffd23f', .29, 0], // DNAの部品：リン酸・糖・塩基4種
};
const RK = { hg: 1.9, fes: 1.5, nacl: 1.85, graphite: 1.12, pbi2: 1.28, ga: 1.45, chl: 1.25, cat: 1.3, starch: 1.5, aramid: 1.15, pb: 1.3, baso4: 1.2, ag2cro4: 1.15, cuso4: 1.1, cnt: 1.15, nylon: 1.6, rubber: 1.45, fat: 1.45, soap: 1.4, penoac: 1.25, atp: 1.35, adp: 1.3, amp: 1.25, pvc: 1.15 }; // 実際の結晶に近づけて、玉どうしがほぼ接する大きさにする
const TINTED = { cunh3: { Cu: '#3d6bff', N: '#2a48ff' }, azo: { N: '#ff5a1e', C: '#7a3a2a' }, regia: { Cl: '#7fe85a', N: '#ff9a2a' }, kmno4: { O: '#e23cff' }, cuo: { O: '#6b5a6a', Cu: '#4b6a78' }, fe2o3: { Fe: '#c8431c' }, diamond: { C: '#8fd2ff' }, c60: { C: '#8f7bd8' }, f2: { F: '#e6ff66' }, s8: { S: '#ffd93b' }, k2cr2o7: { O: '#ff7a14' }, cr2o7: { O: '#ff7a14' }, na: { Na: '#ded9f2' }, fes: { Fe: '#8a6a3a', S: '#3c3230' }, mh: { O: '#6fc8f0', C: '#ffb04a', H: '#e6f6ff' }, graphite: { C: '#66749a' }, h3o: { H: '#ffc9c0' },
  pb: { Fe: '#4f8bff', F3: '#1a2fb0', C: '#22389a', N: '#3f74ff', K: '#a98cff' }, fecn: { Fe: '#ffae2e', C: '#7a7448', N: '#ffe66a' }, znnh3: { N: '#6f93ff' }, agnh3: { N: '#4a78ff' }, cuso4: { Cu: '#2f7dff', O: '#8fd6ff', S: '#ffe27a' }, cuso4w: { Cu: '#e6ecf6', O: '#f4f7ff', S: '#fff0c0' }, pbi2: { I: '#ffc414', Pb: '#d8a83a' }, ag2cro4: { O: '#ff3a1e', Cr: '#ff7a2a' },
  no2: { N: '#ffa23a', O: '#d8381a' }, n2o4: { N: '#9fc4ff', O: '#e2edff' }, chl: { C: '#1f9a3a', N: '#2f9bff' }, aramid: { C: '#c08a24', N: '#3f6fff' }, cnt: { C: '#5068b8' }, starch: { C: '#b9b0e0', O: '#ff8f9e' }, nylon: { C: '#7d9fe0' }, rubber: { C: '#c07a2c' }, fat: { C: '#d09a2e' }, soap: { C: '#86b0e0' }, baso4: { O: '#ff9a90', S: '#ffe88a' }, tnt: { C: '#8a6a3a' }, co: { C: '#5a6078' }, ga: { Ga: '#b4c2da' } };

const GLSL_ENV = `
uniform vec3 uTg,uTl,uTs; uniform float uTh,uBgOn,uLg,uLr; // uLg まとう光　uLr 反射（0〜1、設定で変える）
 uniform sampler2D uBg; uniform vec2 uRes;
vec3 envTint(float y){ // SECTORごとの環境光（背景の種類で変わる）
  return mix(mix(uTs,uTl,smoothstep(-2.1,-1.3,y)),uTg,smoothstep(1.2,2.0,y)); }
vec3 env(vec3 d, vec3 tint){
  float u=d.y*.5+.5;
  vec3 c=mix(tint*.16,tint*.9+.05,u*u);
  vec2 q=vec2(d.x+.42,d.y-.60);
  float w=smoothstep(.25,.20,abs(q.x))*smoothstep(.19,.14,abs(q.y))*smoothstep(.012,.022,abs(q.x))*smoothstep(.012,.022,abs(q.y));
  float s=smoothstep(.07,.02,abs(d.x-.80))*smoothstep(.62,.35,abs(d.y+.05));
  if(uTh>2.5) return mix(tint*.60,vec3(1.03),smoothstep(.05,.85,u))-vec3(.30,.26,.20)*s+vec3(1.3)*w*step(0.,d.z);
  if(uTh>1.5){ vec2 a=vec2(atan(d.x,d.z),d.y)*3.2; vec2 g=abs(fract(a)-.5); float l=smoothstep(.44,.5,max(g.x,g.y)); return c*.7+(tint*1.9+.12)*l+vec3(1.9)*w*step(0.,d.z)+tint*2.*s; }
  if(uTh>.5){ float k=smoothstep(.045,.02,abs(d.y-.52))*smoothstep(.80,.62,abs(d.x))+smoothstep(.03,.012,abs(d.y-.70))*smoothstep(.55,.4,abs(d.x))*.6; return c+vec3(3.4,3.6,3.9)*k*step(0.,d.z)+tint*3.*s; }
  return c+vec3(3.6,3.5,3.4)*w*step(0.,d.z)+tint*3.*s; }
vec3 glass(vec3 N, vec3 V, vec3 col, vec3 tint, float glow, float metal, vec3 rim, float t){
  float nv=max(dot(N,V),0.), fr=pow(1.-nv,3.2);
  vec3 R=reflect(-V,N), T=refract(-V,N,.68);
  vec3 L=normalize(vec3(-.42,.72,.55));
  float d=max(dot(N,L),0.), bk=max(dot(N,normalize(vec3(.40,-.74,.36))),0.);
  float caus=pow(bk,5.)*1.9+pow(bk,1.8)*.42;                       // 光源の反対側に集まる光
  float edge=smoothstep(.55,.12,nv);                               // 縁は厚いガラスで色が濃い
  vec3 deep=col*col*.55+col*.10; glow*=uLg; caus*=mix(.25,1.,uLg); rim*=mix(.28,1.,uLg);
  vec3 seen=env(normalize(vec3(-T.x*1.3,-T.y*1.3,.45)),tint), rf=env(R,tint);      // 上下逆さに透ける背景
  if(uBgOn>.5){ vec2 q=gl_FragCoord.xy/uRes; seen=mix(seen,textureLod(uBg,clamp(q-N.xy*vec2(.055,.12),.01,.99),2.6).rgb*1.05,.72); rf=mix(rf,textureLod(uBg,clamp(q+R.xy*vec2(.16,.34),.01,.99),4.).rgb*1.05+rf*.35,.50); if(metal>1.1){ vec3 b=textureLod(uBg,vec2(.5)+R.xy*vec2(.46,.48),1.6).rgb; float l=dot(b,vec3(.3,.6,.1)); rf=mix(vec3(l),b,.55)*pow(clamp(l*1.25,0.,1.),.9)*1.5; rf*=smoothstep(-.95,-.1,R.y)*.85+.15; } } // 水銀は景色全体を濃く映す // 本物の景色が透け、映りこむ
  seen*=mix(.40,1.,uLr); rf*=mix(.07,1.,uLr); float wrap=clamp(dot(N,L)*.55+.45,0.,1.), mt=1.-uLr; vec3 flat_=col*(.10+.78*wrap*wrap+.10*nv)*mix(1.,.62,edge)+vec3(.05)*pow(d,6.); // 反射を下げた分は、つやを抑えた面の色で補う
  vec3 body=seen*(col*.9+.10)*.62*(1.-.55*edge)+deep*(.35+.5*edge)+col*caus+col*glow*(.05+1.05*pow(nv,5.));
  vec3 H=normalize(L+V); float sp=pow(max(dot(N,H),0.),240.)*5.*mix(.07,1.,uLr); body=mix(body,flat_,mt*.72);
  vec3 g=body+rf*(.045+.95*fr)+sp;
  vec3 m=rf*(col*.92+.08)*1.35+col*(.05+.42*d)+col*glow*.25*nv+sp*.6; m=mix(m,flat_*.9+m*.12,mt*.80);
  if(uTh>2.5){ // 白地：透けるガラスは明るく、輪郭を濃くして形を出す
    vec3 gg=seen*mix(vec3(1.),col,.86)*.66+col*(.16+.30*d)+col*caus*.55+env(R,tint)*.14*fr*mix(.1,1.,uLr)+sp*.5; gg=mix(gg,flat_*1.05,mt*.45); gg*=mix(1.,.34,pow(1.-nv,1.9)); vec3 mm=env(R,tint)*(col*.86+.05)*.82+sp*.3; mm=mix(mm,flat_,mt*.7); mm*=mix(1.,.40,pow(1.-nv,2.));
    vec3 o=mix(gg,mm,metal*.85)+col*glow*.10*nv; float rk=max(rim.r,max(rim.g,rim.b)); return mix(o,rim/max(rk,.01)*.72,pow(1.-nv,2.4)*clamp(rk*1.2,0.,.85)); }
  return mix(g,m,metal>1.1?1.:metal*.85)+rim*(pow(1.-nv,metal>1.1?5.:2.6)*(metal>1.1?.7:1.25)); }
uniform float uCr; // 1 なら、面を切った宝石をガラス玉に入れた見た目
float hs(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
// 不規則な26の面を、さらに真ん中から割った切子。向き n が当たる面の法線を返す（長い直線が通らないので、玉が半分に割れて見えない）
const vec3 CUT[13]=vec3[13](vec3(0.592,-0.653,-0.473),vec3(-0.968,-0.012,0.252),vec3(0.086,0.426,0.900),vec3(-0.243,0.969,-0.042),vec3(0.322,0.850,0.417),vec3(0.322,-0.646,0.693),vec3(-0.755,-0.544,0.367),vec3(0.555,-0.123,0.823),vec3(0.856,0.404,0.324),vec3(-0.854,0.467,-0.230),vec3(0.600,0.065,-0.797),vec3(-0.242,-0.923,0.299),vec3(0.079,0.322,-0.944));
vec3 facet(vec3 n){ float a=-1.,b=-1.; vec3 A=n,B=n; for(int i=0;i<13;i++){ float d=dot(n,CUT[i]), k=abs(d); vec3 q=d<0.?-CUT[i]:CUT[i]; if(k>a){ b=a; B=A; a=k; A=q; } else if(k>b){ b=k; B=q; } } return normalize(A*.70+B*.30); }
float shine(vec3 N){ vec2 q=(N.xy-vec2(-.33,.42))*mat2(.97,-.24,.24,.97); q=abs(q); return smoothstep(.135,.095,max(q.x,q.y*1.15)); } // 左上の窓の映りこみ
vec3 gem(vec3 N, vec3 V, vec3 col, vec3 tint, vec3 rim, vec3 sd, float t){
  float nv=max(dot(N,V),0.), lg=mix(.72,1.,uLg); float a=sd.x*.9+sd.y*.7+t*.05, b=sd.z*.8-sd.x*.5+.6; // 動くと面が回って、きらめく
  mat3 R1=mat3(cos(a),0.,sin(a),0.,1.,0.,-sin(a),0.,cos(a)), R2=mat3(1.,0.,0.,0.,cos(b),-sin(b),0.,sin(b),cos(b)); mat3 R=R1*R2; vec3 Q=normalize(N*.93+V*.07), f0=facet(transpose(R)*Q), M=R*f0;
  float h=hs(floor(f0*40.+.5)+7.), mx=max(col.r,max(col.g,col.b)), L=dot(col,vec3(.21,.72,.07)); vec3 sat=max(col+(col-L)*.45,0.); vec3 hot=sat*(.20+.80*mx)/max(mx,.02)*1.25*(mx<.2?.7:1.)+.02*mx+.008;
  float bk=pow(clamp(dot(M,normalize(vec3(.52,-.80,.30)))*.5+.5,0.,1.),3.), d=max(dot(M,normalize(vec3(-.45,.65,.6))),0.), tl=dot(tint,vec3(.33));
  vec3 am=mix(vec3(tl),tint,.5)*.5+.5; // 場所の光の色を、少しだけ受ける
  vec3 c=(sat*(.07+.16*d)+hot*(.17+.80*pow(h,1.8)+.66*bk)*.86*lg)*am; c*=.34+.80*pow(nv,1.3);
  c+=hot*pow(max(0.,sin(t*1.5+h*90.)),26.)*step(.72,h)*1.1*lg; // ときどき光る面
  c+=vec3(.55,.76,1.)*pow(1.-nv,4.5)*(.30+.45*clamp(N.x*.8+.3,0.,1.))*mix(.5,1.,uLg); // 縁の光
  c+=vec3(1.,.98,.95)*shine(N)*mix(.45,1.,uLr)*1.5;
  if(uTh>2.5) c*=mix(1.,.45,pow(1.-nv,2.)); float rk=max(rim.r,max(rim.g,rim.b)); return c+rim*mix(.28,1.,uLg)*pow(1.-nv,2.6)*1.25; }
// 磨いた金属：上は明るく、地平線で暗く切れる
vec3 chrome(vec3 N, vec3 V, vec3 col, vec3 tint, vec3 rim){
  float nv=max(dot(N,V),0.), y=reflect(-V,N).y, L=dot(col,vec3(.21,.72,.07)); vec3 m=mix(vec3(L),col,.8)*1.1+.03;
  float k=y>0.?mix(.17,.95,pow(y,1.15)):mix(.17,.44,smoothstep(0.,-.85,y)); vec3 c=m*k*(tint*.30+.70)+vec3(.45,.68,1.)*pow(1.-nv,3.5)*(.20+.40*clamp(N.x,0.,1.))+vec3(1.)*shine(N)*mix(.45,1.,uLr)*1.3;
  return c+rim*pow(1.-nv,2.6); }
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
`;

class Batch { // 1回の描画にまとめるインスタンス群
  constructor(geo, mat, cap, sizes) {
    this.cap = cap; this.n = 0; this.stride = sizes.reduce((a, b) => a + b, 0); this.d = new Float32Array(cap * this.stride);
    this.buf = new THREE.InstancedInterleavedBuffer(this.d, this.stride, 1).setUsage(THREE.DynamicDrawUsage);
    const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    let o = 0; sizes.forEach((s, i) => { g.setAttribute('i' + i, new THREE.InterleavedBufferAttribute(this.buf, s, o)); o += s; });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.g = g;
  }
  end() { this.g.instanceCount = this.n; this.buf.clearUpdateRanges(); if (this.n) this.buf.addUpdateRange(0, this.n * this.stride); this.buf.needsUpdate = true; this.mesh.visible = this.n > 0; }
}

const quad = new THREE.PlaneGeometry(2, 2);
const U = { uT: { value: 0 }, uAtlas: { value: null }, uPh: { value: 585 }, uTh: { value: 0 }, uTg: { value: new V3(.2, .2, .3) }, uTl: { value: new V3(.2, .25, .3) }, uTs: { value: new V3(.25, .2, .2) }, uBg: { value: null }, uBgOn: { value: 0 }, uLg: { value: 1 }, uLr: { value: 1 }, uCr: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } };
const BU = { uT: U.uT, uTemp: { value: 25 }, uR: { value: new THREE.Vector4() }, uPow: { value: new THREE.Vector4() } }; // 背景の板で共有

const atomMat = new THREE.ShaderMaterial({
  uniforms: U, alphaToCoverage: true, transparent: false,
  vertexShader: `attribute vec4 i0,i1,i2,i3; varying vec3 vP,vC; varying float vR; varying vec4 vCol,vRim,vM; varying float vY;
  void main(){ vec4 c=viewMatrix*vec4(i0.xyz,1.); vC=c.xyz; vR=i0.w; vCol=i1; vRim=i2; vM=i3; vY=i0.y;
    vP=c.xyz+vec3(position.xy*i0.w*1.16,0.); gl_Position=projectionMatrix*vec4(vP,1.); }`,
  fragmentShader: `uniform float uT; uniform mat4 projectionMatrix; varying vec3 vP,vC; varying float vR; varying vec4 vCol,vRim,vM; varying float vY;
  ${GLSL_ENV}
  void main(){ vec3 d=normalize(vP); float b=dot(d,vC), cc=dot(vC,vC); float h=sqrt(max(cc-b*b,0.));
    float a=clamp((vR-h)/fwidth(h)+.5,0.,1.); if(a<.02) discard;
    float t=b-sqrt(max(vR*vR-h*h,0.)); vec3 P=d*t, N=normalize(P-vC), V=-d;
    vec4 cl=projectionMatrix*vec4(P,1.); gl_FragDepth=cl.z/cl.w*.5+.5;
    vec3 c=uCr>.5?(vM.x<=.5?gem(N,V,vCol.rgb,envTint(vY),vRim.rgb,vC,uT):chrome(N,V,vCol.rgb,envTint(vY),vRim.rgb)):glass(N,V,vCol.rgb,envTint(vY),vCol.a,vM.x,vRim.rgb,uT);
    float nv=max(dot(N,V),0.);
    if(vM.y>0.){ float n=hash(floor(N*9.+vC*2.)); c=mix(c,vec3(3.2,.85,.12)*(.45+.9*nv+.4*sin(uT*9.+n*6.)),min(vM.y,1.)*.8); }
    if(vM.z>0.){ float n=hash(floor(N*14.)); c=mix(c,vec3(.75,.92,1.15)*(.35+.6*N.y*.5+.9*step(.86,n)),min(vM.z,1.)*.72)+vec3(.5,.8,1.)*pow(1.-nv,2.)*min(vM.z,1.)*mix(.35,1.,uLg); }
    c=mix(c,uTh>2.5?vec3(1.,.80,.30):vec3(2.6),vRim.a*mix(.45,.75,uLg));
    gl_FragColor=vec4(c,a*vM.w); }`,
});

const cyl = (() => { const n = 10, p = [], ix = []; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push(Math.cos(a), j, Math.sin(a)); } for (let i = 0; i < n; i++) { const a = i, b = (i + 1) % n; ix.push(a, a + n, b, b, a + n, b + n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; })();
const bondMat = new THREE.ShaderMaterial({
  uniforms: U, side: THREE.DoubleSide,
  vertexShader: `attribute vec4 i0,i1,i2,i3; varying vec3 vP,vN; varying vec4 vA,vB; varying float vS,vY,vPu;
  void main(){ vec3 a=i0.xyz,b=i1.xyz,d=normalize(b-a+1e-5); vec3 s=normalize(cross(d,abs(d.y)<.9?vec3(0,1,0):vec3(1,0,0))), u=cross(s,d);
    vec3 n=s*position.x+u*position.z, w=mix(a,b,position.y)+n*i0.w; vS=position.y; vY=w.y; vPu=i1.w; vA=i2; vB=i3;
    vec4 mv=viewMatrix*vec4(w,1.); vP=mv.xyz; vN=mat3(viewMatrix)*n; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform float uT; varying vec3 vP,vN; varying vec4 vA,vB; varying float vS,vY,vPu;
  ${GLSL_ENV}
  void main(){ vec3 N=normalize(vN),V=normalize(-vP); if(dot(N,V)<0.) N=-N; float k=smoothstep(.44,.56,vS);
    vec3 col=mix(vA.rgb,vB.rgb,k); vec3 c=uCr>.5?chrome(N,V,mix(col,vec3(.66,.78,1.),.9),envTint(vY),vec3(0.)):glass(N,V,col,envTint(vY),vA.a,vB.a,vec3(0.),uT);
    float f=fract(vS-uT*1.6); c+=(col+.35)*vPu*exp(-pow((f-.5)*7.,2.))*2.6*mix(.35,1.,uLg);
    gl_FragColor=vec4(c,1.); }`,
});

// 0=光 1=輪 2=火花 3=泡 4=煙 5=稲妻 6=十字の閃光 7=HPバー 8=文字 9=六角 10=結晶片 11=しずく
// 12=三日月の斬撃 13=炎 14=p軌道 15=伸びる結晶 16=渦 17=液体(0=噴き上がる柱 1=寄せる波) 18=光の柱 19=光の刃 20=とげの閃光 21=流体(0=火球 1=墨・煙)
const sprMat = o => new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, depthTest: o.depth, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `attribute vec4 i0,i1,i2,i3; varying vec2 vQ; varying vec4 vC,vD; varying float vT; varying vec4 vB;
  void main(){ vQ=position.xy; vC=i2; vD=i3; vT=i1.w; vB=i1; vec4 a=viewMatrix*vec4(i0.xyz,1.); float z=i0.w; vec2 q=position.xy;
    if(vT==2.||vT==5.){ vec4 b=viewMatrix*vec4(i1.xyz,1.); vec2 d=b.xy-a.xy; float L=length(d); d=L>1e-4?d/L:vec2(0,1); vec2 p=vec2(-d.y,d.x);
      vec3 m=mix(a.xyz,b.xyz,q.y*.5+.5); m.xy+=p*q.x*z+d*q.y*z*(vT==5.?.35:1.); a.xyz=m; }
    else { float c=cos(i3.y),s=sin(i3.y); vec2 e=vec2(1.); if(vT==7.) e=vec2(1.,.13); if(vT==8.) e=vec2(1.,i1.z); if(vT==0.&&i3.w>0.) e=vec2(1.,i3.w); if(vT==18.) e=vec2(i1.x>0.?i1.x:.34,1.); if(vT==19.) e=vec2(.20,1.); if(vT==23.) e=vec2(i1.x>0.?i1.x:.62,1.); if(vT==24.) e=vec2(i1.x,1.); if(vT>11.&&i1.z>0.) e.y*=i1.z;
      q*=e*z; a.xy+=mat2(c,s,-s,c)*q; }
    gl_Position=projectionMatrix*a; }`,
  fragmentShader: `uniform float uT,uTh; uniform sampler2D uAtlas; varying vec2 vQ; varying vec4 vC,vD; varying float vT; varying vec4 vB;
  float hex(vec2 p){p=abs(p);return max(dot(p,vec2(.866,.5)),p.y);}
  float h1(float n){return fract(sin(n*127.1)*43758.5453);}
  float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
  float fb(vec2 p){return vn(p)*.53+vn(p*2.03+5.2)*.30+vn(p*4.1+1.7)*.17;}
  float big(int T,vec2 q,float r,float k,float ex,inout vec3 c){ float a=0.,an=atan(q.y,q.x);
    if(T==12){ float e=length(q-vec2(-.34,0.)); float m=smoothstep(.97,.91,r)*smoothstep(.84,.95,e); float u=an/1.9,h=mix(-1.1,1.9,min(k*1.7,1.)); m*=smoothstep(h,h-.12,u)*smoothstep(h-1.7,h-.3,u); a=m*(1.1+1.2*smoothstep(.80,.95,r)); c=mix(c,vec3(1.),smoothstep(.84,.95,r)*.7*m); }
    else if(T==13){ float y=q.y*.5+.5,x=q.x+.20*y*sin(y*6.-uT*15.+ex*40.)+.08*y*sin(y*15.-uT*27.+ex*9.); float w=.62*pow(max(1.-y,0.),.75)*smoothstep(-.06,.26,y); float d=abs(x)/max(w,.001); a=smoothstep(1.,.25,d)*smoothstep(.0,.08,y); c=mix(c,vec3(1.)+c*.5,smoothstep(.55,.0,d)*smoothstep(.75,.15,y)*.8*smoothstep(.15,.5,max(c.r,max(c.g,c.b)))); }
    else if(T==14){ float l=abs(q.y)/max(r,.001),d=r-.96*l*l; a=smoothstep(.0,-.34,d)*.55+smoothstep(.07,.0,abs(d+.03))*1.1*step(.05,r); if(q.y<0.&&ex<.5) c=c.brg; }
    else if(T==15){ float g=1.-pow(1.-min(k*3.2,1.),3.),y=(q.y*.5+.5)/max(g,.01); if(y>1.) return 0.; float ts=.62+.16*h1(ex*9.),u=max((y-ts)/(1.-ts),0.); float hw=.66*(y<ts?mix(.70,1.,y/ts):1.-u); float x=(q.x-(h1(ex*5.)-.5)*.5*u)/max(hw,.001); a=smoothstep(1.02,.96,abs(x)); float e1=-.34+.2*h1(ex*3.),e2=.30+.2*h1(ex*7.); float f=x<e1?.62:x<e2?1.05:.30; f*=.62+.5*y; float ed=smoothstep(.07,.0,min(abs(x-e1),abs(x-e2)))*.7+smoothstep(.14,.0,1.-abs(x))*.8; c=c*f*1.1+(c*.4+.6)*ed*.75+(c*.6+.4)*pow(max(1.-abs(x-.0)*1.6,0.),3.)*.35; a*=.92; }
    else if(T==16){ float w=.5+.5*cos(an*3.+log(max(r,.02))*7.); a=(pow(w,2.6)*.95+.10)*smoothstep(1.,.55,r)*smoothstep(.02,.30,r)+.5*pow(max(1.-r*2.2,0.),2.); c=mix(c,vec3(1.),pow(w,9.)*.55); }
    else if(T==17){ float y=q.y*.5+.5,e,sh; float ev=pow(max(sin(min(k*1.12,1.)*3.1416),0.),.55);
      if(vB.x<.5){ float n=fb(vec2(q.x*2.6+ex*30.,y*2.2-uT*2.6)); float tp=ev*(.70+.30*exp(-q.x*q.x*5.))*(.30+1.25*fb(vec2(q.x*7.5+ex*50.,uT*2.2))); float yy=y/max(ev,.05); float w=.17+.18*n-.05+.50*pow(max(1.-yy,0.),5.)+.62*smoothstep(.30,1.,yy)*ev; e=min(min(w-abs(q.x),(tp-y)*1.3),(y-.015-.075*pow(q.x/max(w,.05),2.))*1.6); sh=fb(vec2(q.x*7.+n*1.5,y*2.4-uT*4.5)); }
      else { float cx=mix(-1.25,1.05,k),d=q.x-cx-.26*smoothstep(.25,.95,y); float H=(.90*(d>0.?exp(-d*d*30.):exp(-d*d*2.8))+.05*exp(-d*d*1.2)*sin(q.x*15.-uT*12.))*ev*smoothstep(-1.,-.45,q.x)*smoothstep(1.,.75,q.x)-.01; e=min(H-y,(y-.01-.07*q.x*q.x)*1.6); sh=fb(vec2(d*3.2-uT*2.4+ex*9.,y*5.5+d*2.4)); }
      a=smoothstep(0.,.03,e)*.93; c=c*(.26+1.0*sh)+vec3(1.)*(pow(sh,5.)*.85+smoothstep(.06,.0,e)*.34)+c*smoothstep(.0,.5,y)*.25; }
    else if(T==18){ float x=abs(q.x),e=exp(-x*x*16.)*.55+exp(-x*x*240.)*1.3; a=e*(vB.x>0.?smoothstep(1.,.90,abs(q.y)):smoothstep(-1.,-.94,q.y)*pow(max(1.-(q.y*.5+.5),0.),.8)*1.2); c=mix(c,vec3(1.1),exp(-x*x*200.)*.8); a*=.8+.2*sin(q.y*26.-uT*34.); }
    else if(T==19){ float h=-1.+2.05*(1.-pow(1.-min(k*3.,1.),2.)),tl=-1.+2.05*pow(max(k-.30,0.)/.70,1.6),dh=h-q.y; float x=abs(q.x),on=step(0.,dh)*smoothstep(tl-.05,tl+.5,q.y); float w=.58*smoothstep(0.,.60,dh)*smoothstep(tl-.05,tl+.9,q.y); float co=smoothstep(w,w*.45,x)*step(.001,w); a=co*1.5+exp(-x*3.4)*smoothstep(1.,.7,x)*on*.75; c=mix(c*1.15,mix(vec3(1.3),c*1.5+vec3(.34,.24,.08),step(.5,ex)),smoothstep(w*.75,w*.1,x)*.9); }
    else if(T==20){ float n=14.,z=an/6.2832*n,id=floor(z),f=abs(fract(z)-.5)*2.; float len=(.48+.50*h1(id+ex*31.)); float R=mix(len,.34,f); a=smoothstep(R,R-.10,r)*(.35+.9*smoothstep(.1,.5,r)); c=mix(c,vec3(1.),smoothstep(.55,.15,r)); }
    else if(T==21){ vec2 sd=vec2(ex*37.,ex*91.); float rd=.30+.66*(1.-pow(1.-k,3.)); float w=fb(q*2.1+sd+vec2(0.,-uT*.5)); vec2 wp=q*2.7+sd*1.7+(w-.5)*1.9+vec2(0.,-k*1.4); float n=fb(wp),n2=fb(wp+vec2(-.13,.17)); float d=r/rd; float ds=smoothstep(1.02,.45,d+(n-.5)*1.15)*smoothstep(1.,.86,r); ds*=smoothstep(k*1.15-.30,k*1.15-.02,n+.22*(1.-d)); float sh=clamp(.52+(n-n2)*4.5,0.,1.);
      if(vB.x<.5){ float ht=clamp((n*1.35+.22)*(1.30-d*.70)-k*1.0,0.,1.); vec3 b=c; c=mix(b*.16,b,smoothstep(.02,.34,ht)); c=mix(c*1.15,vec3(.85)+b*.8,smoothstep(.62,1.05,ht)); a=ds*(.55+ht*.75); }
      else { c=c*(.30+1.05*sh)+(vec3(.55)+c*.5)*pow(sh,5.)*.42; a=ds*.95; } }
    else if(T==22){ float w=uT*(4.5+6.*h1(ex*3.1))+ex*60.,cs=cos(w),x=q.x/max(abs(cs),.06); vec2 z=vec2(x,q.y); float e=max(max(abs(z.x)*1.05+z.y*(h1(ex*5.)-.5)*.9,abs(z.y)*1.05+z.x*(h1(ex*7.)-.5)*.9),(abs(z.x)+abs(z.y))*(.62+.2*h1(ex*9.))); a=smoothstep(1.,.90,e); float wr=vn(vec2(x*3.+ex*9.,q.y*3.)); float gl=pow(abs(sin(w+ex*8.+wr*1.1)),10.); c=c*(.20+.62*abs(cs)+.35*wr)+vec3(1.7,1.25,.55)*gl*(.35+wr); }
    else if(T==23){ float u=an/1.72*(vB.y>.5?-1.:1.); if(abs(u)>1.) return 0.; float th=.60*pow(max(1.-u*u,0.),.85)+.002,e=(.95-r)/th; if(e<0.||e>1.) return 0.;
      float hd=mix(-1.15,1.30,1.-pow(1.-min(k*3.4,1.),2.)); float st=vn(vec2(r*30.+ex*40.,an*1.2-k*2.5))*.55+vn(vec2(r*74.+ex*9.,an*1.9-k*4.))*.45; float ds=smoothstep(k*1.35-.50,k*1.35-.12,st+.42*(1.-e)); float ed=smoothstep(.11,.0,e)*smoothstep(.0,.015,e);
      a=smoothstep(hd,hd-.14,u)*ds*(pow(1.-e,1.8)*(.18+1.35*st*st*1.5)+ed*1.25); c=mix(c*(.35+1.1*st),c*1.35+vec3(.16,.11,.03),pow(1.-e,4.)); c=mix(c,vec3(1.35,1.24,.98),ed*.75); }
    else if(T==24){ float u=(vB.y>.5?-q.y:q.y)*.5+.5,al=(1.-u)*2./max(vB.x,.01),x=abs(q.x); u=1.-u; // 太い光線：流れる筋のある芯と、ゆらぐふち
      float hd=min(k*7.,1.3),th=(k<.5?1.:pow(max(1.-(k-.5)*2.,0.),.6))*smoothstep(-.01,.05,u)*(1.+.10*sin(al*.9-uT*26.+ex*9.)); float n=fb(vec2(al*.55-uT*11.,q.x*3.2+ex*40.)),n2=fb(vec2(al*1.7-uT*19.,q.x*7.+ex*17.)); float e=x/max(th*(.50+.34*n),.001);
      float bd=smoothstep(1.,.62,e),co=smoothstep(.44,.08,e+(n2-.5)*.45),on=smoothstep(hd,hd-.10,u)*smoothstep(1.,.93,u); a=(exp(-x*x*3.6)*.26*th*smoothstep(1.,.7,x)+bd*(.22+.95*n2*n2*1.8)+co*.5)*on; c=mix(c*(.45+1.1*n),c*.75+vec3(.72),co*co); }
    else if(T==25){ float g=1.-pow(1.-min(k*12.,1.),3.),y=(q.y*.5+.5)/max(g,.01); if(y>1.) return 0.; // 巨大な単結晶：中に立方格子が透け、光の帯がのぼり、最後はかけらになって散る
      float as=max(vB.z,1.),tx=(h1(ex*3.)-.5)*.55,yl=.66+.10*h1(ex*5.),yr=.74+.10*h1(ex*7.),hw=.64*mix(.66,1.,smoothstep(0.,.42,y)),ul=max((y-yl)/(1.-yl),0.),ur=max((y-yr)/(1.-yr),0.);
      float xl=mix(-hw,tx,ul),xr=mix(hw,tx,ur),in_=min(q.x-xl,xr-q.x); if(in_<0.) return 0.; a=smoothstep(0.,.016,in_);
      float um=max((y-min(yl,yr)+.05)/(1.05-min(yl,yr)),0.),e1=mix(-.30*hw/.64,tx,um),e2=mix(.24*hw/.64,tx,um),f=q.x<e1?.58:q.x<e2?1.:.30; float ly=y*as;
      float n=fb(vec2(q.x*2.6+ex*19.,ly*1.15+ex*7.)),n2=fb(vec2(q.x*6.+ex*11.+ly*1.7,ly*3.1)); vec2 lp=vec2(q.x*3.1+ly*.42,ly*2.35-q.x*.55); vec2 lf=abs(fract(lp)-.5); float gr=smoothstep(.055,.0,min(lf.x,lf.y))*.55+smoothstep(.16,.0,length(lf))*1.5;
      float sw=exp(-pow((y-mod(k*2.3+ex,1.)*1.5+.25)*5.5,2.)),sw2=exp(-pow((y+q.x*.18-k*2.6+.15)*9.,2.)); float ed=smoothstep(.035,.0,min(abs(q.x-e1),abs(q.x-e2)))*.85+smoothstep(.075,.0,in_)*1.0;
      vec3 b=c*(.10+.95*n*n+.30*y)*f+(c+vec3(.0,.10,.34))*pow(n2,3.)*1.0*f; b+=(c*.5+vec3(.03,.22,.75))*gr*(.07+.95*sw)*(.35+.65*f); b+=(c*.4+vec3(.10,.34,.95))*ed*(.42+.9*sw); b+=vec3(.45,.72,1.3)*sw2*(.15+.55*f); c=mix(b,vec3(.75,1.15,2.1),smoothstep(.085,.0,k)*.9);
      float dk=max((k-.74)/.26,0.); if(dk>0.){ vec2 cp=vec2(q.x*4.6+ly*.9,ly*2.3-q.x*1.3),id=floor(cp); float t=h2(id+ex*9.)*.62+(1.-y)*.36; a*=step(dk*1.06,t); c+=vec3(.5,.9,1.6)*smoothstep(.12,.0,t-dk*1.06); } a*=mix(.96,.80,smoothstep(.10,.3,y)*smoothstep(.62,.35,y)*max(vB.x,0.)); }
    return a; }
  void main(){ float r=length(vQ),a=0.; vec3 c=vC.rgb; float add=vD.z; int T=int(vT+.5);
    if(T==0){ a=pow(max(1.-r,0.),2.2); }
    else if(T==1){ float w=.05+.13*(1.-vD.x); float e=abs(r-.84); a=smoothstep(w,0.,e)+.35*smoothstep(.84,.2,abs(r-.42))*step(r,.84)*(1.-vD.x)*.4; }
    else if(T==2){ a=pow(max(1.-abs(vQ.x),0.),2.)*smoothstep(-1.,.8,vQ.y)*smoothstep(1.,.85,vQ.y); c=mix(c,vec3(1.),a*.5); }
    else if(T==3){ float e=smoothstep(1.,.93,r); a=e*(.08+.75*smoothstep(.62,.98,r))+e*.9*smoothstep(.24,.12,length(vQ-vec2(-.42,.45))); }
    else if(T==4){ a=pow(max(1.-r,0.),1.4)*.55; }
    else if(T==5){ float e=abs(vQ.x); a=smoothstep(1.,0.,e)*.75+smoothstep(.20,.05,e)*1.5; c=mix(c*1.25,vec3(1.5),smoothstep(.20,.0,e)); }
    else if(T==6){ vec2 p=abs(vQ); a=max(0.,1.-r)*(.02/(p.x*p.y+.02))*1.1; a*=smoothstep(1.,.6,r); }
    else if(T==7){ vec2 p=vec2(vQ.x,vQ.y*.13); float o=length(max(abs(p)-vec2(.90,.03),0.)); float bg=smoothstep(.095,.07,o); float x=(vQ.x+.93)/1.86; float f=step(x,vD.x)*smoothstep(.062,.045,o);
      vec3 k=mix(vec3(.01,.008,.02),c*(1.+.5*vQ.y),f); gl_FragColor=vec4(k*bg*vC.a,bg*vC.a*.85); return; }
    else if(T==8){ vec2 u=vB.xy+(vQ*.5+.5)*vec2(vD.x,vD.w); vec4 tx=texture2D(uAtlas,u); float t=tx.a; vec3 s=tx.rgb; a=t*vC.a; gl_FragColor=vec4(c*s*a,a); return; }
    else if(T==9){ float h=hex(vQ),w=fwidth(h)*1.6; a=smoothstep(w,0.,abs(h-.86))+.32*smoothstep(.10,.0,abs(h-.86))+.07*step(h,.86)+.35*smoothstep(w,.0,abs(h-.70)); }
    else if(T==10){ float h=max(abs(vQ.x)*1.7+abs(vQ.y)*.62,abs(vQ.y)); a=smoothstep(1.,.9,h); c*=(vQ.x>0.?.45:1.2)+.5*step(vQ.y,vQ.x*.6); }
    else if(T==11){ vec2 p=vQ; float d=length(vec2(p.x*(1.45+.35*p.y),p.y)); a=smoothstep(.96,.86,d); c=c*(.25+1.1*smoothstep(.35,1.,d))+1.4*smoothstep(.26,.12,length(p-vec2(-.24,.28))); }
    if(T>11) a=big(T,vQ,r,vD.x,vD.w,c);
    a*=vC.a;
    if(uTh>2.5){ bool kp=T==13||T==14||T==15||T==17||T==21||T==22||T==23||T==25; if(T>11&&!kp) c=vC.rgb; if(T==23||T==22){ c*=.70; a*=1.7; } float mn=kp?0.:min(c.r,min(c.g,c.b)),mx=max(c.r,max(c.g,c.b)); if(mx<.02&&add<.5) a*=.30; else { c/=max(1.,mx); c=mix(c,vec3(.14,.30,.58),smoothstep(.50,.92,mn)); a=min(a*(T==0?.60:.92),1.); } add=0.; } // 白地では光を足せないので、色で塗る
    gl_FragColor=vec4(c*a,a*(1.-add)); }`,
});

// 結晶（石英・ミョウバン・岩塩の形）
function facetMat() { return new THREE.ShaderMaterial({ uniforms: U,
  vertexShader: `attribute vec3 aCol; varying vec3 vP,vW,vC; varying float vL; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vL=position.y; vC=aCol; vec4 m=viewMatrix*w; vP=m.xyz; gl_Position=projectionMatrix*m; }`,
  fragmentShader: `uniform float uT; varying vec3 vP,vW,vC; varying float vL; ${GLSL_ENV}
  void main(){ vec3 N=normalize(cross(dFdx(vP),dFdy(vP))),V=normalize(-vP); if(dot(N,V)<0.)N=-N; float nv=dot(N,V); vec3 tint=envTint(vW.y); vec3 R=reflect(-V,N);
    float f=pow(1.-nv,3.); float k=smoothstep(0.,1.5,vL); vec3 c=vC*vC*(.03+.10*max(dot(N,normalize(vec3(-.4,.7,.5))),0.)+.20*k*k)+env(R,tint)*(.07+.75*f)*(vC*.6+.4)+vC*pow(max(dot(N,normalize(vec3(.5,-.5,.6))),0.),4.)*.45;
    float sp=step(.996,hash(floor(vW*14.)))*(.5+.5*sin(uT*3.+vW.x*9.)); c+=vC*sp*3.;
    c*=mix(.95,.16,smoothstep(1.,11.,-vW.z)); c+=tint*.05*smoothstep(3.,11.,-vW.z); gl_FragColor=vec4(c,1.); }` }); }
function quartz() { const p = [], add = (a, b, c) => p.push(...a, ...b, ...c), n = 6, r = .34, h = 1, k = (i, y, s = 1) => { const a = i / n * Math.PI * 2; return [Math.cos(a) * r * s, y, Math.sin(a) * r * s]; }; for (let i = 0; i < n; i++) { const a = k(i, 0, .9), b = k(i + 1, 0, .9), c = k(i, h), d = k(i + 1, h); add(a, c, b); add(b, c, d); add(c, [0.04, h + .52, .02], d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; }

const planeMat = fs => new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `uniform float uT; varying vec3 vW; ${fs.v || ''} void main(){ vec3 p=(modelMatrix*vec4(position,1.)).xyz; ${fs.d || ''} vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `uniform float uT; varying vec3 vW; ${fs.f}` });

// 光のリボン：3次ベジェ曲線（らせんも可）に沿って走る帯。i0=始点,太さ i1=制御1,頭 i2=制御2,尾 i3=終点,質感 i4=色,濃さ i5=らせん(半径,回転数,位相,終わりの半径)
const ribGeo = new THREE.PlaneGeometry(1, 1, 96, 1);
const ribMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `attribute vec4 i0,i1,i2,i3,i4,i5; varying vec4 vC; varying vec2 vQ; varying float vS,vD;
  vec3 B(float u){ float m=1.-u; return m*m*m*i0.xyz+3.*m*m*u*i1.xyz+3.*m*u*u*i2.xyz+u*u*u*i3.xyz; }
  vec3 P(float u){ vec3 p=B(u); if(abs(i5.y)>.001){ vec3 t=normalize(B(min(u+.02,1.02))-B(u-.02)+vec3(1e-4,0.,0.)),n=normalize(cross(t,vec3(.0,.13,1.))),b=cross(t,n); float a=i5.z+i5.y*6.2832*u,r=mix(i5.x,i5.w,u); p+=(n*cos(a)+b*sin(a))*r; } return p; }
  void main(){ float s=position.x+.5,u=mix(i2.w,i1.w,s); vec3 w0=P(u); vec4 a=viewMatrix*vec4(w0,1.),b=viewMatrix*vec4(P(u+.008),1.); vec2 d=b.xy/-b.z-a.xy/-a.z; float L=length(d); d=L>1e-7?d/L:vec2(1.,0.); bool ev=i3.w>.27&&i3.w<.5; float W=i0.w*(ev?smoothstep(0.,.05,s)*smoothstep(1.,.96,s):smoothstep(0.,.55,s)*smoothstep(1.,.90,s))*step(.002,i1.w-i2.w); a.xy+=vec2(-d.y,d.x)*position.y*W*2.; vC=i4; vQ=vec2(s,position.y*2.); vS=i3.w; vD=w0.z; gl_Position=projectionMatrix*a; }`,
  fragmentShader: `uniform float uT,uTh; varying vec4 vC; varying vec2 vQ; varying float vS,vD; void main(){ float y=abs(vQ.y),g=exp(-y*y*4.5)*smoothstep(1.,.7,y),k=smoothstep(.30,.05,y); float fl=.82+.18*sin(vQ.x*46.-uT*38.); vec3 c; bool ev=vS>.27&&vS<.5; float a=vC.a*(ev?smoothstep(0.,.06,vQ.x)*mix(.30,1.15,smoothstep(-.1,1.5,vD)):smoothstep(0.,.25,vQ.x)),add=1.;
    if(vS<.5){ c=(vC.rgb*g*1.25+mix(vC.rgb,vec3(1.25),vS>.2?.22:.58)*k*.9)*fl; if(uTh>2.5){ float m=max(vC.r,max(vC.g,vC.b)),mn=min(vC.r,min(vC.g,vC.b)); c=mix(vC.rgb/max(m,1.),vec3(.14,.30,.58),smoothstep(.5,.92,mn)); a*=max(g*.8,k); add=0.; } }
    else { float q=vQ.y*.5+.5; float e=smoothstep(1.,.86,y); c=vC.rgb*(.35+.9*q)+vec3(1.)*pow(q,7.)*.55; a*=e; add=0.; }
    float al=clamp(a,0.,1.); gl_FragColor=add>.5?vec4(c*a,0.):vec4(c*al,al); }` });
export class Gfx {
  constructor(canvas) {
    this.cv = canvas; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.autoClear = false; r.info.autoReset = true;
    this.sc = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(20, 2, 1, 200); this.view = { x: 0, y: 0, h: 12 }; this.to = { x: 0, y: 0, h: 12 }; this.pan = 1;
    this.t = 0; this.shakeA = 0; this.flashA = 0; this.flashC = [1, 1, 1]; this.shocks = []; this.quality = 1; this.kS = this.kF = 1; /* 設定：揺れと点滅の強さ */ this.dpr = Math.min(2, window.devicePixelRatio || 1); this.bgpow = [0, 0, 0]; this.temp = 25; this.ms = 16; this.slow = 0;
    this.atoms = new Batch(quad, atomMat, 5200, [4, 4, 4, 4]); this.bonds = new Batch(cyl, bondMat, 6000, [4, 4, 4, 4]);
    this.spr = new Batch(quad, sprMat({ depth: true }), 5200, [4, 4, 4, 4]); this.hud = new Batch(quad, sprMat({ depth: false }), 900, [4, 4, 4, 4]); this.rib = new Batch(ribGeo, ribMat, 360, [4, 4, 4, 4, 4, 4]); this.rib.mesh.renderOrder = 8; this.sc.add(this.rib.mesh);
    this.atoms.mesh.renderOrder = 1; this.bonds.mesh.renderOrder = 1; this.spr.mesh.renderOrder = 8; this.hud.mesh.renderOrder = 9;
    this.sc.add(this.atoms.mesh, this.bonds.mesh, this.spr.mesh, this.hud.mesh);
    this.mols = {}; for (const id in MOLS) this.mols[id] = this.prep(id, MOLS[id]);
    this.mols.mno4 = this.prep('kmno4', { a: [['Mn', 0, 0, 0], ['O', .94, .94, .94], ['O', -.94, -.94, .94], ['O', -.94, .94, -.94], ['O', .94, -.94, -.94]], b: [[0, 1, 1.5], [0, 2, 1.5], [0, 3, 1.5], [0, 4, 1.5]] });
    this.mols.cr2o7 = this.prep('cr2o7', { a: [['O', 0, .5, 0], ['Cr', 1.58, -.3, 0], ['Cr', -1.58, -.3, 0], ['O', 2.9, .5, .3], ['O', 1.8, -1.2, 1.3], ['O', 1.6, -1.1, -1.4], ['O', -2.9, .5, .3], ['O', -1.8, -1.2, 1.3], ['O', -1.6, -1.1, -1.4]], b: [[0, 1, 1], [0, 2, 1], [1, 3, 1.5], [1, 4, 1.5], [1, 5, 1.5], [2, 6, 1.5], [2, 7, 1.5], [2, 8, 1.5]] });
    this.mols.clo = this.prep('clo', { a: [['Cl', -.8, 0, 0], ['O', .9, 0, 0]], b: [[0, 1, 1]] });
    this.mols.oh = this.prep('oh', { a: [['O', -.3, 0, 0], ['H', .66, 0, 0]], b: [[0, 1, 1]] });
    this.atlas(); this.env(); this.post(); this.resize(); this.rx = new RxGL(this.sc, U); this.rx.warm(r, this.sc, this.cam);
  }
  // ---- 分子の前処理 ----
  prep(id, m) {
    const n = m.a.length, tc = TINTED[id] || {}, A = { n, p: new Float32Array(n * 3), r: new Float32Array(n), c: new Float32Array(n * 3), m: new Float32Array(n), ph: new Float32Array(n), el: [], b: [], tmp: new Float32Array(n * 3) }; let ext = 0;
    m.a.forEach((a, i) => { const e = EL[a[0]] || EL.C, c = lin(tc[a[0]] || e[0]); A.p.set([a[1], a[2], a[3]], i * 3); A.r[i] = e[1]; A.c.set(c, i * 3); A.m[i] = id === 'diamond' ? 0 : e[2]; A.ph[i] = (i * 2.399) % 6.28; A.el.push(a[0]); ext = Math.max(ext, Math.hypot(a[1], a[2]) + e[1], Math.abs(a[3]) * .9 + e[1]); });
    if (RK[id]) for (let i = 0; i < n; i++) A.r[i] *= RK[id];
    A.ext = Math.max(ext, .95);
    const P = i => new V3(m.a[i][1], m.a[i][2], m.a[i][3]);
    for (const [i, j, o] of m.b) { const a = P(i), d = P(j).sub(a); let off = null; for (const [k, l] of m.b) { let q = -1; if (k === i && l !== j) q = l; else if (l === i && k !== j) q = k; else if (k === j && l !== i) q = l; else if (l === j && k !== i) q = k; if (q < 0) continue; const w = P(q).sub(a), nn = new V3().crossVectors(d, w); if (nn.length() > .15) { off = new V3().crossVectors(nn, d).normalize(); break; } }
      if (!off) off = new V3().crossVectors(d, Math.abs(d.z) < Math.abs(d.y) ? new V3(0, 0, 1) : new V3(0, 0, 1)).normalize(); const mid = a.clone().addScaledVector(d, .5); if (off.dot(mid) > 0) off.negate(); A.b.push({ i, j, o, x: off.x, y: off.y, z: off.z }); }
    return A;
  }
  gel(id, col) { // ゼリー状の沈殿
    if (this.mols[id]) return; const a = [], R = (i, k) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1 + 1) % 1;
    for (let i = 0; i < 26; i++) { const h = Math.pow(R(i, 1), 1.3), r = (1 - h * .75) * 1.9 * Math.sqrt(R(i, 2)), an = i * 2.4; a.push(['H', Math.cos(an) * r, h * 2.6 - 1.3, Math.sin(an) * r * .7]); }
    const m = this.prep(id, { a, b: [] }), c = lin(col); for (let i = 0; i < m.n; i++) { m.c.set(c.map(v => v * (.55 + .7 * R(i, 5))), i * 3); m.r[i] = .42 + .34 * R(i, 4); } this.mols[id] = m;
  }
  // 分子を描く。o: s大きさ ry,rx,rz回転 rim縁の色 flash glow pulse heat frost vib asm(組み立て0-1) sx伸び
  mol(id, x, y, z, o = {}) {
    const m = this.mols[id]; if (!m) return; const s = (o.s || 1.6) * .5 / m.ext, t = this.t, ry = o.ry || 0, rx = o.rx || 0, rz = o.rz || 0;
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz), vib = (o.vib == null ? .035 : o.vib), asm = o.asm == null ? 1 : o.asm, ax = o.sx || 1, ay = o.sy || 1;
    const rim = o.rim || [0, 0, 0], B = this.atoms, D = B.d, W = m.tmp, gl = o.glow == null ? .35 : o.glow, col = o.col, aa = o.aa; let ia = 1 - asm;
    for (let i = 0; i < m.n && B.n < B.cap; i++) {
      let px = m.p[i * 3], py = m.p[i * 3 + 1], pz = m.p[i * 3 + 2]; if (o.shear) px += py * o.shear; const v = 1 + vib * Math.sin(t * 7.3 + m.ph[i]) / (.6 + Math.hypot(px, py, pz) * .5); px *= v; py *= v; pz *= v;
      if (aa) { ia = 1 - aa[i]; if (ia >= 1) { W[i * 3] = x; W[i * 3 + 1] = y; W[i * 3 + 2] = z; continue; } }
      if (ia > 0) { const k = ia * ia * 5 * m.ext, a = m.ph[i] + ia * 5; px += Math.cos(a) * k; py += Math.sin(a * 1.3) * k; pz += Math.sin(a) * k * .5; }
      let X = px * cz - py * sz, Y = px * sz + py * cz, Z = pz; let Y2 = Y * cx - Z * sx, Z2 = Y * sx + Z * cx; const X3 = X * cy + Z2 * sy, Z3 = -X * sy + Z2 * cy;
      if (o.split) Y2 += (i < m.n / 2 ? 1 : -1) * o.split * m.ext;
      const wx = x + X3 * s * ax, wy = y + Y2 * s * ay, wz = z + Z3 * s; W[i * 3] = wx; W[i * 3 + 1] = wy; W[i * 3 + 2] = wz;
      const k = B.n++ * 16; D[k] = wx; D[k + 1] = wy; D[k + 2] = wz; D[k + 3] = m.r[i] * s * (o.rk || 1) * (ia > 0 ? 1 - ia * .5 : 1);
      if (col) { D[k + 4] = col[0]; D[k + 5] = col[1]; D[k + 6] = col[2]; } else { D[k + 4] = m.c[i * 3]; D[k + 5] = m.c[i * 3 + 1]; D[k + 6] = m.c[i * 3 + 2]; } D[k + 7] = gl;
      D[k + 8] = rim[0]; D[k + 9] = rim[1]; D[k + 10] = rim[2]; D[k + 11] = o.flash || 0; D[k + 12] = m.m[i]; D[k + 13] = o.heat || 0; D[k + 14] = o.frost || 0; D[k + 15] = 1;
    }
    if (asm < .62) return; let g = asm < 1 ? (asm - .62) / .38 : 1; const C = this.bonds, E = C.d, pu = o.pulse || 0;
    for (const b of m.b) {
      if (o.split > .06 && b.o === 0) continue;
      if (aa) { g = (Math.min(aa[b.i], aa[b.j]) - .9) * 10; if (g <= 0) continue; }
      const i = b.i * 3, j = b.j * 3; let ox = b.x * cz - b.y * sz, oy = b.x * sz + b.y * cz, oz = b.z; const oy2 = oy * cx - oz * sx, oz2 = oy * sx + oz * cx; ox = ox * cy + oz2 * sy; oz = -(b.x * cz - b.y * sz) * sy + oz2 * cy; oy = oy2;
      const rod = (off, r, gg) => { if (C.n >= C.cap) return; const k = C.n++ * 16, q = off * s; E[k] = W[i] + ox * q; E[k + 1] = W[i + 1] + oy * q; E[k + 2] = W[i + 2] + oz * q; E[k + 3] = r * s * g; E[k + 4] = W[j] + ox * q; E[k + 5] = W[j + 1] + oy * q; E[k + 6] = W[j + 2] + oz * q; E[k + 7] = pu + (gg > 1 ? .25 : 0);
        E[k + 8] = m.c[i] * .8 + .08; E[k + 9] = m.c[i + 1] * .8 + .08; E[k + 10] = m.c[i + 2] * .8 + .08; E[k + 11] = gl * gg; E[k + 12] = m.c[j] * .8 + .08; E[k + 13] = m.c[j + 1] * .8 + .08; E[k + 14] = m.c[j + 2] * .8 + .08; E[k + 15] = m.m[b.i] * .5; };
      if (b.o === 0) rod(0, .06, .5); else if (b.o === 1) rod(0, .15, 1); else if (b.o === 2) { rod(.17, .10, 1.2); rod(-.17, .10, 1.2); } else if (b.o === 3) { rod(0, .085, 1.2); rod(.25, .085, 1.2); rod(-.25, .085, 1.2); } else { rod(0, .13, 1); rod(.27, .06, 2.6); }
    }
  }
  atom(x, y, z, r, c, o = {}) { const B = this.atoms; if (B.n >= B.cap) return; const k = B.n++ * 16, D = B.d, m = o.rim || [0, 0, 0]; D[k] = x; D[k + 1] = y; D[k + 2] = z; D[k + 3] = r; D[k + 4] = c[0]; D[k + 5] = c[1]; D[k + 6] = c[2]; D[k + 7] = o.glow == null ? .6 : o.glow; D[k + 8] = m[0]; D[k + 9] = m[1]; D[k + 10] = m[2]; D[k + 11] = o.flash || 0; D[k + 12] = o.metal || 0; D[k + 13] = o.heat || 0; D[k + 14] = o.frost || 0; D[k + 15] = 1; }
  // 板を1枚描く
  rb(p, w, hd, tl, c, a, h, st = 0) { const B = this.rib; if (B.n >= B.cap || hd - tl < .002) return; const D = B.d, o = B.n++ * 24; for (let i = 0; i < 4; i++) { D[o + i * 4] = p[i][0]; D[o + i * 4 + 1] = p[i][1]; D[o + i * 4 + 2] = p[i][2] || 0; } D[o + 3] = w; D[o + 7] = hd; D[o + 11] = tl; D[o + 15] = st; D[o + 16] = c[0]; D[o + 17] = c[1]; D[o + 18] = c[2]; D[o + 19] = a; D[o + 20] = h ? h[0] : 0; D[o + 21] = h ? h[1] : 0; D[o + 22] = h ? h[2] : 0; D[o + 23] = h ? h[3] : 0; }
  crystal(v) { U.uCr.value = v ? 1 : 0; } // 分子の見た目：0 ふつう　1 クリスタル
  light(a, r) { U.uLg.value = a; U.uLr.value = r; this.la = a; } // 分子がまとう光と、表面の反射
  sp(T, x, y, z, s, c, a, p = 0, rot = 0, add = 1, ex = 0, b = null, B = this.spr) { if (B.n >= B.cap) return; if (this.lm != null && T === 0 && add > 0) a *= this.lm; const k = B.n++ * 16, D = B.d; D[k] = x; D[k + 1] = y; D[k + 2] = z; D[k + 3] = s; if (b) { D[k + 4] = b[0]; D[k + 5] = b[1]; D[k + 6] = b[2]; } else D[k + 4] = D[k + 5] = D[k + 6] = 0; D[k + 7] = T; D[k + 8] = c[0]; D[k + 9] = c[1]; D[k + 10] = c[2]; D[k + 11] = a; D[k + 12] = p; D[k + 13] = rot; D[k + 14] = add; D[k + 15] = ex; }
  // ---- 文字のアトラス ----
  atlas() { this.ac_ = Object.fromEntries(Object.keys(AT).map(k => [k, lin(AT[k].c).map(v => v * 1.15 + .04)])); const c = this.ac = document.createElement('canvas'); c.width = c.height = 1024; this.ax = c.getContext('2d'); this.lab = {}; this.lx = 4; this.ly = 104; this.tex = new THREE.CanvasTexture(c); this.tex.generateMipmaps = true; this.tex.minFilter = THREE.LinearMipmapLinearFilter; this.tex.premultiplyAlpha = false; U.uAtlas.value = this.tex; Object.keys(DBF).forEach((k, i) => { const g = this.ax; g.save(); g.translate(4 + i * 100, 4); g.scale(3, 3); drawDbf(g, k, h => `rgb(${lin(h).map(v => Math.round(Math.min(1, v) * 255)).join()})`); g.restore(); this.lab['!' + k] = { u: (4 + i * 100) / 1024, v: 1 - 100 / 1024, w: 96 / 1024, h: 96 / 1024 }; }); }
  // 妨害の印（色つき）
  debuff(k, x, y, z, h, a = 1) { const L = this.lab['!' + k]; this.sp(8, x, y, z, h * .5, [1, 1, 1], a, L.w, 0, 0, L.h, [L.u, L.v, 1], this.hud); }
  text(str) { // "H2O" "Cu^2+" を下付き・上付きで描く
    if (this.lab[str]) return this.lab[str]; const g = this.ax, F = '"Alegreya Sans","Zen Kaku Gothic New",sans-serif', seg = []; const re = /\^(\d*[+-])|([A-Za-z)\]])(\d+)|(.)/g; let m; while (m = re.exec(str)) { if (m[1]) seg.push([m[1].replace('-', '−'), 1]); else if (m[2]) { seg.push([m[2], 0]); seg.push([m[3], -1]); } else seg.push([m[4], 0]); }
    const H = 60; let w = 12; for (const s of seg) { g.font = `700 ${s[1] ? 29 : 45}px ${F}`; s[2] = g.measureText(s[0]).width; w += s[2]; } w = Math.ceil(w); if (this.lx + w > 1020) { this.lx = 4; this.ly += H + 4; }
    let x = this.lx + 6; g.lineJoin = 'round'; for (const pass of [0, 1]) { x = this.lx + 6; for (const s of seg) { g.font = `700 ${s[1] ? 29 : 45}px ${F}`; const y = this.ly + 44 + (s[1] < 0 ? 8 : s[1] > 0 ? -16 : 0); if (!pass) { g.lineWidth = 8; g.strokeStyle = 'rgba(4,2,12,.85)'; g.strokeText(s[0], x, y); } else { g.fillStyle = '#fff'; g.fillText(s[0], x, y); } x += s[2]; } }
    const L = this.lab[str] = { u: this.lx / 1024, v: 1 - (this.ly + H) / 1024, w: w / 1024, h: H / 1024, ar: H / w, px: w / H }; this.lx += w + 4; this.tex.needsUpdate = true; return L;
  }
  // 属性の紋章（形はメニューのSVGと同じ）
  icon(k, x, y, z, h, a = 1) { let L = this.lab['@' + k]; if (!L) { if (this.lx + 72 > 1020) { this.lx = 4; this.ly += 64; } const g = this.ax, s = 60 / 28, p = new Path2D(AT[k].d); g.save(); g.translate(this.lx, this.ly); g.scale(s, s); g.translate(2, 2); g.lineJoin = 'round'; g.lineWidth = 3.4; g.strokeStyle = 'rgba(4,2,12,.95)'; g.stroke(p); g.fillStyle = '#fff'; g.fill(p, 'evenodd'); g.restore(); L = this.lab['@' + k] = { u: this.lx / 1024, v: 1 - (this.ly + 60) / 1024, w: 60 / 1024, h: 60 / 1024 }; this.lx += 64; this.tex.needsUpdate = true; } this.sp(8, x, y, z, h * .5, this.ac_[k], a, L.w, 0, 0, L.h, [L.u, L.v, 1], this.hud); }
  label(str, x, y, z, h, c, a = 1) { const L = this.text(str), w = h * L.px * .5; this.sp(8, x, y, z, w, c, a, L.w, 0, 0, L.h, [L.u, L.v, L.ar], this.hud); }

  // ---- 舞台 ----
  env() {
    this.sn = makeScenes({ THREE, BU }); this.sn.onSet = id => { if (THEMES[this.th] && sceneOf(this.th, this.stage) === id) this.tints(sceneTint(id)); };
    this.bgRT = new THREE.WebGLRenderTarget(960, 444, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); U.uBg.value = this.bgRT.texture; this.bgq = new THREE.Mesh(quad, this.sn.mat); this.bgq.frustumCulled = false; this.bgs = new THREE.Scene(); this.bgs.add(this.bgq); this.oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.stage = 0; this.wide = 0; this.ex = 0;
    this.bases();
  }
  bases() {
    const LA = (p, n = 40) => new THREE.LatheGeometry(p.map(a => new THREE.Vector2(a[0], a[1])), n);
    const smooth = p => new THREE.CatmullRomCurve3(p.map(a => new V3(a[0], a[1], 0)), false, 'catmullrom', .35).getPoints(72).map(v => [Math.max(v.x, 0), v.y]);
    // 上：滴下ろうと 中：丸底フラスコ 下：三角フラスコ
    const parts = [[smooth([[.16, 1.75], [.18, 2.05], [.5, 2.35], [1.02, 2.95], [1.12, 3.6], [.85, 4.25], [.34, 4.65], [.30, 5.4], [.42, 5.5]]), 1.9, 4.5, '#c86bff', '#ff3a4a'], [smooth([...Array.from({ length: 13 }, (_, i) => { const a = (-90 + i * 13.2) * Math.PI / 180; return [Math.cos(a) * 1.22, -.26 + Math.sin(a) * 1.22]; }), [.33, 1.02], [.28, 1.35], [.28, 1.72], [.38, 1.82]]), -1.45, .9, '#2fb4ff', '#ff5a2a'], [smooth([[.0, -4.92], [1.25, -4.9], [1.36, -4.7], [1.12, -4.0], [.66, -2.95], [.32, -2.3], [.28, -1.62], [.38, -1.55]]), -4.9, -2.4, '#ff9a3a', '#ff2a5a']];
    this.bmat = [0, 1].map(k => ({ uL: { value: 1 }, uHit: { value: 0 }, uE: { value: k } })); this.bgrp = [];
    const glassMat = un => new THREE.ShaderMaterial({ uniforms: un, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: `varying vec3 vP,vN,vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 m=viewMatrix*w; vP=m.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*m; }`,
        fragmentShader: `uniform float uT,uE,uHit; varying vec3 vP,vN,vW; ${GLSL_ENV} void main(){ vec3 N=normalize(vN),V=normalize(-vP); if(dot(N,V)<0.)N=-N; float f=pow(1.-dot(N,V),2.2); vec3 t=envTint(vW.y); vec3 rc=uE>.5?vec3(1.,.10,.16):vec3(.55,.95,1.); vec3 c=env(reflect(-V,N),t)*(.05+.5*f)+rc*f*(.55+uHit*2.)+rc*uHit*.4; float a=(uE>.5?.42:.10)+.42*f; if(uTh>2.5){ a=.10+.55*f; c=a*mix(vec3(1.),uE>.5?vec3(.86,.20,.26):vec3(.22,.55,.80),.15+.75*f)+rc*uHit*.25; } gl_FragColor=vec4(c,a); }` });
    const liqMat = (un, b0, b1, col) => new THREE.ShaderMaterial({ uniforms: { ...un, uB: { value: new THREE.Vector2(b0, b1) }, uC: { value: new THREE.Vector3(...col) } }, side: THREE.DoubleSide,
        vertexShader: `varying vec3 vP,vN,vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 m=viewMatrix*w; vP=m.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*m; }`,
        fragmentShader: `uniform float uT,uL,uHit; uniform vec2 uB; uniform vec3 uC; varying vec3 vP,vN,vW; ${GLSL_ENV} void main(){ float lv=mix(uB.x,uB.y,uL)+.05*sin(vW.x*5.+uT*3.)+.03*sin(vW.x*11.-uT*4.); if(vW.y>lv) discard; vec3 N=normalize(vN),V=normalize(-vP); bool bk=dot(N,V)<0.; if(bk)N=-N; float d=(vW.y-uB.x)/(uB.y-uB.x); vec3 c=uC*(.12+.5*d)+uC*pow(dot(N,V),2.)*.35+uC*smoothstep(.12,.0,lv-vW.y)*1.8; if(bk) c=uC*(1.1+.4*sin(vW.x*7.+uT*2.)); vec2 q=vec2(atan(vN.x,vN.z)*2.6,vW.y*2.2-uT*.7); vec2 g=fract(q)-.5; float b=smoothstep(.16,.10,length(g+vec2(sin(floor(q.y)*7.)*.25,0.)))*step(.6,hash(vec3(floor(q),1.))); c+=uC*b*.9+uHit*uC; if(uTh>2.5) c=mix(uC*(.80+.35*d)+.03,c,.30)+uC*b*.5; gl_FragColor=vec4(c,1.); }` });
    for (let k = 0; k < 2; k++) {
      const G = new THREE.Group(); const un = { ...U, ...this.bmat[k] };
      const gm = glassMat(un), lm = i => liqMat(un, parts[i][1], parts[i][2], lin(parts[i][3 + k]));
      parts.forEach((p, i) => { const liq = new THREE.Mesh(LA(p[0].map(a => [Math.max(0, a[0] - .1), a[1] + (a[1] < p[1] + .3 ? .06 : 0)])), lm(i)); liq.renderOrder = 1; const gl = new THREE.Mesh(LA(p[0]), gm); gl.renderOrder = 5; G.add(liq, gl); });
      const pts = []; for (let i = 0; i <= 150; i++) { const a = i / 150 * Math.PI * 14; pts.push(new V3(Math.cos(a) * .52 + 1.75, -4.4 + i / 150 * 8.6, Math.sin(a) * .52 - .9)); } const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 360, .085, 7), gm); coil.renderOrder = 4; G.add(coil);
      if (!k) { const f = this.flask = new THREE.Mesh(LA(parts[1][0].concat([[.3, 1.86], [.2, 1.78]]).map(a => [a[0] * 1.02, a[1]]), 56), gm); f.renderOrder = 5; f.visible = false; this.sc.add(f); }
      G.position.x = k ? 15.2 : -15.2; G.scale.x = k ? 1 : -1; this.sc.add(G); this.bgrp.push(G);
    }
    const spike = new THREE.InstancedMesh(quartz(), facetMat(), 34), col = new Float32Array(34 * 3), O = new THREE.Object3D(); for (let i = 0; i < 34; i++) { const a = Math.sin(i * 91.7) * .5 + .5, b = Math.sin(i * 47.3) * .5 + .5; O.position.set(14.8 + a * 2.6, -5 + b * 1.2 + (i % 3) * 3.2, -1.2 - a * 1.6); O.rotation.set((a - .5) * 1.2, i, .5 - b * 1.4); const s = .5 + b * .8; O.scale.set(s, s * 1.8, s); O.updateMatrix(); spike.setMatrixAt(i, O.matrix); col.set([.5 * a + .05, .01, .04], i * 3); } spike.geometry.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 3)); spike.frustumCulled = false; this.sc.add(spike);
    this.wd = [...(this.wk = buildWorlds({ THREE, U, BU, GLSL_ENV, planeMat, lin, LA, bmat: this.bmat, glassMat, liqMat, flasks: this.bgrp, flasks0: [...this.bgrp, spike] }))]; this.ga = buildGacha({ THREE, U, GLSL_ENV, lin, LA, glassMat, tech: this.wk.tech, inst: this.wk.inst }); this.wd.push({ group: this.ga.group, bases: [], bg: null, tick: null }); this.wd.forEach(w => this.sc.add(w.group, ...w.bases)); this.bv = false; this.setTheme(0);
  }
  showBases(v) { this.bv = v; this.wd.forEach(w => w.bases.forEach(b => b.visible = false)); this.wd[this.th].bases.forEach(b => b.visible = v); }
  // 背景の切り替え。stage はステージ番号（「ステージごと」のときに使う）
  get shade() { const S = this.wd[this.th] && this.wd[this.th].bg === 'img' && SCENES[sceneId(this.sn.id)]; return S ? S.sh || .3 : 0; } // 分子の後ろに敷く影の濃さ
  tints(t) { [U.uTg, U.uTl, U.uTs].forEach((u, j) => u.value.set(...t[j])); }
  // 拠点の間の長さ。ex: ふつうの戦場より片側がどれだけ長いか
  setEdge(e) { this.ex = e - 13.4; for (const w of this.wd) for (const b of w.bases) { if (b.userData.bx == null) b.userData.bx = b.position.x; b.position.x = b.userData.bx + (b.userData.bx < 0 ? -1 : 1) * this.ex; } this.sn.loop = this.ex > 0; }
  setTheme(i, stage) {
    this.th = i; if (stage != null) this.stage = stage; const T = THEMES[i] || GACHA_T, id = THEMES[i] ? sceneOf(i, this.stage) : null; this.wd.forEach((w, j) => w.group.visible = j === i); const b = this.wd[i].bg; if (b) this.bgq.material = b === 'img' ? this.sn.mat : b; if (id) this.sn.show(id); U.uTh.value = T.st; this.tints(id ? sceneTint(id) : T.tint);
    if (this.fin) { this.fin.uniforms.bk.value = T.bk; this.fin.uniforms.th.value = T.st; this.fin.uniforms.vg.value = T.light ? .10 : .7; } this.showBases(this.bv);
  }
  // 背景えらび用の見本を描く
  themeShot(i, w = 400, h = 184) {
    const r = this.r, th = this.th, bv = this.bv, c = this.cam, sv = [c.position.clone(), c.aspect, c.near, c.far], dyn = [this.atoms.mesh, this.bonds.mesh, this.spr.mesh, this.hud.mesh, this.rib.mesh], vis = dyn.map(m => m.visible), fv = this.flask.visible; this.setTheme(i); this.showBases(true); dyn.forEach(m => m.visible = false); this.flask.visible = false;
    const D = 11.2 * .5 / Math.tan(c.fov * Math.PI / 360); c.aspect = w / h; c.position.set(0, .1, D); c.near = D - 12; c.far = D + 40; c.updateProjectionMatrix(); c.updateMatrixWorld(); const K = 5.6; BU.uR.value.set(-K * c.aspect, .1 - K, K * c.aspect, .1 + K); const ph = U.uPh.value; U.uPh.value = h * 2; if (this.bgp) { const DD = D + 13, hh = Math.tan(c.fov * Math.PI / 360) * DD; this.bgp.position.set(0, .1, -13); this.bgp.scale.set(hh * c.aspect, hh, 1); }
    const rt = new THREE.WebGLRenderTarget(w * 2, h * 2, { type: THREE.HalfFloatType, samples: 4 }), o = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }); this.sn.fit(-K * c.aspect, .1 - K, K * c.aspect, .1 + K, 0); r.setRenderTarget(this.bgRT); r.render(this.bgs, this.oc); r.setRenderTarget(rt); r.setClearColor(0, 1); r.clear(); r.render(this.sc, c);
    const f = this.fin.uniforms, bk = f.bk.value; f.tx.value = rt.texture; f.bk.value = 0; f.fl.value.set(0, 0, 0, 0); f.ca.value = 0; f.sh.value.forEach(q => q.w = 0); this.pass(this.fin, o); f.bk.value = bk; const buf = new Uint8Array(w * h * 4); r.readRenderTargetPixels(o, 0, 0, w, h, buf); rt.dispose(); o.dispose();
    U.uPh.value = ph; dyn.forEach((m, j) => m.visible = vis[j]); this.flask.visible = fv; this.setTheme(th); this.showBases(bv); c.position.copy(sv[0]); [, c.aspect, c.near, c.far] = sv; c.updateProjectionMatrix(); c.updateMatrixWorld();
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); g.putImageData(im, 0, 0); return cv.toDataURL('image/jpeg', .86);
  }

  // ---- 後処理：発光・衝撃波のゆがみ・色調 ----
  post() {
    const fs = (u, f) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: f });
    this.dn = fs({ tx: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } }, `uniform sampler2D tx; uniform vec2 px; uniform float th; varying vec2 v; vec3 g(vec2 o){return min(texture2D(tx,v+o*px).rgb,vec3(12.));} void main(){ vec3 c=g(vec2(0.))*4.+g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)); c/=8.; if(th>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th*.55,th*1.7,l); } gl_FragColor=vec4(c,1.); }`);
    this.up = fs({ tx: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D tx; uniform vec2 px; varying vec2 v; vec3 g(vec2 o){return texture2D(tx,v+o*px).rgb;} void main(){ vec3 c=(g(vec2(-2.,0.))+g(vec2(2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.))+2.*(g(vec2(-1.,1.))+g(vec2(1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.))))/12.; gl_FragColor=vec4(c,1.); }`);
    this.up.blending = THREE.CustomBlending; this.up.blendSrc = THREE.OneFactor; this.up.blendDst = THREE.OneFactor; this.up.transparent = true;
    const Z = () => new THREE.Vector4(0, 0, 0, 0);
    this.fin = fs({ tx: { value: null }, bl: { value: null }, sh: { value: [Z(), Z(), Z(), Z()] }, asp: { value: 2 }, fl: { value: new THREE.Vector4() }, bk: { value: .16 }, th: { value: 0 }, ca: { value: 0 }, thumb: { value: 0 }, vg: { value: 1 }, uT: U.uT }, `uniform sampler2D tx,bl; uniform vec4 sh[4],fl; uniform float asp,bk,ca,thumb,vg,uT,th; varying vec2 v;
      vec3 tm(vec3 x){ x*=.92; vec3 a=x*(2.51*x+.03),b=x*(2.43*x+.59)+.14; vec3 c=clamp(a/b,0.,1.); float m=max(x.r,max(x.g,x.b)),n=clamp(m*(2.51*m+.03)/(m*(2.43*m+.59)+.14),0.,1.); return mix(c,x/max(m,1e-4)*n,.38*smoothstep(.5,1.8,m)); }
      void main(){ vec2 u=v; for(int i=0;i<4;i++){ if(sh[i].w==0.) continue; vec2 d=(v-sh[i].xy)*vec2(asp,1.); float r=length(d),e=r-sh[i].z; if(sh[i].w<0.){ vec2 h=v*vec2(asp,1.)*24.; u+=vec2(sin(h.y*1.6+uT*11.+sin(h.x*1.3+uT*3.)*1.6),cos(h.x*1.4-uT*9.+sin(h.y*1.7)*1.6))*.0028*sh[i].w*exp(-r*r*26.); continue; } float k=exp(-e*e*900.)*sh[i].w; u-=normalize(d+1e-5)*k*.035/vec2(asp,1.); }
        if(thumb>.5){ vec4 c=texture2D(tx,u); float a=clamp(c.a,0.,1.); vec3 k=pow(tm(c.rgb/max(a,.02)),vec3(1./2.2)); gl_FragColor=vec4(k,a); return; }
        vec2 q=(v-.5); vec3 c; if(ca>.001){ vec2 o=q*ca*.02; c=vec3(texture2D(tx,u+o).r,texture2D(tx,u).g,texture2D(tx,u-o).b); } else c=texture2D(tx,u).rgb;
        vec3 gb=texture2D(bl,u).rgb*bk; c+=gb/(1.+1.1*max(gb.r,max(gb.g,gb.b))); c=mix(c,fl.rgb,fl.a); c*=1.-vg*smoothstep(.35,.95,length(q*vec2(1.05,1.25)))*.62; c=pow(th>2.5?min(c,vec3(1.)):tm(c),vec3(1./2.2)); if(th>1.5&&th<2.5) c*=.955+.045*sin(gl_FragCoord.y*2.0944)+.02*sin(v.y*9.-uT*3.); c+=(fract(sin(dot(v+fract(uT),vec2(12.9898,78.233)))*43758.5453)-.5)*.014; gl_FragColor=vec4(c,1.); }`);
    this.pq = new THREE.Mesh(quad, this.fin); this.pq.frustumCulled = false; this.ps = new THREE.Scene(); this.ps.add(this.pq);
  }
  pass(mat, rt, clear) { this.pq.material = mat; this.r.setRenderTarget(rt); if (clear) this.r.clear(); this.r.render(this.ps, this.oc); }
  resize(w, h) {
    w = w || this.cv.clientWidth || 844; h = h || this.cv.clientHeight || 390; this.W = w; this.H = h; const k = this.dpr * this.quality; this.r.setPixelRatio(1); const pw = Math.max(2, Math.round(w * k)), ph = Math.max(2, Math.round(h * k)); U.uPh.value = ph; this.r.setSize(pw, ph, false);
    if (this.rt) { this.rt.dispose(); this.mip.forEach(m => m.dispose()); } const T = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(pw, ph, { ...T, samples: this.quality < .7 ? 0 : 4 }); this.mip = []; let a = pw, b = ph; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mip.push(new THREE.WebGLRenderTarget(a, b, { ...T, depthBuffer: false })); }
    this.cam.aspect = w / h; this.fin.uniforms.asp.value = w / h; U.uRes.value.set(pw, ph); const bw = Math.min(1600, pw); this.bgRT.setSize(bw, Math.max(2, Math.round(bw * h / w)));
  }
  shock(x, y, a = 1, ring = 0) { this.shocks.push({ x, y, a, ring, t: 0 }); if (this.shocks.length > 4) this.shocks.shift(); }
  shake(a) { this.shakeA = Math.min(1, Math.max(this.shakeA, a)); }
  flash(c, a) { this.flashC = c; this.flashA = Math.max(this.flashA, a); }
  project(x, y, z = 0) { const p = this._p || (this._p = new V3()); p.set(x, y, z).project(this.cam); return [(p.x * .5 + .5) * this.W, (.5 - p.y * .5) * this.H]; }
  begin(dt) { this.t += dt; U.uT.value = this.t % 1000; this.atoms.n = this.bonds.n = this.spr.n = this.hud.n = this.rib.n = 0; this.rx.clear(); }
  place(dt, snap) {
    if (this.free) { const f = this.free, c = this.cam, s = this.shakeA * .10 * this.kS, t = this.t; c.fov = f.f || 24; c.position.set(f.p[0] + s * Math.sin(t * 71), f.p[1] + s * Math.cos(t * 83), f.p[2]); c.up.set(Math.sin(f.r || 0), Math.cos(f.r || 0), 0); c.lookAt(f.q[0], f.q[1], f.q[2]); c.near = .5; c.far = 90; c.updateProjectionMatrix(); c.updateMatrixWorld(); return; }
    if (this.cam.fov !== 20) { this.cam.fov = 20; this.cam.up.set(0, 1, 0); }
    const v = this.view, o = this.to, k = snap ? 1 : 1 - Math.exp(-dt * 6); v.x += (o.x - v.x) * k; v.y += (o.y - v.y) * k; v.h += (o.h - v.h) * k; const D = v.h * .5 / Math.tan(this.cam.fov * Math.PI / 360), s = this.shakeA * .22 * this.kS, t = this.t;
    this.cam.position.set(v.x + s * Math.sin(t * 71), v.y + s * Math.cos(t * 83), D); this.cam.rotation.set(0, 0, 0); this.cam.near = Math.max(1, D - 12); this.cam.far = D + 40; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
  }
  end(dt) {
    const r = this.r; this.place(dt); if (this.wd[this.th].tick) this.wd[this.th].tick(this, this.t); const im = this.wd[this.th].bg === 'img' && !this.free; if (im) { this.sn.step(dt); drift(this, this.sn.id, this.t); } U.uBgOn.value = im ? 1 : 0; [this.atoms, this.bonds, this.spr, this.hud, this.rib].forEach(b => b.end());
    const zb = -13, D = this.cam.position.z - zb, hh = Math.tan(this.cam.fov * Math.PI / 360) * D, hw = hh * this.cam.aspect; if (!this.bgp) { this.bgp = new THREE.Mesh(quad, new THREE.MeshBasicMaterial({ map: this.bgRT.texture, depthWrite: false, toneMapped: false })); this.bgp.renderOrder = -5; this.bgp.frustumCulled = false; this.sc.add(this.bgp); }
    // 奥の板は手前と同じ高さの境界に見えるよう、視差を打ち消した座標で塗る
    const cp = this.cam.position, q = (D - 13) / D, K = this.view.h * .5; BU.uR.value.set(cp.x - K * this.cam.aspect, cp.y - K, cp.x + K * this.cam.aspect, cp.y + K); this.bgp.position.set(cp.x, cp.y, zb); this.bgp.scale.set(hw, hh, 1);
    BU.uTemp.value = this.temp; for (let i = 0; i < 3; i++) this.bgpow[i] = Math.min(this.bgpow[i], .42); BU.uPow.value.set(...this.bgpow, 0); for (let i = 0; i < 3; i++) this.bgpow[i] *= Math.exp(-dt * 2.6);
    if (im) { const R = BU.uR.value; this.sn.fit(R.x, R.y, R.z, R.w, this.wide); this.sn.mat.uniforms.uC.value.set(cp.x * -.0012, cp.y * .0008); this.sn.mat.uniforms.uO.value.z = (this.T0 == null ? 25 : this.T0) - 25; }
    this.bgp.visible = !this.free; if (!this.free) { r.setRenderTarget(this.bgRT); r.render(this.bgs, this.oc); }
    r.setRenderTarget(this.rt); r.setClearColor(0x000000, 1); r.clear(); r.render(this.sc, this.cam);
    let src = this.rt; for (let i = 0; i < 6; i++) { const m = this.mip[i]; this.dn.uniforms.tx.value = src.texture; this.dn.uniforms.px.value.set(1 / src.width, 1 / src.height); this.dn.uniforms.th.value = i ? 0 : .95; this.pass(this.dn, m); src = m; }
    for (let i = 5; i > 0; i--) { this.up.uniforms.tx.value = this.mip[i].texture; this.up.uniforms.px.value.set(.5 / this.mip[i].width, .5 / this.mip[i].height); this.pass(this.up, this.mip[i - 1]); }
    const f = this.fin.uniforms; f.tx.value = this.rt.texture; f.bl.value = this.mip[0].texture; f.thumb.value = 0; f.fl.value.set(...this.flashC, this.flashA * this.kF); this.flashA *= Math.exp(-dt * 7); if (this.flashA < .004) this.flashA = 0; f.ca.value = this.shakeA * this.kS; this.shakeA *= Math.exp(-dt * 6);
    for (let i = 0; i < 4; i++) { const s = this.shocks[i], u = f.sh.value[i]; if (!s) { u.w = 0; continue; } s.t += dt; const [px, py] = this.project(s.x, s.y); u.set(px / this.W, 1 - py / this.H, s.t * .95, Math.max(0, 1 - s.t * 1.8) * s.a * (s.ring ? 1 : -1)); } this.shocks = this.shocks.filter(s => s.t < .56);
    this.pass(this.fin, null);
    // 端末が重いときは解像度を下げる
    this.ms += (dt * 1000 - this.ms) * .04; if (this.auto !== false && this.t > 4) { if (this.ms > 27) { this.slow += dt; if (this.slow > 2 && this.quality > .5) { this.quality *= .82; this.slow = 0; this.ms = 16; this.resize(this.W, this.H); } } else this.slow = Math.max(0, this.slow - dt); }
  }
}
