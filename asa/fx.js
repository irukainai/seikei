/* 幻想テーマ：WebGLシェーダーで描く夜空
   星雲・天の川・3層の星（瞬き＋光条）・オーロラのカーテン・月（満ち欠け・暈）・流れ星・
   霧の山並みと針葉樹のシルエット・月明かりの湖（揺らぐ映り込み＋きらめきの道）・立ちのぼる光の粒。
   WebGLが使えない端末では従来の2Dキャンバス版にフォールバック。 */
(()=>{
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function pal(){const h=new Date().getHours()+new Date().getMinutes()/60;
  if(h>=4&&h<7.5)return{top:'#0a0726',mid:'#2b1a63',hor:'#ff7fa8',glow:'#ff9a6a'};
  if(h>=7.5&&h<17)return{top:'#0d0b36',mid:'#33238a',hor:'#8fa8ff',glow:'#9ab8ff'};
  if(h>=17&&h<19.5)return{top:'#0b0628',mid:'#3a1a6a',hor:'#ff8a6a',glow:'#ff7a5a'};
  return{top:'#05031a',mid:'#1a1050',hor:'#6a4cd6',glow:'#8a6cff'}}

const FS=`precision highp float;
uniform vec2 uR;uniform float uT;uniform vec3 uTop,uMid,uHor,uGlow;uniform vec2 uM;
#define HOR -.15
#define SH -.215
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
const mat2 RT=mat2(1.6,1.2,-1.2,1.6);
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=RT*p;a*=.5;}return s;}
float fbm3(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*vn(p);p=RT*p;a*=.5;}return s;}

vec3 stars(vec2 p,float sc,float thr,float px,float fl){
  vec2 g=p*sc,id=floor(g),f=fract(g)-.5;float h=h21(id);
  if(h<thr)return vec3(0);
  vec2 o=(vec2(h21(id+7.1),h21(id+3.7))-.5)*.55;
  vec2 v=(f-o)/sc/px;
  float b=(h-thr)/(1.-thr);
  float tw=.5+.5*sin(uT*(.7+h*2.9)+h*91.);tw=.35+.65*tw*tw;
  float c=exp(-dot(v,v)*.6)*b*b*tw*1.9;
  if(fl>0.&&b>.5){float k=(b-.5)*2.;
    c+=(exp(-abs(v.y)*1.2-abs(v.x)*.16)+exp(-abs(v.x)*1.2-abs(v.y)*.16))*.45*k*tw;
    c+=exp(-length(v)*.28)*.3*k*tw;}
  vec3 col=mix(vec3(.7,.8,1.),vec3(1.,.84,.68),h21(id+1.3));
  return col*c;
}

vec3 galaxy(vec2 p,out float band){
  float a=.6;vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
  q.y+=.05*sin(q.x*2.3)+.03*sin(q.x*5.1);
  band=exp(-q.y*q.y/.02);
  float dust=fbm(q*vec2(3.,8.)+1.3);
  float lane=smoothstep(.48,.7,fbm(q*vec2(5.,17.)+5.2))*exp(-q.y*q.y/.005);
  vec3 c=vec3(.5,.46,.85)*band*(.2+1.3*dust*dust)*(1.-.85*lane);
  c+=vec3(1.,.78,.62)*exp(-q.y*q.y/.0025)*.22*dust*(1.-lane);
  float n=fbm(p*1.7+vec2(uT*.004,-uT*.003));
  float n2=fbm(p*3.4+n*2.2+9.);
  c+=mix(vec3(.45,.12,.8),vec3(1.,.28,.55),smoothstep(.3,.7,n))*pow(smoothstep(.38,.9,n2),2.)*.55;
  c+=vec3(.08,.35,.75)*pow(smoothstep(.45,.95,fbm(p*2.5+20.+uT*.002)),2.)*.4;
  return c;
}

// 旧版と同じ3本のオーロラの帯（ミント・紫・ピンク）を、光の筋つきで描く
float aprof(float g){return g<.55?g/.55*.22:(g<.92?.22+(g-.55)/.37*.53:.75*(1.-(g-.92)/.08));}
vec3 ribbon(vec2 p,float Y,float hh,float A,float f1,float f2,float sp,float ph,vec3 c0,vec3 c1){
  float x=(p.x+1.)*800.,t=uT;
  float yb=.5-Y-(sin(x*f1+t*sp+ph)*.045+sin(x*f2-t*sp*1.7)*.018);
  float h=hh*(.55+.45*sin(x*.0063+t*.35+ph))*(.7+.3*sin(x*.023-t*.9));
  float al=A*(.45+.55*max(0.,sin(x*.0052-t*.25+ph*1.3)));
  float u=(p.y-yb)/h;               // 0=下端 1=上端
  float g=1.-u;                     // 旧グラデーション座標（0=上,1=下）
  if(g<0.||g>1.08)return vec3(0);
  float a=aprof(clamp(g/1.08*1.08,0.,1.))*al;
  float ray=.72+.28*vn(vec2(x*.09+ph*10.,t*.35))+.12*vn(vec2(x*.4,t*.8));
  return mix(c0,c1,smoothstep(.55,.95,g))*a*ray;
}
vec3 aurora(vec2 p){
  vec3 a=ribbon(p,.2,.2,.85,.0042,.011,.22,0.,vec3(.31,1.,.78),vec3(.59,1.,.86))
        +ribbon(p,.27,.17,.7,.0033,.0085,-.17,2.1,vec3(.75,.47,1.),vec3(.9,.63,1.))
        +ribbon(p,.33,.12,.55,.0051,.013,.13,4.2,vec3(1.,.55,.75),vec3(1.,.75,.82));
  return a*2.4;
}

vec3 moon(vec2 p,float px,out float cover){
  vec2 d=p-uM;float l=length(d),r=.036;
  cover=1.-smoothstep(r-px,r+px,l);
  vec3 c=vec3(0);
  if(l<r+px){vec2 u=d/r;vec3 n=vec3(u,sqrt(max(0.,1.-dot(u,u))));
    float m=fbm(u*2.2+3.),cr=fbm(u*11.+1.);
    vec3 s=mix(vec3(1.,.97,.9),vec3(.6,.6,.72),smoothstep(.42,.6,m));s*=.82+.36*cr;
    float lit=smoothstep(-.06,.25,dot(n,normalize(vec3(-.55,.35,.62))));
    c=s*(lit*1.3+.06)*(.75+.25*n.z)*cover;}
  float o=max(l-r,0.);
  c+=vec3(1.,.9,.8)*(exp(-o*55.)*.55+exp(-o*12.)*.2+exp(-o*4.)*.06);
  float ring=exp(-((l-.23)*(l-.23))/.000121);
  c+=mix(vec3(1.,.5,.4),vec3(.5,.65,1.),smoothstep(.215,.245,l))*ring*.07;
  return c;
}

vec3 shoot(vec2 p,float px){
  vec3 c=vec3(0);
  for(int i=0;i<2;i++){float fi=float(i);float P=6.5+fi*3.7;float tt=uT+fi*2.9;float k=floor(tt/P);float lt=tt-k*P;
    if(lt<1.1){vec2 s=vec2((h21(vec2(k,fi))-.25)*.8,.14+.3*h21(vec2(k+3.,fi)));
      vec2 dir=normalize(vec2(-1.,-.38-.35*h21(vec2(k,7.))));
      vec2 hd=s+dir*lt*.7;float L=.2*min(lt*3.,1.)+.001;
      vec2 w=p-hd;float tq=clamp(dot(w,-dir),0.,L);float dist=length(w+dir*tq);
      float fade=sin(3.14159*lt/1.1);float tail=1.-tq/L;
      c+=vec3(.9,.88,1.)*exp(-(dist*dist)/(px*px)*.5)*tail*tail*fade*1.6;
      c+=vec3(.6,.5,1.)*exp(-dist/(px*7.))*tail*fade*.18;
      c+=exp(-length(w)/(px*3.))*fade*.8;}
  }
  return c;
}

float mtn(float x,float f,float s,float sh){float n=fbm(vec2(x*f+s,s));float r=1.-abs(2.*vn(vec2(x*f*3.+s,s))-1.);return n*n*sh+r*sh*.18;}
float trees(float x){float cx=x*75.,ci=floor(cx),fx=fract(cx);float th=h21(vec2(ci,9.));
  float t=(th>.3?.03*th:0.)*max(0.,1.-abs(fx-.5)*2.2);
  t*=.82+.18*step(.5,fract(fx*7.+th));return t;}

vec3 scene(vec2 p,float px){
  float k=clamp((p.y-HOR)/(.5-HOR),0.,1.);
  vec3 col=mix(uHor*.85,uMid,smoothstep(0.,.38,k));col=mix(col,uTop,smoothstep(.3,1.,k));
  col+=uGlow*exp(-max(p.y-HOR,0.)*6.5)*(.45+.25*exp(-p.x*p.x*5.));
  float hz=smoothstep(HOR-.02,HOR+.22,p.y);
  float band;vec3 gx=galaxy(p,band);col+=gx*hz;
  float cover;vec3 mn=moon(p,px,cover);
  vec3 st=stars(p,230.,.9,px,0.)*(.35+1.8*band)+stars(p,90.,.935,px,0.)+stars(p,12.,.8,px,1.);
  col+=st*hz*(1.-cover);
  col+=aurora(p)*smoothstep(HOR,HOR+.1,p.y);
  col=col*(1.-cover)+mn;
  col+=shoot(p,px)*hz;
  // 山並み（奥→手前）
  float h1=HOR+.012+mtn(p.x,1.1,11.,.2);
  float h2=HOR-.02+mtn(p.x,1.9,27.,.15);
  float h3=SH+.012+.045*fbm3(vec2(p.x*3.2+41.,3.))+trees(p.x);
  float m1=1.-smoothstep(h1-px,h1+px,p.y);
  vec3 c1=mix(uMid*.42+vec3(.03,.03,.08),uHor*.42,.35)*(.75+.35*smoothstep(h1-.12,h1,p.y));
  c1*=.78+.45*fbm(vec2(p.x*9.,p.y*26.)+5.);c1+=vec3(.9,.85,1.)*exp(-max(h1-p.y,0.)*160.)*.14;
  col=mix(col,c1,m1);
  col+=mix(uGlow,vec3(.75,.7,1.),.5)*exp(-abs(p.y-HOR-.005)*30.)*fbm3(vec2(p.x*2.5-uT*.025,p.y*9.+uT*.01))*.32;
  float m2=1.-smoothstep(h2-px,h2+px,p.y);
  vec3 c2=(uMid*.22+vec3(.015,.012,.04))*(.7+.4*smoothstep(h2-.1,h2,p.y));
  c2*=.8+.4*fbm(vec2(p.x*12.,p.y*30.)+9.);c2+=vec3(.95,.85,1.)*exp(-max(h2-p.y,0.)*220.)*.12;
  col=mix(col,c2,m2);
  col+=vec3(.55,.5,.85)*exp(-abs(p.y-SH-.02)*45.)*fbm3(vec2(p.x*3.5+uT*.035,p.y*12.))*.28;
  float m3=1.-smoothstep(h3-px,h3+px,p.y);
  vec3 c3=vec3(.012,.008,.03)+uGlow*exp(-max(h3-p.y,0.)*420.)*.18;
  col=mix(col,c3,m3);
  return col;
}

vec3 motes(vec2 p){
  vec3 c=vec3(0);
  for(int i=0;i<2;i++){float fi=float(i);float sc=3.5+fi*5.;
    vec2 q=p*sc-vec2(0.,uT*(.04+fi*.035)*sc);
    q.x+=sin(uT*.35+q.y*1.3+fi)*.15;
    vec2 id=floor(q),f=fract(q)-.5;float h=h21(id+fi*17.);
    if(h>.7){vec2 o=(vec2(h21(id+2.),h21(id+5.))-.5)*.5;o.x+=sin(uT*.7+h*30.)*.12;
      float d=length(f-o);float rad=.05+.09*h21(id+9.);
      float b=(1.-smoothstep(rad*.55,rad,d))*.35+exp(-d*d/(rad*rad)*1.2)*.55;
      b*=.45+.55*sin(uT*1.4+h*40.);
      float hc=h21(id+3.);
      vec3 mc=hc<.4?vec3(1.,.72,.38):(hc<.7?vec3(1.,.42,.75):vec3(.42,.85,1.));
      c+=mc*max(b,0.)*(.22+.14*fi)*(1.-smoothstep(-.3,.45,p.y));}
  }
  return c;
}

void main(){
  vec2 fc=gl_FragCoord.xy;float px=1./uR.y;vec2 p=(fc-.5*uR)*px;
  vec3 col;
  if(p.y<SH){
    float dd=SH-p.y;
    float rip=(vn(vec2(p.x*5.,dd*80.-uT*.45))-.5)*(.004+dd*.05)+(vn(vec2(p.x*28.,dd*240.+uT*.7))-.5)*.0035;
    vec2 pm=vec2(p.x+rip,SH+dd*.92+rip*.4);
    vec3 rc=scene(pm,px*1.6);
    float fres=.32+.4*exp(-dd*7.);
    col=rc*fres*vec3(.78,.82,1.)+vec3(.006,.006,.02);
    float gc=exp(-((p.x-uM.x)*(p.x-uM.x))/((.012+dd*.32)*(.012+dd*.32)));
    float sp=pow(vn(vec2(p.x*170.,dd*520.-uT*1.3)),7.);
    col+=vec3(1.,.92,.8)*gc*(sp*2.4+.06)*(1.-dd*1.2);
    col+=uGlow*exp(-dd*350.)*.22;
  } else col=scene(p,px);
  col+=motes(p);
  col=vec3(1.)-exp(-col*1.3);
  col*=1.-.42*pow(length(p*vec2(.85,.95)),2.2);
  col+=(h21(fc+fract(uT*7.3)*91.)-.5)*.016;
  gl_FragColor=vec4(col,1.);
}`;

function gl_(){
  const cv=document.createElement('canvas');cv.id='fxsky';cv.setAttribute('aria-hidden','true');
  let gl=null;try{gl=cv.getContext('webgl',{antialias:false,alpha:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'})}catch(e){}
  if(!gl)return null;
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){console.warn('fx shader',gl.getShaderInfoLog(o));return null}return o};
  const v=sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'),f=sh(gl.FRAGMENT_SHADER,FS);if(!v||!f)return null;
  const pr=gl.createProgram();gl.attachShader(pr,v);gl.attachShader(pr,f);gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const al=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
  const U={};['uR','uT','uTop','uMid','uHor','uGlow','uM'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));
  let on=false,raf=0,W=0,H=0,acc=0,tintT=0,lost=false,fr=[],sc=Math.min(devicePixelRatio||1,1.15);
  const t0=performance.now()-(Date.now()%600000); // 開くたびに違う空
  function colors(){const c=pal();gl.uniform3fv(U.uTop,hex(c.top));gl.uniform3fv(U.uMid,hex(c.mid));gl.uniform3fv(U.uHor,hex(c.hor));gl.uniform3fv(U.uGlow,hex(c.glow).map(x=>x*.55))}
  function resize(){W=innerWidth;H=innerHeight;const w=Math.max(2,Math.round(W*sc)),h=Math.max(2,Math.round(H*sc));
    cv.width=w;cv.height=h;cv.style.width=W+'px';cv.style.height=H+'px';gl.viewport(0,0,w,h);gl.uniform2f(U.uR,w,h);
    const as=W/H;gl.uniform2f(U.uM,(as<.8?.22:.3)*as,.07);if(on&&reduce)draw(performance.now())}
  function draw(now){if(lost)return;gl.uniform1f(U.uT,(now-t0)/1000);gl.drawArrays(gl.TRIANGLES,0,3)}
  function loop(now){raf=requestAnimationFrame(loop);if(document.hidden)return;if(now-acc<31)return;
    // 重い端末では解像度を自動で下げる
    fr.push(now-acc);acc=now;if(fr.length>=45){fr.sort((a,b)=>a-b);const med=fr[22];fr=[];if(med>48&&sc>.5){sc=Math.max(.5,sc*.82);resize()}}
    draw(now)}
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});
  cv.addEventListener('webglcontextrestored',()=>{lost=false;location.reload()});
  return{
    on(){if(on)return;on=true;document.body.prepend(cv);colors();resize();acc=performance.now();if(reduce)draw(acc);else raf=requestAnimationFrame(loop);
      tintT=setInterval(()=>{colors();if(reduce)draw(performance.now())},10*60e3)},
    off(){on=false;cancelAnimationFrame(raf);clearInterval(tintT);cv.remove()},
    resize(){if(on)resize()},gl:true
  };
}

