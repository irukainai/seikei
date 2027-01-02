// 中和と酸化還元の専用描画。1回の反応につき、GPUだけで動く粒の群れ1つと、流体・稲妻をかく面1枚を使う
// 時刻 t（秒）を渡すだけで形が決まるので、CPUでは粒を1つも動かさない
// type 0=中和：赤と青の流れが渦を巻いて一点に落ち、水になって砕ける（ぶつかる時刻 HIT[0]）
// type 1=酸化還元：金の粒（電子）が引きはがされ、編まれながら暗い渦へ吸いこまれ、紫の放電になる（HIT[1]）
import * as THREE from 'three';
export const HIT = [.42, .62], LEN = [1.55, 1.65];
const N = 2400, SLOTS = 4, f = v => v.toFixed(3);

// 酸化還元の色。GO=電子をわたす側 EM=流れる電子 OX=受けとる側。中和（赤・青・水色）と混ざらない色にする
const PAL = `
  #define GO vec3(1.9,1.10,.16)
  #define EM vec3(1.9,1.25,.38)
  #define OX vec3(2.0,.50,.02)
`;
const NOISE = PAL + `
  float h2(vec2 q){ q=fract(q*vec2(123.34,456.21)); q+=dot(q,q+45.32); return fract(q.x*q.y); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }`;

