// 中和と酸化還元の専用描画。時刻 t（秒）を渡すだけで形が決まり、動きの計算はすべてGPUがする
// 座標は「攻撃の向き」でそろえる：原点=当てた相手、+x=攻撃の進む向き、(-uL,0)=攻撃した分子
// 攻撃した側から走り、相手に当たった瞬間 HIT に相手の側だけが砕け、向こうへ抜ける。攻撃した側では何も爆発させない
import * as THREE from 'three';
export const HIT = .13, LEN = [1.15, 1.0]; // 0=中和 1=酸化還元
const N = 2000, SLOTS = 4, f = v => v.toFixed(3);

const LIB = `
  uniform vec3 uP,uCa,uCt; uniform vec4 uM; uniform vec2 uR; uniform float uL,uA,uTh;
  const float I=${f(HIT)};
  vec2 rot(vec2 p){ return vec2(p.x*uR.x-p.y*uR.y,p.x*uR.y+p.y*uR.x); }
  vec2 dir(float a){ return vec2(cos(a),sin(a)); }
  float h2(vec2 q){ q=fract(q*vec2(123.34,456.21)); q+=dot(q,q+45.32); return fract(q.x*q.y); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }`;

// 粒：uM = (種類, 時刻, 大きさ, 乱数)
const partVS = `attribute vec4 aS; attribute vec2 aT; varying vec2 vQ; varying vec3 vC; varying float vA; ${LIB}
  vec2 flow(vec2 p){ float k=uM.w; return vec2(sin(p.y*1.9+k)+.6*sin(p.y*3.7-k*2.),cos(p.x*1.7-k)+.6*sin(p.x*3.3+k)); }
  vec2 pos(float t,out vec3 c,out float b){ float ty=uM.x; vec3 wh=vec3(1.5,1.8,2.1),cy=vec3(.10,.95,1.6); vec2 gv=vec2(-uR.y,-uR.x);
    if(t<I){ c=uCa; b=0.; return vec2(0.); }
    float x=t-I,g=aS.z*2.-1.,ph=sign(g)*pow(abs(g),1.35)*(ty<.5?.80:.95),bk=step(aT.y,ty<.5?.03:.06); ph+=bk*3.1416; float lb=.35+1.2*vn(vec2(ph*3.1+uM.w*9.,3.))*vn(vec2(ph*7.3+uM.w*5.,7.))*2.; float v=mix(6.,32.,pow(aS.w,1.7))*lb*(1.-.72*bk)*mix(1.,.55,smoothstep(.3,1.,abs(ph))),dr=ty<.5?4.6:5.4,ds=v*(1.-exp(-dr*x))/dr; vec2 p=dir(ph)*ds;
    if(ty<.5){ p+=flow(p*.6+x)*x*.35; float lf=mix(.16,.85,pow(aT.x,3.)); b=pow(max(1.-x/lf,0.),1.3)*(.30+.6*step(.7,aT.x)+.5*exp(-x*14.)); c=mix(mix(uCt,cy,smoothstep(.0,.16,x+aS.x*.1-.05)),wh,exp(-x*16.)*.8+.25*aS.y); return p; }
    p+=vec2(-dir(ph).y,dir(ph).x)*(vn(vec2(ds*.9,aS.x*40.))-.5)*ds*.30+gv*3.*x*x*aT.x; float lf=mix(.16,.90,pow(aT.x,2.6)); b=pow(max(1.-x/lf,0.),1.1)*(.32+.7*step(.72,aT.x)+.3*exp(-x*14.))*step(.62,aS.y); c=mix(mix(vec3(2.,1.25,.30),vec3(2.,.42,.02),smoothstep(.1,.9,x/lf+aS.x*.4-.2)),vec3(2.,1.8,1.3),exp(-x*15.)); return p; }
  void main(){ vec3 c,c0; float b,b0; vec2 p=rot(pos(uM.y,c,b)*uM.z),o=rot(pos(max(uM.y-.028,0.),c0,b0)*uM.z),d=p-o; float L=length(d),mx=2.0*uM.z; if(L>mx){ d*=mx/L; L=mx; } vec2 n=L>1e-4?d/L:vec2(0.,1.); float w=(aT.x>.985?.070:mix(.013,.032,aS.y*aS.y))*(uTh>2.5?1.25:1.),h=L*.5+w;
    vec2 m=p-d*.5+n*position.y*h+vec2(-n.y,n.x)*position.x*w; vQ=position.xy; vC=c; vA=b*uA*1.5/(1.+L*.40); gl_Position=projectionMatrix*viewMatrix*vec4(uP+vec3(m,.1),1.); if(b<.004) gl_Position=vec4(2.,2.,2.,1.); }`;