function legacy(){
const cv=document.createElement('canvas');cv.id='fxsky';cv.setAttribute('aria-hidden','true');
const ctx=cv.getContext('2d');
const lo=document.createElement('canvas'),lx=lo.getContext('2d'); // オーロラ用の低解像度キャンバス
let bg=null,W=0,H=0,dpr=1,on=false,raf=0,lastT=0,stars=[],motes=[],shoots=[],nextShoot=0;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const R=(a,b)=>a+Math.random()*(b-a);

function sprite(col,size=64,core=.25){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),r=size/2,gr=g.createRadialGradient(r,r,0,r,r,r);
  gr.addColorStop(0,'#fff');gr.addColorStop(core,col);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,size,size);return c}
function flare(){const s=96,c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d');g.drawImage(sprite('rgba(200,190,255,.55)',s,.12),0,0);
  g.globalCompositeOperation='lighter';[[s,2],[2,s]].forEach(([w,h])=>{const gr=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect((s-w)/2,(s-h)/2,w,h)});return c}
const SP={w:sprite('rgba(210,220,255,.6)',32,.18),g:sprite('rgba(255,200,110,.55)',64),p:sprite('rgba(255,130,200,.5)',64),c:sprite('rgba(120,230,255,.5)',64),v:sprite('rgba(170,140,255,.5)',64),f:flare()};
function vgrad(stops){const c=document.createElement('canvas');c.width=1;c.height=128;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,128);stops.forEach(([o,col])=>gr.addColorStop(o,col));g.fillStyle=gr;g.fillRect(0,0,1,128);return c}
const AUR=[ // 上(透明)→下(明るい)
  {img:vgrad([[0,'rgba(80,255,200,0)'],[.55,'rgba(80,255,200,.22)'],[.92,'rgba(150,255,220,.75)'],[1,'rgba(150,255,220,0)']]),y:.2,h:.2,a:.85,f1:.0042,f2:.011,s:.22,ph:0},
  {img:vgrad([[0,'rgba(190,120,255,0)'],[.5,'rgba(190,120,255,.2)'],[.9,'rgba(230,160,255,.7)'],[1,'rgba(230,160,255,0)']]),y:.27,h:.17,a:.7,f1:.0033,f2:.0085,s:-.17,ph:2.1},
  {img:vgrad([[0,'rgba(255,140,190,0)'],[.6,'rgba(255,140,190,.16)'],[.93,'rgba(255,190,210,.55)'],[1,'rgba(255,190,210,0)']]),y:.33,h:.12,a:.55,f1:.0051,f2:.013,s:.13,ph:4.2}];

