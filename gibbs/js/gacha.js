// ガチャの舞台：湾曲した周期表の壁と、炎で熱する合成炉
// 演出は結果を変えない（引いた時点で決まった分子を見せるだけ）
const SY = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
const GASES = new Set('H He N O F Ne Cl Ar Kr Xe Rn'.split(' ')), LIQ = new Set(['Br', 'Hg']);
function cell(z) { // 原子番号 → 列(1-18), 行(1-9)
  if (z === 1) return [1, 1]; if (z === 2) return [18, 1]; if (z < 11) return [z < 5 ? z - 2 : z + 8, 2]; if (z < 19) return [z < 13 ? z - 10 : z, 3]; if (z < 37) return [z - 18, 4]; if (z < 55) return [z - 36, 5];
  if (z < 57) return [z - 54, 6]; if (z < 72) return [z - 54, 8.35]; if (z < 87) return [z - 68, 6]; if (z < 89) return [z - 86, 7]; if (z < 104) return [z - 86, 9.35]; return [z - 100, 7];
}
const TAU = Math.PI * 2, RAD = 13.6, CZ = 5.6, PA = .0745, Y0 = 6.35, PY = 1.03;
// 期待度の色：青 → 赤紫 → 金（＋虹）。それぞれ3色を混ぜて使う
const TONE = [['#1f8dff', '#19f0d0', '#6a5cff'], ['#d42bff', '#ff4f7a', '#5a4dff'], ['#ffb21f', '#ff4f6a', '#3fd8ff']];