const partVS = `attribute vec4 aS; attribute vec2 aT; uniform vec3 uP; uniform vec4 uM; uniform vec2 uD; uniform float uA,uTh; varying vec2 vQ; varying vec3 vC; varying float vA;
  ${NOISE}
  vec2 dir(float a){ return vec2(cos(a),sin(a)); }
  vec2 flow(vec2 p){ return vec2(sin(p.y*1.9+uD.y)+.6*sin(p.y*3.7-uD.y*2.),cos(p.x*1.7-uD.y)+.6*sin(p.x*3.3+uD.y)); }
  // 中和
  vec2 pA(float t,out vec3 c,out float b){ float sd=aS.x<.5?-1.:1.; const float I=${f(HIT[0])}; vec3 col=sd<0.?vec3(.03,.24,2.1):vec3(2.3,.06,.03);
    if(t<I){ float q=t/I,l=pow(aS.y,1.35),u=clamp(q*1.55-l*.55,0.,1.),e=u*(.30+.70*u*u); float r=6.0*(1.-e),th=(sd<0.?3.1416:0.)+.55-4.0*pow(e,1.25); float sp=(aS.z-.5)*(.10+.62*l)*(1.-.4*e),rj=(aS.w-.5)*(.35+1.5*l)*(1.-e);
      vec2 p=dir(th+sp)*vec2(1.,.60)*(r+rj); p+=flow(p*.8+t*3.)*.13*(1.-e); c=mix(col,vec3(1.6),pow(1.-l,9.)*.5+pow(e,10.)*.6); b=smoothstep(0.,.10,u)*(.34+.75*e)*(1.-.75*step(.999,u)); return p; }
    float x=t-I,ph=aS.z*6.2832,lb=vn(vec2(ph*1.15+uD.y*9.,3.))*.75+vn(vec2(ph*3.1+uD.y*5.,7.))*.45; float v=mix(1.5,21.,pow(aS.w,1.7))*(.30+1.15*lb),ds=v*(1.-exp(-3.9*x))/3.9; vec2 p=dir(ph+.55*exp(-x*7.))*vec2(1.,.74)*ds; p.y+=ds*.10-3.6*x*x*(.35+aT.x); p+=flow(p*.55+x)*x*.55;
    float lf=mix(.22,1.15,pow(aT.y,3.)); b=pow(max(1.-x/lf,0.),1.4)*(.30+.55*step(.62,aT.y)+.5*exp(-x*16.)); vec3 wa=mix(vec3(.05,.50,1.6),vec3(.45,1.15,1.6),aT.x); c=mix(aS.y<.86?wa:col,vec3(1.3,1.7,2.1),exp(-x*20.)); return p; }
  // 酸化還元
  vec3 oA(float t){ float u=aS.w*2.-1.,a=aS.z*6.2832+t*7.,R=(.90+.22*aT.x*aT.x)*smoothstep(0.,.14,t)*(1.+.25*exp(-t*16.)); vec3 q=vec3(sqrt(1.-u*u)*cos(a),u,sqrt(1.-u*u)*sin(a)); q.xy=mat2(.88,.47,-.47,.88)*q.xy; return q*R; }
  vec2 oB(float t){ float k=1.-smoothstep(${f(HIT[1] - .16)},${f(HIT[1])},t),a=aS.z*6.2832-t*(13.+9.*aS.w); return dir(a)*vec2(1.,.55)*(.42+.85*aS.w)*k; }
  vec2 pB(float t,out vec3 c,out float b){ const float I=${f(HIT[1])}; vec2 A=vec2(-uD.x,0.),B=vec2(uD.x,0.); vec3 go=GO,ic=EM,vi=OX;
    if(aT.y<.13){ float x=max(t-.30,0.); vec2 p=A+oA(min(t,.30)).xy*(1.+x*1.1); p.y+=x*(.7+1.7*aT.x); p+=flow(p*1.1+t)*x*.45; c=mix(go,vec3(1.3,.25,.03),smoothstep(.0,.7,x)); b=smoothstep(0.,.1,t)*pow(max(1.-x/(.5+.7*aS.x),0.),1.2)*.55; return p; }
    float e0=.06+aS.x*.27,u=(t-e0)/.25; b=smoothstep(0.,.08,t); c=go; vec3 q=oA(min(t,e0)); float fr=.5+.5*q.z;
    if(t<I){ if(u<=0.){ b*=.06+.34*fr*fr; c=mix(GO*vec3(1.,.5,.3),EM,fr); return A+q.xy; } float s=min(u,1.); s=s*s*(1.7-.7*s); float am=sin(3.1416*s),k=floor(aS.y*5.),sq=1.-.86*am; vec2 p=mix(A+q.xy*sq,B+oB(t)*sq,s); p.y+=am*(.70+(1.15-.12*k)*sin(s*7.4+k*1.2566-t*5.)); p+=(vec2(aS.w,aS.z)-.5)*am*(.07+.95*pow(aT.x,5.));
      c=mix(mix(go,ic,smoothstep(.05,.40,s)),vi,smoothstep(.86,1.,s)); b*=mix(.34,.52,am)*(1.-.45*smoothstep(.8,1.,s)); return p; }
    float x=t-I,ph=aS.z*6.2832,lb=pow(vn(vec2(ph*2.3+uD.y*9.,1.)),1.6)*2.1; float v=mix(2.,34.,pow(aS.w,1.9))*(.25+lb),ds=v*(1.-exp(-6.5*x))/6.5; vec2 d=dir(ph); vec2 p=B+d*vec2(1.,.72)*ds+vec2(-d.y,d.x)*(vn(vec2(ds*.55,aS.x*40.))-.5)*ds*.34; p+=flow(p*.6)*x*.35;
    float lf=mix(.16,.95,pow(aT.x,3.)); b=pow(max(1.-x/lf,0.),1.2)*(.30+.55*step(.7,aT.x)+.5*exp(-x*14.)); c=mix(aS.y<.68?vi:ic,mix(OX,vec3(2.0),.7),exp(-x*18.)); return p; }
  vec2 pos(float t,out vec3 c,out float b){ vec2 p; if(uM.x<.5) p=pA(t,c,b); else { p=pB(t,c,b); p.x*=uM.w; } return p*uM.z; }
  void main(){ vec3 c,c0; float b,b0; vec2 p=pos(uM.y,c,b),o=pos(max(uM.y-.030,0.),c0,b0),d=p-o; float L=length(d); if(L>2.2*uM.z){ d*=2.2*uM.z/L; L=2.2*uM.z; } vec2 n=L>1e-4?d/L:vec2(0.,1.); float w=(aT.x>.985?.075:mix(.013,.032,aS.y*aS.y))*(uTh>2.5?1.25:1.); float h=L*.5+w;
    vec2 m=p-d*.5+n*position.y*h+vec2(-n.y,n.x)*position.x*w; vQ=position.xy; vC=c; vA=b*uA*1.5/(1.+L*.40); gl_Position=projectionMatrix*viewMatrix*vec4(uP+vec3(m,0.),1.); if(b<.004) gl_Position=vec4(2.,2.,2.,1.); }`;