const partFS = `uniform float uTh; varying vec2 vQ; varying vec3 vC; varying float vA; void main(){ float a=exp(-vQ.x*vQ.x*3.2)*smoothstep(1.,.25,abs(vQ.y))*vA; if(uTh>2.5){ float m=max(vC.r,max(vC.g,vC.b)),n=min(vC.r,min(vC.g,vC.b)); vec3 c=mix(vC/max(m,1.),vec3(.05,.34,.72),smoothstep(.45,.9,n/max(m,.01))); a=min(a*1.3,1.); gl_FragColor=vec4(c*a,a); } else gl_FragColor=vec4(vC*a*2.3,0.); }`;

const faceVS = `varying vec2 vP; ${LIB} void main(){ vP=vec2(mix(-uL-4.2,7.6,position.x*.5+.5),position.y*5.); gl_Position=projectionMatrix*viewMatrix*vec4(uP+vec3(rot(vP*uM.z),-.05),1.); }`;
const faceFS = `varying vec2 vP; ${LIB}
  const mat2 R=mat2(.80,.60,-.60,.80); vec2 s;
  float fb(vec2 p){ float a=vn(p)*.5; p=R*p*2.03+3.1; a+=vn(p)*.27; p=R*p*2.01+1.7; a+=vn(p)*.15; p=R*p*2.05; return a+vn(p)*.08; }
  float rg(vec2 p){ return 1.-abs(vn(p)*2.-1.); }
  float ridge(vec2 p){ float a=rg(p); p=R*p*2.1+5.; a=a*.6+rg(p)*a*.5; p=R*p*2.1; return a+rg(p)*a*.18; }
  // 攻撃した側から相手へ走る光。うしろが細く、先が太い
  vec3 lance(vec2 p,float t,float wd){ float q=min(t/I,1.),hx=mix(-uL,0.,q*q*(1.5-.5*q)),tx=mix(-uL,-.02,smoothstep(.07,.36,t)),u=(p.x-tx)/max(hx-tx,.04),on=smoothstep(-.01,.10,u)*smoothstep(1.03,.96,u); u=clamp(u,0.,1.); float w=wd*(.10+.90*pow(u,1.6)),y=p.y/w,n=ridge(vec2(p.x*.9-t*30.,p.y*2.4/wd)+s),fd=1.-smoothstep(.17,.38,t);
    vec3 o=(uCa*exp(-y*y*1.5)*(.25+1.7*n*n)*1.5+mix(uCa,vec3(2.1),.72)*exp(-y*y*16.)*(.5+1.1*u))*on*fd; vec2 h=p-vec2(hx,0.); o+=mix(uCa,vec3(2.),.6)*exp(-dot(h*vec2(1.,1.5),h*vec2(1.,1.5))*9.)*1.7*(1.-smoothstep(I,I+.06,t))*smoothstep(0.,.04,t); return o; }
  // 撃った側の小さな光（だれが攻撃したかの目印）
  vec3 muzzle(vec2 p,float t){ vec2 h=p-vec2(-uL,0.); float r=length(h); return uCa*(exp(-r*r*.9)*.20+.07/(abs(h.y)*7.+.07)*exp(-abs(h.x)*.85)*.9*smoothstep(.15,.9,abs(h.x))+.05/(abs(h.x)*8.+.05)*exp(-abs(h.y)*1.3)*.7*smoothstep(.15,.9,abs(h.y)))*smoothstep(0.,.03,t)*exp(-max(t-.08,0.)*7.); }
  float bolt(vec2 p,float a,float ln,float wd,float seed){ vec2 d=dir(a); float l=dot(p,d),y=dot(p,vec2(-d.y,d.x)); if(l<-.1||l>ln) return 0.; float g=min(l,1.2); y+=((vn(vec2(l*.95,seed))-.5)*1.5+(vn(vec2(l*3.1,seed+7.))-.5)*.72+(vn(vec2(l*9.,seed+3.))-.5)*.20)*g; float tp=pow(max(1.-l/ln,0.),.55),e=abs(y); return (smoothstep(wd*tp+.012,.0,e)*3.2+.030/(e+.035)*.62)*tp; }
  // 攻撃した側から相手まで1本につながる稲妻。相手に近いほど太い
  float cord(vec2 p,float x1,float wd,float am,float seed){ float l=(p.x+uL)/uL; if(p.x<-uL-.05||p.x>x1) return 0.; float g=min(min((p.x+uL)*1.3,max(-p.x,0.)*1.3+.12),1.)*am; float y=p.y+((vn(vec2(p.x*.9,seed))-.5)*1.7+(vn(vec2(p.x*2.9,seed+7.))-.5)*.75+(vn(vec2(p.x*8.5,seed+3.))-.5)*.22)*g,e=abs(y),w=wd*(.30+.85*l*l); float en=smoothstep(-uL-.05,-uL+.25,p.x)*smoothstep(x1+.02,x1-.20,p.x); return (smoothstep(w+.015,0.,e)*3.2+(.022+.034*l)/(e+.035)*.85*exp(-e*1.9))*en; }

  // 中和：光の槍。攻撃側の色の光が相手の色の殻を破り、白い光になってプリズムのように割れて抜ける
  vec3 light(vec2 p,float t,out float dk){ vec3 o=muzzle(p,t)+lance(p,t,.70); for(int k=0;k<2;k++){ float u=clamp((p.x+uL)/uL,0.,1.),hx=mix(-uL,0.,min(t/I,1.)),y=p.y-sin(p.x*2.6-t*26.+float(k)*3.1416)*.62*u*u,e=abs(y); o+=mix(uCa,vec3(1.6,1.9,2.2),.35)*(smoothstep(.055*u+.012,0.,e)*1.7+.018/(e+.03)*exp(-e*3.))*smoothstep(hx+.1,hx-.3,p.x)*smoothstep(-uL,-uL+.8,p.x)*(1.-smoothstep(.16,.34,t))*smoothstep(mix(-uL,0.,smoothstep(.10,.36,t))-.1,mix(-uL,0.,smoothstep(.10,.36,t))+.6,p.x); } float r=length(p),an=atan(p.y,p.x); dk=.60*smoothstep(0.,.08,t)*(1.-smoothstep(.55,1.05,t));
    float sh=(1.-smoothstep(I,I+.05,t))*smoothstep(0.,.05,t); o+=uCt*(exp(-pow((r-1.05)*4.2,2.))*(.5+1.3*pow(ridge(p*1.3+s),2.))+.25*exp(-r*r*1.1))*sh*1.2;
    if(t>I){ float x=t-I,fd=pow(max(1.-x/.92,0.),1.5),R0=9.2*(1.-exp(-6.*x))+.3,cn=exp(-pow(abs(an)/.60,2.6)); vec3 ry=vec3(0.); for(int k=0;k<3;k++){ float a=an+(float(k)-1.)*.022*(.4+r*.35); vec2 d=dir(a); float n=pow(vn(d*7.+s+x*.6),2.6)*2.6+pow(vn(d*19.-s-x*.9),4.)*2.2,rr=R0*(.45+.75*vn(d*5.+s*1.7)); float v=n*smoothstep(rr,rr*.25,r)*smoothstep(.0,.35,r); if(k==0) ry.r=v; else if(k==1) ry.g=v; else ry.b=v; }
      vec3 tn=mix(vec3(.35,.85,1.35),vec3(.85,1.20,1.5),exp(-x*7.)); o+=ry*tn*(cn*1.75+.006)*fd*(1.+2.*exp(-x*9.)); vec2 w=vec2(fb(p*.7+s-vec2(x*6.,0.)),fb(p*.7-s-vec2(x*6.,0.))); o+=(mix(uCt,vec3(.05,.55,1.2),smoothstep(0.,.14,x))*(.25+1.5*w.y*w.y)+vec3(.5,1.3,1.7)*pow(ridge(p*.8-vec2(x*9.,0.)+(w-.5)*2.4)*.86,5.)*1.6)*cn*smoothstep(R0*.8,R0*.15,r+(w.x-.5)*2.)*fd*.9;
      o+=vec3(1.1,1.7,2.1)*exp(-r*r*(3.2+x*60.))*exp(-x*18.)*2.3; o+=vec3(.7,1.3,1.7)*exp(-abs(p.x-p.y*.25)*(16.+x*150.))*exp(-abs(p.y)*.60)*exp(-x*8.)*3.; } return o; }
  // 酸化還元：雷。攻撃側から相手へ稲妻がつながり、相手を貫いて先で枝分かれする
  vec3 thunder(vec2 p,float t,out float dk){ vec3 o=muzzle(p,t)*1.3,hot=vec3(2.,1.75,1.15),go=vec3(1.9,1.05,.16),og=vec3(1.9,.42,.02); float r=length(p),an=atan(p.y,p.x),fl=floor(t*22.); dk=.86*smoothstep(0.,.06,t)*(1.-smoothstep(.55,.95,t));
    float hx=mix(-uL,.3,smoothstep(0.,I,t)),on=(.55+.45*h2(vec2(fl,uM.w*7.)))*(1.-smoothstep(.34,.50,t)); if(on>.01){ float L=cord(p,hx,.19,.9,fl*3.1+uM.w*50.)*1.25+.7*cord(p,hx,.07,1.6,fl*5.3+uM.w*31.)+.40*cord(p,hx,.030,2.3,fl*7.7+uM.w*17.); o+=(mix(uCa,go,.45)*L*.95+hot*smoothstep(1.5,3.6,L)*2.)*on; }
    if(t>I){ float x=t-I,fk=exp(-x*3.6)*(.5+.5*h2(vec2(fl,uM.w*3.)))*step(x,.62),fd=pow(max(1.-x/.80,0.),1.7),cn=exp(-pow(abs(an)/.80,2.6))+.10*exp(-r); if(fk>.01){ float L=0.; for(int i=0;i<7;i++){ float n=float(i),h=h2(vec2(n*3.7+fl*1.9,uM.w*11.+n)),a=(n-3.)*.27+(h-.5)*.34,ln=3.0+4.4*h2(vec2(n,fl+uM.w))*(1.-.10*abs(n-3.)); L+=bolt(p,a,ln,.075,n*13.+fl*5.7+uM.w*50.); L+=.55*bolt(p-dir(a)*ln*.36,a+(h>.5?.5:-.5),ln*.45,.034,n*17.+fl*3.3+uM.w*20.); } o+=(go*L*.95+hot*smoothstep(1.4,3.4,L)*1.9)*fk; }
      vec2 w=vec2(fb(p*.7+s-vec2(x*5.,0.)),fb(p*.7-s-vec2(x*5.,0.))),d=p/max(r,.001); float R0=6.4*(1.-exp(-6.5*x)),rw=r+(fb(d*2.3+s)-.45)*4.2*(1.-exp(-8.*x))+(w.x-.5)*1.9,in_=smoothstep(R0+.1,R0-2.,rw)*cn,ri=pow(ridge(p*.9-vec2(x*6.,0.)+(w-.5)*3.2+s)*.85,4.5),fi=pow(ridge(d*(4.4+r*.2-x*3.)+(w-.5)+s)*.9,6.); o+=(og*.60*(.10+1.1*w.y*w.y*w.y)+mix(og,hot,ri*.6)*(ri*1.5+fi*1.8))*in_*fd;
      o+=hot*exp(-r*r*(3.0+x*60.))*exp(-x*15.)*2.4; o+=go*exp(-abs(p.x+p.y*.2)*(20.+x*170.))*exp(-abs(p.y)*1.1)*exp(-x*9.)*2.4; } return o; }
  void main(){ s=vec2(uM.w*17.,uM.w*31.); float dk=0.; vec3 c=uM.x<.5?light(vP,uM.y,dk):thunder(vP,uM.y,dk);
    float sx=clamp(vP.x,-uL*.8,2.2); vec2 q=(vP-vec2(sx,0.))*vec2(.30,.34); dk*=exp(-dot(q,q)*1.6); float e=smoothstep(7.4,5.0,vP.x)*smoothstep(-uL-4.1,-uL-1.2,vP.x)*smoothstep(4.9,3.4,abs(vP.y)); c*=e*uA; dk*=e*uA;
    if(uTh>2.5){ float m=max(c.r,max(c.g,c.b)),n=min(c.r,min(c.g,c.b)),a=clamp(m*.95,0.,1.); vec3 k=mix(c/max(m,1e-3),vec3(.10,.42,.80),uM.x<.5?smoothstep(.55,.95,n/max(m,1e-3))*.8:0.); gl_FragColor=vec4(k*a,a); } else gl_FragColor=vec4(c,dk); }`;

