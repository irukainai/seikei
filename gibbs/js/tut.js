// チュートリアル：図解スライド（tour）と、ステージ1の1手ずつの誘導（guide）
import { Battle, EDGE } from './battle.js';
import { SEC, STAGES } from './data.js';
import { DEX } from './dex.js';
import { AT, ico } from './attr.js';
import { sfx } from './sfx.js';

export const TV = 2, DECK = ['h2o', 'ch4', 'hcl', 'naoh', 'br2'];
const f = id => `<span class="f">${DEX[id].f}</span>`;

export function makeTut(c) { // c: main.js から渡される道具
  const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  const P = (x, y, z = 0) => { const p = c.G.project(x, y, z); return [p[0] / c.k, p[1] / c.k]; };
  const uBox = (u, m = 1) => { const [x, y] = P(u.x, u.y, u.z), s = u.sp.size * c.H / c.G.view.h * .62 * m + 6; return { x: x - s, y: y - s - 8, w: s * 2, h: s * 2 + 8, r: 16 }; };
  const eBox = (sel, p = 5) => { const e = c.ui.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(), a = c.loc({ clientX: r.left, clientY: r.top }), b = c.loc({ clientX: r.right, clientY: r.bottom }); return { x: Math.min(a[0], b[0]) - p, y: Math.min(a[1], b[1]) - p, w: Math.abs(a[0] - b[0]) + p * 2, h: Math.abs(a[1] - b[1]) + p * 2, r: 14 }; };
  const arrow = (a, b, o = {}) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, q = o.bend == null ? .18 : o.bend, mx = (a[0] + b[0]) / 2 - dy * q, my = (a[1] + b[1]) / 2 + dx * q; return `<path class="${o.dash ? 'dash' : ''}" d="M${a}Q${mx} ${my} ${b}" fill="none" stroke="#02040c" stroke-width="8" stroke-linecap="round"/><path class="${o.dash ? 'dash' : ''}" d="M${a}Q${mx} ${my} ${b}" fill="none" stroke="${o.c || '#dbe8ff'}" stroke-width="4" stroke-linecap="round" marker-end="url(#tah${o.c ? o.c.slice(1) : ''})"/>`; };
  const defs = cs => `<defs>${['#dbe8ff', ...cs].map((k, i) => `<marker id="tah${i ? k.slice(1) : ''}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${k}"/></marker>`).join('')}</defs>`;

  // ================= 図解スライド =================
  let sl = 0, st = null;
  const put = (id, team, x, sec, o = {}) => { const u = c.B.make(id, team, x, { mul: 1, sec }); u.mode = 'walk'; u.z = 0; u.oy = 0; u.y = c.B.yOf(u, u.sec); u.hold = o.hold == null ? 1 : o.hold; u.imm = 1; u.pin = 1e9; if (team) u.atk = 2; else u.atk = o.atk || 2; return u; };
  const SL = [
    { t: '右の拠点を壊せば勝ち', d: 'カードから分子を出すと、自動で右へ進んで戦う。<b>右の赤い拠点の体力を0にすれば勝ち。</b>左の青い拠点を壊されたら負け。', wide: 1,
      in(B) { put('h2o', 0, -9, 1, { hold: 0 }); put('ch4', 0, -10, 0, { hold: 0 }); put('naoh', 0, -11, 2, { hold: 0 }); put('co2', 1, 8, 0); put('hcooh', 1, 9, 1); }, every: 9,
      mk: () => ({ L: [[-13.4, 5.3, '自分の拠点', '#86c2ff'], [13.4, 5.3, '敵の拠点', '#ff5d74']], A: [[P(-7, 1.7), P(6, 1.7), { bend: 0 }]] }) },
    { t: '戦場は3つの段', d: '上から<b class="st0">気体</b><b class="st1">液体</b><b class="st2">固体</b>。分子は、<b>25℃での状態と同じ段</b>に出る。敵も同じ。', lanes: 1,
      in() { put('ch4', 0, -3.4, 0); put('h2o', 0, -3.4, 1); put('naoh', 0, -3.4, 2); put('co2', 1, 3.4, 0); put('hcooh', 1, 3.4, 1); put('caco3', 1, 3.4, 2); },
      mk: () => ({ L: [[-1.2, 3.3, 'メタンは気体', c.sec()[0]], [-1.2, 0, '水は液体', c.sec()[1]], [-.9, -3.6, 'NaOHは固体', c.sec()[2]], [5.4, 4.6, 'ここが敵', '#ff5d74']] }) },
    { t: '殴る分子は、同じ段だけ', d: `殴って戦う分子は、<b>同じ段の敵にしか届かない</b>。敵が上の段なら、気体の分子を出す。<div class="cx">${'@ch4'}<span>カードの色文字が<br>出る段<br><i class="st st0">気</i><i class="st st1">液</i><i class="st st2">固</i></span></div>`, lanes: 1,
      in() { put('ch4', 0, -1.1, 0, { hold: 0, atk: 2 }); put('co2', 1, .8, 0, { hold: 0 }); put('h2o', 0, .5, 1); },
      mk: () => ({ L: [[-3.6, 3.4, '届く', '#86c2ff'], [2.6, 1.6, '届かない', '#ff5d74']], A: [[P(.6, .75), P(.9, 2.3), { bend: 0, dash: 1, c: '#ff5d74' }]] }) },
    { t: '撃つ分子は、段を越える', d: `HCl、NaOH、NH₃などは<b>どの段の敵にも届く</b>。固体の段のNaOHが、気体のCO₂にOH⁻を撃って中和させる。困ったら長距離型を後ろに置く。`, lanes: 1, every: 2.6,
      in() { st.a = put('naoh', 0, -4, 2); st.b = put('co2', 1, 3, 0); }, tick() { st.a.a = 1; c.B.strike(st.a, st.b); },
      mk: () => ({ L: [[-1.4, -4.1, 'NaOHは下の段', '#4a8dff']], A: [[P(-3.2, -2.5), P(1.9, 2.8), { bend: -.16, dash: 1, c: '#4a8dff' }]] }) },
    { t: '頭の上の印が属性', d: `反対の属性を当てると<b>1.5倍</b>。同じ属性だと0.7倍に減る。<br><b>酸は＋（H⁺）、塩基は−（OH⁻）。</b><br><b>酸化剤はe⁻を受けとる矢印、還元剤はe⁻をわたす矢印。</b>`, lanes: 0,
      in() { put('co2', 1, -3.1, 0); put('hcooh', 1, 0, 0); put('cl2', 1, 3.1, 0); },
      mk: () => ({ L: [[-3.1, 1.9, '酸', AT.acid.c], [0, 1.9, '酸・還元剤', AT.red.c], [3.1, 1.9, '酸化剤', AT.ox.c]] }),
      html: () => { const r = (a, x, b, y) => `<div><span>${ico(a, 26)}<b>${AT[a].n}</b><img src="${c.thumb(x)}" alt="">${f(x)}</span><i>⇄<small>×1.5</small></i><span>${ico(b, 26)}<b>${AT[b].n}</b><img src="${c.thumb(y)}" alt="">${f(y)}</span></div>`; return `<div class="tat glass">${r('acid', 'hcl', 'base', 'naoh')}${r('ox', 'br2', 'red', 'al')}</div>`; } },
    { t: '式が出たら反応成功', d: '決まった組み合わせが当たると<b>化学反応</b>が起きて大ダメージ。中和は爆発、酸化還元は放電が隣の敵へ広がる。酸の敵には、まず塩基を試そう。', lanes: 1, every: 3.4,
      in() { st.a = put('naoh', 0, -4.6, 2); st.g = [-.2, 1.6, 3.4].map((x, i) => put('hcooh', 1, x, 1)); }, upd(dt) { const B = c.B; for (const u of B.units) if (u.prod && u.age > .9) { u.dead = true; c.V.fx.fade(u); } st.g.forEach((u, i) => { if (!u.dead) return; u.gone = (u.gone || 0) + dt; if (u.gone > 1.1) { const n = put('hcooh', 1, u.x, 1); n.mode = 'spawn'; n.mt = 0; st.g[i] = n; } }); }, tick() { const B = c.B; if (st.g.some(u => u.dead)) return; st.g.forEach(u => { u.imm = 0; u.hp = 60; }); st.a.a = 1; st.a.atk = 90; B.strike(st.a, st.g[1]); } },
    { t: '温度で段を移る', d: '右端の温度計のつまみを動かすと、<b>沸点や融点を超えた分子が、敵も味方も段を移る</b>。水は100℃で上の段へ。25℃から離すとkJが減るので、使ったら戻す。', lanes: 1, every: 4,
      in(B) { st.w = put('h2o', 0, -2, 1); st.h = put('br2', 0, 1.6, 1); st.w.pin = st.h.pin = 0; st.on = 0; }, tick() { st.on ^= 1; c.B.setTemp(st.on ? 110 : 25); st.w.pin = st.h.pin = 0; }, first: 1.6,
      mk: () => ({ L: [[-2, c.B.T > 100 ? 5 : 1.35, '水　沸点100℃', c.sec()[1]], [1.9, c.B.T > 59 ? 5 : 1.35, '臭素　沸点59℃', '#ff8a5a']] }), html: () => '<div class="tT"></div>', live: 1 },
  ];
  function tour(i = 0) {
    sl = i; const s = SL[i], B = new Battle(0, DECK, {}, 'knall', c.V.fx); c.setB(B); B.waves = []; B.e = 9999; B.charge = 0; c.V.reset(); st = { t: s.first != null ? (s.every || 0) - s.first : (s.every || 0) - .9 }; c.G.temp = 25; c.G.bmat.forEach(m => { m.uL.value = 1; m.uHit.value = 0; }); s.in(B);
    c.ui.innerHTML = `<div id="tour" class="scr"><svg class="tov"></svg><div class="tlb"></div>${s.lanes ? SEC.map(q => `<div class="tl st${q.id}">${q.name}</div>`).join('') : ''}${s.html ? s.html() : ''}<div id="pops"></div>
      <div class="tp glass"><div class="tn">${SL.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div><h2>${s.t}</h2><div class="tx">${s.d.replace(/@(\w+)/, (_, id) => c.card(id, { at: 'tabindex="-1"' }))}</div><div class="tbn">${i ? '<button class="btn" data-b>戻る</button>' : '<button class="btn" data-s>とばす</button>'}<button class="btn p" data-n>${i === SL.length - 1 ? 'やってみる' : '次へ'}</button></div></div></div>`;
    c.setHud({ pops: c.ui.querySelector('#pops'), r: c.ui.firstElementChild }); c.layout(true); marks();
    const q = (k, g) => { const e = c.ui.querySelector(k); if (e) e.onclick = () => { sfx.play('tap'); g(); }; };
    q('[data-n]', () => i === SL.length - 1 ? c.go('battle', { no: 0, tut: 1 }) : tour(i + 1)); q('[data-b]', () => tour(i - 1)); q('[data-s]', () => c.go('battle', { no: 0, tut: 1 }));
  }
  function marks() {
    const s = SL[sl], m = s.mk ? s.mk() : {}, cs = [...new Set((m.A || []).map(a => a[2] && a[2].c).filter(Boolean))], sv = c.ui.querySelector('.tov'); if (!sv) return; sv.setAttribute('viewBox', `0 0 ${c.W} ${c.H}`); sv.innerHTML = defs(cs) + (m.A || []).map(a => arrow(...a)).join('');
    c.ui.querySelector('.tlb').innerHTML = (m.L || []).map(l => { const [x, y] = P(l[0], l[1]); return `<span style="left:${Math.min(c.W - 52, Math.max(332, x))}px;top:${y}px;--c:${l[3]}">${l[2]}</span>`; }).join('');
    c.ui.querySelectorAll('.tl').forEach((e, i) => { e.style.top = P(0, SEC[i].y)[1] - 14 + 'px'; });
  }
  let mt = 0;
  function tourFrame(dt) {
    const s = SL[sl], B = c.B; B.charge = 0; B.e = 9999; if (s.every) { st.t += dt; if (st.t >= s.every) { st.t = 0; if (s.tick) s.tick(); else tour(sl); if (c.B !== B) return; } } if (s.upd) s.upd(dt);
    B.step(Math.min(dt, 1 / 30)); c.V.draw(B, dt); mt -= dt; if (mt < 0 || s.live) { mt = .15; marks(); } const tT = c.ui.querySelector('.tT'); if (tT) { const v = Math.round(B.T); if (tT.dataset.v !== '' + v) { tT.dataset.v = v; const q = (v + 100) / 300 * 100; tT.innerHTML = `<div class="tb2"><i style="height:${q}%"></i><u style="bottom:66.7%">100</u><u style="bottom:41.7%">25</u></div><b style="color:${v > 45 ? '#ff6a4a' : '#dbe8ff'}">${v}℃</b>`; } }
  }

  // ================= ステージ1の誘導 =================
  let T = null;
  const foe = id => c.B.units.find(u => u.team === 1 && u.id === id && !u.dead), mine = id => { const l = c.B.units.filter(u => u.team === 0 && u.id === id && !u.dead); return l[l.length - 1]; };
  const add = (id, x = EDGE, o = {}) => { const u = c.B.make(id, 1, x, { mul: 1, hp: o.hp || 400 }); u.atk = 6; u.imm = 1; u.z = 0; c.V.fx.spawn(u); return u; };
  const cd = i => `.dk .card:nth-child(${i + 1})`, need = n => { c.B.e = Math.max(c.B.e, n); };
  const lane = s => { const [x, y] = P(-EDGE + 2.6, SEC[s].y); return [x, y]; }, mid = b => [b.x + b.w / 2, b.y + b.h / 2], top = b => [b.x + b.w / 2, b.y - 4];
  const SC = c.sec, YB = [[5.3, 1.75], [1.55, -1.65], [-1.8, -5.1]], band = s => { const a = P(-EDGE - 1.6, YB[s][0]), b = P(EDGE - .4, YB[s][1]); return { x: 3, y: Math.max(24, a[1]), w: b[0] - 3, h: b[1] - Math.max(24, a[1]), r: 14, c: SC()[s], band: 1, t: ['上の段（気体）', 'まん中の段（液体）', '下の段（固体）'][s] }; }, ty = T => 78 + (200 - T) / 300 * (c.H - 202);
  const hit = id => { const u = foe(id); return !u || u.hp < u.max; };
  const STEP = [
    { on() { add('co2'); }, play: () => !foe('co2') || foe('co2').x < 9.6 },
    { ask: `敵の${f('co2')}は気体なので、<b class="st0">上の段</b>を進んでくる。<br>同じ気体の${f('ch4')}を出そう`, on: () => need(75), H: () => [eBox(cd(1)), band(0), uBox(foe('co2'))], A: () => [[top(eBox(cd(1))), lane(0), { bend: -.2, dash: 1, c: SC()[0] }]], gate: cd(1), done: () => mine('ch4') },
    { play: () => hit('co2'), t: 12 }, { play: () => false, t: 1 },
    { on() { add('hcooh'); }, play: () => !foe('hcooh') || foe('hcooh').x < 9.4 },
    { ask: `<b class="st1">まん中の段</b>に、液体の${f('hcooh')}が来た。<br>上の段の${f('ch4')}では届かない。<br>液体の${f('br2')}（臭素）を出そう`, on: () => need(120), H: () => [eBox(cd(4)), band(1), uBox(foe('hcooh'))], A: () => [[top(eBox(cd(4))), lane(1), { bend: -.2, dash: 1, c: SC()[1] }]], gate: cd(4), done: () => mine('br2') },
    { play: () => hit('hcooh'), t: 12 }, { on() { const x = foe('hcooh') ? foe('hcooh').x : 2; add('co2', Math.min(EDGE, x + 3.5)); add('co2', Math.min(EDGE, x + 5)); }, play: () => false, t: 1.2 },
    { ask: `臭素は${ico('ox', 16)}<b style="color:${AT.ox.c}">酸化剤</b>。ギ酸から<b>電子e⁻をうばった</b>。<br>この<b>酸化還元</b>は、放電がまわりの敵へ広がる`, H: () => [], next: 1, pos: [.5, 238] },
    { ask: `頭の上の印が属性。${ico('acid', 16)}は<b style="color:${AT.acid.c}">酸</b>の印。<br><b>ギ酸をタップ</b>して、弱点を見よう`, H: () => [uBox(foe('hcooh'), 1.15)], gate: 'foe', id: 'hcooh', done: () => c.insp() },
    { ask: `タップすると時間が止まり、効く分子が分かる。<br>酸には<b style="color:${AT.base.c}">塩基</b>の${f('naoh')}が一番効く`, H: () => [eBox('.insp .ir', 2), eBox('.insp', 2)], next: 1, out: () => c.closeInsp() },
    { ask: `${f('naoh')}は固体なので<b class="st2">下の段</b>に出る。<br>長距離型だから、<b>どの段の敵にも</b>OH⁻が届く。出そう`, on: () => need(200), H: () => [eBox(cd(3)), band(2), uBox(foe('hcooh'))], A: () => [[top(eBox(cd(3))), [lane(2)[0], lane(2)[1] + 10], { bend: -.2, dash: 1, c: SC()[2] }], [[lane(2)[0] + 24, lane(2)[1] - 8], mid(uBox(foe('hcooh'))), { bend: -.14, dash: 1, c: '#4a8dff' }]], pos: [.5, 72], gate: cd(3), done: () => mine('naoh') },
    { play: () => c.B.log.has('hcooh+OH') || c.B.log.has('co2+OH'), t: 22, boom: 1 }, { play: () => false, t: .75, slow: 1 },
    { ask: `<b>中和</b>が起きて、まわりの敵もまとめて吹き飛んだ。<br><span class="f" style="font-size:18px">HCOOH + NaOH → HCOONa + H<sub>2</sub>O</span><br>戦場に式が出たら、反応成功`, H: () => [], next: 1, pos: [.5, 238] },
    { ask: 'kJは時間でたまる。<b>反応炉を強化</b>すると、たまるのが速くなる', on: () => need(c.B.upCost), H: () => [eBox('.en')], gate: '.en .u', done: () => c.B.elv > 1 },
    { on() { for (const x of [0, 1.8, 3.4]) add('co2', EDGE - x, { hp: 420 }); }, play: () => false, t: 1.6 },
    { ask: `上の段に敵が増えた。<b>液体の水を、上の段へ送ろう</b>。<br>まず${f('h2o')}を出す`, on: () => need(50), H: () => [eBox(cd(0)), band(0)], gate: cd(0), n0: () => c.B.units.filter(u => u.id === 'h2o' && !u.prod).length, done: s => c.B.units.filter(u => u.id === 'h2o' && !u.prod).length > s.v },
    { play: () => mine('h2o') && mine('h2o').x > -9.5, t: 5 },
    { ask: '水の沸点は100℃。<b>つまみを100より上へ</b>動かすと、水蒸気になって上の段へ移る', on: () => need(260), H: () => [eBox('.th', 2), ...(mine('h2o') ? [uBox(mine('h2o'))] : [])], A: () => mine('h2o') ? [[top(uBox(mine('h2o'))), P(mine('h2o').x, 3.1), { bend: 0, dash: 1, c: SC()[0] }], [[c.W - 80, ty(25)], [c.W - 80, ty(118)], { bend: 0 }]] : [], gate: '.th', done: () => c.B.Tset >= 102 && !c.thDown() },
    { play: () => c.B.T > 101 && (!mine('h2o') || mine('h2o').sec === 0 && mine('h2o').mode === 'walk'), t: 6, e: 200 }, { play: () => false, t: .3, e: 200 },
    { ask: `水が沸騰して、<b class="st0">上の段</b>へ上がった。<br>敵も味方も、沸点や融点を超えると段を移る`, H: () => [band(0), ...c.B.units.filter(u => u.team === 0 && u.sec === 0 && !u.prod).map(u => uBox(u))], next: 1 },
    { ask: '室温から離れている間は<b>kJが減り続ける</b>。<br>右上の<b>25℃ボタン</b>を押すと、ちょうど25℃に戻る', H: () => [eBox('.r25'), eBox('.en')], A: () => [[[c.W - 150, 74], [c.W - 74, 48], { bend: 0 }]], gate: '.th,.r25', done: () => c.B.Tset === 25 && !c.thDown() },
    { play: () => c.B.T < 60, t: 4 },
    { on() { c.B.charge = 1; if (c.B.units.filter(u => u.team === 1 && u.sec === 0).length < 2) for (const x of [6, 8, 10]) add('co2', x, { hp: 300 }); for (const u of c.B.units) if (u.team === 1) u.imm = 0; }, play: () => false, t: .5 },
    { ask: '右下の輪が満ちたら<b>必殺技</b>。<br>水素爆鳴気で、上の段の敵をまとめて爆破しよう', on: () => { c.B.charge = 1; }, H: () => [eBox('.spb'), band(0)], gate: '.spb', done: () => c.B.charge < 1 },
    { play: () => false, t: 2.3 },
    { ask: '最後は<b>右の拠点</b>。体力を0にすれば勝ち。<br>ここからは自由に出撃しよう。<br>迷ったら、敵をタップして弱点を見る', H: () => [eBox('.bh.e', 4), (() => { const a = P(EDGE - .2, 5), b = P(EDGE + 3.4, -5); return { x: a[0], y: a[1], w: Math.min(c.W - 4, b[0]) - a[0], h: b[1] - a[1], r: 18 }; })()], next: 1, last: 1 },
  ];
  function guide() { const B = c.B; T = { i: -1, t: 0, ask: null }; B.waves = []; B.base[1].hp = B.base[1].max = 2400; B.e = 40; c.ui.querySelector('#hud').appendChild(el('<div id="gd"><svg class="tov"></svg><div class="gb glass"></div><button class="gsk">チュートリアルをとばす</button></div>')); c.ui.querySelector('.gsk').onclick = () => { finish(); }; next(); }
  function finish() {
    const B = c.B; T = null; const g = c.ui.querySelector('#gd'); if (g) g.remove(); c.closeInsp(); for (const u of B.units) u.imm = 0; B.waves = STAGES[0].sp.map((s, i) => ({ id: s[0], next: B.t + s[1] * .7, every: s[2] * 1.1, max: 99, mag: s[4] * .85, tr: 0, n: 0 })); c.S.tv = TV; c.save();
  }
  function next() {
    T.i++; const s = STEP[T.i]; if (!s) return finish(); T.t = 0; T.s = s; T.ask = s.ask ? s : null; if (s.on) s.on(); if (s.n0) s.v = s.n0(); const b = c.ui.querySelector('.gb'); b.style.display = s.ask ? '' : 'none'; c.ui.querySelector('#gd').classList.toggle('on', !!s.ask);
    if (s.ask) { b.innerHTML = `<p>${s.ask}</p>${s.next ? `<button class="btn p">${s.last ? '戦う' : '次へ'}</button>` : ''}`; sfx.play('tap'); } draw();
  }
  function draw() {
    const s = T.s, sv = c.ui.querySelector('#gd .tov'); sv.setAttribute('viewBox', `0 0 ${c.W} ${c.H}`); if (!s.ask) { sv.innerHTML = ''; return; } const H = (s.H ? s.H() : []).filter(Boolean), A = s.A ? s.A() : [], b = c.ui.querySelector('.gb'), bw = b.offsetWidth, bh = b.offsetHeight;
    const cand = [[c.W / 2, 116], [c.W * .36, 116], [c.W / 2, 170], [c.W * .34, 180], [c.W * .6, 180], [c.W * .4, 235], [c.W * .6, 235], [c.W * .36, 262], [c.W * .3, 116]]; const over = (x, y) => { let o = 0; for (const h of H) { if (h.band) continue; const w = Math.min(x + bw / 2 + 8, h.x + h.w) - Math.max(x - bw / 2 - 8, h.x), v = Math.min(y + bh / 2 + 8, h.y + h.h) - Math.max(y - bh / 2 - 8, h.y); if (w > 0 && v > 0) o += w * v; } return o; }; let p = cand[0], bo = 1e9; if (s.pos) p = [c.W * s.pos[0], s.pos[1]]; else for (const q of cand) { const o = over(...q) + cand.indexOf(q) * 3; if (o < bo) { bo = o; p = q; } } const X = Math.max(bw / 2 + 8, Math.min(c.W - bw / 2 - 72, p[0])), Y = p[1]; b.style.left = X + 'px'; b.style.top = Y + 'px';
    const key = JSON.stringify([H.map(h => [h.x | 0, h.y | 0, h.w | 0]), X | 0, Y | 0, c.W | 0]); if (key === T.key && T.ki === T.i) return; T.key = key; T.ki = T.i; let AA = ''; if (H[0] && s.gate) { const h = H[0], to = [h.x + h.w / 2, h.y + h.h / 2], up = to[1] > Y, sx = Math.max(X - bw / 2 + 30, Math.min(X + bw / 2 - 30, to[0])), side = Math.abs(to[1] - Y) < bh / 2 + h.h / 2 + 14; AA = side ? arrow([X + Math.sign(to[0] - X) * (bw / 2 + 4), Y], [to[0] > X ? h.x - 8 : h.x + h.w + 8, Math.max(h.y + 12, Math.min(h.y + h.h - 12, Y))], { bend: 0 }) : arrow([sx, up ? Y + bh / 2 + 4 : Y - bh / 2 - 4], [to[0], up ? h.y - 9 : h.y + h.h + 9], { bend: .06 }); }
    sv.innerHTML = `${defs([...SC(), '#4a8dff'])}<mask id="gm"><rect width="${c.W}" height="${c.H}" fill="#fff"/>${H.map(h => `<rect x="${h.x}" y="${h.y}" width="${h.w}" height="${h.h}" rx="${h.r}" fill="${h.band ? '#777' : '#000'}"/>`).join('')}</mask><rect width="${c.W}" height="${c.H}" fill="#07010f" fill-opacity="${H.length ? .66 : .25}" mask="url(#gm)"/>${H.map((h, i) => `<rect class="${i || h.band ? '' : 'pu'}" x="${h.x}" y="${h.y}" width="${h.w}" height="${h.h}" rx="${h.r}" fill="none" stroke="${h.c || (i ? '#fff' : '#dbe8ff')}" stroke-width="${h.band ? 2.5 : i ? 2 : 3.5}"/>${h.t ? `<text x="${h.x + h.w - 12}" y="${h.y + h.h - 10}" text-anchor="end" fill="${h.c}" stroke="#0b0318" stroke-width="4" paint-order="stroke" style="font:900 15px var(--ui)">${h.t}</text>` : ''}`).join('')}${AA}${A.map(a => arrow(...a)).join('')}`;
  }
  // 戻り値：この間の時間の進み（0なら停止）
  function guideFrame(dt) {
    if (!T) return 1; const s = T.s, B = c.B; T.t += dt; if (!s) return 0; if (T.i < STEP.length - 4) B.charge = Math.min(B.charge, .9);
    for (const u of B.units) if (u.team === 0) u.imm = 1;
    if (s.ask) { draw(); if (s.done && s.done(s)) { if (s.out) s.out(); next(); } return 0; }
    if (s.e) B.e = Math.max(B.e, s.e); if (s.play() || s.t && T.t * (s.slow ? .5 : 2) >= s.t * (s.slow ? .5 : 1)) { next(); return 0; } return s.slow ? .5 : 2;
  }
  // 誘導中は、教えている場所しか押せない
  function allow(e) {
    if (!T || !T.ask) return true; const s = T.ask, t = e.target; if (t.closest && t.closest('.gsk')) return true;
    if (s.next) { if (T.t > .6 && (e.type === 'pointerup')) { if (s.out) s.out(); next(); } return false; }
    if (s.gate === 'foe') return t.closest && !t.closest('button,.card,.th'); return !!(t.closest && t.closest(s.gate));
  }
  function reacted() { if (T && T.s && T.s.boom) for (const u of c.B.units) if (u.team === 1) { u.imm = 0; u.hp = Math.min(u.hp, 50); } }
  return { tour, tourFrame, guide, guideFrame, allow, reacted, get on() { return !!T; }, get want() { return T && T.ask && T.ask.id; }, stop() { T = null; }, relay() { if (T) { T.key = ''; draw(); } else if (c.ui.querySelector('#tour')) marks(); } };
}
