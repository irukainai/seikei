/* PIGMENT MONOPOLY ― はじめての人向けチュートリアル */
(()=>{
const KEY='inMono.tut';
const K='#1b1b1b',MINT='#d3ead5',RED='#e0313b',GRN='#174a31',CRM='#fbf6ea';
/* ---------- イラスト ---------- */
const die=(x,y,s,n,cls='')=>{const P={1:[[.5,.5]],2:[[.27,.27],[.73,.73]],3:[[.25,.25],[.5,.5],[.75,.75]],4:[[.27,.27],[.73,.27],[.27,.73],[.73,.73]],5:[[.25,.25],[.75,.25],[.5,.5],[.25,.75],[.75,.75]],6:[[.27,.22],[.73,.22],[.27,.5],[.73,.5],[.27,.78],[.73,.78]]}[n];
  return `<g class="${cls}" style="transform-origin:${x+s/2}px ${y+s/2}px"><rect x="${x}" y="${y+4}" width="${s}" height="${s}" rx="${s*.2}" fill="#0003"/><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s*.2}" fill="#fff" stroke="${K}" stroke-width="3"/>${P.map(([a,b])=>`<circle cx="${x+a*s}" cy="${y+b*s}" r="${s*.085}" fill="${n===1?RED:K}"/>`).join('')}</g>`};
const tube=(x,y,h,col,q)=>{const w=h*.36;return `<g><rect x="${x-w/2-3}" y="${y}" width="${w+6}" height="${h*.08}" rx="3" fill="#7d8ea6" stroke="${K}" stroke-width="2.5"/><path d="M${x-w/2} ${y+h*.07}V${y+h-w/2}a${w/2} ${w/2} 0 0 0 ${w} 0V${y+h*.07}" fill="#eaf4ff" stroke="${K}" stroke-width="3"/><path d="M${x-w/2+2} ${y+h*.55}V${y+h-w/2}a${w/2-2} ${w/2-2} 0 0 0 ${w-4} 0V${y+h*.55}z" fill="${col}"/><rect x="${x-w/2+5}" y="${y+h*.14}" width="${w*.16}" height="${h*.5}" rx="3" fill="#fff" opacity=".8"/>${q?`<text x="${x}" y="${y+h*.47}" text-anchor="middle" font-family="Dela Gothic One,sans-serif" font-size="${h*.26}" fill="${K}">?</text>`:''}</g>`};
const house=(x,y,s,c='#3fa35a')=>`<path d="M${x} ${y+s*.45}L${x+s/2} ${y}L${x+s} ${y+s*.45}V${y+s}H${x}z" fill="${c}" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/>`;
const hotel=(x,y,s)=>`<rect x="${x}" y="${y}" width="${s*1.5}" height="${s}" rx="2" fill="${RED}" stroke="${K}" stroke-width="2.5"/><path d="M${x+s*.3} ${y+s*.3}h${s*.2}M${x+s} ${y+s*.3}h${s*.2}M${x+s*.3} ${y+s*.65}h${s*.2}M${x+s} ${y+s*.65}h${s*.2}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
const coin=(x,y,r,t)=>`<g><circle cx="${x}" cy="${y+3}" r="${r}" fill="#0003"/><circle cx="${x}" cy="${y}" r="${r}" fill="#f6c34a" stroke="${K}" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="${r*.7}" fill="none" stroke="#b07d12" stroke-width="1.5"/><text x="${x}" y="${y+r*.36}" text-anchor="middle" font-weight="900" font-size="${r}" fill="#6b4a06">${t||'¥'}</text></g>`;
const pawn=(x,y,c,cls='')=>`<g class="${cls}"><ellipse cx="${x}" cy="${y+22}" rx="13" ry="4" fill="#0004"/><path d="M${x-11} ${y+20}q0-9 6-12a8 8 0 1 1 10 0q6 3 6 12z" fill="${c}" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${x-3}" cy="${y-2}" r="2.2" fill="#fff" opacity=".7"/></g>`;
const deed=(x,y,w,band,t,sub)=>`<g><rect x="${x+3}" y="${y+4}" width="${w}" height="${w*1.25}" rx="6" fill="#0003"/><rect x="${x}" y="${y}" width="${w}" height="${w*1.25}" rx="6" fill="#fff" stroke="${K}" stroke-width="2.5"/><rect x="${x+5}" y="${y+5}" width="${w-10}" height="${w*.38}" rx="3" fill="${band}" stroke="${K}" stroke-width="2"/><text x="${x+w/2}" y="${y+w*.3}" text-anchor="middle" font-family="Dela Gothic One,sans-serif" font-size="${w*.18}" fill="${K}">${t}</text>${[0,1,2].map(i=>`<rect x="${x+10}" y="${y+w*.58+i*w*.16}" width="${w-20}" height="${w*.07}" rx="2" fill="#d9e2dc"/>`).join('')}${sub||''}</g>`;
/* 盤の周回（ミニ盤面） */
function miniBoard(){const n=6,s=34,o=30,cells=[];const col=['#f3c316','#2f7fe0','#c8281b','#3f9a4a','#9c1d7a','#f6f6f1','#1c1c1f','#9a3a1a','#93bde8','#f0602a'];let ci=0;
  const pos=[];for(let i=0;i<n;i++)pos.push([o+(n-1-i)*s,o+(n-1)*s]);for(let i=1;i<n;i++)pos.push([o,o+(n-1-i)*s]);for(let i=1;i<n;i++)pos.push([o+i*s,o]);for(let i=1;i<n-1;i++)pos.push([o+(n-1)*s,o+i*s]);
  pos.forEach(([x,y],i)=>{const corner=[0,n-1,2*n-2,3*n-3].includes(i);cells.push(`<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${corner?MINT:'#fff'}" stroke="${K}" stroke-width="2"/>`+(corner?'':`<rect x="${x+3}" y="${y+3}" width="${s-6}" height="7" fill="${col[ci++%col.length]}"/>`))});
  const [gx,gy]=pos[0];
  return `<rect x="${o-6}" y="${o-6}" width="${n*s+12}" height="${n*s+12}" rx="8" fill="${GRN}" stroke="${K}" stroke-width="3"/>${cells.join('')}
  <rect x="${o+s+6}" y="${o+s+6}" width="${(n-2)*s-12}" height="${(n-2)*s-12}" rx="6" fill="${MINT}"/>
  <path d="M${gx+s-6} ${gy+s/2}h-18m7-7l-7 7 7 7" stroke="${RED}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <g class="t-walk">${pawn(0,0,RED)}</g>`}
const svg=(w,h,inner)=>`<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${inner}</svg>`;
const ICONS=window.__ICON||{};
const ART={
  goal:svg(360,260,`<g transform="translate(70,10) scale(.95)">${miniBoard()}</g>${coin(300,70,20)}${coin(322,104,16)}${coin(40,190,18)}<g class="t-bob">${die(262,170,46,5)}</g>`),
  dice:svg(360,260,`<g class="t-roll1">${die(80,70,92,4)}</g><g class="t-roll2">${die(190,96,92,3)}</g><rect x="104" y="210" width="152" height="34" rx="17" fill="${MINT}" stroke="${K}" stroke-width="2.5"/><text x="180" y="233" text-anchor="middle" font-weight="900" font-size="17" fill="${K}">4＋3＝7 マス進む</text>`),
  buy:svg(360,260,`<g class="t-bob">${tube(70,40,150,'#f3c316',1)}</g>
    <g font-weight="900" font-size="15">${[['PbCrO₄',1],['AgCl',0],['CuS',0],['Fe(OH)₃',0]].map(([t,ok],i)=>`<g class="t-ch" style="animation-delay:${.15*i}s"><rect x="150" y="${36+i*46}" width="180" height="36" rx="18" fill="${ok?'#3fa35a':'#fff'}" stroke="${K}" stroke-width="2.5"/><text x="240" y="${59+i*46}" text-anchor="middle" fill="${ok?'#fff':K}">${t}${ok?'  ✓':''}</text></g>`).join('')}</g>
    <text x="70" y="235" text-anchor="middle" font-weight="900" font-size="15" fill="${K}">黄色の沈殿は？</text>`),
  rent:svg(360,260,`${pawn(70,120,'#3aa0ff')}<g>${deed(130,40,110,'#f3c316','PbCrO₄')}</g>${pawn(290,70,RED)}
    <path d="M100 150 Q180 220 270 120" stroke="${K}" stroke-width="3" fill="none" stroke-dasharray="6 6" class="t-dash"/><path d="M262 112l10 8-12 4" fill="none" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
    <g class="t-fly">${coin(150,190,16)}${coin(185,206,16)}</g><rect x="150" y="226" width="130" height="28" rx="14" fill="${RED}" stroke="${K}" stroke-width="2"/><text x="215" y="245" text-anchor="middle" font-weight="900" font-size="15" fill="#fff">家賃を払う</text>`),
  build:svg(360,260,`${[0,1,2].map(i=>deed(26+i*58,60,70,'#2f7fe0','',`<text x="${61+i*58}" y="${93}" text-anchor="middle" font-family="Dela Gothic One,sans-serif" font-size="11" fill="#fff">青</text>`)).join('')}
    <path d="M214 120h24m-9-9 9 9-9 9" stroke="${K}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <g class="t-pop" style="animation-delay:.0s">${house(252,72,28)}</g><g class="t-pop" style="animation-delay:.25s">${house(286,72,28)}</g><g class="t-pop" style="animation-delay:.5s">${house(252,108,28)}</g><g class="t-pop" style="animation-delay:.75s">${house(286,108,28)}</g>
    <path d="M300 150v18m-8-8 8 8 8-8" stroke="${K}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g class="t-pop" style="animation-delay:1.1s">${hotel(258,176,40)}</g>
    <text x="113" y="200" text-anchor="middle" font-weight="900" font-size="15" fill="${K}">同じ色を全部そろえる</text>`),
  spec:svg(360,260,`${[['rr','分析試薬','鉄道'],['ch','反応カード','チャンス'],['cc','試薬棚','共同基金'],['jail','器具洗浄室','刑務所']].map(([k,a,b],i)=>{const x=20+(i%2)*170,y=18+Math.floor(i/2)*120;
      return `<g class="t-ch" style="animation-delay:${i*.12}s"><rect x="${x}" y="${y}" width="150" height="104" rx="14" fill="#fff" stroke="${K}" stroke-width="2.5"/><g transform="translate(${x+50},${y+8}) scale(1.55)">${ICONS[k]}</g><text x="${x+75}" y="${y+80}" text-anchor="middle" font-weight="900" font-size="15" fill="${K}">${a}</text><text x="${x+75}" y="${y+97}" text-anchor="middle" font-weight="700" font-size="12" fill="#4f6f59">＝${b}</text></g>`}).join('')}`),
  money:svg(360,260,`${deed(40,40,100,'#c8281b','Fe₂O₃')}<g transform="rotate(-12 90 100)"><rect x="40" y="88" width="100" height="30" rx="4" fill="${RED}" opacity=".92"/><text x="90" y="109" text-anchor="middle" font-family="Dela Gothic One,sans-serif" font-size="16" fill="#fff">抵当</text></g>
    <path d="M160 110h40m-10-10 10 10-10 10" stroke="${K}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g class="t-fly">${coin(250,90,22)}${coin(285,120,22)}${coin(240,140,22)}</g>
    <rect x="40" y="200" width="280" height="40" rx="20" fill="${MINT}" stroke="${K}" stroke-width="2.5"/><text x="180" y="226" text-anchor="middle" font-weight="900" font-size="15" fill="${K}">払えなければ破産 → 最後の1人が勝ち</text>`),
  again:svg(360,260,`${deed(40,40,110,'#f3c316','PbCrO₄')}<g class="t-bob">${tube(250,40,150,'#f3c316',0)}</g><text x="250" y="230" text-anchor="middle" font-weight="900" font-size="22" fill="${K}">何色？</text><path d="M168 110h40m-10-10 10 10-10 10" stroke="${K}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
  study:svg(360,260,`<rect x="30" y="30" width="140" height="190" rx="16" fill="#fff" stroke="${K}" stroke-width="2.5"/><text x="100" y="62" text-anchor="middle" font-family="Dela Gothic One,sans-serif" font-size="20" fill="${K}">予習</text>${[0,1,2].map(i=>`<rect x="48" y="${82+i*42}" width="104" height="30" rx="8" fill="${['#f3c316','#2f7fe0','#9a3a1a'][i]}" stroke="${K}" stroke-width="2"/>`).join('')}
    <rect x="190" y="30" width="140" height="190" rx="16" fill="#2a1812" stroke="${K}" stroke-width="2.5"/><g class="t-spin" style="transform-origin:260px 120px">${[[0,-38],[33,19],[-33,19],[0,0]].map(([dx,dy],i)=>`<line x1="260" y1="120" x2="${260+dx}" y2="${120+dy}" stroke="#ddd" stroke-width="5"/>`).join('')}${[[0,-38,'#d8261f'],[33,19,'#d8261f'],[-33,19,'#d8261f'],[0,0,'#c8794a']].map(([dx,dy,c])=>`<circle cx="${260+dx}" cy="${120+dy}" r="${dx||dy?13:18}" fill="${c}" stroke="#0006" stroke-width="2"/>`).join('')}</g><text x="260" y="200" text-anchor="middle" font-weight="900" font-size="14" fill="#fbf1e7">立体構造</text>`)};
/* ---------- ステップ ---------- */
const FULL=[
  ['goal','モノポリーってどんなゲーム？','サイコロを振って盤をぐるぐる回り、<b>土地を買って家賃をもらう</b>ゲーム。お金が尽きた人から脱落し、<b>最後まで残った人が勝ち</b>。'],
  ['dice','サイコロを振って進む','2個のサイコロの合計だけ進む。<b>スタートを通るたびに ¥200</b> もらえる。<b>ゾロ目</b>ならもう一度振れる（3回連続だと器具洗浄室へ）。'],
  ['buy','土地を買う（ここが化学！）','マスには<b>色だけ</b>見えていて物質名は「?」。止まったら<b>その色の物質を4択</b>で当てる。正解なら定価、<b>外れたら20%増し</b>の代金で買える。買わなければ<b>競売</b>になる。'],
  ['rent','家賃を払う・もらう','他の人の土地に止まったら<b>家賃を払う</b>（物質の色を答えて、外すと<b>家賃20%増し</b>）。自分の土地に誰かが止まれば<b>家賃がもらえる</b>。土地を多く持つほど有利。'],
  ['build','色をそろえて家を建てる','同じ色グループを<b>全部</b>持つと家賃が2倍。さらに<b>家（4軒まで）→ホテル</b>を建てると家賃がどんどん上がる。家は<b>均等に</b>建てるルール。'],
  ['spec','特別なマス','<b>分析試薬</b>は持つ数で家賃アップ（公式の鉄道）。<b>装置</b>はサイコロの目で家賃（公共会社）。<b>反応カード・試薬棚</b>はカードを引く。<b>器具洗浄室</b>は刑務所。'],
  ['money','お金が足りないとき','家を売る・土地を<b>抵当</b>に入れてお金をつくれる。それでも払えなければ<b>破産</b>。'],
  ['again','もう一度止まると…','名前がわかった土地にまた止まると、今度は<b>その物質の色</b>を4択で答える。遊ぶほど色が覚えられる！'],
  ['study','勉強モードもある','ホームの<b>予習</b>では物質の色・反応式を一覧で確認できる。カードの<b>「立体構造を見る」</b>で結晶や錯イオンを3Dで見られる。']];
const SHORT=[2,7,8,5];/* 経験者向け：このゲームならではのところだけ */
/* ---------- 画面 ---------- */
const CSS=`#tut{position:fixed;inset:0;z-index:500;display:grid;place-items:center;padding:16px;background:#0d2a1bcc;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);opacity:0;transition:opacity .25s;font-family:var(--maru,'Zen Maru Gothic',system-ui,sans-serif)}
#tut.on{opacity:1}
#tut .tb{position:relative;width:min(520px,100%);max-height:calc(100dvh - 32px);overflow:auto;background:${CRM};color:#17321f;border:3px solid ${K};border-radius:26px;box-shadow:0 10px 0 ${K},0 30px 60px #0008;padding:22px 22px 18px;transform:translateY(14px) scale(.97);transition:transform .35s cubic-bezier(.2,1.4,.4,1)}
#tut.on .tb{transform:none}
#tut .art{background:${MINT};border:2.5px solid ${K};border-radius:18px;padding:6px;margin-bottom:14px;background-image:radial-gradient(#17321f14 1.2px,transparent 1.4px);background-size:16px 16px}
#tut .art svg{display:block;width:100%;height:auto;max-height:34vh}
#tut .st{display:flex;align-items:center;justify-content:space-between;font:900 12px/1 var(--maru);color:#4f6f59;letter-spacing:.08em;margin-bottom:6px}
#tut h2{margin:0 0 8px;font:400 clamp(21px,5.4vw,27px)/1.25 var(--dela,'Dela Gothic One',sans-serif);color:${K}}
#tut p{margin:0;font-size:15.5px;line-height:1.75;font-weight:700}#tut p b{color:${RED}}
#tut .dots{display:flex;gap:6px;justify-content:center;margin:16px 0 12px}#tut .dots i{width:8px;height:8px;border-radius:99px;background:#17321f33;transition:.25s}#tut .dots i.on{width:22px;background:${RED}}
#tut .acts{display:flex;gap:10px}#tut .acts button{flex:1;min-height:50px;border-radius:99px;border:2.5px solid ${K};font:900 16px/1 var(--maru);cursor:pointer;background:#fff;color:${K};box-shadow:0 4px 0 ${K};transition:transform .1s,box-shadow .1s}
#tut .acts button:active{transform:translateY(3px);box-shadow:0 1px 0 ${K}}#tut .acts .pri{background:${RED};color:#fff}#tut .acts .gh{flex:.55;background:transparent;border-color:transparent;box-shadow:none;color:#4f6f59;text-decoration:underline}
#tut .skip{border:0;background:none;font:800 13px var(--maru);color:#4f6f59;cursor:pointer;padding:4px 2px;letter-spacing:0}
#tut .ask h2{text-align:center;margin-top:4px}#tut .ask p{text-align:center}
#tut .big2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:18px}
#tut .big2 button{display:grid;place-items:center;gap:6px;padding:16px 8px 14px;border-radius:20px;border:2.5px solid ${K};background:#fff;box-shadow:0 5px 0 ${K};cursor:pointer;font:900 17px/1.2 var(--maru);color:${K};transition:transform .1s,box-shadow .1s}
#tut .big2 button:active{transform:translateY(4px);box-shadow:0 1px 0 ${K}}#tut .big2 svg{width:64px;height:64px}#tut .big2 small{font-size:12px;color:#4f6f59;font-weight:800}
#tut .big2 .no{background:${RED};color:#fff}#tut .big2 .no small{color:#ffe3e5}
#tut .pane{animation:tIn .35s ease both}@keyframes tIn{from{opacity:0;transform:translateX(18px)}}
#tut .t-bob{animation:tBob 2.4s ease-in-out infinite}@keyframes tBob{50%{transform:translateY(-8px)}}
#tut .t-roll1{animation:tRoll 2.6s cubic-bezier(.3,1.5,.5,1) infinite;transform-box:fill-box;transform-origin:center}#tut .t-roll2{animation:tRoll 2.6s .12s cubic-bezier(.3,1.5,.5,1) infinite;transform-box:fill-box;transform-origin:center}
@keyframes tRoll{0%{transform:translateY(-60px) rotate(-200deg);opacity:0}25%{transform:none;opacity:1}85%{transform:none;opacity:1}100%{transform:translateY(6px);opacity:0}}
#tut .t-walk{animation:tWalk 6s linear infinite}
@keyframes tWalk{0%{transform:translate(182px,170px)}22%{transform:translate(12px,170px)}25%{transform:translate(12px,170px)}47%{transform:translate(12px,0)}50%{transform:translate(12px,0)}72%{transform:translate(182px,0)}75%{transform:translate(182px,0)}97%,100%{transform:translate(182px,170px)}}
#tut .t-ch{animation:tCh .5s cubic-bezier(.2,1.5,.4,1) both;transform-box:fill-box;transform-origin:center}@keyframes tCh{from{opacity:0;transform:scale(.6)}}
#tut .t-pop{animation:tPop 3.2s cubic-bezier(.2,1.6,.4,1) infinite both;transform-box:fill-box;transform-origin:center bottom}@keyframes tPop{0%{transform:scale(0)}15%,90%{transform:none}100%{transform:scale(0)}}
#tut .t-fly{animation:tFly 2.2s ease-in-out infinite}@keyframes tFly{0%{transform:translate(-60px,-50px);opacity:0}30%{opacity:1}100%{transform:translate(40px,-20px);opacity:0}}
#tut .t-dash{animation:tDash 1s linear infinite}@keyframes tDash{to{stroke-dashoffset:-24}}
#tut .t-spin{animation:tSpin 6s linear infinite}@keyframes tSpin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){#tut *{animation:none!important}}`;
let el,steps,i=0;
function shell(html){if(!document.getElementById('tutcss')){const s=document.createElement('style');s.id='tutcss';s.textContent=CSS;document.head.appendChild(s)}
  if(!el){el=document.createElement('div');el.id='tut';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.body.appendChild(el);requestAnimationFrame(()=>el.classList.add('on'))}
  el.innerHTML=`<div class="tb">${html}</div>`}
function close(){try{localStorage.setItem(KEY,'1')}catch(e){}if(!el)return;el.classList.remove('on');const e=el;el=null;setTimeout(()=>e.remove(),260)}
function ask(){shell(`<div class="ask pane"><div class="art">${ART.goal}</div><h2>ようこそ！<br>モノポリーを遊んだことはある？</h2><p>はじめてなら、遊び方を1分で案内するよ。</p>
  <div class="big2"><button class="yes" data-a="yes"><svg viewBox="0 0 64 64">${die(8,8,48,6)}</svg>ある<small>化学ルールだけ見る</small></button><button class="no" data-a="no"><svg viewBox="0 0 64 64"><g transform="translate(32 30) scale(1.7) translate(-32 -30)">${pawn(32,22,'#fff')}</g></svg>ない・うろおぼえ<small>チュートリアルへ</small></button></div>
  <div class="acts" style="margin-top:12px"><button class="gh" style="flex:1" data-a="later">あとで（ホームの「遊び方」からいつでも見られる）</button></div></div>`);
  el.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;if(a==='later')return close();steps=a==='no'?FULL:SHORT.map(k=>FULL[k]);i=0;show()}}
function show(){const s=steps[i],last=i===steps.length-1;
  shell(`<div class="pane"><div class="art">${ART[s[0]]}</div><div class="st"><span>STEP ${i+1} / ${steps.length}</span><button class="skip" data-a="skip">スキップ ✕</button></div><h2>${s[1]}</h2><p>${s[2]}</p></div>
  <div class="dots">${steps.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>
  <div class="acts">${i?'<button data-a="back">← もどる</button>':''}<button class="pri" data-a="${last?'done':'next'}">${last?'ゲームを始めよう！':'つぎへ →'}</button></div>`);
  el.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;if(a==='next'){i++;show()}else if(a==='back'){i--;show()}else close()}}
addEventListener('keydown',e=>{if(!el)return;if(e.key==='Escape')close();else if(steps&&el.querySelector('.st')){if(e.key==='ArrowRight'&&i<steps.length-1){i++;show()}else if(e.key==='ArrowLeft'&&i>0){i--;show()}}});
window.Tut={open(){ask()}};
function boot(){let seen=false;try{seen=localStorage.getItem(KEY)==='1'}catch(e){}if(!seen)setTimeout(ask,450)}
if(document.readyState!=='loading')boot();else addEventListener('DOMContentLoaded',boot);
})();
