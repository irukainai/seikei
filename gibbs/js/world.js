// 背景：ステージごとに描いた1枚の風景画（bg/*.webp）に、水面のゆらぎ・霧・光の明滅を重ねる。気体・液体・固体で区切らない
// 絵は tools/bg で作る。補助の絵（*_a.webp）は R=奥行き G=水 B=光るもの
// sec: 段の名札の色　sc: 使う絵（なければステージの絵）
import { STAGES } from './data.js';
export const THEMES = [
  { n: 'ステージごと', d: 'ステージごとに、ちがう景色に変わる', sec: ['#b6a8ff', '#5aa6ff', '#dfe6f4'], st: 0, bk: .15 },
  { n: '軌道ステーション', d: '惑星を望む大窓と、燃料棒が光る冷却水のプール', sec: ['#b6a8ff', '#5aa6ff', '#dfe6f4'], st: 1, sc: 'n1', bk: .15 },
  { n: '量子都市', d: '雨上がりの夜。光の看板と電子雲が運河に映る', sec: ['#b6a8ff', '#5aa6ff', '#dfe6f4'], st: 0, sc: 'n2', bk: .15 },
  { n: '白いノート', d: '教科書のような白地。飾りと動きを減らした簡素な背景', sec: ['#a98bf0', '#4aa8ee', '#f29a45'], tint: [[.80, .74, .98], [.66, .84, 1.0], [1.0, .84, .68]], st: 3, bk: .0, light: 1 },
];
// ガチャ専用の合成炉（選択肢には出さない）
export const GACHA_T = { st: 1, tint: [[.05, .17, .25], [.05, .20, .28], [.05, .15, .20]], bk: .26 };
// 絵ごとの設定。tint=上・中・下の環境光（絵から計算） dim=明るさ fog=霧の量 au=空の光のゆらぎ p=舞うもの [種類,数,色,大きさ,横,縦,上端,下端,明滅]
export const SCENES = {
  s01: { tint: [[0.62, 0.505, 0.474], [0.61, 0.446, 0.426], [0.278, 0.205, 0.199]], gl: .8, fog: 1, dim: .72, sh: .5, p: [[0, 24, [1, .82, .66], .11, .35, .14, -4, 5, .5], [3, 10, [.8, .95, 1], .10, 0, .5, -1.6, 1.2, 0]] },
  s02: { tint: [[0.354, 0.525, 0.55], [0.264, 0.612, 0.62], [0.265, 0.173, 0.127]], gl: 1, fog: .5, dim: .74, sh: .45, p: [[0, 26, [.6, .9, 1], .10, .12, -.16, -4, 6, .6]] },
  s03: { tint: [[0.62, 0.605, 0.347], [0.586, 0.62, 0.368], [0.553, 0.456, 0.154]], gl: .7, fog: 1, dim: .62, sh: .62, p: [[4, 9, [.62, .64, .42], 1.5, .3, .45, -2, 5, 0], [3, 14, [.8, 1, .7], .11, 0, .5, -2, 1, 0]] },
  s04: { tint: [[0.62, 0.093, 0.006], [0.555, 0.119, 0.01], [0.173, 0.022, 0.01]], gl: 1, fog: .7, em: 1.5, dim: .95, p: [[0, 44, [[1, .42, .08], [1, .66, .18]], .13, .6, .95, -5, 6, 1]] },
  s05: { tint: [[0.62, 0.418, 0.23], [0.601, 0.422, 0.2], [0.542, 0.191, 0.067]], gl: .8, fog: .9, dim: .70, sh: .5, p: [[0, 30, [1, .72, .46], .12, 1.7, .05, -5, 5, 0]] },
  s06: { tint: [[0.026, 0.181, 0.468], [0.044, 0.197, 0.515], [0.009, 0.03, 0.16]], gl: 1, fog: .7, au: .5, dim: .95, p: [[6, 26, [[.4, 1, .7], [.7, .5, 1], [.4, .8, 1]], .22, .06, .14, -5, 4, 1]] },
  s07: { tint: [[0.62, 0.301, 0.259], [0.562, 0.222, 0.154], [0.212, 0.06, 0.058]], gl: .8, fog: .8, dim: .76, sh: .5, p: [[0, 24, [1, .66, .5], .11, .7, .12, -5, 5, .5]] },
  s08: { tint: [[0.228, 0.283, 0.62], [0.144, 0.229, 0.6], [0.025, 0.04, 0.16]], gl: .8, fog: .5, dim: .95, p: [[6, 34, [[.7, .9, 1], [.9, .8, 1]], .22, .06, -.26, -5, 6, 1]] },
  s09: { tint: [[0.62, 0.482, 0.181], [0.62, 0.439, 0.171], [0.369, 0.187, 0.063]], bolt: 1, gl: .8, fog: 1, dim: .62, sh: .6, p: [[0, 30, [1, .84, .5], .12, 2.4, -.06, -5, 5, 0]] },
  s10: { tint: [[0.321, 0.438, 0.62], [0.276, 0.357, 0.476], [0.196, 0.328, 0.489]], gl: .8, fog: .5, dim: .64, sh: .55, p: [[0, 46, [.86, .95, 1], .11, .6, -.38, -5.5, 6, 0]] },
  s11: { tint: [[0.407, 0.245, 0.322], [0.11, 0.134, 0.227], [0.014, 0.092, 0.16]], gl: .5, fog: .9, em: 1.4, dim: .95, p: [[0, 44, [.55, .85, 1], .065, .12, -.2, -5, 6, .4], [3, 14, [.6, .95, 1], .10, 0, 1.2, -5, 6, 0]] },
  s12: { tint: [[0.62, 0.135, 0.04], [0.62, 0.145, 0.052], [0.557, 0.354, 0.249]], gl: .8, fog: .8, dim: .68, sh: .55, p: [[0, 24, [1, .58, .42], .11, .15, .3, -5, 5, .6]] },
  n1: { tint: [[0.201, 0.344, 0.481], [0.193, 0.559, 0.62], [0.069, 0.096, 0.178]], gl: 1, fog: 0, dim: .88, p: [[0, 14, [.6, .85, 1], .08, .2, .08, -4, 5, .5]] },
  n2: { tint: [[0.564, 0.445, 0.62], [0.458, 0.318, 0.464], [0.194, 0.211, 0.346]], gl: 1, fog: .6, dim: .82, p: [[0, 18, [[1, .5, .8], [.4, .9, 1]], .09, .3, .1, -4, 5, .6]] },
};
// 's04~night.m' のように書くと、同じ絵を左右反転（m）したり、時間帯の色（下の表）に染めたりできる。g: 色の倍率　s: 鮮やかさ
const VAR = { night: { g: [.34, .46, .92], s: .62 }, frost: { g: [.62, .86, 1.16], s: .34 }, gold: { g: [1.22, .90, .52], s: .60 } };
export const sceneId = id => id ? id.split('~')[0] : id; const sceneVar = id => { const p = (id.split('~')[1] || '').split('.'), k = p.find(q => VAR[q]); return { m: p.includes('m'), ...(k ? VAR[k] : { g: [1, 1, 1], s: 1 }) }; };
export const sceneTint = id => { const v = sceneVar(id); return SCENES[sceneId(id)].tint.map(c => { const l = c[0] * .3 + c[1] * .59 + c[2] * .11; return c.map((q, i) => (l + (q - l) * v.s) * v.g[i]); }); };
const SCN = n => (STAGES[n] && STAGES[n].bg) || ['s01', 's02', 's03', 's04', 's05', 's06', 's07', 's08', 's09', 's10', 's11', 's12'][n] || 's01';
export const sceneOf = (th, stage) => th === 0 ? SCN(stage) : (THEMES[th] || {}).sc || null;
const NZ = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} vec2 h22(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
  float hx(vec2 p){vec2 r=vec2(1.,1.732),h=r*.5;vec2 a=mod(p,r)-h,b=mod(p-h,r)-h;vec2 g=dot(a,a)<dot(b,b)?a:b;g=abs(g);return .5-max(dot(g,vec2(.5,.866)),g.x);}`;
const HEAT = `float cold=smoothstep(5.,-90.,uTemp), hot=smoothstep(45.,190.,uTemp); c=mix(c,c*vec3(.55,.85,1.35)+vec3(.015,.035,.06),cold); c=mix(c,c*vec3(1.5,.85,.6)+vec3(.05,.012,.0),hot*.8);`;
const head = `uniform float uT,uTemp; uniform vec4 uPow; varying vec2 v; ${NZ}`;

// 風景画の板。uv は JS 側で決めた窓（uF=左,上,右,下）
const IMG_BG = `${head} uniform sampler2D uI,uA,uJ,uB; uniform vec4 uF,uS,uO,uR; uniform float uK,uK2; uniform vec2 uC; uniform vec4 uG,uG2;
  vec3 gr(vec3 c,vec4 g){ return mix(vec3(dot(c,vec3(.3,.59,.11))),c,g.w)*g.rgb; }
  vec3 inv(vec3 c){ c=min(pow(c,vec3(2.2)),vec3(.82)); vec3 a=2.51-2.43*c,b=.03-.59*c; return (-b+sqrt(b*b+4.*a*.14*c))/(2.*a)/.92; }   // 仕上げの色調の逆算
  vec3 pic(sampler2D I,sampler2D A,vec2 q,out float sky){ vec3 m=textureLod(A,q,0.).rgb; float d=m.r,t=uT; sky=smoothstep(.985,1.,d); float nr=1.-d;
    vec2 o=uC*(nr-.35)*.9+vec2(sin(t*.11),sin(t*.083)*.45)*.0016*(nr-.2); vec2 wp=vec2(0.);                     // 奥と手前をわずかにずらす
    if(m.g>.02){ float k=mix(1.,3.6,smoothstep(.15,.85,d)); wp=vec2(q.x*20.*k,q.y*92.*mix(.6,1.7,d)); float w=ns(wp+vec2(t*.5,-t*.75))+.6*ns(wp*vec2(2.1,1.7)-vec2(t*.7,t*.5))-.8; o+=m.g*w*vec2(.0050,.0032)*mix(1.,.30,d); }
    if(sky>.02) o+=sky*(vec2(ns(q*vec2(7.,13.)+t*.03),ns(q*vec2(7.,13.)+7.-t*.026))-.5)*.0055;
    vec3 c=inv(texture2D(I,q+o).rgb); float l=dot(c,vec3(.3,.59,.11));
    if(m.g>.02) c+=c*m.g*pow(max(1.-abs(ns(wp*vec2(1.5,1.3)+vec2(-t*.6,t*.9))-.5)*2.,0.),9.)*(.20+1.1*l)*uS.x;               // きらめき
    c*=1.+m.b*(.16*sin(t*2.3+q.x*40.)+.10*sin(t*5.1+q.y*60.))*uS.y; if(uS.z*sky>.02){ float a=ns(vec2(q.x*46.+t*.35,t*.5))+ns(vec2(q.x*19.-t*.22,t*.3+4.)); c*=1.+sky*(a-1.)*uS.z; }
    if(uS.w>.0&&d>.25&&sky<.9){ vec3 f=inv(textureLod(I,q,6.).rgb); float fg=fb(vec2(q.x*4.-t*.016,q.y*11.+t*.006))*smoothstep(.25,.80,d)*(1.-sky); c=mix(c,f*1.15,smoothstep(.38,.80,fg)*uS.w*.62); } return c; }
  void main(){ vec2 q=vec2(mix(uF.x,uF.z,(v.x-uR.x)/(uR.z-uR.x)),1.-mix(uF.w,uF.y,(v.y-uR.y)/(uR.w-uR.y))); float s1,s2; vec3 c=gr(pic(uI,uA,q,s1),uG); if(uK2<1.) c=mix(gr(pic(uJ,uB,q,s2),uG2)*uO.y,c*uO.x,smoothstep(0.,1.,uK2)); else c*=uO.x; c*=uK;
    float l=dot(c,vec3(.3,.59,.11)); c+=(c*2.2+.05)*(vec3(1.,.72,.55)*uPow.x*exp(-(v.y-3.3)*(v.y-3.3)*.10)+vec3(.5,.85,1.)*uPow.y*exp(-v.y*v.y*.10)+vec3(1.,.6,.25)*uPow.z*exp(-(v.y+3.6)*(v.y+3.6)*.10));
    float cold=smoothstep(5.,-90.,uTemp-uO.z), hot=smoothstep(45.,190.,uTemp-uO.z); c=mix(c,mix(vec3(l),c,.55)*vec3(.62,.92,1.38)+vec3(.006,.016,.030),cold); c=mix(c,c*vec3(1.45,.88,.62)+vec3(.035,.008,.0),hot*.8); gl_FragColor=vec4(c,1.); }`;
// 白いノート：方眼の白地に、うすい水彩がにじむだけの1枚
const NOTE_BG = `${head}
  void main(){ float x=v.x,y=v.y; float a=fb(v*.16+3.),b=fb(v*.11+9.); vec3 c=vec3(.985,.985,.992); c=mix(c,vec3(.90,.87,.985),smoothstep(.42,.80,a)*smoothstep(-2.,6.,y)*.8); c=mix(c,vec3(.80,.92,.99),smoothstep(.38,.75,b)*exp(-y*y*.07)*.9); c=mix(c,vec3(.995,.90,.80),smoothstep(.36,.75,fb(v*.13+20.))*smoothstep(1.,-6.,y)*.8);
    vec2 gr=abs(fract(v)-.5),g5=abs(fract(v*.2)-.5); c-=vec3(.055,.035,.010)*smoothstep(.478,.5,max(gr.x,gr.y))*1.1; c-=vec3(.07,.045,.012)*smoothstep(.4955,.5,max(g5.x,g5.y))*1.5;
    c=mix(c,vec3(1.,.74,.58),uPow.x*.5*exp(-(y-3.4)*(y-3.4)*.12)); c=mix(c,vec3(.52,.80,1.),uPow.y*.5*exp(-y*y*.12)); c=mix(c,vec3(1.,.66,.36),uPow.z*.5*exp(-(y+3.6)*(y+3.6)*.12));
    float cold=smoothstep(5.,-90.,uTemp), hot=smoothstep(45.,190.,uTemp); c=mix(c,c*vec3(.86,.95,1.),cold); c=mix(c,c*vec3(1.,.90,.82),hot); gl_FragColor=vec4(c,1.); }`;
export function buildWorlds(k) { // k: gfx.js の部品
  const { THREE, U, BU, GLSL_ENV, planeMat, lin, LA, bmat, liqMat } = k, O = new THREE.Object3D();
  let a7 = 11; const rnd = () => { a7 = (a7 * 16807) % 2147483647; return a7 / 2147483647; };
  const bg = f => new THREE.ShaderMaterial({ uniforms: BU, depthTest: false, depthWrite: false, vertexShader: `varying vec2 v; uniform vec4 uR; void main(){ v=mix(uR.xy,uR.zw,uv); gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: f });
  const inst = (G, geo, mat, n, f) => { const m = new THREE.InstancedMesh(geo, mat, n), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { O.position.set(0, 0, 0); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); const c = f(O, i) || [0, 0, 0]; O.updateMatrix(); m.setMatrixAt(i, O.matrix); col.set(c, i * 3); } geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 3)); m.frustumCulled = false; G.add(m); return m; };
  const plane = (G, y, mat, z0, z1, ro) => { const q = new THREE.PlaneGeometry(74, z1 - z0, 148, 16); q.rotateX(-Math.PI / 2); const m = new THREE.Mesh(q, mat); m.position.set(0, y, (z0 + z1) / 2); m.frustumCulled = false; m.renderOrder = ro; G.add(m); return m; };
  const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };

  // ---- 近未来の拠点 ----
  // 装甲板：箱の実寸から面取り・継ぎ目・発光帯を描く。aCol=光の色
  const tech = new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: `attribute vec3 aCol; varying vec3 vP,vW,vC,vL,vS,vN; varying float vH; void main(){ vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vS=s*.5; vL=position*s; vC=aCol; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vH=fract(sin(dot(instanceMatrix[3].xyz,vec3(12.98,78.2,37.7)))*4375.5); vW=w.xyz; vN=normalize(mat3(viewMatrix)*mat3(modelMatrix)*mat3(instanceMatrix)*(normal/(s*s))); vec4 m=viewMatrix*w; vP=m.xyz; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float uT; varying vec3 vP,vW,vC,vL,vS,vN; varying float vH; ${GLSL_ENV}
    void main(){ vec3 N=normalize(vN),V=normalize(-vP); if(dot(N,V)<0.)N=-N; vec3 e=vS-abs(vL); float a=min(e.x,min(e.y,e.z)),b=max(min(e.x,e.y),min(max(e.x,e.y),e.z)); float ed=smoothstep(.045,.0,b); vec3 tint=envTint(vW.y); vec3 R=reflect(-V,N);
      float sm=min(abs(fract(vL.y*.9+vH)-.5),abs(fract((vL.x+vL.z)*1.1+vH)-.5)); float seam=smoothstep(.02,.0,sm); vec3 base=vec3(.017,.020,.029)*(.6+.9*vH); float fr=pow(1.-max(dot(N,V),0.),3.);
      vec3 c=base*(.5+1.1*max(dot(N,normalize(vec3(-.4,.7,.5))),0.))+env(R,tint)*(.05+.5*fr)+tint*.05; c*=1.-.6*seam; c+=(env(R,tint)*.10+vec3(.045,.055,.08))*ed;
      float run=.55+.45*sin(uT*2.5-vW.x*.8+vH*20.); vec2 fq=vec2(vL.x/vS.x,vL.y/vS.y); float fc=step(.55,N.z);                     // 正面だけに計器を描く
      float st=smoothstep(.045,.018,abs(vL.y-vS.y*(.55+.3*vH)))*smoothstep(.0,.05,e.x-.05); c+=vC*st*(1.5*run)*step(.25,vS.y);
      float ve=step(.5,fract(vL.y*6.5+vH))*step(abs(fq.x+.12),.52)*step(-.72,fq.y)*step(fq.y,.18)*fc*step(.42,fract(vH*7.3))*step(.28,vS.y); c=mix(c,c*.35+vC*(.34+.30*run)*smoothstep(-.72,.18,fq.y),ve);
      vec2 dg=vec2(vL.x*9.,vL.y*9.),di=floor(dg); float dt=step(.52,hash(vec3(di,floor(vH*99.))))*step(length(fract(dg)-.5),.30)*step(abs(fq.x-.72),.16)*step(abs(fq.y+.25),.5)*fc*step(.28,vS.y); c+=mix(vC,vec3(.5,1.,.9),hash(vec3(di,3.)))*dt*(.5+.5*sin(uT*4.+hash(vec3(di,7.))*40.))*1.3;
      c*=mix(1.,.22,smoothstep(1.,12.,-vW.z)); c+=tint*.045*smoothstep(2.,11.,-vW.z); gl_FragColor=vec4(c,1.); }` });
  const box = () => new THREE.BoxGeometry(1, 1, 1), AM = lin('#ffb640'), AQ = lin('#26e6d4'), BL = lin('#7fa8ff'), WH = [.8, .9, 1], RE = lin('#ff3a4e');
  // ---- 拠点：装甲リングで束ねた3層の反応塔 ----
  const sect = [[1.95, 4.85], [-1.45, 1.42], [-4.75, -1.98]], cap = (y0, y1, r) => { const p = [], q = .34; p.push([0, y0]); for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; p.push([r - q + Math.cos(a) * q, y0 + q + Math.sin(a) * q]); } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push([r - q + Math.cos(a) * q, y1 - q + Math.sin(a) * q]); } p.push([0, y1]); return p; };
  const collar = new THREE.LatheGeometry([[0, -.30], [1.04, -.30], [1.22, -.17], [1.24, .17], [1.04, .30], [0, .30]].map(a => new THREE.Vector2(...a)), 8);
  const collarMat = (un, c) => new THREE.ShaderMaterial({ uniforms: { ...un, uA: { value: new THREE.Vector3(...c) } }, side: THREE.DoubleSide, vertexShader: `varying vec3 vP,vW,vL; void main(){ vL=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 m=viewMatrix*w; vP=m.xyz; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float uT,uHit; uniform vec3 uA; varying vec3 vP,vW,vL; ${GLSL_ENV} void main(){ vec3 N=normalize(cross(dFdx(vP),dFdy(vP))),V=normalize(-vP); if(dot(N,V)<0.)N=-N; vec3 t=envTint(vW.y),R=reflect(-V,N); float fr=pow(1.-dot(N,V),3.); vec3 c=vec3(.05,.056,.072)*(.5+.9*max(dot(N,normalize(vec3(-.4,.7,.5))),0.))+env(R,t)*(.10+.55*fr); float a=atan(vL.x,vL.z); float st=smoothstep(.05,.03,abs(vL.y)); c+=uA*st*(.7+1.6*smoothstep(.6,1.,sin(a*2.-uT*3.+vW.y)))+uA*uHit*(.10+st*1.6); c+=vec3(.2)*smoothstep(.02,.0,abs(abs(vL.y)-.17)); gl_FragColor=vec4(c,1.); }` });
  const glow = (c, s) => new THREE.ShaderMaterial({ uniforms: { ...U, uA: { value: new THREE.Vector3(...c.map(v => v * s)) } }, vertexShader: `varying vec3 vN,vP; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vP=m.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*m; }`, fragmentShader: `uniform vec3 uA; varying vec3 vN,vP; void main(){ float n=abs(dot(normalize(vN),normalize(-vP))); gl_FragColor=vec4(uA*(.5+1.1*n*n),1.); }` });
  const spin = [], stB = [0, 1].map(e => {
    const G = new THREE.Group(), un = { ...U, ...bmat[e] }, tc = e ? RE : [.25, .85, 1.], cols = e ? ['#ff3650', '#ff5a30', '#ff2a6a'] : ['#8fa8ff', '#22e6d6', '#ffbe46'];
    sect.forEach((q, i) => { const lq = new THREE.Mesh(LA(cap(q[0] + .06, q[1] - .06, .74), 32), liqMat(un, q[0], q[1], lin(cols[i]))); lq.renderOrder = 1; const gl = new THREE.Mesh(LA(cap(q[0], q[1], .88), 40), k.glassMat(un)); gl.renderOrder = 5; G.add(lq, gl); });
    [-5.0, -1.72, 1.68, 5.12].forEach(y => { const m = new THREE.Mesh(collar, collarMat(un, tc)); m.position.y = y; m.rotation.y = .39; G.add(m); });
    sect.forEach((q, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.34, .035, 8, 64), glow(tc, 1.5)); m.position.y = (q[0] + q[1]) / 2; m.userData = { i, e }; G.add(m); spin.push(m); });
    inst(G, box(), tech, e ? 14 : 8, (o, i) => { if (i < 4) { o.position.set(i % 2 ? 1.62 : -1.62, i < 2 ? 1.9 : -3.0, -.5); o.scale.set(.30, i < 2 ? 7.2 : 4.2, .62); return tc; } if (i < 8) { o.position.set(i % 2 ? 1.45 : -1.45, [5.3, 5.3, -5.0, -5.0][i - 4], -.4); o.rotation.z = (i % 2 ? -1 : 1) * .7; o.scale.set(.22, 1.3, .5); return [0, 0, 0]; } const s = i % 2 ? 1 : -1; o.position.set(s * 2.0, -4 + (i - 8) * 1.65, -.7); o.rotation.z = -s * .9; o.scale.set(.14, 1.25, .34); return tc; });
    G.position.x = e ? 15.2 : -15.2; G.scale.x = e ? 1 : -1; return G;
  });
  const stTick = (g, t) => {
    spin.forEach(m => { const u = m.userData; m.rotation.set(Math.PI / 2 + Math.sin(t * .8 + u.i * 2) * .22, Math.cos(t * .7 + u.i) * .2, 0); });
  };

  const RS = lin('#ff5cc8'), CY = lin('#3fe8ff'), LM = lin('#9dff4a'), VI = lin('#9a7bff');
  const ptG = (p, o, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(o, 4)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(c, 3)); return g; };
  // ---- 拠点：光の輪と二重らせんの塔 ----
  const hoB = [0, 1].map(e => {
    const G = new THREE.Group(), un = { ...U, ...bmat[e], uA: { value: new THREE.Vector3(...(e ? lin('#ff2f4e') : lin('#48d8ff'))) }, uB2: { value: new THREE.Vector3(...(e ? lin('#ff8a3a') : lin('#a8ffe8'))) } }, RN = 30, tg = new THREE.TorusGeometry(1, .020, 6, 56), ay = new Float32Array(RN); for (let i = 0; i < RN; i++) ay[i] = i; tg.setAttribute('aI', new THREE.InstancedBufferAttribute(ay, 1));
    const rg = new THREE.InstancedMesh(tg, new THREE.ShaderMaterial({ uniforms: un, ...ADD, vertexShader: `uniform float uT,uL,uHit; attribute float aI; varying float vG; void main(){ float u=aI/29.,y=-4.95+u*10.2; float r=.92+.34*sin(u*9.4-uT*.9)+.10*sin(u*31.+uT*2.); vec3 p=position; p.z/=max(r,.3); p=vec3(p.x*r,p.z,p.y*r); float a=uT*(mod(aI,2.)<.5?.7:-.7)+aI,b=.10*sin(uT*.8+aI*.7); p.xy=mat2(cos(b),sin(b),-sin(b),cos(b))*p.xy; p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz; float on=smoothstep(u-.04,u+.01,uL); vG=(.10+.90*on)*(.55+1.3*exp(-pow(fract(u-uT*.35)-.5,2.)*70.))+uHit*1.2; gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(0.,y,0.),1.); }`, fragmentShader: `uniform vec3 uA; varying float vG; void main(){ gl_FragColor=vec4(uA*vG*.62,1.); }` }), RN); const I = new THREE.Matrix4(); for (let i = 0; i < RN; i++) rg.setMatrixAt(i, I); rg.frustumCulled = false; rg.renderOrder = 4; G.add(rg);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(.50, .50, 10.2, 28, 1, true), new THREE.ShaderMaterial({ uniforms: un, ...ADD, side: THREE.DoubleSide, vertexShader: `varying vec3 vN,vP; varying vec2 q; void main(){ q=vec2(uv.x,(position.y+5.1)/10.2); vec4 m=modelViewMatrix*vec4(position+vec3(0.,.15,0.),1.); vP=m.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*m; }`, fragmentShader: `uniform float uT,uL,uHit; uniform vec3 uA,uB2; varying vec3 vN,vP; varying vec2 q; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} void main(){ float n=abs(dot(normalize(vN),normalize(-vP))); float on=smoothstep(.004,-.004,q.y-uL-.01*sin(q.x*25.+uT*5.)); vec2 g=vec2(q.x*14.,q.y*56.-uT*3.),i=floor(g),f=abs(fract(g)-.5); float bit=step(.5,h(i))*step(max(f.x,f.y),.36); vec3 c=uA*(.05+.20*pow(1.-n,2.)+bit*.22)*on+uB2*exp(-abs(q.y-uL)*90.)*.9+uA*.03+uA*uHit*.4; gl_FragColor=vec4(c,1.); }` })); core.renderOrder = 3; G.add(core);
    const hp = [], ho = [], hc = [], c0 = e ? lin('#ff3a5a') : lin('#4fe0ff'), c1 = e ? lin('#ffb04a') : lin('#ff8ae0'); for (let s = 0; s < 2; s++) for (let i = 0; i < 110; i++) { hp.push(i / 109, s, 0); ho.push(0, 0, 0, 1); hc.push(...(s ? c1 : c0)); } const hx2 = new THREE.Points(ptG(hp, ho, hc), new THREE.ShaderMaterial({ uniforms: un, ...ADD, vertexShader: `uniform float uT,uPh,uL; attribute vec3 aCol; varying vec3 vC; void main(){ float u=position.x,a=u*19.+uT*1.1+position.y*3.14159; vec3 p=vec3(cos(a)*1.55,-4.95+u*10.2,sin(a)*1.55); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=.20*uPh*projectionMatrix[1][1]/-m.z*.5; vC=(aCol*(.45+.55*sin(a))*(u<uL?1.:.2)+aCol*.10)*.62; }`, fragmentShader: `varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*(smoothstep(.5,.35,d)+pow(max(1.-d,0.),2.)*.6),1.); }` })); hx2.frustumCulled = false; hx2.renderOrder = 4; G.add(hx2);
    G.position.x = e ? 15.2 : -15.2; return G;
  });
  const hoTick = (g, t) => {
    if (g.bv) for (let e = 0; e < 2; e++) for (const y of [-4.9, 5.1]) g.sp(9, (e ? 1 : -1) * (15.2 + (g.ex || 0)), y, .2, 1.5, e ? [1, .2, .3] : [.25, .85, 1], .45, 0, t * (y > 0 ? .5 : -.5));
  };
  const E = () => new THREE.Group(), out = [{ group: E(), bases: k.flasks0, bg: 'img', tick: null }, { group: E(), bases: stB, bg: 'img', tick: stTick }, { group: E(), bases: hoB, bg: 'img', tick: hoTick }, { group: E(), bases: k.flasks, bg: bg(NOTE_BG), tick: null }]; out.tech = tech; out.inst = inst; return out;
}
// 風景画の読み込みと切り替え
export function makeScenes({ THREE, BU }) {
  const px = (c, n) => { const t = new THREE.DataTexture(new Uint8Array(c), 1, 1); t.needsUpdate = true; return t; }, B0 = px([22, 20, 40, 255]), A0 = px([128, 0, 0, 255]), T = {}, ld = new THREE.TextureLoader();
  const mat = new THREE.ShaderMaterial({ uniforms: { ...BU, uI: { value: B0 }, uA: { value: A0 }, uJ: { value: B0 }, uB: { value: A0 }, uF: { value: new THREE.Vector4(0, 0, 1, 1) }, uS: { value: new THREE.Vector4() }, uO: { value: new THREE.Vector4(1, 1, 0, 0) }, uK: { value: 1 }, uK2: { value: 1 }, uC: { value: new THREE.Vector2() }, uG: { value: new THREE.Vector4(1, 1, 1, 1) }, uG2: { value: new THREE.Vector4(1, 1, 1, 1) } }, depthTest: false, depthWrite: false, vertexShader: `varying vec2 v; uniform vec4 uR; void main(){ v=mix(uR.xy,uR.zw,uv); gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: IMG_BG }), u = mat.uniforms;
  const load = q => { const id = sceneId(q); return T[id] || (T[id] = { id, at: 0, p: Promise.all(['', '_a'].map(s => ld.loadAsync(`bg/${id}${s}.webp`))).then(([i, a]) => { for (const t of [i, a]) { t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; } T[id].i = i; T[id].a = a; T[id].ok = 1; return T[id]; }).catch(() => { delete T[id]; return null; }) }); };
  const me = { mat, id: null, want: null, load, onSet: null, ready: id => !!(T[sceneId(id)] && T[sceneId(id)].ok), m: false, loop: false,
    show(id, snap) { if (!id || me.want === id) return T[sceneId(id)] ? T[sceneId(id)].p : null; me.want = id; return load(id).p.then(t => { if (!t || me.want !== id) return; const old = me.id; u.uJ.value = u.uI.value; u.uB.value = u.uA.value; u.uO.value.y = u.uO.value.x; u.uI.value = t.i; u.uA.value = t.a; me.id = id; u.uG2.value.copy(u.uG.value); const v = sceneVar(id); u.uG.value.set(...v.g, v.s); u.uK2.value = snap || !old || me.m !== v.m ? 1 : 0; me.m = v.m; const S = SCENES[sceneId(id)]; u.uS.value.set(S.gl == null ? 1 : S.gl, S.em == null ? 1 : S.em, S.au || 0, S.fog == null ? .8 : S.fog); u.uO.value.x = S.dim || 1; t.at = performance.now(); const L = Object.values(T).filter(q => q.ok && q.id !== sceneId(id) && q.i !== u.uJ.value).sort((a, b) => a.at - b.at); while (L.length > 2) { const q = L.shift(); q.i.dispose(); q.a.dispose(); delete T[q.id]; } if (me.onSet) me.onSet(id); }); },
    step(dt) { if (u.uK2.value < 1) u.uK2.value = Math.min(1, u.uK2.value + dt * 1.8); },
    // 画面に映す範囲。段の高さ（y）と絵の中の高さを合わせ、寄った画面では広めに見せる
    fit(x0, y0, x1, y1, wide) { const W = 35.08, H = 15.2, top = 6.4, hz = top - H * .32; let cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, h = y1 - y0; if (wide) { const k = Math.max(1, Math.min(wide / h, W * .96 / w)); w *= k; h *= k; } const s = Math.max(1, w / W, h / H); w /= s; h /= s; cy = hz + (cy - hz) / s; cx /= s; let a = .5 + (cx - w / 2) / W, b = .5 + (cx + w / 2) / W, c = (top - cy - h / 2) / H, d = (top - cy + h / 2) / H; if (!me.loop) { if (a < 0) { b -= a; a = 0; } if (b > 1) { a -= b - 1; b = 1; } } // 長い戦場では、絵を鏡写しにつないで動かす
       if (c < 0) { d -= c; c = 0; } if (d > 1) { c -= d - 1; d = 1; } if (me.m) { a = 1 - a; b = 1 - b; } u.uF.value.set(a, c, b, d); } };
  return me;
}
// 空気中を舞うもの（火の粉・雪・泡など）。毎コマ位置を計算するだけで、状態は持たない
const fr = x => x - Math.floor(x);
export function drift(g, id, t) {
  const S = SCENES[sceneId(id)], cx = g.ex > 0 ? g.view.x : 0; if (!S || !S.p) return;
  if (S.bolt) { const n = Math.floor(t / 5.3), q = t - n * 5.3 - fr(Math.sin(n * 12.9) * 43758.5) * 3.5, h = i => fr(Math.sin(n * 78.2 + i * 37.7) * 9631.3); if (q > 0 && q < .34) { const a = (q < .08 || q > .13 && q < .2 ? 1 : .35) * (1 - q / .34); let x = (h(0) - .5) * 26 + cx, y = 7.2; g.sp(0, x, 4, -7, 7, [1, .9, .6], a * .35); for (let i = 1; y > 1.7 && i < 16; i++) { const X = x + (h(i) - .5) * 1.3, Y = y - .35 - h(i + 40) * .5; g.sp(5, x, y, -7, .20, [1, .95, .75], a, 0, 0, 1, 0, [X, Y, -7]); x = X; y = Y; } } } // 遠くの稲妻
  let k = 0; for (const [T, n, c, s, vx, vy, y0, y1, tw] of S.p) for (let i = 0; i < n; i++, k++) { const a = fr(Math.sin(k * 127.1) * 43758.5), b = fr(Math.sin(k * 311.7) * 24634.6), e = fr(Math.sin(k * 74.7) * 9631.3), q = fr(b + t * vy * (.6 + e * .8) / (y1 - y0)), y = y0 + q * (y1 - y0), x = (fr(a + (t * vx * (.6 + e * .8) - cx) / 36) - .5) * 36 + cx + Math.sin(t * (.4 + e) + k) * .35, z = -6 + e * 7, al = Math.min(1, q * 5, (1 - q) * 5) * (tw ? .45 + .55 * Math.sin(t * (1.5 + e * 4) * tw + k * 2.4) : 1); if (al > .02) g.sp(T, x, y, z, s * (.5 + e), Array.isArray(c[0]) ? c[k % c.length] : c, al * .8, 0, 0, T === 4 ? .8 : 1); }
}