function tint(){ // 時刻で地平線の色を変える
  const h=new Date().getHours()+new Date().getMinutes()/60;
  if(h>=4&&h<7.5)return{top:'#0a0726',mid:'#2b1a63',hor:'#ff7fa8',glow:'rgba(255,170,120,.55)'};
  if(h>=7.5&&h<17)return{top:'#0d0b36',mid:'#33238a',hor:'#9fb8ff',glow:'rgba(170,200,255,.4)'};
  if(h>=17&&h<19.5)return{top:'#0b0628',mid:'#3a1a6a',hor:'#ff8a6a',glow:'rgba(255,140,110,.5)'};
  return{top:'#05031a',mid:'#1a1050',hor:'#6a4cd6',glow:'rgba(140,110,255,.4)'};
}
function ridge(g,base,amp,seed,col,mist){g.beginPath();g.moveTo(0,H);let x=0;const pts=[];
  while(x<=W+20){const y=base-amp*(.5+.5*Math.sin(x*.004+seed))*(.6+.4*Math.sin(x*.013+seed*2))-amp*.25*Math.abs(Math.sin(x*.031+seed*3));pts.push([x,y]);x+=8}
  pts.forEach(p=>g.lineTo(p[0],p[1]));g.lineTo(W,H);g.closePath();g.fillStyle=col;g.fill();
  if(mist){const gr=g.createLinearGradient(0,base-amp,0,base+40);gr.addColorStop(0,'rgba(200,180,255,0)');gr.addColorStop(1,mist);g.fillStyle=gr;g.fillRect(0,base-amp,W,amp+60)}
  g.save();g.globalCompositeOperation='lighter';g.strokeStyle='rgba(255,200,240,.12)';g.lineWidth=1.2;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.restore()}