export class RxGL {
  constructor(sc, U) {
    const q = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(), I = (a, n) => new THREE.InstancedBufferAttribute(new Float32Array(a), n), R = (a = 0, b = 1) => a + (b - a) * Math.random();
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('aS', I(Array.from({ length: N * 4 }, () => R()), 4)); g.setAttribute('aT', I(Array.from({ length: N * 2 }, () => R()), 2)); g.instanceCount = N;
    const bl = { transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
    this.s = Array.from({ length: SLOTS }, () => {
      const V = n => ({ value: new THREE[n]() }), u = { uP: V('Vector3'), uM: V('Vector4'), uR: V('Vector2'), uCa: V('Vector3'), uCt: V('Vector3'), uL: { value: 3 }, uA: { value: 1 }, uTh: U.uTh }, M = (geo, vs, fs, ro) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, ...bl, vertexShader: vs, fragmentShader: fs })); m.frustumCulled = m.visible = false; m.renderOrder = ro; sc.add(m); return m; };
      return { u, id: 0, face: M(q, faceVS, faceFS, 8.2), part: M(g, partVS, partFS, 8.3) };
    }); this.n = 0;
  }
  // 毎コマのはじめに全部かくす。続いている反応だけが、そのつど show() で出し直す
  clear() { for (const s of this.s) s.face.visible = s.part.visible = false; }
  take() { return ++this.n; }
  show(id, type, x, y, t, { s = 1, ang = 0, L = 3, seed = 0, a = 1, ca = [1, 1, 1], ct = [1, 1, 1] } = {}) {
    const q = this.s[id % SLOTS]; if (q.id > id) return; q.id = id; const u = q.u; u.uP.value.set(x, y, 1.2); u.uM.value.set(type, t, s, seed); u.uR.value.set(Math.cos(ang), Math.sin(ang)); u.uL.value = L / s; u.uA.value = a; u.uCa.value.set(...ca); u.uCt.value.set(...ct); q.face.visible = q.part.visible = true;
  }
  warm(r, sc, cam) { for (const s of this.s) s.face.visible = s.part.visible = true; r.compile(sc, cam); this.clear(); }
}