const partFS = `uniform float uTh; varying vec2 vQ; varying vec3 vC; varying float vA; void main(){ float a=exp(-vQ.x*vQ.x*3.2)*smoothstep(1.,.25,abs(vQ.y))*vA; if(uTh>2.5){ float m=max(vC.r,max(vC.g,vC.b)),n=min(vC.r,min(vC.g,vC.b)); vec3 c=mix(vC/max(m,1.),vec3(.05,.34,.72),smoothstep(.45,.9,n/max(m,.01))); a=min(a*1.3,1.); gl_FragColor=vec4(c*a,a); } else gl_FragColor=vec4(vC*a*2.3,0.); }`;

const faceFS = `uniform vec4 uM; uniform vec2 uD; uniform float uA,uTh; varying vec2 vP;
  ${NOISE}
  const mat2 R=mat2(.80,.60,-.60,.80);
  float fb(vec2 p){ float a=vn(p)*.5; p=R*p*2.03+3.1; a+=vn(p)*.27; p=R*p*2.01+1.7; a+=vn(p)*.15; p=R*p*2.05; return a+vn(p)*.08; }
  float rg(vec2 p){ return 1.-abs(vn(p)*2.-1.); }
  float ridge(vec2 p){ float a=rg(p); p=R*p*2.1+5.; a=a*.6+rg(p)*a*.5; p=R*p*2.1; return a+rg(p)*a*.18; }
  float liq(vec2 p,float x,vec2 s){ p.y+=2.6*x*x; float r=length(p); vec2 d=p/max(r,.001); float F=vn(d*1.6+s)*.55+vn(d*4.1+s+5.)*.45,R=(1.3+8.6*F*F)*(1.-exp(-6.5*x))+.12; float n=vn(d*(5.2+r*.34-x*2.)+s*1.3)*.62+vn(d*(12.+r*.95-x*5.5)+s)*.38,br=vn(p*1.9-d*x*4.+s*.7); return n*1.22+br*.46-r/R*.86-.06-x*.30-smoothstep(.08,.50,x)*exp(-r*r*.60)*1.15; }
  vec3 neutral(vec2 p,float t,out float dk){ const float I=${f(HIT[0])}; vec2 s=vec2(uD.y*17.,uD.y*31.); vec3 o=vec3(0.),bl=vec3(.05,.22,1.5),rd=vec3(1.6,.09,.04); vec2 z=p/vec2(1.,.60); float r=length(z),an=atan(z.y,z.x);
    if(t<I){ float q=t/I; float ro=1.-r/6.0,e=clamp(ro,0.,1.); float u=e; for(int i=0;i<3;i++) u=e/(.30+.70*u*u); u=min(u,1.); float ps=an-.55+4.0*pow(e,1.25); float hd=min(q*1.55,1.),l=(q*1.55-u)/.55; float win=smoothstep(-.02,.05,l)*smoothstep(1.05,.35,l)*smoothstep(0.,.10,e);
      for(int j=0;j<2;j++){ float a=ps-(j==0?3.1416:0.); a=mod(a+3.1416,6.2832)-3.1416; float wd=.10+.30*clamp(l,0.,1.); float n=ridge(vec2(u*7.-t*9.,a*(3.+2.*r)+float(j)*9.)+s); float g=exp(-a*a/(wd*wd)); vec3 c=j==0?bl:rd; o+=c*g*win*(.20+1.5*n*n*n)*1.25+(c+.5)*exp(-a*a/(wd*wd*.06))*win*pow(1.-clamp(l,0.,1.),3.)*1.1; }
      float co=pow(q,5.); o+=vec3(.85,1.35,1.5)*exp(-dot(p,p)*(7.-4.*q))*co*3.5; o+=vec3(.20,.95,1.5)*exp(-abs(p.y)*(46.-16.*q))*exp(-abs(p.x)*.75)*pow(q,7.)*2.2; dk=.62*smoothstep(0.,.5,q)*exp(-dot(p*vec2(.20,.30),p*vec2(.20,.30))*1.5); return o; }
    float x=t-I,fd=pow(max(1.-x/1.08,0.),1.3); r=length(p); vec3 sid=mix(vec3(.03,.16,1.5),vec3(1.5,.06,.05),smoothstep(-1.3,1.3,p.x+(vn(p*.9+s)-.5)*2.6)),wa=vec3(.01,.38,.98); float mk=smoothstep(-.02,.15,x);
    float f0=liq(p,x,s),E=.035; vec2 gr=vec2(liq(p+vec2(E,0.),x,s)-f0,liq(p+vec2(0.,E),x,s)-f0)/E; float a=smoothstep(0.,.045,f0),h=clamp(f0/.42,0.,1.); vec3 N=normalize(vec3(-gr*(1.15-h*.75),.85)); float fr=pow(1.-N.z,2.2);
    float sk=smoothstep(.10,.75,N.y*.8-N.x*.35),sp=pow(max(dot(N,normalize(vec3(-.42,.62,.66))),0.),34.),sp2=pow(max(dot(N,normalize(vec3(.60,-.30,.74))),0.),20.); float ca=pow(rg(p*1.5+N.xy*1.3+s)*.98,7.);
    vec3 w=mix(sid*.75,wa*.55,mk)*(.25+.85*h)+mix(sid,vec3(.03,.72,1.35),mk*.96)*(sk*.60+fr*1.05)+vec3(.25,.95,1.35)*ca*h*.60+vec3(1.25,1.4,1.5)*sp*2.3+mix(sid,wa,mk*.55)*sp2*1.3+vec3(.30,.75,1.0)*smoothstep(.07,.0,f0)*.5;
    o=w*a*min(fd*1.5,1.); o+=wa*exp(-r*r*(.16+x*.25))*fd*.55; o+=vec3(1.1,1.75,1.9)*exp(-r*r*(1.1+x*26.))*exp(-x*11.)*6.; o+=vec3(.20,1.0,1.5)*exp(-abs(p.y)*(22.+x*190.))*exp(-abs(p.x)*.42)*exp(-x*9.)*2.6;
    dk=max(a*.50*min(fd*1.5,1.),.50*fd*exp(-dot(p*vec2(.18,.26),p*vec2(.18,.26))*1.5)); return o; }
  float bolt(vec2 p,float a,float ln,float sd,float wd,float seed){ vec2 d=vec2(cos(a),sin(a)); float l=dot(p,d),y=dot(p,vec2(-d.y,d.x)); if(l<-.1||l>ln) return 0.; float g=min(l,1.2); y+=((vn(vec2(l*.95,seed))-.5)*1.9+(vn(vec2(l*3.1,seed+7.))-.5)*.72+(vn(vec2(l*9.,seed+3.))-.5)*.20)*g; float tp=pow(max(1.-l/ln,0.),.55); float e=abs(y); return (smoothstep(wd*tp+.012,.0,e)*3.2+.030/(e+.035)*.62)*tp; }
  vec3 redox(vec2 p,float t,out float dk){ const float I=${f(HIT[1])}; vec2 s=vec2(uD.y*13.,uD.y*29.); p.x*=uM.w; vec2 a=p-vec2(-uD.x,0.),b=p-vec2(uD.x,0.); vec3 o=vec3(0.),go=GO*.85,vi=OX*.85,ic=EM*.80; float ra=length(a*vec2(1.,1.25)),rb=length(b*vec2(1.,1.35));
    float ga=smoothstep(0.,.08,t)*(1.-smoothstep(.16,.52,t)); float na=ridge(a*1.35+vec2(0.,-t*4.)+s); o+=go*exp(-ra*ra*1.15)*(.35+1.7*na*na)*ga*1.9+vec3(1.9,1.5,.9)*exp(-ra*ra*9.)*ga*1.6; float sm=smoothstep(.30,.50,t)*(1.-smoothstep(.55,1.35,t)); o+=vec3(.95,.20,.02)*exp(-ra*ra*.75)*pow(ridge(a*1.1+vec2(0.,-t*1.9)+s),4.)*sm*1.5; dk=0.;
    if(t<I){ float h=smoothstep(.05,.52,t),x=(p.x+uD.x)/(2.*uD.x),am=sin(3.1416*clamp(x,0.,1.)); float on=smoothstep(h+.02,h-.10,x)*smoothstep(-.02,.05,x)*smoothstep(1.02,.95,x)*(1.-smoothstep(.50,.60,t)*smoothstep(1.,.2,x)); vec3 sc=mix(mix(go,ic,smoothstep(.05,.45,x)),vi*1.4,smoothstep(.80,1.,x));
      for(int k=0;k<3;k++){ float y=p.y-am*(.62+.95*sin(x*6.8+float(k)*2.094-t*4.)); float e=abs(y)+.02; float n=vn(vec2(x*16.-t*30.,float(k)*7.)); o+=sc*(.050/(e+.045)*exp(-e*e*3.)*(.35+1.1*n))*on; }
      float k=smoothstep(.02,.22,t),cl=1.-smoothstep(${f(HIT[1] - .14)},${f(HIT[1])},t),rr=.78*k*(.12+.88*cl)+.001; float lr=log(max(rb,.02)),wa=lr*1.9+t*9.; vec2 bd=b/max(length(b),.001); bd=vec2(bd.x*cos(wa)-bd.y*sin(wa),bd.x*sin(wa)+bd.y*cos(wa)); float sw=ridge(bd*(1.5+.12*lr)+s); float q=rb/rr; float rim=exp(-pow((q-1.10)*3.4,2.))+.35*exp(-max(q-1.,0.)*1.25)*step(1.,q); o+=(vi*1.5*(.35+1.5*sw*sw)+mix(OX,vec3(1.1),.45)*pow(sw,6.)*.9)*rim*k*(1.+1.6*h); float dc=smoothstep(1.06,.80,q)*k; o*=1.-dc*.94; dk=dc*.96; o+=mix(OX,vec3(1.5),.7)*exp(-rb*rb*16.)*pow(smoothstep(${f(HIT[1] - .15)},${f(HIT[1])},t),3.)*5.;
      dk=max(dk,.84*smoothstep(0.,.22,t)*exp(-dot(p*vec2(.15,.24),p*vec2(.15,.24))*1.5)); return o; }
    float x=t-I,fl=floor(x*17.),fk=exp(-x*4.2)*(.55+.45*h2(vec2(fl,uD.y*7.)))*step(x,.58); vec2 w=vec2(fb(b*.7+s+x),fb(b*.7-s-x)); vec2 dr=b/max(length(b),.001); float R0=3.7*(1.-exp(-7.5*x)),lo=fb(dr*2.1+s),rw=rb+(lo-.45)*4.6*(1.-exp(-8.*x))+(w.x-.5)*1.9,fd=pow(max(1.-x/.85,0.),1.9); float in_=smoothstep(R0+.1,R0-1.5,rw),ri=pow(ridge(b*1.0+(w-.5)*3.4-dr*x*2.2+s)*.84,4.5);
    float fi=pow(ridge(dr*(3.4+rb*.22-x*3.)+(w-.5)*1.1+s)*.90,6.); o+=(OX*.58*(.10+.75*w.y*w.y*w.y)+mix(vi,mix(OX,vec3(1.3),.45),ri)*(ri*1.5+fi*1.9))*in_*fd; o+=mix(vi,ic,.5)*exp(-pow((rw-R0+.25)/(.13+x*.5),2.))*(.15+1.6*fi)*fd;
    if(fk>.01){ float L=0.; for(int i=0;i<8;i++){ float n=float(i),h=h2(vec2(n*3.7+fl*1.9,uD.y*11.+n)),an=(n+h*.9)*.7854+uD.y*6.,ln=2.6+5.0*h2(vec2(n,fl+uD.y)); L+=bolt(b*vec2(1.,1.15),an,ln,0.,.035,n*13.+fl*5.7+uD.y*50.); vec2 d=vec2(cos(an),sin(an)); L+=.55*bolt(b*vec2(1.,1.15)-d*ln*.34,an+(h>.5?.62:-.62),ln*.45,0.,.018,n*17.+fl*3.3+uD.y*20.); } o+=(vi*.55+ic*.95)*L*fk*1.25+vec3(1.)*smoothstep(1.4,3.4,L)*fk*2.4; }
    o+=mix(OX,vec3(1.8),.78)*exp(-rb*rb*(1.0+x*30.))*exp(-x*12.)*6.; o+=mix(OX,EM,.5)*exp(-abs(b.y)*(20.+x*200.))*exp(-abs(b.x)*.36)*exp(-x*8.)*2.6; dk=.84*min(fd*1.5,1.)*exp(-dot(p*vec2(.15,.23),p*vec2(.15,.23))*1.5); return o; }
  void main(){ float dk=0.; vec3 c=uM.x<.5?neutral(vP,uM.y,dk):redox(vP,uM.y,dk); float e=smoothstep(1.,.72,length(vP*vec2(.118,.172))); c*=e*uA; dk*=e*uA;
    if(uTh>2.5){ float m=max(c.r,max(c.g,c.b)),n=min(c.r,min(c.g,c.b)); float a=clamp(m*.95,0.,1.); vec3 k=mix(c/max(m,1e-3),vec3(.10,.42,.80),smoothstep(.55,.95,n/max(m,1e-3))*.8); float ho=smoothstep(.88,.95,dk); a=max(a,ho); gl_FragColor=vec4(k*a*(1.-.8*ho*step(m,.3)),a); } else gl_FragColor=vec4(c,dk); }`;

