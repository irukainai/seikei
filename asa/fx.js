/* 幻想テーマ：オーロラ・星・流れ星・光の粒・月・霧の山 */
(()=>{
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
window.FX={
  on(){if(on)return;on=true;document.body.prepend(cv);resize();lastT=performance.now();if(reduce)frame(lastT);else raf=requestAnimationFrame(loop);
    tintT=setInterval(()=>{paintBG()},10*60e3)},
  off(){on=false;cancelAnimationFrame(raf);clearInterval(tintT);cv.remove()}
};
let lw=0,lh=0;addEventListener('resize',()=>{if(!on)return;if(innerWidth===lw&&Math.abs(innerHeight-lh)<140)return;lw=innerWidth;lh=innerHeight;resize()});
if(document.body.classList.contains('fx'))FX.on();
})();