export function buildGacha(k) {
  const { THREE, U, GLSL_ENV, lin, LA, tech, inst } = k, G = new THREE.Group(); G.visible = false;
  const v3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) }), fl1 = v => ({ value: v });
  const PAL = `uniform vec3 uF,uF2,uF3; uniform float uRb; vec3 pal(float h){ h=fract(h); vec3 m=h<.333?mix(uF,uF2,h*3.):h<.667?mix(uF2,uF3,(h-.333)*3.):mix(uF3,uF,(h-.667)*3.); vec3 r=.55+.55*cos(6.2832*(h+vec3(0.,.33,.67))); return mix(m,r*r*1.25,uRb); }`;
  const g = { uF: { value: new THREE.Vector3(.1, .4, 1) }, uF2: v3(0, 1, 1), uF3: v3(.3, .3, 1), uRb: fl1(0), uConv: fl1(0), uPh2: fl1(0), uPt: fl1(0), uBm: fl1(0), uDk: fl1(0), uThin: fl1(0), uHr: fl1(1), uHv: fl1(0), uAx: fl1(0), uRl: fl1(-1), uH: { value: 0 }, uCore: { value: 0 }, uCrack: { value: 0 }, uRip: { value: new THREE.Vector3(99, 0, 0) }, uGl: { value: 1 }, uAl: { value: 0 } }, un = { ...U, ...g };
  const V3 = THREE.Vector3, ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
  const pos = {}; SY.forEach((s, i) => { const [c, r] = cell(i + 1), a = (c - 9.5) * PA; pos[s] = { i, a, x: Math.sin(a) * RAD, y: Y0 - r * PY, z: CZ - Math.cos(a) * RAD }; });

  // ---- 周期表の壁 ----
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const tx = new THREE.CanvasTexture(cv); tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.anisotropy = 4;
  const draw = () => { const x = cv.getContext('2d'), CW = 2048 / 12, CH = 1024 / 10; x.clearRect(0, 0, 2048, 1024); x.fillStyle = '#fff'; SY.forEach((s, i) => { const cx = (i % 12) * CW, cy = Math.floor(i / 12) * CH; x.textAlign = 'left'; x.font = '700 24px "Alegreya Sans",sans-serif'; x.globalAlpha = .8; x.fillText(i + 1, cx + 38, cy + 27); x.globalAlpha = 1; x.textAlign = 'center'; x.font = '700 64px "Alegreya Sans",sans-serif'; x.fillText(s, cx + CW / 2, cy + 86); }); tx.needsUpdate = true; };
  const n = SY.length, tg = new THREE.BoxGeometry(.93, .95, .24), tm = new THREE.ShaderMaterial({ uniforms: { ...un, tx: { value: tx } },
    vertexShader: `attribute vec3 aB; attribute vec4 aS; attribute float aI; varying vec3 vL,vN,vW,vB,vP; varying vec4 vS; varying float vI; void main(){ vL=position; vB=aB; vS=aS; vI=aI; vec3 p=position; p.z+=aS.y; p.xy*=1.+aS.y*.10; vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vW=w.xyz; vN=mat3(instanceMatrix)*normal; vec4 m=viewMatrix*w; vP=m.xyz; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float uT,uH,uAl,uConv,uDk,uBm; uniform vec3 uRip; ${PAL} uniform sampler2D tx; varying vec3 vL,vN,vW,vB,vP; varying vec4 vS; varying float vI; ${GLSL_ENV}
    void main(){ vec3 N=normalize(vN); vec2 q=vL.xy/vec2(.465,.475); float fr=step(.11,vL.z); vec2 e=vec2(.465,.475)-abs(vL.xy); float ed=min(e.x,e.y); float rim=smoothstep(.035,.012,ed);
      vec3 c=vec3(.010,.014,.022)+vB*.022; float li=vS.x; vec3 L=vec3(0.,-.2,.2)-vW; float d2=dot(L,L); c+=uF*uH*max(dot(N,normalize(L)),0.)*9./(d2+9.)*(.10+.26*rim);
      vec3 V=normalize(cameraPosition-vW); c+=env(reflect(-V,N),vec3(.03,.06,.09))*.05;
      float id=floor(vI+.5); vec2 cell=vec2(id-12.*floor((id+.5)/12.),floor((id+.5)/12.)); vec2 uv=(cell+vec2(.5+q.x*.37,.5-q.y*.48))/vec2(12.,10.); float s=texture2D(tx,vec2(uv.x,1.-uv.y)).a*fr;
      float w=length(vW-vec3(0.,0.,-3.))-uRip.x; float wv=exp(-w*w*.55)*uRip.y; float bl=.55+.45*sin(uT*1.3+vI*1.7);
      c+=vB*rim*(.20+.10*bl)*fr+vB*(1.-fr)*.05; c+=mix(vec3(.45,.55,.68),vB,.35)*s*(.30+.16*bl); vec3 hu=pal(id*.137+vW.x*.03); c+=(vB*.2+hu*.9)*wv*(.35+1.3*rim+1.6*s); float tk=pow(.5+.5*sin(uT*(5.+uConv*9.)+id*2.4),4.); c+=hu*uConv*tk*(.12+1.1*rim+1.5*s); c*=1.-uDk*.86; c+=pal(vW.x*.07-uT*.25+vW.y*.05)*uBm*(.05+.55*rim+.55*s)*max(dot(N,normalize(L)),0.);
      vec3 k=vS.z>.5?vec3(1.,.06,.10):vB; float y=q.y*.5+.5; c+=k*li*(.50+.55*y+.9*rim)*fr+k*li*(1.-fr)*1.7; c=mix(c,vec3(1.8),s*min(li,1.)); c+=vec3(1.,.03,.05)*uAl*(rim*.5+.05);
      c*=mix(1.,.55,smoothstep(7.,11.,abs(vW.x))); gl_FragColor=vec4(c,1.); }` });
  const tl = new THREE.InstancedMesh(tg, tm, n), aB = new Float32Array(n * 3), aI = new Float32Array(n), aS = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), O = new THREE.Object3D(), Cg = lin('#b06bff'), Cl = lin('#3fd0ff'), Cs = lin('#ff9a3c'), Cu = lin('#7f8ba0');
  SY.forEach((s, i) => { const p = pos[s]; O.position.set(p.x, p.y, p.z); O.rotation.set(0, -p.a, 0); O.updateMatrix(); tl.setMatrixAt(i, O.matrix); aB.set(i > 102 ? Cu : GASES.has(s) ? Cg : LIQ.has(s) ? Cl : Cs, i * 3); aI[i] = i; });
  tg.setAttribute('aB', new THREE.InstancedBufferAttribute(aB, 3)); tg.setAttribute('aI', new THREE.InstancedBufferAttribute(aI, 1)); aS.setUsage(THREE.DynamicDrawUsage); tg.setAttribute('aS', aS); tl.frustumCulled = false; G.add(tl);
  // 壁の裏地
  const bk = new THREE.Mesh(new THREE.CylinderGeometry(RAD + .35, RAD + .35, 34, 64, 1, true, Math.PI - 1.15, 2.3), new THREE.ShaderMaterial({ uniforms: un, side: THREE.DoubleSide, vertexShader: `varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uT,uH,uAl,uConv,uDk,uBm; uniform vec3 uRip; ${PAL} varying vec3 p; void main(){ float a=atan(p.x,-p.z); vec2 q=vec2(a*13.9,p.y); vec2 f=abs(fract(q*.5)-.5); float l=smoothstep(.485,.5,max(f.x,f.y)); vec3 c=vec3(.004,.006,.011)+vec3(.02,.05,.08)*l; c+=uF*uH*exp(-length(q-vec2(0.,-10.5))*.30)*.22; float v=step(.86,fract(q.x*.5+.25)); float fl=fract(q.y*.16-uT*.5+floor(q.x*.5)*.37); c+=mix(vec3(.05,.35,.6),uF,clamp(uH,0.,1.))*v*smoothstep(.7,1.,fl)*.35; c+=pal(floor(q.x*.5)*.19)*v*smoothstep(.55,1.,fract(q.y*.16+uT*1.7+floor(q.x*.5)*.37))*uConv*.9; c*=1.-uDk*.86; c+=pal(q.x*.06-uT*.2)*uBm*exp(-abs(q.x)*.20)*.13; c+=vec3(.4,0.,.01)*uAl*.12; gl_FragColor=vec4(c,1.); }` })); bk.position.set(0, 10, CZ); G.add(bk);

  // ---- 床 ----
  const FY = -2.75, fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.ShaderMaterial({ uniforms: un, vertexShader: `varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `uniform float uT,uH,uCore,uAl,uConv,uDk,uBm,uPt,uRl,uThin; uniform vec3 uRip; ${PAL} varying vec3 w; float hx(vec2 p){ vec2 r=vec2(1.,1.732),h=r*.5; vec2 a=mod(p,r)-h,b=mod(p-h,r)-h; vec2 g=dot(a,a)<dot(b,b)?a:b; g=abs(g); return .5-max(dot(g,vec2(.5,.866)),g.x); }
    void main(){ vec2 p=w.xz; float r=length(p),a=atan(p.y,p.x); vec3 c=vec3(.006,.009,.015); float e=hx(p*1.2); float ln=smoothstep(.045,.0,e); c+=vec3(.03,.09,.14)*ln*exp(-r*.22);
      vec3 V=normalize(w-cameraPosition),R=reflect(V,vec3(0.,1.,0.)); vec3 L=vec3(0.,-.1,0.)-w; float t=max(dot(L,R),0.); float d=length(L-R*t); c+=uF*uH*(exp(-d*d*.75)*.55+exp(-r*.75)*.55)*(.55+.45*smoothstep(.0,.1,e)); c+=uF*uH*ln*exp(-r*.40)*.8;
      for(int i=0;i<3;i++){ float q=2.3+float(i)*.62; float sg=step(.25,fract(a*(5.+float(i)*3.)/6.2832*2.+uT*(i==1?-.22:.16)*(1.+uCore*4.))); c+=mix(vec3(.08,.42,.60),uF,clamp(uH*1.2,0.,1.))*smoothstep(.045,.015,abs(r-q))*sg*(.45+uH*.8); }
      float z=r-uRip.x; c+=pal(a/6.2832*2.)*exp(-z*z*2.)*uRip.y*.9; c*=1.-uDk*.7; float im=fract(r*.16+uT*1.4); c+=pal(r*.12+a*.32)*ln*uConv*smoothstep(.55,1.,im)*exp(-r*.12)*1.5; c+=pal(a/6.2832*2.-uT*.3)*uBm*(exp(-r*.55)*.9+ln*exp(-r*.18)*1.3)+uF*uPt*exp(-r*.8)*.25+(uF+.5)*uThin*(.05/(r*r+.03)+exp(-r*1.2)*.25); if(uRl>=0.) for(int i=0;i<6;i++){ float t=uRl-float(i)*.085; if(t<0.) continue; float R=15.*(1.-exp(-t*2.1)); float z2=(r-R)*3.2; c+=pal(float(i)*.17+a*.1)*exp(-z2*z2)*exp(-t*1.5)*1.5; } c+=vec3(1.,.02,.05)*uAl*(ln*.3+.03)*exp(-r*.15); c*=smoothstep(15.,6.,r); gl_FragColor=vec4(c,1.); }` })); fl.rotation.x = -Math.PI / 2; fl.position.y = FY; G.add(fl);

  // ---- 炉 ----
  const box = () => new THREE.BoxGeometry(1, 1, 1), AQ = lin('#2fbfff');
  inst(G, box(), tech, 8, (o, i) => { const a = i / 8 * Math.PI * 2 + .39; o.position.set(Math.cos(a) * 1.72, -2.42, Math.sin(a) * 1.72); o.rotation.set(0, -a, 0); o.scale.set(.62, .62, .34); return AQ.map(v => v * .7); });
  inst(G, box(), tech, 4, (o, i) => { const a = i / 4 * Math.PI * 2 + .785; o.position.set(Math.cos(a) * 1.50, -1.72, Math.sin(a) * 1.50); o.rotation.set(0, -a, .42); o.scale.set(.15, 1.25, .2); return AQ; });
  inst(G, new THREE.CylinderGeometry(.5, .5, 1, 28), tech, 3, (o, i) => { o.position.set(0, [-2.6, -2.33, 1.72][i], 0); const s = [3.1, 1.5, .78][i]; o.scale.set(s, [.3, .5, .3][i], s); return AQ.map(v => v * .5); });
  const gun = new THREE.Mesh(LA([[.52, -2.2], [.34, -2.05], [.24, -1.75], [.36, -1.5], [.28, -1.5], [.14, -1.8]], 28), new THREE.ShaderMaterial({ uniforms: un, side: THREE.DoubleSide, vertexShader: `varying vec3 vN,vP,w; void main(){ w=position; vec4 m=modelViewMatrix*vec4(position,1.); vP=m.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*m; }`, fragmentShader: `uniform float uH; uniform vec3 uF; varying vec3 vN,vP,w; ${GLSL_ENV} void main(){ vec3 N=normalize(vN),V=normalize(-vP); if(dot(N,V)<0.)N=-N; vec3 c=env(reflect(-V,N),vec3(.04,.07,.10))*.34+vec3(.015)+uF*uH*smoothstep(-1.95,-1.5,w.y)*.9; gl_FragColor=vec4(c,1.); }` })); G.add(gun);
  // 回転する3つの環
  const rm = new THREE.ShaderMaterial({ uniforms: un, vertexShader: `attribute float aR; varying vec3 vN,vP; varying vec2 q; void main(){ q=uv; vec4 m=modelViewMatrix*vec4(position,1.); vP=m.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float uT,uH,uCore,uAl,uConv,uBm; ${PAL} varying vec3 vN,vP; varying vec2 q; ${GLSL_ENV} void main(){ vec3 N=normalize(vN),V=normalize(-vP); vec3 c=vec3(.016,.019,.027)+env(reflect(-V,N),vec3(.04,.08,.12))*.30; float s=fract(q.x*24.); float y=abs(fract(q.y+.25)-.5)*2.; float b=step(.18,s)*step(s,.82)*smoothstep(.34,.26,abs(y-.5)); float run=.35+.65*pow(.5+.5*cos(q.x*6.2832*3.-uT*(3.+uCore*16.)),3.); vec3 k=pal(q.x*2.+uT*.18); k=mix(k,vec3(1.,.04,.08),uAl); c+=k*b*run*(1.0+1.5*uH+uAl+uConv*2.+uBm*2.); c*=.55+.45*smoothstep(.0,.06,min(s,1.-s)); gl_FragColor=vec4(c,1.); }` });
  const rings = [[1.62, .034], [1.86, .042], [2.12, .034]].map(([r, t]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 120), rm); G.add(m); return m; });
  // ガラス球（ひびが入る）
  const gl = new THREE.Mesh(new THREE.SphereGeometry(1.32, 56, 36), new THREE.ShaderMaterial({ uniforms: un, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `varying vec3 vP,vN,w; void main(){ w=position; vec4 m=modelViewMatrix*vec4(position,1.); vP=m.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float uT,uH,uCore,uCrack,uGl; uniform vec3 uF; varying vec3 vP,vN,w; ${GLSL_ENV}
    vec3 h3(vec3 p){ return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453); }
    void main(){ vec3 N=normalize(vN),V=normalize(-vP); float bk=dot(N,V)<0.?1.:0.; if(bk>.5)N=-N; float f=pow(1.-dot(N,V),2.6); vec3 k=mix(vec3(.35,.75,1.),uF,clamp(uH,0.,1.)); vec3 c=env(reflect(-V,N),vec3(.06,.12,.18))*(.06+.55*f)+k*f*(.45+uH*.55); c+=k*uH*exp(-pow((w.y+1.25)*1.7,2.))*.30; float a=.05+.34*f;
      if(uCrack>.01&&bk<.5){ vec3 p=normalize(w)*2.6,i=floor(p),q=fract(p); float d1=8.,d2=8.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 o=vec3(float(x),float(y),float(z)),r=o+h3(i+o)-q; float d=dot(r,r); if(d<d1){d2=d1;d1=d;} else if(d<d2)d2=d; } float e=sqrt(d2)-sqrt(d1); float g=smoothstep(uCrack*1.35,uCrack*1.35-.30,length(w-vec3(.25,-.2,1.28))*.5); float l=smoothstep(.055,.0,e)*g; c+=(k*1.5+.25)*l; a=max(a,l*.8); }
      gl_FragColor=vec4(c,a)*uGl; }` })); gl.renderOrder = 7; G.add(gl);
  // 炎とプラズマ（1枚の板。球のまわりをなめる）
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: un, ...ADD, vertexShader: `varying vec2 p; void main(){ p=position.xy*vec2(7.2,7.2)+vec2(0.,1.0); vec4 m=modelViewMatrix*vec4(0.,1.0,0.,1.); m.xy+=position.xy*7.2; m.z-=.05; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float uT,uH,uCore,uGl; ${PAL} varying vec2 p; float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);} float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);} float fb(vec2 q){return ns(q)*.55+ns(q*2.1+7.)*.28+ns(q*4.3+3.)*.17;}
    void main(){ float r=length(p); vec3 c=vec3(0.); float H=uH;
      if(H>.01){ float y=p.y+1.55; float ax=abs(p.x); float sd=max(r-1.30,0.); float n=fb(vec2(p.x*1.9+.22*sin(y*2.3-uT*4.),y*.95-uT*3.1)); float n2=fb(vec2(p.x*4.2+5.,y*1.9-uT*5.4)); float nn=n*.78+n2*.34;
        float hg=1.9+H*3.0; float v=nn*1.9-.34-sd*(1.25-.50*min(H,1.3))-1.15*pow(max(y,0.)/hg,1.6)-ax*.95*smoothstep(1.2,.0,y); float jet=.75-ax*(5.2-3.6*smoothstep(0.,.9,y)); v=max(v,jet*smoothstep(.95,.35,y)); v*=smoothstep(-.03,.06,y);
        float I=smoothstep(0.,.20,v),hot=smoothstep(.22,.72,v); float ins=mix(1.,.16,smoothstep(1.33,1.24,r)*step(.25,y)); vec3 fc=mix(uF,pal(n*1.3+y*.16-uT*.22+ax*.2),.62); c+=(fc*I*(.60+.45*n2)+mix(fc,vec3(1.),.40)*hot*.80)*ins*(.55+.45*min(H,1.4)); c+=uF*exp(-r*1.15)*.13*H; }
      if(uCore>.01&&r<1.3){ float a=atan(p.y,p.x); float sw=fb(vec2(a*1.3+r*3.2-uT*(2.+uCore*5.),r*3.-uT*1.4)); float sh=smoothstep(1.25,.5,r); c+=mix(uF,pal(sw*1.6+r*.4-uT*.3),.7)*pow(sw,2.2)*sh*uCore*1.1+mix(uF,vec3(1.),.5)*exp(-r*r*(13.-5.*min(uCore,1.3)))*uCore*.5; }
      gl_FragColor=vec4(c,1.); }` })); fm.renderOrder = 5; fm.frustumCulled = false; G.add(fm);
  // 配管
  const pm = new THREE.ShaderMaterial({ uniforms: un, vertexShader: `varying vec3 vN,vP; varying vec2 q; void main(){ q=uv; vec4 m=modelViewMatrix*vec4(position,1.); vP=m.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*m; }`, fragmentShader: `uniform float uT,uH,uCore,uAl,uConv; ${PAL} varying vec3 vN,vP; varying vec2 q; ${GLSL_ENV} void main(){ vec3 N=normalize(vN),V=normalize(-vP); vec3 c=vec3(.011,.014,.02)+env(reflect(-V,N),vec3(.04,.08,.12))*.24; float s=q.x*26.; float jt=smoothstep(.10,.04,abs(fract(s*.25)-.5)); c+=vec3(.03,.04,.055)*jt; float w=step(.30,fract(s))*step(fract(s),.74); float fl=pow(.5+.5*cos(q.x*40.-uT*(2.5+uCore*12.)),6.); vec3 k=pal(q.x*1.5-uT*.3); c+=mix(k,vec3(1.,.03,.06),uAl)*w*smoothstep(.16,.08,abs(q.y-.25))*(.12+1.6*fl)*(1.+uConv*1.5)*(1.-jt); gl_FragColor=vec4(c,1.); }` });
  for (const s of [-1, 1]) for (const [a, b, r] of [[[6.6, -2.55, -6.2], [3.6, -2.5, -2.6], .15], [[2.6, 8.5, -3.4], [1.25, 5.4, -1.5], .13], [[1.0, 8.5, -2.6], [.55, 5.2, -1.0], .08]]) { const hi = b[1] > 0, c = new THREE.CatmullRomCurve3([new V3(a[0] * s, a[1], a[2]), new V3(b[0] * s, b[1], b[2]), new V3((hi ? .36 : 1.9) * s, hi ? 2.9 : -2.45, hi ? -.25 : -.7), new V3(.24 * s, hi ? 1.9 : -2.3, -.1)]); G.add(new THREE.Mesh(new THREE.TubeGeometry(c, 60, r, 10), pm)); }
  // 天井から落ちる光
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(.9, 2.9, 9, 40, 1, true), new THREE.ShaderMaterial({ uniforms: un, ...ADD, side: THREE.DoubleSide, vertexShader: `varying vec3 vN,vP; varying vec2 q; void main(){ q=uv; vec4 m=modelViewMatrix*vec4(position,1.); vP=m.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*m; }`, fragmentShader: `uniform float uT,uH; uniform vec3 uF; varying vec3 vN,vP; varying vec2 q; void main(){ float f=abs(dot(normalize(vN),normalize(-vP))); float s=.7+.3*sin(q.x*50.+uT*.4)*sin(q.x*23.-uT*.3); gl_FragColor=vec4(mix(vec3(.16,.34,.5),uF,clamp(uH,0.,1.))*pow(f,2.)*q.y*s*.085,1.); }` })); cone.position.y = 1.75; cone.renderOrder = 4; G.add(cone);

  // ---- 光の収束：壁と空間の光が、らせんを描いて一点へ ----
  const rr = (a = 1, b) => b == null ? Math.random() * a : a + Math.random() * (b - a), line = (N, mat, f) => { const q = new THREE.PlaneGeometry(1, 1, 18, 1), b = new THREE.InstancedBufferGeometry(); b.index = q.index; b.setAttribute('position', q.attributes.position); const A = new Float32Array(N * 4), B = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const [p, o] = f(i); A.set(p, i * 4); B.set(o, i * 4); } b.setAttribute('iS', new THREE.InstancedBufferAttribute(A, 4)); b.setAttribute('iR', new THREE.InstancedBufferAttribute(B, 4)); b.instanceCount = N; const m = new THREE.Mesh(b, mat); m.frustumCulled = false; G.add(m); return m; };
  const trail = (path, body, amt) => new THREE.ShaderMaterial({ uniforms: un, ...ADD, side: THREE.DoubleSide,
    vertexShader: `uniform float uT,uConv,uPh2,uBm,uPt,uHr,uHv,uAx; attribute vec4 iS,iR; varying float vA,vH,vY,vHot; ${path}
    void main(){ float s=.5-position.x; float u,A,W; ${body} vec4 a=viewMatrix*vec4(P(u),1.),b=viewMatrix*vec4(P(min(u+.012,1.02)),1.); vec2 d=b.xy/max(-b.z,.1)-a.xy/max(-a.z,.1); float L=length(d); d=L>1e-6?d/L:vec2(1.,0.); a.xy+=vec2(-d.y,d.x)*position.y*W; A*=smoothstep(-.9,-3.,a.z); vA=A; vH=iR.x; vY=position.y*2.; gl_Position=projectionMatrix*a; }`,
    fragmentShader: `uniform float uT; ${PAL} varying float vA,vH,vY,vHot; void main(){ float e=exp(-vY*vY*5.); float k=exp(-vY*vY*40.); vec3 c=pal(vH+uT*.05); gl_FragColor=vec4((c*e*1.25+mix(c,vec3(1.),.42)*k*(.55+vHot))*vA*${amt},1.); }` });
  const ks = Object.keys(pos), conv = line(620, trail(`vec3 P(float u){ float e=pow(u,2.3); vec3 b=iS.xyz*(1.-e); b.y=iS.y*(1.-e*(1.-uAx)); float an=(1.1+1.9*iR.w)*u*u*(iS.w<.5?1.:1.); float c=cos(an),s=sin(an); b.xz=mat2(c,-s,s,c)*b.xz; return b; }`,
    `float q=fract(iR.y+uPh2*(.55+.5*iR.w)); float len=.13+.20*uConv; u=clamp(q*(1.+len)-s*len,0.,1.); A=smoothstep(0.,.10,u)*pow(1.-s,1.5)*smoothstep(iS.w,iS.w+.12,uConv*1.12); W=iR.z*(.45+.8*uConv)*(.30+.9*(1.-u)); vHot=u*u*1.3;`, '(.9+uConv0)'.replace('uConv0', '.35')), i => {
    let p; if (i % 9 < 5) { const t = pos[ks[rr(ks.length) | 0]]; p = [t.x + rr(-.4, .4), t.y + rr(-.4, .4), t.z + .3]; } else { const a = rr(TAU), r = rr(5, 11.5); p = [Math.cos(a) * r, rr(-2.6, 7.5), Math.sin(a) * r * .8 + 1]; } return [[...p, rr()], [rr(), rr(), rr(.035, .11), rr()]]; }); conv.renderOrder = 6;
  // ビームに巻きつく光の帯
  const hel = line(260, trail(`vec3 P(float u){ float y=-2.7+u*17.; float an=iS.x+u*(7.+5.*iR.w)*(iS.z<.5?1.:-1.); float r=iS.y*uHr*(1.+.9*exp(-(y+2.7)*1.1)); return vec3(cos(an)*r,y,sin(an)*r); }`,
    `float q=fract(iR.y+uT*(.55+.9*iR.w)); float len=.16; u=clamp(q*(1.+len)-s*len,0.,1.); A=smoothstep(0.,.05,u)*smoothstep(1.,.6,u)*pow(1.-s,1.3)*smoothstep(iS.w*.9,iS.w*.9+.12,uHv)*1.2; W=iR.z*1.5; vHot=.5;`, '.8'), i => [[rr(TAU), rr(.55, 2.7), rr(), rr()], [rr(), rr(), rr(.05, .15), rr()]]); hel.renderOrder = 9;
  const NS = `float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);} float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`;
  // 光の柱
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: un, ...ADD, vertexShader: `varying vec2 p; void main(){ float y=-2.72+uv.y*26.; p=vec2(position.x*9.,y); vec4 m=viewMatrix*vec4(0.,y,0.,1.); m.x+=position.x*9.; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float uT,uBm,uThin; ${PAL} varying vec2 p; ${NS} void main(){ if(uBm<.005) discard; float y=p.y+2.72,w=uBm*(1.+(1.-uThin)*(1.5*exp(-y*1.5)+.35*exp(-p.y*p.y*1.6))); float x=p.x/w,ax=abs(x); float n=ns(vec2(p.x*7.,y*.55-uT*15.))*.6+ns(vec2(p.x*17.+3.,y*1.3-uT*24.))*.4;
      vec3 c=vec3(0.); float core=exp(-ax*ax*9.); vec3 hu=pal(x*.42+y*.035-uT*.55); vec3 hv=pal(x*.42+y*.035-uT*.55+.33);
      c+=vec3(1.)*exp(-ax*ax*34.)*(1.1+.5*n)+hu*exp(-ax*ax*3.)*(.30+.85*n); c+=hu*exp(-ax*1.5)*(.06+1.1*n*n*n); float eg=exp(-pow((ax-1.05-.30*n)*7.,2.)); c+=hv*eg*(.25+1.0*n); float eg2=exp(-pow((ax-.55-.12*n)*13.,2.)); c+=pal(x*.3-uT*.9)*eg2*(.3+.9*n); c+=pal(x*.16+.2)*exp(-ax*.7)*.045;
      c*=mix(min(uBm*1.6,1.),0.,uThin); c*=mix(1.,.35,smoothstep(9.,22.,y)); if(uThin>.01){ float q=abs(p.x)/max(w,.012); float fl=.85+.15*sin(y*40.-uT*70.); c+=uThin*fl*(vec3(1.7)*exp(-q*q*1.4)+pal(y*.09-uT*.8)*exp(-abs(p.x)*9.)*.42+uF*exp(-abs(p.x)*1.5)*.05); } gl_FragColor=vec4(c,1.); }` })); beam.frustumCulled = false; beam.renderOrder = 10; G.add(beam);
  // 集まった光の点。吸いこまれる輪と、回る光条
  const orb = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: un, ...ADD, depthTest: false, vertexShader: `varying vec2 p; void main(){ p=position.xy*14.; vec4 m=viewMatrix*vec4(0.,0.,0.,1.); m.xy+=p; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float uT,uPt,uPh2,uConv; ${PAL} varying vec2 p; void main(){ if(uPt<.005) discard; float r=length(p),a=atan(p.y,p.x); vec3 c=vec3(0.); float k=uPt;
      c+=vec3(1.)*min(.030*k/(r*r+.006),3.2)+uF*.10*k/(r+.12)*exp(-r*.5); float sp=pow(.5+.5*sin(a*6.+uT*1.7)*sin(a*11.-uT*2.6+1.),5.)+.7*pow(.5+.5*sin(a*17.-uT*3.3)*sin(a*9.+uT*2.1),8.); c+=pal(a/6.2832*2.+uT*.15)*sp*exp(-r*(1.9-.7*min(k,1.5)))*k*1.5;
      for(int i=0;i<4;i++){ float q=fract(uPh2*.9+float(i)*.25); float R=pow(1.-q,1.7)*5.6; float z=(r-R)*(5.+26.*q); c+=pal(float(i)*.27+a*.16+uT*.2)*exp(-z*z)*q*q*1.5*uConv; }
      float ab=.035; for(int i=0;i<3;i++){ float yy=p.y+(float(i)-1.)*ab; vec3 m=i==0?vec3(1.,.15,.1):i==1?vec3(.1,1.,.25):vec3(.1,.25,1.); c+=mix(m,uF,.35)*exp(-abs(yy)*24.)*exp(-abs(p.x)*(.95-.35*min(k,1.6)))*k*.75; }
      gl_FragColor=vec4(c,1.); }` })); orb.frustumCulled = false; orb.renderOrder = 11; G.add(orb);

  // 解放：中心から同心円が次々に広がる
  const wave = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: un, ...ADD, depthTest: false, vertexShader: `varying vec2 p; void main(){ p=position.xy*34.; vec4 m=viewMatrix*vec4(0.,0.,-.6,1.); m.xy+=p; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float uT,uRl; ${PAL} varying vec2 p; void main(){ if(uRl<0.||uRl>2.2) discard; float r=length(p),a=atan(p.y,p.x); vec3 c=vec3(0.);
      for(int i=0;i<13;i++){ float fi=float(i),t=uRl-fi*.070; if(t<0.) continue; float R=10.5*(1.-exp(-t*(1.75-fi*.035))); float d=r-R; float w=.030+.075*t; float ln=exp(-d*d/(w*w)); float ds=1.; if(i==2||i==5||i==8||i==11) ds=step(.34,fract(a/6.2832*(18.+fi*6.)+uRl*(i==5?-.5:.5)+fi*.3)); vec3 h=pal(fi*.137+a*.08+uT*.1); float fd=exp(-t*1.55);
        c+=(h*1.5+vec3(.5)*exp(-d*d/(w*w*.18)))*ln*ds*fd*(i==0?1.7:1.); c+=h*step(d,0.)*exp(d*2.4)*fd*.10; }
      float k=exp(-uRl*3.2); c+=pal(r*.11-uRl*1.3)*pow(.5+.5*cos(r*9.-uRl*30.),8.)*k*.35*smoothstep(10.5*(1.-exp(-uRl*1.75)),0.,r); c+=mix(uF,vec3(1.),.6)*exp(-r*r*1.6)*exp(-uRl*9.)*1.3; gl_FragColor=vec4(c,1.); }` })); wave.frustumCulled = false; wave.renderOrder = 12; G.add(wave);

  const S = aS.array; return { group: G, u: g, pos, rings, ball: gl, ready: false,
    prep() { if (!this.ready) { this.ready = true; draw(); } },
    tile(s, lit, lift, bad = 0) { const p = pos[s]; if (!p) return; const i = p.i * 4; S[i] = lit; S[i + 1] = lift; S[i + 2] = bad; aS.needsUpdate = true; },
    clear() { S.fill(0); aS.needsUpdate = true; },
  };
}


// ---------- 進行 ----------
const RI = { N: 0, R: 0, SR: 1, UR: 2 }, mixv = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, cl = x => Math.max(0, Math.min(1, x));
export function makeGacha({ G, V, sfx, UNITS, lin, elCol, ui, f }) {
  const A = G.ga, U = A.u, TC = TONE.map(a => a.map(lin)), RB = [.42, .40, 1], R = (a = 1, b) => b == null ? Math.random() * a : a + Math.random() * (b - a), W = [1, 1, 1];
  const RAIN = ['#ff4a5a', '#ff9a2a', '#ffe04a', '#4aff8a', '#3fd8ff', '#5a7aff', '#d05aff'].map(lin), pals = l => l === 2 ? RAIN : [...TC[l], W];
  const g = { on: false, mode: 'idle', t: 0, cam: { p: [0, .9, 11], q: [0, .5, 0], f: 30, r: 0 }, heat: 0, hT: 0, core: 0, cT: 0, tone: TC[0].map(c => c.slice()), toT: TC[0], rb: .3, rbT: .3, rip: 99, ripA: 0, al: 0, spin: 0, at: [], conv: 0, pt: 0, dk: 0, bm: 0 };
  const ease = (o, k, v, dt, s) => { o[k] += (v - o[k]) * (1 - Math.exp(-dt * s)); }, ripple = a => { g.rip = 0; g.ripA = a; };
  const tone = (l, now) => { g.toT = TC[l]; g.rbT = RB[l]; if (now) { g.tone = TC[l].map(c => c.slice()); g.rb = RB[l]; } };
  g.hush = () => { A.clear(); g.at = []; g.lit = []; g.pop = 0; g.fz = 0; g.aT = 0; g.conv = g.pt = g.dk = g.bm = 0; U.uThin.value = U.uHv.value = U.uAx.value = 0; U.uRl.value = -1; A.ball.visible = true; U.uGl.value = 1; U.uCrack.value = 0; tone(0); g.T = null; };
  g.enter = () => { A.prep(); g.on = true; g.mode = 'idle'; g.t = 0; g.heat = .42; g.core = .25; g.al = 0; g.hush(); tone(0, 1); G.free = g.cam; Object.assign(g.cam, { p: [-1.2, .9, 11.4], q: [0, .55, 0], f: 30, r: 0 }); ripple(.5); };
  g.leave = () => { g.on = false; G.free = null; };

  // 元素を数える。金属の塊は数を出さない
  // 式から数えられないもの（略号・水和物・同位体など）
  const CNT = { dna: { C: 1, H: 1, O: 1, N: 1, P: 1 }, cat: { C: 1, H: 1, O: 1, N: 1, S: 1, Fe: 1 }, atp: { C: 10, H: 16, N: 5, O: 13, P: 3 }, fat: { C: 1, H: 1, O: 6 }, d2o: { H: 2, O: 1 }, cuso4: { Cu: 1, S: 1, O: 9, H: 10 }, pb: { Fe: 7, C: 18, N: 18 }, ag2cro4: { Ag: 2, Cr: 1, O: 4 } };
  const count = id => { if (CNT[id]) return CNT[id]; if (f[id].f.includes('+ ')) return cntM(id); const s = f[id].f.replace(/<[^>]*>/g, ''), st = [{}]; for (const m of s.matchAll(/([A-Z][a-z]?)(\d*)|(\()|\)(\d*)/g)) { const t = st[st.length - 1]; if (m[1]) t[m[1]] = (t[m[1]] || 0) + (+m[2] || 1); else if (m[3]) st.push({}); else { const q = st.pop(), o = st[st.length - 1]; for (const e in q) o[e] = (o[e] || 0) + q[e] * (+m[4] || 1); } } return st[0]; }; function cntM(id) { const c = {}; G.mols[id].el.forEach(e => c[e] = (c[e] || 0) + 1); return c; }
  // 逆転：はじめは一部の元素だけを入れ、止まったあとに残りを足す
  const split = (id, els) => { if (id === 'pt') return [['H', 'O'], ['Pt']]; if (id === 'au') return [['H', 'O'], ['Au']]; const k = els.filter(e => 'HCO'.includes(e)); return k.length && k.length < els.length ? [k, els.filter(e => !k.includes(e))] : [els, els]; };
  g.play = q => {
    const u = UNITS[q.id], lv = RI[u.gr || u.rar], cnt = count(q.id), cm = cntM(q.id), els = Object.keys(cnt).sort((a, b) => 'CHNOPS'.indexOf(b) - 'CHNOPS'.indexOf(a)), x = Math.random(); let shown = lv, rev = false;
    if (lv === 1 && x < .34) { rev = true; shown = 0; } if (lv === 2 && x < .55) { rev = true; shown = x < .3 ? 0 : 1; } if (q.rev != null) { rev = q.rev >= 0 && q.rev < lv; shown = rev ? q.rev : lv; }
    const [first, rest] = rev ? split(q.id, els) : [els, []], t0 = .4, step = Math.min(.46, 1.7 / first.length), tb = Math.max(2.1, t0 + first.length * step + .4), ti = tb + 1.6, T = { t0, step, tb, ti, e1: ti + 1, e2: ti + 1.9 };
    if (rev) { T.c0 = ti + 1.3; T.fail = T.c0 + 1.6; T.re = T.fail + 1.4; T.c1 = T.re + .25; T.hold = T.c1 + 2.3; } else { T.c1 = ti + 2.4; T.hold = T.c1 + 2.4; } T.beam = T.hold + .32; T.thin = T.beam + 1.05; T.rel = T.beam + 2.05; T.card = T.rel + 1.6;
    g.hush(); Object.assign(g, { mode: 'run', q, u, lv, shown, rev, T, t: 0, ev: [], hT: 0, cT: 0, al: 0, cardOn: false, heat: 0, core: 0, foc: null }); tone(0, 1);
    const add = (t, fn) => g.ev.push([t, fn]), m = G.mols[q.id], metal = els.length === 1 && q.id !== 'c60';
    const emit = (list, ta, st, quick) => list.forEach((e, i) => add(ta + i * st, sk => { const p = A.pos[e]; g.foc = p; if (!sk) { sfx.play('gtile'); V.glow(p.x, p.y, 2, elCol(e), .5, 1); G.shake(.08); } const num = cnt[e] || 1, show = q.id === 'dna' ? 6 : Math.min(metal ? 8 : 26, Math.max(cm[e] || num, metal ? 8 : 1)); for (let j = 0; j < show; j++) g.at.push({ e, c: elCol(e), p, t: g.t, d: R(.12) + j * Math.min(.05, .5 / show), a: R(TAU), b: R(TAU), r: R(.35, .95), s: metal ? .15 : e === 'H' ? .11 : .155, in: (quick ? ta + .42 : tb) + (quick ? i * .1 : 0) + R(quick ? .25 : .75), fl: quick ? .5 : .9, k: 0 }); g.lit.push({ e, t: g.t, q: quick }); ui.chip(e, metal || num < 2 ? '' : num, sk); }));
    emit(first, t0, step); add(.02, () => ripple(.8)); add(tb, sk => sk || sfx.play('gsuck')); add(tb + .6, () => { g.cT = .5; });
    const fire = (l, sk) => { tone(l); g.hT = [.66, .95, 1.25][l]; g.cT = [.5, .7, .95][l]; if (sk) return; const P = pals(l); sfx.play('gfire' + l); ripple(.7 + l * .5); g.surge = 1; G.shake(.14 + l * .16); V.burst(26 + l * 20, 0, -1, { T: 2, cs: P, ang: 1.57, sp: 1.3, v0: 2, v1: 9, g: -5, l: 1, s0: .03, st: .06 }); V.burst(10 + l * 12, 0, 0, { T: 6, cs: P, v0: 1, v1: 4, d: 1, l: 1.1, s0: .5, s1: .04 }); if (l) { tone(l, 1); G.flash(TC[l][0].map(v => v * .8 + .2), .22 + l * .16); G.shock(0, 0, .6 + l * .3, 1); P.slice(0, 3 + l).forEach((c, i) => V.ring(0, 0, 3.2 + i * .9, c, .55 + i * .12)); } };
    add(ti, sk => fire(0, sk)); if (shown > 0) add(T.e1, sk => fire(1, sk)); if (shown > 1) add(T.e2, sk => fire(2, sk)); if (!rev && shown < 2) add(T.e2, sk => { if (!sk) { g.surge = .8; sfx.play('gfire0'); } });
    if (rev) {
      add(T.c0, sk => { g.cT = .15; if (!sk) sfx.play('gconv'); }); add(T.fail, sk => { g.hT = .02; g.cT = 0; g.fz = 1; if (sk) return; sfx.play('gfail'); G.shake(.5); V.burst(46, 0, 0, { T: 2, cs: pals(shown), v0: 3, v1: 11, d: 2.2, l: .9, s0: .03, st: .05 }); V.burst(16, 0, 0, { T: 4, c: [.10, .11, .14], v0: .3, v1: 1.4, up: 1.1, l: 1.6, s0: .5, s1: 1.6, a: .7, add: .2 }); });
      add(T.fail + .5, sk => { g.aT = 1; if (!sk) sfx.play('galarm'); }); emit(rest, T.re - .5, Math.min(.16, .4 / rest.length), true);
      add(T.re + .1, sk => { g.aT = 0; g.fz = 0; fire(lv, sk); if (!sk) { G.flash(TC[lv][0].map(v => v * .7 + .3), .75); G.shake(.8); const P = pals(lv); for (let i = 0; i < 9; i++) V.arc([[R(-3.6, 3.6), R(-2, 3), R(-1, 1)], [0, 0, .4]], P[i % P.length], .5, .12); } });
    }
    add(T.c1, sk => { g.hT = .45; g.cT = .12; if (!sk) sfx.play('gconv'); }); add(T.hold, () => { g.hT = .03; g.cT = 0; });
    add(T.beam, sk => { tone(lv, 1); const P = pals(lv), c = TC[lv][0]; g.pop = 1; g.hT = 0; g.heat = .25; g.core = 0; g.cT = 0; U.uGl.value = 0; U.uCrack.value = 0; g.at = []; g.lit = []; A.clear(); A.ball.visible = false; const n = m.n; g.aa = new Float32Array(n); g.or = [...Array(n).keys()].sort((a, b) => Math.hypot(...[0, 1, 2].map(k => m.p[a * 3 + k])) - Math.hypot(...[0, 1, 2].map(k => m.p[b * 3 + k]))); g.snap = 0; if (sk) return; ripple(2 + lv * .6); sfx.play('gbeam' + lv); ui.boom(); G.flash([1, .99, .97], .62); G.shock(0, 0, 1.4, 1); G.shake([.7, .85, 1][lv]);
      V.burst(56, 0, 0, { T: 10, cs: [[.75, .92, 1], ...P], v0: 2, v1: 9, g: -4, l: 1.5, s0: .16, s1: .07, add: .45, vr: 8, jx: 1, jy: 1 }); V.burst(70 + lv * 40, 0, 0, { T: 2, cs: P, v0: 4, v1: 15, d: 1.8, l: 1.1, s0: .035, st: .06 }); P.forEach((q, i) => V.ring(0, 0, 3 + i * 1.1, q, .55 + i * .1, 1, .6)); V.add({ T: 20, x: 0, y: 0, z: .5, s0: 1.5, s1: 5, c, l: .32, a: .45, ex: R(), ease: 1 });
      const nb = [0, 5, 9][lv]; for (let i = 0; i < nb; i++) { const a = i / nb * TAU + .3; V.at(.10 + i * .05, () => { V.add({ T: 18, x: Math.cos(a) * 5, y: 3.6, z: -2.6 + Math.sin(a) * 3, s0: 6.4, s1: 6, c: P[i % P.length], l: .9, a: .30, r: .001 }); V.burst(5, Math.cos(a) * 5, -2.4, { T: 2, c: P[i % P.length], ang: 1.57, sp: .6, v0: 2, v1: 8, g: -6, l: .7, s0: .03, st: .05 }); }); }
    });
    add(T.thin, sk => sk || sfx.play('gthin'));
    add(T.rel, () => { const P = pals(lv); ripple(1.2 + lv * .25); sfx.play('gopen' + lv); ui.boom(); G.flash([1, .99, .97], .38); G.shock(0, 0, 1.5, 1); V.at(.14, () => G.shock(0, 0, 1.1, 1)); V.at(.30, () => G.shock(0, 0, .8, 1)); G.shake([.75, .9, 1][lv]); g.hT = [.18, .26, .36][lv]; const N = 54 + lv * 30; for (let i = 0; i < N; i++) { const a = i / N * TAU, v = R(7, 15); V.add({ T: 2, x: Math.cos(a) * .2, y: Math.sin(a) * .2, z: R(-.6, .6), vx: Math.cos(a) * v, vy: Math.sin(a) * v, d: 1.9, s0: .05, st: .07, c: P[i % P.length], l: R(.7, 1.2) }); } for (let i = 0; i < 22 + lv * 16; i++) { const a = R(TAU), v = R(2.5, 7); V.add({ T: 6, x: 0, y: 0, z: R(-.5, 1), vx: Math.cos(a) * v, vy: Math.sin(a) * v, d: 1.1, s0: .55, s1: .04, c: P[i % P.length], l: R(1.2, 2.2) }); } });
    add(T.card, () => { g.cardOn = true; sfx.play(lv ? 'rare' : 'organic'); ui.card(); }); g.ev.sort((a, b) => a[0] - b[0]); g.ei = 0;
  };
  const run = (t, sk) => { while (g.ei < g.ev.length && g.ev[g.ei][0] <= t) g.ev[g.ei++][1](sk); };
  // とばす：ビームの直前まで進める
  g.skip = () => { if (g.mode !== 'run') return false; const b = g.T.rel; if (g.t < b - .22) { g.t = b - .22; run(g.t, true); g.at = []; tone(g.lv, 1); g.heat = 0; g.aT = 0; g.fz = 0; g.pt = 0; g.dk = .95; g.conv = 0; Object.assign(g.cam, { p: [0, .1, 9.4], q: [0, .1, 0], f: 34, r: 0 }); return true; } if (g.t < g.T.card) { g.t = g.T.card; run(g.t, true); return true; } return false; };
  g.shown4 = () => g.mode === 'run' && g.cardOn && g.t > g.T.card + .35;

  g.tick = dt => {
    const t = g.t += dt, now = G.t, c = g.cam; let p, q, f = 30, r = 0, k = 3;
    if (g.mode === 'run') run(t, false);
    const T = g.mode === 'run' ? g.T : null, lv = g.lv || 0;
    // 収束の進み具合 0→1。逆転では一度しぼんでやり直す
    let cv = 0; if (T && !g.pop) { if (g.rev && t < T.fail) cv = cl((t - T.c0) / 2.7); else if (t >= T.c1) cv = cl((t - T.c1) / (T.hold - T.c1)); } const held = T && !g.pop && t >= T.hold, e = T ? t - T.beam : -1;
    if (T) { const gt = g.pop ? ss(0, .72, t - T.thin) : 0, rl = T && g.pop ? t - T.rel : -1; g.gt = gt; g.rl = rl; ease(g, 'conv', g.pop ? (gt > 0 && gt < .97 && rl < 0 ? .75 : 0) : held || g.fz ? 0 : ss(0, .7, cv), dt, held ? 12 : g.fz ? 9 : 7); ease(g, 'pt', g.pop ? (rl < 0 ? .75 * (1 - gt) + .25 * gt : rl < .08 ? .7 : 0) : g.fz ? 0 : held ? .62 + .25 * Math.sin(now * 60) : cv * cv * 1.25, dt, g.pop ? 5 : 12); ease(g, 'dk', g.pop ? (rl < 0 ? gt * .97 : 0) : held ? 1 : g.fz ? .55 : ss(.15, .95, cv), dt, g.pop ? 14 : 6); const wd = [.66, .88, 1.18][lv]; g.bm = e < 0 ? 0 : wd * Math.min(1, e / .10) * (1 + .5 * Math.exp(-e * 7)) * (.95 + .05 * Math.sin(now * 47)); if (gt > 0) g.bm = g.bm * Math.pow(1 - gt, 1.6) + .018 * gt; if (rl >= 0) g.bm = rl < .10 ? .018 * (1 - rl / .10) : 0; U.uThin.value = rl < 0 ? ss(.55, 1, gt) : g.bm > 0 ? 1 : 0; U.uHr.value = (.35 + .65 * Math.min(1, g.bm)) * (1 - gt) + .012; U.uHv.value = e < 0 || rl >= 0 ? 0 : Math.min(1.1, e / .12) * (1 - ss(.92, 1, gt)); U.uAx.value = g.pop ? 1 : 0; U.uRl.value = rl >= 0 && rl < 2.2 ? rl : -1; if (gt > 0 && rl < 0) g.ph += dt * 1.6; }
    else { ease(g, 'conv', .20, dt, 2); ease(g, 'pt', .10, dt, 2); g.dk = g.bm = 0; }
    g.surge = Math.max(0, (g.surge || 0) - dt * 1.6); ease(g, 'heat', g.hT + (g.surge || 0) * .5, dt, g.fz ? 9 : 4); ease(g, 'core', g.cT, dt, g.fz ? 9 : 2.6); ease(g, 'al', g.aT ? .55 + .45 * Math.sin(now * 14) : 0, dt, 16); g.tone = g.tone.map((a, i) => mixv(a, g.toT[i], 1 - Math.exp(-dt * 6))); ease(g, 'rb', g.rbT, dt, 5); g.rip += dt * 15; g.ripA *= Math.exp(-dt * .8); g.ph = ((g.ph || 0) + dt * (.22 + 2.1 * cv * cv + .5 * cv)) % 1000;
    const fc = g.tone[0], P = pals(T && (g.pop || g.rb > .8) ? lv : g.rb > .8 ? 2 : 0), C3 = g.tone, pick = () => g.rb > .8 ? RAIN[R(7) | 0] : C3[R(3) | 0]; U.uF.value.set(...C3[0]); U.uF2.value.set(...C3[1]); U.uF3.value.set(...C3[2]); U.uRb.value = g.rb; U.uH.value = g.heat * (.94 + .06 * Math.sin(now * 23) + .04 * Math.sin(now * 37)); U.uCore.value = g.core; U.uRip.value.set(g.rip, g.ripA, 0); U.uAl.value = Math.max(0, g.al); U.uConv.value = g.conv; U.uPh2.value = g.ph; U.uPt.value = Math.max(0, g.pt); U.uDk.value = g.dk; U.uBm.value = Math.max(0, g.bm);
    // 環：収束で加速し、ビームで水平に重なり、最後は分子の後光になる
    const gt = g.pop ? g.gt : 0, rl = g.pop ? g.rl : -1; if (rl > .2) g.spin *= 1 - Math.min(1, dt * 5); g.spin += dt * (.35 + g.core * 2.2 + cv * 9) * (g.fz ? .1 : 1); const fl = g.pop && rl < 0 ? ss(0, .14, e) : 0, hl = rl >= 0 ? 1 - Math.pow(1 - cl(rl / .55), 3) : 0, sq = rl >= 0 ? .1 + .9 * hl : 1 - .99 * gt, imp = g.pop ? 0 : g.fz ? 0 : ss(.30, 1, cv), op = (1 - .78 * imp) + .32 * fl + .55 * hl; A.ball.scale.setScalar(Math.max(.02, 1 - .97 * imp)); U.uH.value *= 1 - ss(.15, .75, g.fz ? 0 : cv);
    A.rings.forEach((m, i) => { const fr = (1 - fl) * (1 - hl); m.rotation.set((g.spin * (i ? .8 : 1.1) + i * 1.1) * fr + fl * Math.PI / 2 + hl * .10 * Math.sin(now * .7 + i * 2), (g.spin * (i === 1 ? -1.2 : .7) + i) * fr + hl * .10 * Math.cos(now * .6 + i * 2), i * .6 + g.spin * .5); m.position.set(0, fl * ([-1.5, .4, 2.5][i] + Math.min(e, 1.2) * 1.1) * (1 - gt * .4), -1.25 * hl); m.scale.setScalar(Math.max(.01, (op + i * .10 * hl + fl * Math.min(e, 1.1) * .35) * sq)); });
    if (Math.random() < .25 + g.heat * .5) V.add({ x: R(-.9, .9), y: -1.4, z: R(-.6, .6), vx: R(-.5, .5), vy: R(1.5, 3.4), s0: .10, s1: .01, c: pick(), l: R(.6, 1.3) });

    if (!T) { // 待機
      g.hT = g.mode === 'list' ? .3 : .6; g.cT = .35; p = [Math.sin(now * .16) * 2.6, .95 + Math.sin(now * .23) * .25, 11.2]; q = [0, .62, 0]; f = 30; k = 1.4; if (g.mode === 'idle' && Math.random() < dt * 1.3) { const ks = Object.keys(A.pos); g.tw = g.tw || []; g.tw.push([ks[R(ks.length) | 0], now]); }
      g.tw = (g.tw || []).filter(w => { const e = (now - w[1]) / 1.6; A.tile(w[0], e >= 1 ? 0 : Math.sin(e * Math.PI) * .5, e >= 1 ? 0 : Math.sin(e * Math.PI) * .16); return e < 1; });
      for (let i = 0; i < 26; i++) { const a = now * (.9 + (i % 4) * .16) + i * 2.4, rr = .3 + (i % 6) * .13, e = ['H', 'C', 'O', 'N', 'Cl', 'Na'][i % 6]; G.atom(Math.cos(a) * rr, Math.sin(a * 1.3 + i) * .7, Math.sin(a) * rr, .05 + .018 * (i % 3), elCol(e), { glow: 1 }); }
    } else {
      const side = -1.5;
      for (const w of g.lit) { const e = t - w.t, on = ss(0, .18, e), off = w.q ? 1 - .5 * ss(.9, 1.6, e) : 1 - .72 * ss(T.tb - w.t + .3, T.tb - w.t + 1.5, e); A.tile(w.e, on * off * (1.1 + .25 * Math.sin(now * 9)) * (g.fz && !w.q ? .25 : 1), (.55 * Math.min(1, e * 5) + .25 * Math.sin(Math.min(1, e * 3) * Math.PI)) * off, 0); }
      // 原子の動き
      const col = cv * cv;
      for (const a of g.at) {
        const e = t - a.t - a.d; if (e < 0) continue; const P = a.p, nx = -Math.sin(P.a), nz = Math.cos(P.a); let x, y, z, gl = .9, s = a.s;
        const hv = ss(0, .45, e), h = 1.25 * hv + .2 * Math.sin(now * 3 + a.a), rr = a.r * hv, an = a.a + now * 2.2; const hx = P.x + nx * h + Math.cos(an) * rr * Math.cos(P.a), hy = P.y + Math.sin(an) * rr * .85, hz = P.z + nz * h + Math.cos(an) * rr * Math.sin(P.a);
        if (t < a.in) { x = hx; y = hy; z = hz; s *= .4 + .6 * hv + .5 * Math.sin(Math.min(1, e * 3) * Math.PI); }
        else if (t < a.in + a.fl) { // らせんを描いて炉の口へ
          const w = (t - a.in) / a.fl, u = w * w * (1.6 - .6 * w), R0 = Math.hypot(hx, hz), a0 = Math.atan2(hz, hx), rad = R0 * Math.pow(1 - u, 1.25) + .12, ang = a0 + u * u * 5.2, top = 2.5, v = ss(.72, 1, w); x = Math.cos(ang) * rad; z = Math.sin(ang) * rad; y = hy + (top - hy) * ss(0, .72, w); y += (.3 - top) * v; gl = 1.4 + w * 2; if (Math.random() < .7) V.add({ x, y, z, s0: .28, s1: .02, c: Math.random() < .4 ? pick() : a.c, l: .5, a: .9 }); a.k = 0;
        } else { if (!a.k) { a.k = 1; V.glow(0, 1.5, .9, a.c, .2, .8); } const e2 = t - a.in - a.fl, w = (g.fz ? .5 : 2.2 + g.core * 4 + cv * 14); a.a += dt * w; a.b += dt * w * .7; const rad = Math.min(1, e2 * 2.5) * (.30 + a.r * .72) * (1 - col * .97), zz = Math.cos(a.b); x = Math.cos(a.a) * Math.sqrt(1 - zz * zz * .7) * rad; z = Math.sin(a.a) * Math.sqrt(1 - zz * zz * .7) * rad; y = zz * rad * .9 - (g.fz ? .45 * ss(0, .8, t - T.fail) : 0); gl = g.fz ? .2 : .7 + g.core * .5 + col * 3; s *= 1 - col * .85; }
        if (a.l) { const d = Math.hypot(x - a.l[0], y - a.l[1], z - a.l[2]); if (d > .07 && d < 2.5) G.sp(2, a.l[0] - (x - a.l[0]) * 1.5, a.l[1] - (y - a.l[1]) * 1.5, a.l[2] - (z - a.l[2]) * 1.5, .07, a.c, .8, 0, 0, 1, 0, [x, y, z]); } a.l = [x, y, z]; if (!held) G.atom(x, y, z, s, a.c, { glow: gl, rim: fc.map(v => v * .5 * g.heat), metal: ['Al', 'Ag', 'Pt', 'Na', 'Au', 'Cu'].includes(a.e) ? .9 : 0 }); if (gl > 1 && !held) G.sp(0, x, y, z - .05, s * 2.6, a.c, .28);
      }
      if (cv > 0 && !g.pop) { U.uCrack.value = g.fz ? .3 : Math.max(U.uCrack.value, cv * .95); if (!held && Math.random() < cv * .5) V.arc([[R(-3, 3), R(-2, 2.6), R(-.8, 1)], [0, 0, .4]], pick(), .16, .04 + col * .05); G.shake(held ? .05 : .05 + col * .34); } else if (!g.pop && g.core > .5 && Math.random() < g.core * .14) V.arc([[R(-1.1, 1.1), R(-1.1, 1.1), .3], [R(-.4, .4), R(-.4, .4), .4]], pick(), .16, .05);
      if (g.pop && rl < 0) { // 雷：はじめは柱のまわりを暴れ、しだいに1本の線へ吸いこまれる
        const w = 1 - gt, nA = gt > .93 ? 0 : Math.random() < .55 + gt * .35 ? 1 + (gt > 0 ? 1 : 0) : 0; for (let i = 0; i < nA; i++) { const A = (3.4 * w + .03), a = R(TAU), pts = []; for (let j = 0; j <= 6; j++) pts.push([Math.cos(a) * A * (.45 + .55 * Math.sin(j * 1.9 + a * 3)) * w + R(-.4, .4) * w, -2.7 + j * 1.35, Math.sin(a) * A * .5 * w]); V.arc(pts, pick(), .15, .09 * w + .012); }
        if (gt < .8 && Math.random() < .45) { const a = R(TAU), y = R(-2.2, 4), L = 2.5 + 3.5 * w; V.arc([[Math.cos(a) * L, y + R(-1, 1), Math.sin(a) * L * .5], [Math.cos(a) * L * .5, y + R(-.4, .4), Math.sin(a) * L * .25], [0, y, .1]], pick(), .16, .10); }
        if (gt > .97) for (let i = 0; i < 3; i++) V.add({ T: 2, x: R(-.05, .05), y: R(-2.6, 3.5), z: .1, vx: R(-2, 2), vy: R(-1, 1), d: 4, s0: .03, c: pick(), l: .2, st: .05 });
      }
      if (rl < 0 && gt < .6 && g.bm > .05) { G.shake(.16 + g.bm * .22); if (Math.random() < .9) V.add({ T: 2, x: R(-1.6, 1.6), y: -2.5, z: R(-1, 1), vx: R(-.6, .6), vy: R(9, 20), s0: .05, c: pick(), l: .6, st: .06 }); }
      // 分子が組み上がる
      if (g.pop) {
        const e1 = rl - .06, n = g.aa.length, span = Math.min(1.0, .35 + n * .05); let dn = 0; for (let j = 0; j < n; j++) { const a = cl((e1 - .05 - j / n * span) / .42); g.aa[g.or[j]] = 1 - Math.pow(1 - a, 3); if (a >= 1) dn++; }
        if (dn > g.snap) { g.snap = dn; sfx.play('gbond'); if (Math.random() < .8) V.add({ T: 6, x: R(-.8, .8), y: R(-.7, .7), z: 1.2, s0: .8, s1: .1, c: pick(), l: .25 }); if (dn === n) { P.slice(0, 5).forEach((q, i) => V.ring(0, 0, 2.6 + i * .6, q, .55 + i * .1, 9, 1, { r: i * .3, vr: 2 })); V.star(0, 0, 3, W, .3); G.shake(.25); } }
        const S = ((g.u.gr || g.u.rar) === 'UR' ? 2.55 : 2.4) * ({ dna: 1.42, azo: 1.3, regia: 1.2, nylon: 1.5, atp: 1.4, chl: 1.25, aramid: 1.25, cnt: 1.35, fat: 1.3, starch: 1.15, rubber: 1.3, penoac: 1.25 }[g.q.id] || 1), rim = mixv(fc, C3[1], .5 + .5 * Math.sin(now * 1.4)).map(v => v * .75 + .08); G.mol(g.q.id, 0, 0, 0, { s: S, aa: g.aa, ry: g.q.id === 'dna' ? .35 + .25 * Math.sin(now * .7) : .5 + e * .75, rx: g.q.id === 'dna' ? now * 1.1 : .22 + .06 * Math.sin(now), rz: g.q.id === 'dna' ? .22 : 0, glow: .6, pulse: Math.max(0, 1.2 - rl), rim }); G.sp(0, 0, 0, -1.6, 3.3, fc, (.16 + .05 * Math.sin(now * 3)) * hl); G.sp(9, 0, 0, -1.4, 2.0, C3[1], .34 * hl, 0, now * .2);
        // 色とりどりの光条
        const N = 14; for (let i = 0; i < N; i++) { const a = i / N * TAU + now * .16, L = 6 + Math.sin(i * 2.3 + now) * 1.2; G.sp(2, Math.cos(a) * L, Math.sin(a) * L, -1.9, .30 + .14 * Math.sin(i * 1.7 + now * 1.3), P[i % P.length], (.50 + lv * .10) * hl, 0, 0, 1, 0, [Math.cos(a) * 1.75, Math.sin(a) * 1.75, -1.9]); } G.sp(9, 0, 0, -1.5, 2.55, C3[2], .26 * hl, 0, -now * .14);
        if (rl > .5 && Math.random() < .25 + lv * .25) V.add({ T: 6, x: R(-2.8, 2.8), y: R(-2.2, 1.8), z: R(-.8, 1), s0: .40, s1: .02, c: pick(), l: 1.1, vy: .5 });
        if (lv === 2 && rl > .8 && Math.random() < .05) { const a = R(TAU); V.arc([[Math.cos(a) * 1.3, Math.sin(a) * 1.3, .4], [Math.cos(a) * 2.7, Math.sin(a) * 2.5, .1]], pick(), .22, .07); } if (rl > 1.2 && Math.random() < .03 + lv * .02) ripple(.35 + lv * .15);
        if (e < 1.0) { p = [2.0 - e * .7, -1.75 + e * .35, 11.2 - e * .5]; q = [0, 2.1 - e * .6, 0]; f = 42; k = e < .12 ? 40 : 7; r = .04 - e * .05; } else if (rl < .80) { p = [0, .1, 9.4 + Math.max(0, rl) * 1.2]; q = [0, .1, 0]; f = 34 - 5 * gt; k = 5.5; } else { p = [.2 + Math.sin(now * .4) * .25, .18, 8.4]; q = [side, .02, 0]; f = 27; k = 3.4; }
      } else if (t < T.tb) { const F = g.foc || A.pos.C, e = T.tb - t; p = [F.x * .48, .9 + F.y * .36, 3.2 + (1 - Math.abs(F.x) / 9) * 1.2]; q = [F.x * .93, F.y * .93, F.z]; f = 34; k = 4.2; r = -F.x * .008; if (e < .25) { p = [1.4, 1.5, 9]; q = [0, .9, -1]; } }
      else if (t < T.ti) { p = [3.8, 2.0, 10.2]; q = [0, .85, -.6]; f = 33; k = 2.4; r = .03; }
      else if (held) { p = [.15, .05, 5.6]; q = [0, 0, 0]; f = 21; k = 5; r = .05; }
      else if (g.rev && t > T.fail && t < T.re + .1) { const e = t - T.fail; p = [-.6, -.35, 7.4 - e * .5]; q = [0, -.1, 0]; f = 27; k = 3; r = -.05; if (t > T.re - .5) { p = [.8, 1.0, 9.4]; q = [0, .8, -1]; f = 34; k = 5; r = 0; } }
      else if (cv > 0) { p = [2.6 - cv * 3.4, 1.1 - cv * .9, 10.6 - cv * 3.6]; q = [0, .5 - cv * .5, 0]; f = 36 - cv * 9; k = 2.6; r = .05 - cv * .11; }
      else { const e = (t - T.ti) / 2.6; p = [-4.2 + e * 6.4, -.7 + e * 1.5, 8.6 + e * .6]; q = [0, .28, 0]; f = 30; k = 2; r = -.05 + e * .08; }
    }
    for (let i = 0; i < 3; i++) { ease(c.p, i, p[i], dt, k); ease(c.q, i, q[i], dt, k); } ease(c, 'f', f, dt, k); ease(c, 'r', r, dt, k);
  };
  return g;
}