export class RxGL {
  constructor(sc, U) {
    const q = new THREE.PlaneGeometry(2, 2), g = this.g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position);
    const a = new Float32Array(N * 4), b = new Float32Array(N * 2); for (let i = 0; i < a.length; i++) a[i] = Math.random(); for (let i = 0; i < b.length; i++) b[i] = Math.random(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aT', new THREE.InstancedBufferAttribute(b, 2)); g.instanceCount = N;
    const bl = { transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
    this.s = Array.from({ length: SLOTS }, () => {
      const u = { uP: { value: new THREE.Vector3() }, uM: { value: new THREE.Vector4(0, 0, 1, 1) }, uD: { value: new THREE.Vector2(2.9, 0) }, uA: { value: 1 }, uTh: U.uTh };
      const face = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: u, ...bl, vertexShader: 'uniform vec3 uP; uniform vec4 uM; varying vec2 vP; void main(){ vP=position.xy*vec2(8.5,5.8); gl_Position=projectionMatrix*viewMatrix*vec4(uP+vec3(vP*uM.z,-.05),1.); }', fragmentShader: faceFS }));
      const part = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, ...bl, vertexShader: partVS, fragmentShader: partFS }));
      face.frustumCulled = part.frustumCulled = false; face.visible = part.visible = false; face.renderOrder = 8.2; part.renderOrder = 8.3; sc.add(face, part); return { u, face, part, id: 0 };
    }); this.n = 0;
  }
  // 毎コマのはじめに全部かくす。続いている反応だけが、そのつど show() で出し直す
  clear() { for (const s of this.s) s.face.visible = s.part.visible = false; }
  take() { return ++this.n; }
  show(id, type, x, y, t, { s = 1, dir = 1, d = 2.9, seed = 0, a = 1 } = {}) {
    const q = this.s[id % SLOTS]; if (q.id > id) return; q.id = id; const u = q.u; u.uP.value.set(x, y, 1.2); u.uM.value.set(type, t, s, dir); u.uD.value.set(d, seed); u.uA.value = a; q.face.visible = q.part.visible = true;
  }
  warm(r, sc, cam) { for (const s of this.s) s.face.visible = s.part.visible = true; r.compile(sc, cam); this.clear(); }
}