function paintBG(){
  bg=document.createElement('canvas');bg.width=W*dpr;bg.height=H*dpr;const g=bg.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);const t=tint();
  let gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,t.top);gr.addColorStop(.42,t.mid);gr.addColorStop(.62,t.hor);gr.addColorStop(.75,'#1a0f45');gr.addColorStop(1,'#07051a');g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.globalCompositeOperation='lighter';
  [[.18,.18,.55,'rgba(120,70,220,.28)'],[.85,.3,.5,'rgba(255,90,170,.16)'],[.5,.62,.7,t.glow],[.75,.1,.35,'rgba(80,180,255,.14)']].forEach(([x,y,r,c])=>{const rr=Math.max(W,H)*r,q=g.createRadialGradient(x*W,y*H,0,x*W,y*H,rr);q.addColorStop(0,c);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,W,H)});
  // 天の川
  g.save();g.translate(W*.5,H*.3);g.rotate(-.5);for(let i=0;i<500;i++){const x=R(-W,W),y=(Math.random()+Math.random()+Math.random()-1.5)*H*.07,a=R(.05,.35);g.globalAlpha=a;const s=R(.4,1.4);g.drawImage(SP.w,x-s*2,y-s*2,s*4,s*4)}
  const mw=g.createLinearGradient(0,-H*.12,0,H*.12);mw.addColorStop(0,'rgba(160,140,255,0)');mw.addColorStop(.5,'rgba(190,170,255,.10)');mw.addColorStop(1,'rgba(160,140,255,0)');g.globalAlpha=1;g.fillStyle=mw;g.fillRect(-W,-H*.12,W*2,H*.24);g.restore();
  // 月
  const mx=W*.8,my=H*.43,mr=Math.min(W,H)*.055+8;
  [[mr*7,'rgba(170,150,255,.10)'],[mr*3.4,'rgba(220,200,255,.16)'],[mr*1.8,'rgba(255,240,250,.25)']].forEach(([r,c])=>{const q=g.createRadialGradient(mx,my,mr*.8,mx,my,r);q.addColorStop(0,c);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(mx-r,my-r,r*2,r*2)});
  g.globalCompositeOperation='source-over';const mg=g.createRadialGradient(mx-mr*.3,my-mr*.3,mr*.1,mx,my,mr);mg.addColorStop(0,'#fffdf6');mg.addColorStop(.7,'#f3e6ff');mg.addColorStop(1,'#cbb8ff');g.fillStyle=mg;g.beginPath();g.arc(mx,my,mr,0,7);g.fill();
  g.globalAlpha=.13;g.fillStyle='#8a72c8';[[-.3,.1,.22],[.25,-.25,.15],[.2,.35,.12],[-.1,-.4,.09]].forEach(([dx,dy,r])=>{g.beginPath();g.arc(mx+dx*mr,my+dy*mr,r*mr,0,7);g.fill()});g.globalAlpha=1;
  g.strokeStyle='rgba(255,230,255,.28)';g.lineWidth=1;g.beginPath();g.ellipse(mx,my,mr*1.9,mr*.42,-.35,0,7);g.stroke();g.strokeStyle='rgba(180,220,255,.16)';g.beginPath();g.ellipse(mx,my,mr*2.5,mr*.6,-.35,0,7);g.stroke();
  // 山と霧
  const hz=H*.64;ridge(g,hz-10,H*.16,1.3,'#2a1a66','rgba(255,150,200,.18)');ridge(g,hz+H*.06,H*.13,4.1,'#1a1048','rgba(180,140,255,.16)');ridge(g,hz+H*.13,H*.1,7.7,'#0e0830',null);
  // 湖面
  const lk=g.createLinearGradient(0,hz+H*.17,0,H);lk.addColorStop(0,'rgba(120,90,220,.25)');lk.addColorStop(1,'rgba(7,5,26,1)');g.fillStyle=lk;g.fillRect(0,hz+H*.17,W,H);
}
function seed(){
  stars=[...Array(Math.round(W*H/2600))].map(()=>({x:R(0,W),y:R(0,H*.62),r:Math.random()<.06?R(5,9):R(.6,2.2),ph:R(0,7),sp:R(.6,2.2),big:0})).map(s=>(s.big=s.r>4,s));
  motes=[...Array(Math.round(Math.min(70,W*H/14000)))].map(()=>mk(true));
}
function mk(any){const k='gpcv'[Math.floor(Math.random()*4)];return{x:R(0,W),y:any?R(0,H):H+R(10,80),r:R(3,11),vy:R(6,22),sw:R(10,40),ph:R(0,7),k,life:R(.4,1)}}
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0);
  lo.width=Math.ceil(W/4);lo.height=Math.ceil(H/4);paintBG();seed();if(on&&reduce)frame(performance.now())}
function aurora(t){lx.setTransform(1,0,0,1,0,0);lx.clearRect(0,0,lo.width,lo.height);lx.setTransform(.25,0,0,.25,0,0);lx.globalCompositeOperation='lighter';
  AUR.forEach(a=>{for(let x=0;x<W;x+=4){const y=H*a.y+Math.sin(x*a.f1+t*a.s+a.ph)*H*.045+Math.sin(x*a.f2-t*a.s*1.7)*H*.018,
    h=H*a.h*(.55+.45*Math.sin(x*.0063+t*.35+a.ph))*(.7+.3*Math.sin(x*.023-t*.9)),al=a.a*(.45+.55*Math.max(0,Math.sin(x*.0052-t*.25+a.ph*1.3)));
    lx.globalAlpha=al;lx.drawImage(a.img,x,y-h,4.6,h*1.08)}});lx.globalAlpha=1;
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=true;ctx.globalAlpha=.95;ctx.drawImage(lo,0,0,W,H);ctx.globalAlpha=.35;ctx.drawImage(lo,0,-H*.006,W,H*1.02);ctx.restore()}
function frame(now){
  const t=now/1000,dt=Math.min(.05,(now-lastT)/1000||0);lastT=now;
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.drawImage(bg,0,0,W,H);
  aurora(t);
  ctx.globalCompositeOperation='lighter';
  for(const s of stars){const a=.35+.65*(.5+.5*Math.sin(t*s.sp+s.ph));ctx.globalAlpha=a;if(s.big){const z=s.r*(5+Math.sin(t*s.sp*1.3+s.ph));ctx.drawImage(SP.f,s.x-z/2,s.y-z/2,z,z)}else{const z=s.r*4;ctx.drawImage(SP.w,s.x-z/2,s.y-z/2,z,z)}}
  if(now>nextShoot){shoots.push({x:R(W*.15,W*.95),y:R(0,H*.3),vx:-R(380,620),vy:R(150,260),l:0,max:R(.7,1.1)});nextShoot=now+R(3500,9000)}
  shoots=shoots.filter(s=>{s.l+=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;const p=s.l/s.max;if(p>=1)return false;const a=Math.sin(p*Math.PI),tl=.16,gx=s.x-s.vx*tl,gy=s.y-s.vy*tl;
    const gr=ctx.createLinearGradient(s.x,s.y,gx,gy);gr.addColorStop(0,`rgba(255,255,255,${a})`);gr.addColorStop(.3,`rgba(200,180,255,${a*.5})`);gr.addColorStop(1,'rgba(160,140,255,0)');
    ctx.globalAlpha=1;ctx.strokeStyle=gr;ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(gx,gy);ctx.stroke();ctx.globalAlpha=a;ctx.drawImage(SP.f,s.x-14,s.y-14,28,28);return true});
  for(let i=0;i<motes.length;i++){const m=motes[i];m.y-=m.vy*dt;const x=m.x+Math.sin(t*.6+m.ph)*m.sw;if(m.y<-40){motes[i]=mk(false);continue}
    const fade=Math.min(1,(H-m.y)/(H*.25))*Math.min(1,(m.y+40)/(H*.3));ctx.globalAlpha=Math.max(0,fade*m.life*(.55+.45*Math.sin(t*2.3+m.ph)));const z=m.r*3;ctx.drawImage(SP[m.k],x-z/2,m.y-z/2,z,z)}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}
let acc=0;function loop(now){raf=requestAnimationFrame(loop);if(document.hidden)return;if(now-acc<30)return;acc=now;frame(now)}
let tintT=0;
return{
  on(){if(on)return;on=true;document.body.prepend(cv);resize();lastT=performance.now();if(reduce)frame(lastT);else raf=requestAnimationFrame(loop);
    tintT=setInterval(()=>{paintBG()},10*60e3)},
  off(){on=false;cancelAnimationFrame(raf);clearInterval(tintT);cv.remove()}
,
  resize(){if(on)resize()}
}
}

const E=gl_()||legacy();
window.FX={on:()=>E.on(),off:()=>E.off(),gl:!!E.gl};
let lw=0,lh=0;addEventListener('resize',()=>{if(innerWidth===lw&&Math.abs(innerHeight-lh)<140)return;lw=innerWidth;lh=innerHeight;E.resize()});
if(document.body.classList.contains('fx'))FX.on();
})();
