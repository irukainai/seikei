import { Gfx, EL, rgb, elCol } from './gfx.js';
import { makeGacha } from './gacha.js';
import { molFly } from './molfx.js';
import { SIG } from './sig.js';
import { View } from './view.js';
import { sfx } from './sfx.js';
import { makeNames } from './names.js';
import { Battle, EDGE } from './battle.js';
import { UNITS, FUSED, ENEMIES, PRODUCTS, ORDER, STAGES, SPECIALS, SEC, PHASE, RATES, RX, RX2, KNAME, rxMul, LVMAX, phaseAt, allReactions, fmt, lvMul, lvCost, mf, NF } from './data.js';
import { bgm } from './bgm.js';
import { makeSettings } from './settings.js';
import { DEX } from './dex.js';
import { dbIcon } from './dbf.js';
import { AT, ATK, at, EFF, effText, goodVs, ico, badges, power } from './attr.js';
import { makeTut, TV, DECK } from './tut.js';
import { makeDeck } from './deck.js';
import { makeDex } from './dexpage.js';
import { THEMES, sceneOf, sceneId } from './world.js';
import { CHAP, GIM, TRAIT, chapOf } from './stages.js';
import { DIO, ASP, stars, alive } from './atlas.js';

const $ = s => document.querySelector(s), app = $('#app'), ui = $('#ui'), cv = $('#gl');
const SN = ['気', '液', '固'], ALLRX = allReactions(), SPD = { ...PRODUCTS, ...ENEMIES, ...FUSED, ...UNITS };
const N0 = ['h2o', 'ch4', 'hcl', 'naoh', 'br2'], N8 = [...N0, 'nacl', 'he', 'n2'], N3 = ['nacl', 'he', 'n2', 'glyc'], N4 = ['baso4', 'co', 'urea', 'acetone'], wait = t => new Promise(r => setTimeout(r, t));

// ---------- セーブ ----------
const fresh = () => ({ v: 6, ts: 0, mol: 150, gem: 4, own: Object.fromEntries(N8.map(i => [i, { lv: 1, plus: 0 }])), deck: [...N8], sp: 'thermite', clear: {}, cd: {}, rx: {}, seen: {}, up: 0, snd: 1, tv: 0, th: 0, nm: 1, lg: [35, 30] });
let S = fresh(), db = null, dbRef = null, dbOK = false, saveT = 0, saving = false;
const KEY = 'santai-sensen-v1';
// ボス報酬：ボスのいるステージを制圧していて、まだ持っていなければ渡す（値は [ステージ, 分子]）
const LIM = ORDER.filter(k => UNITS[k].bs != null).map(k => [UNITS[k].bs, k]).sort((a, b) => a[0] - b[0]), rewOf = i => (LIM.find(q => q[0] === i) || [])[1], nlv = s => Math.max(1, Math.round(s.deck.reduce((n, i) => n + s.own[i].lv, 0) / s.deck.length) - 1);
function grant(s) { const g = []; LIM.forEach(([i, id]) => { if (s.clear[i] && !s.own[id]) { s.own[id] = { lv: nlv(s), plus: 0 }; g.push(id); } }); return g; }
const merge = o => { const f = fresh(); const r = { ...f, ...o }; r.deck = (r.deck || []).filter(i => r.own[i]).slice(0, 8); if (!r.deck.length) r.deck = [...N0]; if (!SPECIALS[r.sp]) r.sp = 'thermite'; if (!(o.v >= 2)) r.gem += 5; if (!(o.v >= 3)) { r.v = 3; const lv = Math.max(1, Math.round(r.deck.reduce((s, i) => s + r.own[i].lv, 0) / r.deck.length) - 1); r.own = { ...r.own }; for (const i of N3) if (!r.own[i]) { r.own[i] = { lv, plus: 0 }; if (r.deck.length < 8) r.deck.push(i); } r.news = o.ts || o.v ? 1 : 0; } if (!(o.v >= 4)) { r.v = 4; r.th = 0; } if (!(o.v >= 5)) { r.v = 5; r.own = { ...r.own }; const lv = nlv(r); for (const i of N4) if (!r.own[i]) r.own[i] = { lv, plus: 0 }; if (o.ts || o.v) { r.news = 2; r.got = grant(r); r.gem += 10; } }
  if (!(o.v >= 6)) { r.v = 6; r.own = { ...r.own }; const e = r.own.etoh; if (e) { r.own.br2 = e; delete r.own.etoh; r.deck = r.deck.map(i => i === 'etoh' ? 'br2' : i); if (!r.news && (o.ts || o.v)) r.news = 3; } else if (!r.own.br2) r.own.br2 = { lv: nlv(r), plus: 0 }; } // エタノールのレベルと編成の位置を、臭素が引きつぐ
  return r; };
try { const j = localStorage.getItem(KEY); if (j) S = merge(JSON.parse(j)); } catch (e) { }
function save() { S.ts = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } clearTimeout(saveT); saveT = setTimeout(push, 1200); }
async function push() { if (!dbRef || !dbOK || saving) { if (saving) saveT = setTimeout(push, 1500); return; } saving = true; try { await dbRef.set({ json: JSON.stringify(S), ts: S.ts }); } catch (e) { } saving = false; }
(async () => { try { if (!window.claude || !window.claude.use) return; const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!d || !u) return; const id = await u.id(); if (!id) return; dbRef = d.doc('data/users/' + id + '/save'); const s = await dbRef.get(); if (s.metadata && s.metadata.fromCache && !s.exists) return; dbOK = true; if (s.exists) { const o = JSON.parse(s.data().json); if ((o.ts || 0) > (S.ts || 0)) { S = merge(o); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } setBg0(); if (scr !== 'battle') go(scr); } else if (S.ts > (o.ts || 0)) push(); } else if (S.ts) push(); } catch (e) { } })();

// ---------- 画面サイズ（縦持ちのスマホでは90度回す） ----------
let rot = false, k = 1, W = 844, H = 390;
function fit() {
  const vw = innerWidth, vh = innerHeight, touch = matchMedia('(pointer:coarse)').matches; rot = touch && vh > vw * 1.05; let w = rot ? vh : vw, h = rot ? vw : vh, top = 0;
  if (!rot && w / h < 1.5) { h = w / 1.62; top = Math.max(0, (vh - h) / 2); }
  app.style.width = w + 'px'; app.style.height = h + 'px'; app.style.top = top + 'px'; app.style.transform = rot ? `translateX(${vw}px) rotate(90deg)` : ''; k = Math.min(h / 390, w / 720); W = w / k; H = h / k; ui.style.width = W + 'px'; ui.style.height = H + 'px'; ui.style.transform = `scale(${k})`; if (G) { G.resize(w, h); layout(true); DK.relay(); }
}
const loc = e => { const r = app.getBoundingClientRect(); return rot ? [(e.clientY - r.top) / k, (r.right - e.clientX) / k] : [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };

// ---------- 全画面 ----------
// ホーム画面のアイコンから開いたときは最初から全画面なので、ボタンを出さない
const APPMODE = navigator.standalone === true || ['fullscreen', 'standalone'].some(m => matchMedia(`(display-mode:${m})`).matches) && !document.fullscreenElement;
const fsNow = () => !!(document.fullscreenElement || document.webkitFullscreenElement), fsTxt = () => fsNow() ? '全画面をやめる' : '全画面';
const fsBtn = (st = '') => APPMODE ? '' : `<button class="snd fsb" style="${st}">${fsTxt()}</button>`;
const FSK = 'gibbs-fs', fsReq = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
const fsPref = v => { try { if (v != null) localStorage.setItem(FSK, v); return localStorage.getItem(FSK) !== '0'; } catch (e) { return true; } };
async function fsEnter() {
  try { await fsReq.call(document.documentElement, { navigationUI: 'hide' }); } catch (x) { return false; }
  try { await window.screen.orientation.lock('landscape'); } catch (x) { } // 横向きに固定できない端末では、これまでどおり画面を回す
  return true;
}
async function fsToggle() {
  sfx.play('tap'); const d = document;
  if (fsNow()) { fsPref('0'); try { await (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (x) { } return; }
  if (!fsReq) return fsGuide(); fsPref('1'); if (!await fsEnter()) fsGuide();
}
// 開いたとき：ブラウザは、画面にふれるまで全画面を許さない。読み込み中のタップか、読み込み後の「タップしてはじめる」で全画面にする
// ボタンで全画面をやめた人には、次から出さない
const fsAuto = !APPMODE && !!fsReq && fsPref(); let fsGo = null;
function fsTap() { if (scr !== 'load') return; if (fsNow()) { if (fsGo) fsGo(); return; } fsEnter().then(() => { if (fsGo) fsGo(); else if (fsNow() && $('#lh')) $('#lh').textContent = ''; }); }
async function fsGate() {
  if (!fsAuto || fsNow()) return; const l = $('#load'); l.classList.add('rdy'); $('#lt').textContent = 'タップしてはじめる'; $('#lh').textContent = '全画面で開きます';
  await new Promise(f => fsGo = f);
}
if (fsAuto) { $('#lh').textContent = '画面をタップすると全画面になります'; addEventListener('click', fsTap); addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') fsTap(); }); }
// iPhoneのSafariなど、ボタンでは全画面にできないブラウザ向け
function fsGuide() { const m = el(`<div class="modal" style="z-index:9"><div class="glass" style="width:560px"><h2>${ttl('Full Screen', '全画面')}</h2><p style="margin:10px 0 0;font-size:14px;line-height:1.75">このブラウザでは、ボタンで全画面にできません。ホーム画面に追加すると、全画面で遊べます。</p><ol style="margin:8px 0 0;padding-left:1.5em;font-size:14px;line-height:1.75"><li>ブラウザの共有ボタンを押す</li><li>「ホーム画面に追加」を選ぶ</li><li>ホーム画面の G のアイコンから開く</li></ol><p style="margin:8px 0 0;font-size:12.5px;color:var(--dim)">iPhoneでは、ここまでの記録はアイコンから開いた側に引き継がれません。早めの追加がおすすめです。</p><div class="bt"><button class="btn p">閉じる</button></div></div></div>`); ui.appendChild(m); m.querySelector('.btn').onclick = () => m.remove(); }
const fsSync = () => { ui.querySelectorAll('.fsb').forEach(b => b.textContent = fsTxt()); fit(); setTimeout(fit, 300); };
addEventListener('fullscreenchange', fsSync); addEventListener('webkitfullscreenchange', fsSync);

let mapLive = null, G = null, V = null, scr = 'load', B = null, cur = {}, spin = { x: 0, y: 0, vx: 0 }, speed = 1, paused = false;
// 分子の絵は、あらかじめ描いておいた画像（art/）。ART は描き直したら上げる
const ART = 2, thumb = id => `art/${id}.webp?${ART}`;
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const curr = () => `<div class="cur"><span class="m"><i></i><b>${mf(S.mol)}</b></span><span class="g"><i></i>${S.gem}</span></div>`;
const cardIn = (id, o = {}) => { const u = SPD[id] || {}, d = DEX[id]; return `<i class="cb"></i><i class="fr"></i><span class="fm"${/[ぁ-ん一-龠ァ-ヶ]{4}/.test(d.fs || d.f) ? ' style="font-size:11px;letter-spacing:-.03em"' : (d.fs || d.f).replace(/<[^>]+>/g, '').length > 9 ? ' style="font-size:10.5px;letter-spacing:-.02em"' : ''}>${d.fs || d.f}</span><span class="at">${at(id).map(a => ico(a, 13)).join('')}</span><img alt="${d.name}" src="${thumb(id)}">${o.st === 0 ? '' : `<span class="st st${phaseAt(id, o.T == null ? 25 : o.T)}">${SN[phaseAt(id, o.T == null ? 25 : o.T)]}</span>`}<span class="ct">${o.ct == null ? u.cost : o.ct}</span>`; };
// 見出し：英語の飾り文字と、小さな日本語
const ttl = (e, j) => `<span class="ttl"><b>${e}</b><small>${j}</small></span>`;
const card = (id, o = {}) => `<button class="card ${o.rar || (SPD[id] || {}).rar || 'N'} ${o.cls || ''}" style="--c:${(SPD[id] || {}).tint || '#8fb8e8'}" data-id="${id}" ${o.at || ''} aria-label="${DEX[id].name}">${cardIn(id, o)}</button>`;

function screen(id, html) { ui.innerHTML = `<div id="${id}" class="scr" style="position:absolute;inset:0">${html}</div>`; return ui.firstElementChild; }
function on(root, sel, f) { root.querySelectorAll(sel).forEach(e => e.addEventListener('click', ev => { if (moved) return; f(e, ev); })); }
let moved = false;
// 指でスクロール（画面を回していても効くよう自前で処理）
function scroller(e) { let y0 = null, s0 = 0, v = 0, ly = 0, lt = 0, raf = 0; e.addEventListener('pointerdown', ev => { y0 = loc(ev)[1]; s0 = e.scrollTop; v = 0; ly = y0; lt = performance.now(); moved = false; cancelAnimationFrame(raf); }); e.addEventListener('pointermove', ev => { if (y0 == null) return; const y = loc(ev)[1]; if (Math.abs(y - y0) > 7) moved = true; if (moved) { e.scrollTop = s0 - (y - y0); const n = performance.now(); v = .7 * v + .3 * (ly - y) / Math.max(1, n - lt); ly = y; lt = n; } }); const up = () => { if (y0 == null) return; y0 = null; const g = () => { if (Math.abs(v) < .02) return; e.scrollTop += v * 16; v *= .94; raf = requestAnimationFrame(g); }; g(); setTimeout(() => moved = false, 60); }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); e.addEventListener('pointerleave', up); e.addEventListener('wheel', w => { e.scrollTop += w.deltaY; }, { passive: true }); }

const TU = makeTut({ get B() { return B; }, setB(b) { B = b; }, get V() { return V; }, get G() { return G; }, get W() { return W; }, get H() { return H; }, get k() { return k; }, ui, get S() { return S; }, loc: e => loc(e), save: () => save(), card: (i, o) => card(i, o), thumb: i => thumb(i), layout: x => layout(x), go: (s, a) => go(s, a), setHud(h) { hud = h; pops = []; popQ = []; popT = {}; }, sec: () => THEMES[S.th].sec, insp: () => insp, closeInsp: () => closeInsp(), thDown: () => thDown });
// 設定。書き出しは、しるし＋JSON を base64 にした文字
const BAK = KEY + '-bak', PK = 'GIBBS1:', swapTo = o => { clearTimeout(saveT); try { localStorage.setItem(BAK, JSON.stringify(S)); localStorage.setItem(KEY, JSON.stringify({ ...o, ts: Date.now() })); } catch (e) { return toast('保存できなかった'); } location.reload(); };
const ST = makeSettings({ get S() { return S; }, get G() { return G; }, ui, hud: () => hud.r, app: APPMODE, el: h => el(h), ttl: (e, j) => ttl(e, j), save: () => save(), go: (q, a) => go(q, a), loc: e => loc(e), offX: e => offX(e), scroller: e => scroller(e), fsNow, fsToggle: () => fsToggle(), names: v => setNames(v), theme: () => THEMES[S.th].n, bgPick: f => bgPick(f), litPick: f => litPick(f),
  changed(k, v) { if (k === 'cr') crSync(); if (k === 'mn') { NF.m = v; const o = ui.querySelector('.scr>.cur, .hd .cur'); if (o) o.replaceWith(el(curr())); } },
  bak: () => { try { return !!localStorage.getItem(BAK); } catch (e) { return false; } }, swap() { try { swapTo(JSON.parse(localStorage.getItem(BAK))); } catch (e) { toast('前のデータを読めなかった'); } }, reset: () => swapTo({ ...fresh(), th: S.th, lg: S.lg, op: S.op, snd: S.snd, nm: S.nm }), load: o => swapTo(o),
  pack: () => PK + btoa(unescape(encodeURIComponent(JSON.stringify(S)))), unpack(t) { try { t = t.replace(/\s+/g, ''); if (!t.startsWith(PK)) return null; const o = JSON.parse(decodeURIComponent(escape(atob(t.slice(PK.length))))); if (!o || typeof o.own !== 'object' || !Array.isArray(o.deck) || typeof o.clear !== 'object' || !Object.keys(o.own).some(i => UNITS[i])) return null; return { s: o, st: Object.values(o.clear).filter(Boolean).length, n: Object.keys(o.own).filter(i => UNITS[i]).length, mol: +o.mol || 0 }; } catch (e) { return null; } } });
const DX = makeDex({ get S() { return S; }, get W() { return W; }, ui, ALL: ALLRX, get HINT() { return HINT; }, get STM() { return STM; }, rate: (i, f) => rate(i, f), power, thumb: i => thumb(i), screen: (i, h) => screen(i, h), on: (r, q, f) => on(r, q, f), card: (i, o) => card(i, o), ttl: (e, j) => ttl(e, j), go: (q, a) => go(q, a), scroller: e => scroller(e), layout: () => layout(), cur(o) { cur = { ...cur, ...o }; },
  atk() { if (cur.fx > .2) return false; cur.fx = 1.5; cur.hit = 0; return true; } });
const DK = makeDeck({ get S() { return S; }, get G() { return G; }, get W() { return W; }, get H() { return H; }, ui, loc: e => loc(e), screen: (i, h) => screen(i, h), on: (r, q, f) => on(r, q, f), card: (i, o) => card(i, o), curr: () => curr(), ttl: (e, j) => ttl(e, j), go: (q, a) => go(q, a), save: () => save(), toast: t => toast(t), affTable: () => affTable(), cdList: f => cdSheet(null, f), layout: x => layout(x), cur(o) { cur = { ...cur, ...o }; },
  burst() { const p = viewPos(); V.ring(p.x, p.y, 1.2, [1, .75, .2], .6); V.ring(p.x, p.y, 1.6, [1, .9, .6], .8, 9); V.burst(26, p.x, p.y - .3, { T: 6, cs: [[1, .75, .2], [1, 1, 1]], ang: 1.57, sp: .9, v0: .6, v1: 2.2, l: .9, s0: .25, s1: .05 }); } });
// ---------- 画面 ----------
function go(s, a) { if (s === 'battle' || s === 'tour') bgm.roll('battle', 'boss', 'home'); else if (s === 'gacha' && scr !== 'gacha') bgm.roll('gacha'); scr = s; cur = a || {}; insp = null; TU.stop(); DK.close(); spin.x = spin.y = 0; if (s !== 'battle') { B = null; V.reset(); G.temp = 25; G.T0 = 25; G.shakeA = G.flashA = 0; G.bmat.forEach(m => { m.uHit.value = 0; m.uL.value = 1; }); } if (s !== 'battle') G.setEdge(EDGE); G.showBases(s === 'battle' || s === 'tour'); gaBg(s === 'gacha'); G.wide = s === 'battle' || s === 'home' || s === 'tour' ? 0 : 9.6; PAGE[s](cur); if (s !== 'gacha') setBg0(); layout(s === 'battle' || s === 'tour'); }
const PAGE = {
  home() {
    const r = screen('home', `<h1 class="logo"><img src="img/logo.webp" alt="GIBBS PROTOCOL ΔG Shift Defense"><i class="sw"><u></u></i>${[[838, 236, 0], [200, 648, 1.7], [838, 748, 3.1], [1432, 374, 4.4]].map(q => `<b style="left:${(q[0] / 16.72).toFixed(1)}%;top:${(q[1] / 9.41).toFixed(1)}%;animation-delay:${q[2]}s"></b>`).join('')}</h1>${curr()}<nav><button class="btn p" data-g="map"><b>Deploy</b><small>出撃</small></button><button class="btn" data-g="deck"><b>Formation</b><small>編成と強化</small></button><button class="btn" data-g="gacha"><b>Synthesis</b><small>合成ガチャ</small></button><button class="btn" data-g="dex"><b>Archive</b><small>物質図鑑</small></button></nav><button class="op-g" aria-label="設定"><svg viewBox="0 0 24 24"><defs><linearGradient id="gg" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".48" stop-color="#b9ccf2"/><stop offset=".5" stop-color="#7f9ad2"/><stop offset="1" stop-color="#e6eeff"/></linearGradient></defs><path fill="url(#gg)" fill-rule="evenodd" d="M10.14 4.22L10.34 1.02L13.66 1.02L13.86 4.22L16.18 5.18L18.59 3.07L20.93 5.41L18.82 7.82L19.78 10.14L22.98 10.34L22.98 13.66L19.78 13.86L18.82 16.18L20.93 18.59L18.59 20.93L16.18 18.82L13.86 19.78L13.66 22.98L10.34 22.98L10.14 19.78L7.82 18.82L5.41 20.93L3.07 18.59L5.18 16.18L4.22 13.86L1.02 13.66L1.02 10.34L4.22 10.14L5.18 7.82L3.07 5.41L5.41 3.07L7.82 5.18ZM12.00 8.10L15.38 10.05L15.38 13.95L12.00 15.90L8.62 13.95L8.62 10.05Z"/></svg><b>Settings</b><small>設定</small></button><i class="ver">ver ${window.VER || ''}</i>`); update(); on(r, '.op-g', () => { sfx.play('tap'); ST.open('home', () => scr === 'home' && go('home')); });
    on(r, '[data-g]', e => { sfx.play('tap'); if (e.dataset.g === 'map' && S.tv !== TV && !S.clear[0]) return go('tour'); go(e.dataset.g); }); if (S.news) { const n = S.news; S.news = 0; save(); n === 3 ? news3() : n === 2 ? news2() : news(); } else if (S.tv !== TV && (S.ts || S.clear[0])) teach();
  },
map(a) {
    const open = i => i === 0 || S.clear[i - 1], last = STAGES.reduce((m, _, i) => open(i) ? i : m, 0); let sel = a.sel != null ? a.sel : last; cur.sel = sel; const ci = chapOf(sel), C = CHAP[ci], D = DIO[ci], st = STAGES[sel], done = S.clear[sel], gim = GIM[st.g], rw = rewOf(sel), fn = st.foe.length + (rw ? 1 : 0);
    const inf = `<div class="inf glass"><div class="no"><b>Stage ${sel + 1}</b>第${ci + 1}章 ${C.n}${gim ? `<span class="gm">${gim.n}</span>` : st.T0 != null && st.T0 !== 25 ? `<span class="t0b">気温 ${st.T0 < 0 ? '−' + -st.T0 : st.T0}℃</span>` : sel === 0 ? '<button class="cdb" data-tu>チュートリアル</button>' : ''}</div><h3>${st.n}${st.n.length < 10 ? '<small>敵をタップで図鑑</small>' : ''}</h3><div class="foes ${fn > 12 ? 'k3' : fn > 6 ? 'k2' : ''}${rw && fn > 7 ? ' w' : ''}">${st.foe.map(f => `<button data-f="${f}" class="${ENEMIES[f].boss || st.g === 'big' && f === st.boss ? 'boss' : ''}" aria-label="${DEX[f].name}を図鑑で見る"><span class="at">${at(f).map(a => ico(a, fn > 6 ? 11 : 13)).join('')}</span><img alt="" src="${thumb(f)}">${DEX[f].fs || DEX[f].f}</button>`).join('')}${rw ? `<button data-f="${rw}" class="lim ${UNITS[rw].gr || 'N'}"><em>${S.own[rw] ? '入手済み' : 'ボス報酬'}</em><img alt="ボスを倒すと ${DEX[rw].name} が仲間になる" src="${thumb(rw)}">${DEX[rw].fs || DEX[rw].f}</button>` : ''}</div>${trend(st)}<div class="gd"><b>有利</b>${goodVs(st.foe, st.boss).map(a => `<span class="ab" style="--a:${AT[a].c}">${ico(a, 13)}${AT[a].n}</span>`).join('') || 'なし'}</div><p class="${st.hint.length > 66 ? 'lg' : ''}">${st.hint}</p><div class="rw">${done ? `クリア済み　再戦 ${mf(Math.round(st.mol * .6))} mol` : `初回 ${mf(st.mol)} mol　結晶 ${st.gem}`}${rw && !S.own[rw] ? '　<b class="lmn">＋N 1体</b>' : ''}${cdOf(sel) ? '<button class="cdb" data-cd>前回の編成</button>' : ''}</div><button class="btn p" data-go><b class="e">Deploy</b>この編成で出撃</button></div>`, old = $('#map'), nextNo = S.clear[last] ? -1 : last;
    // 大地の絵の置き場所。画面の形に合わせて、少しだけ縦にのばす
    const aw = W - 352, top = 46, ah = H - top - 46; let bw = aw / .855, bh = bw / ASP; if (bh > ah / .86) { bh = ah / .86; bw = Math.min(bw, bh * ASP * 1.14); } else bh = Math.min(bh * 1.24, Math.max(bh, ah / .93)); const bx = 12 + (aw - bw * .855) / 2 - bw * .0725, by = top + (ah - bh * .93) / 2 - bh * .005, nar = aw < 430;
    const pin = (q, j) => { const i = C.s + j, o = open(i), t = STAGES[i], b = t.boss, g = GIM[t.g], s = (b ? 23 : 19.5) * Math.max(.84, Math.min(1.12, bw / 577)) * (.84 + .30 * q[1]);
      return `<button class="pin ${b ? 'bs' : ''} ${o ? S.clear[i] ? 'cl' : 'nx' : 'lk'} ${i === nextNo ? 'nw' : ''} ${i === sel ? 'on' : ''}" data-i="${i}" style="left:${(q[0] * 100).toFixed(2)}%;top:${(q[1] * 100).toFixed(2)}%;--s:${s.toFixed(1)}px;z-index:${10 + Math.round(q[1] * 80)}" aria-label="ステージ${i + 1} ${o ? t.n : 'まだ選べない'}"><u class="bm"></u><u class="pd"></u><img alt="" src="${thumb(b || t.foe[0])}" style="animation-delay:-${(j * .73 % 3).toFixed(2)}s"><em>${i + 1}</em>${g && o ? `<q>${g.k}</q>` : ''}</button>`; };
    const lab = C.reg.map((q, i) => D.lb[i] ? `<b class="rg ${D.lb[i][2] ? 'v' : ''}" style="left:${D.lb[i][0] * 100}%;top:${D.lb[i][1] * 100}%">${q[2]}<small>${q[3]}</small></b>` : '').join('') + C.pt.map((q, i) => q[2] ? `<i class="pt" style="left:${D.pa[i][0] * 100}%;top:${D.pa[i][1] * 100}%;transform:translate(${D.pl[i][0]}px,${D.pl[i][1] - 6}px)">${q[2]}</i>` : '').join('');
    let r = old; if (old && +old.dataset.c === ci && +old.dataset.w === W && +old.dataset.h === H) { old.querySelector('.inf').replaceWith(el(inf)); old.querySelectorAll('.pin').forEach(e => e.classList.toggle('on', +e.dataset.i === sel)); old.querySelector('.cur').replaceWith(el(curr())); }
    else {
      r = screen('map', `<canvas class="sky"></canvas><div class="dia ${old ? '' : 'ent'}"><div class="isl" style="left:${bx.toFixed(1)}px;top:${by.toFixed(1)}px;width:${bw.toFixed(1)}px;height:${bh.toFixed(1)}px"><div class="isf"><img class="bd" alt="" src="map/c${ci + 1}.webp"><canvas class="lv"></canvas>${lab}<i class="ax" style="left:${D.ax}%;top:84%">温度 →</i><i class="ax p" style="left:8.6%;top:62%">圧力 →</i>${D.P.map(pin).join('')}</div></div></div>
      <div class="chs ${nar ? 'nr' : ''}" style="right:346px">${CHAP.map((c, i) => `<button data-c="${i}" class="${i === ci ? 'sel' : ''}" ${open(c.s) ? '' : 'disabled'} aria-label="第${i + 1}章 ${c.n}"><u style="background-position:${i * 20}% 50%"></u><span>${c.k}<i>${STAGES.slice(c.s, c.s + c.c).filter((_, j) => S.clear[c.s + j]).length}/${c.c}</i></span></button>`).join('')}</div>
      <div class="hd"><button class="btn back" aria-label="戻る">戻る</button><h2>${ttl('Phase Map', '作戦図')}</h2>${curr()}</div>${inf}`); r.dataset.c = ci; r.dataset.w = W; r.dataset.h = H;
      const dp = Math.min(2, devicePixelRatio * k || 1); stars(r.querySelector('.sky'), W, H, Math.min(1.5, dp), ci); mapLive = { r, f: alive(r.querySelector('.lv'), ci, bw, bh, dp), t: 0 }; CHAP.forEach((c, i) => { if (open(c.s) && i !== ci) setTimeout(() => { new Image().src = `map/c${i + 1}.webp`; }, 300); });
    }
    { const p = r.querySelector('.inf p'); if (p.scrollHeight > p.clientHeight + 1) p.className = 'lg'; if (p.scrollHeight > p.clientHeight + 1) p.className = 'xs'; }
    on(r, '[data-f]', e => { sfx.play('tap'); go('dex', { id: e.dataset.f, from: 'map', sel }); }); on(r, '[data-cd]', () => cdSheet(sel, () => go('map', { sel }))); on(r, '[data-tu]', () => { sfx.play('tap'); go('tour'); });
    on(r, '[data-go]', () => { if (st.lim && !S.deck.some((id, i) => st.lim.one ? i === 0 : UNITS[id].rar === st.lim.rar)) { sfx.play('no'); return toast(limText(st) + '。編成を見直そう'); } sfx.play('up'); if (sel === 0 && S.tv !== TV) go('tour'); else go('battle', { no: sel }); });
    if (r === old) return; // 同じ章の中なら、説明の欄と選んだ印だけ変える
    const pickCh = i => { const c = CHAP[i]; if (!c || !open(c.s)) return sfx.play('no'); let k = c.s; for (let j = c.s; j < c.s + c.c; j++) if (open(j)) k = j; sfx.play('tap'); go('map', { sel: k }); };
    const pickSt = i => { if (!open(i)) { sfx.play('no'); return; } if (i === cur.sel) return; sfx.play('tap'); go('map', { sel: i }); };
    on(r, '.back', () => { sfx.play('tap'); go('home'); }); on(r, '[data-c]:not(:disabled)', e => pickCh(+e.dataset.c)); r.querySelectorAll('[data-i]').forEach(e => e.addEventListener('click', v => { if (v.detail === 0) pickSt(+e.dataset.i); }));
    { let x0 = null, p0 = null; const d = r.querySelector('.dia'), isl = r.querySelector('.isl'); d.addEventListener('pointerdown', e => { p0 = loc(e); x0 = p0[0]; }); d.addEventListener('pointerup', e => { if (x0 == null) return; const q = loc(e), dx = q[0] - x0; x0 = null; if (Math.abs(dx) > 60) return pickCh(ci + (dx < 0 ? 1 : -1)); if (Math.abs(dx) > 16) return;
      let b = null, bd = 34; D.P.forEach((v, j) => { const X = bx + v[0] * bw, Y = by + v[1] * bh - 18, l = Math.hypot(p0[0] - X, (p0[1] - Y) * .82); if (l < bd) { bd = l; b = j; } }); if (b != null) pickSt(C.s + b); }); } // ふれて離したら、いちばん近い台座を選ぶ。横に払ったら次の章
  },
  deck(a) { DK.open(a); },
  gacha() {
const up = Math.min(CEIL - 1, S.up || 0), left = CEIL - up; screen('gacha', `<div class="hd"><button class="btn back" aria-label="戻る">戻る</button><h2>${ttl('Synthesis', '合成ガチャ')}</h2>${curr()}</div><div class="rt"><div class="ceil ${left === 1 ? 'on' : ''}"><p>${left === 1 ? '次は必ず<b class="u">UR</b>' : `UR確定まで あと<b>${left}</b>回`}</p><div>${Array.from({ length: CEIL }, (_, i) => `<i class="${i < up ? 'f' : ''}${i === CEIL - 1 ? ' u' : ''}" style="--i:${i}"></i>`).join('')}</div></div><b>排出率　UR ${RATES[0][1]}%　SR ${RATES[1][1]}%　R ${RATES[2][1]}%</b><br>${CEIL}回目までにURが出なければ、${CEIL}回目は必ずUR。途中で出たら数えなおし。重複は「＋1」で能力が6%上がる。いらない分子は、引いたあとモルに変えられる。N は出ない（ボスを倒すともらえる）。</div><div class="go">${pbtn(1)}${pbtn(10)}</div>`);
    cur.st = 'idle'; on(ui, '.back', () => { sfx.play('tap'); go('home'); }); on(ui, '[data-n]', e => pull(+e.dataset.n));
  },
  dex(a) { DX.open(a); },
  battle(a) { startBattle(a.no, a.tut); },
  tour() { TU.tour(0); },
};
// 手持ちに加わった分子のお知らせ
function news() {
  const m = el(`<div class="modal"><div class="glass nws"><h2>${ttl('New Molecules', '新しい分子が加わった')}</h2><div class="nwl">${N3.map(i => `<div>${card(i, { ct: UNITS[i].cost })}<b>${DEX[i].name}</b><small>${UNITS[i].job}</small></div>`).join('')}</div><p>壁役は1体30kJ。ほかの分子とは別に16体まで出せる。<br>戦闘中にカードを長押しすると、性能が見られる。</p><div class="bt"><button class="btn" data-x>閉じる</button><button class="btn p" data-d>編成を見る</button></div></div></div>`);
  ui.appendChild(m); m.querySelector('[data-x]').onclick = () => { sfx.play('tap'); m.remove(); }; m.querySelector('[data-d]').onclick = () => { sfx.play('tap'); go('deck', { id: 'nacl' }); }; m.querySelectorAll('.card').forEach(c => c.onclick = () => { sfx.play('tap'); go('deck', { id: c.dataset.id }); }); sfx.play('win');
}
// 30体を追加したときのお知らせ
function news2() {
  const got = S.got || []; delete S.got; save(); const cell = i => `<div>${card(i, { ct: UNITS[i].cost })}<b>${DEX[i].name}</b><small>${got.includes(i) ? `Stage ${UNITS[i].bs + 1} の報酬` : UNITS[i].job}</small></div>`;
  const m = el(`<div class="modal"><div class="glass nws nw2"><h2>${ttl('New Molecules', '新しい分子が30体')}</h2><div class="nwl">${(got.length > 3 ? got : [...N4, ...got]).map(cell).join('')}</div><p>N の4体${got.length > 3 ? `（${N4.map(i => DEX[i].name).join('、')}）` : ''}${got.length ? `と、ボス撃破の報酬 ${got.length}体` : ''}が届いた。ガチャには20体が加わった。<br>ボスのいるステージを制圧すると、N の分子が1体もらえることがある。お祝いに結晶10個もどうぞ。</p><div class="bt"><button class="btn" data-x>閉じる</button><button class="btn" data-d>編成を見る</button><button class="btn p" data-g>ガチャへ</button></div></div></div>`);
  ui.appendChild(m); const q = (k, f) => m.querySelector(k).onclick = () => { sfx.play('tap'); f(); }; q('[data-x]', () => m.remove()); q('[data-d]', () => go('deck', { id: got[0] || 'urea' })); q('[data-g]', () => go('gacha')); m.querySelectorAll('.card').forEach(c => c.onclick = () => { sfx.play('tap'); go('deck', { id: c.dataset.id }); }); sfx.play('win');
}
// 臭素とエタノールの入れ替えと、新しいマークのお知らせ
function news3() {
  const mk = (a, t) => `<div class="nmk" style="--a:${AT[a].c}">${ico(a, 34)}<b>${AT[a].n}</b><small>${t}</small></div>`;
  const m = el(`<div class="modal"><div class="glass nws nw3"><h2>${ttl('Bromine', '臭素が N に加わった')}</h2><div class="nwl"><div>${card('br2', { lv: S.own.br2.lv })}<b>臭素</b><small>液体の酸化剤</small></div><div class="nmks">${mk('acid', 'H⁺の ＋')}${mk('base', 'OH⁻の −')}${mk('ox', 'e⁻を受けとる')}${mk('red', 'e⁻をわたす')}</div></div><p>エタノールのレベルと編成の位置を、臭素が引きついだ。<br>エタノールは R になり、ガチャで出る。<br>酸と塩基、酸化剤と還元剤のマークも、対の形に変わった。</p><div class="bt"><button class="btn" data-x>閉じる</button><button class="btn p" data-d>編成を見る</button></div></div></div>`);
  ui.appendChild(m); const d = () => { sfx.play('tap'); go('deck', { id: 'br2' }); }; m.querySelector('[data-x]').onclick = () => { sfx.play('tap'); m.remove(); }; m.querySelector('[data-d]').onclick = d; m.querySelector('.card').onclick = d; sfx.play('win');
}
// 背景えらび（ホームと一時停止から開く）
// 「ステージごと」のとき、メニューでは次に挑むステージの景色を見せる
const stageNow = () => scr === 'battle' && B ? B.no : scr === 'tour' ? 0 : scr === 'map' ? cur.sel || 0 : Math.max(0, Math.min(STAGES.length - 1, STAGES.findIndex((_, i) => !S.clear[i]) < 0 ? STAGES.length - 1 : STAGES.findIndex((_, i) => !S.clear[i])));
const BGT = {}; function setBg(i) { S.th = i; G.setTheme(i, stageNow()); app.dataset.th = i; save(); }
function bgPick(done) {
  const m = el(`<div class="modal sheet"><div class="glass"><div class="hh"><h2>${ttl('Backdrop', '背景を選ぶ')}</h2><button class="btn p" data-x>これにする</button></div><div class="bgp">${THEMES.map((t, i) => `<button data-b="${i}" class="${i === S.th ? 'sel' : ''}">${BGT[i] ? `<img src="${BGT[i]}" alt="">` : '<div class="ph"></div>'}<i>${t.sec.map(c => `<u style="background:${c}"></u>`).join('')}</i><b>${t.n}</b><small>${t.d}</small></button>`).join('')}</div></div></div>`);
  ui.appendChild(m); m.querySelector('[data-x]').onclick = () => { sfx.play('tap'); m.remove(); if (done) done(); };
  m.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const i = +b.dataset.b; if (i !== S.th) { setBg(i); sfx.play('up'); G.flash([.7, .8, .95], .5); } m.querySelectorAll('[data-b]').forEach(q => q.classList.toggle('sel', q === b)); });
  (async () => { for (let i = 0; i < THEMES.length; i++) { const id = sceneOf(i, stageNow()); if (BGT[i] && !id) continue; await wait(40); if (!m.isConnected) return; BGT[i] = id ? `bg/${sceneId(id)}.webp` : G.themeShot(i); const h = m.querySelector(`[data-b="${i}"] .ph`); if (h) h.outerHTML = `<img src="${BGT[i]}" alt="">`; } })();
}
// 分子の光：まとう光と反射を、実物を見ながら変える
const LGP = [['くっきり', [10, 8]], ['ひかえめ', [35, 30]], ['きらきら', [100, 100]]]; let litOn = null;
const setLight = () => { const q = S.lg || (S.lg = [35, 30]); G.light(q[0] / 100, q[1] / 100); };
const offX = e => { let x = 0; while (e && e !== ui) { x += e.offsetLeft; e = e.offsetParent; } return x; };
function litPick(done) {
  const R = [['まとう光', '体を包む光と、内側の輝き'], ['反射', '表面の映りこみと、白い光の点']];
  const m = el(`<div class="modal lgm"><div class="glass"><h2>${ttl('Light', '分子の光')}</h2>${R.map((q, i) => `<div class="lgr"><b>${q[0]}</b><em></em><small>${q[1]}</small><div class="sld" data-i="${i}"><i><u></u></i><s></s></div></div>`).join('')}<div class="lgp">${LGP.map((q, i) => `<button data-p="${i}">${q[0]}</button>`).join('')}</div><button class="btn p" data-x>これにする</button></div></div>`);
  const show = () => { m.querySelectorAll('.lgr').forEach((r, i) => { r.querySelector('em').textContent = S.lg[i]; r.querySelector('u').style.width = r.querySelector('s').style.left = S.lg[i] + '%'; }); m.querySelectorAll('[data-p]').forEach((b, i) => b.classList.toggle('sel', LGP[i][1].join() === S.lg.join())); setLight(); };
  m.querySelectorAll('.sld').forEach(s => { const i = +s.dataset.i; let on = false; const mv = e => { const v = Math.round(Math.max(0, Math.min(1, (loc(e)[0] - offX(s)) / s.offsetWidth)) * 20) * 5; if (v !== S.lg[i]) { S.lg[i] = v; show(); } }; s.onpointerdown = e => { on = true; try { s.setPointerCapture(e.pointerId); } catch (_) { } mv(e); }; s.onpointermove = e => { if (on) mv(e); }; s.onpointerup = s.onpointercancel = () => { on = false; }; });
  m.querySelectorAll('[data-p]').forEach((b, i) => b.onclick = () => { sfx.play('tap'); S.lg = [...LGP[i][1]]; show(); });
  m.querySelector('[data-x]').onclick = () => { sfx.play('tap'); m.remove(); litOn = null; ui.classList.remove('lgo'); save(); layout(); if (done) done(); };
  ui.appendChild(m); ui.classList.add('lgo'); litOn = m; show(); layout();
}
// カードの絵も、変えた光で撮り直す（戦闘中はしない）
// 見本：味方・金属・敵・水銀
function litScene(t) { const v = G.view, a = v.h * W / H, L = [['h2o', 0, 2.2, 'neu'], ['h2so4', 1, 2.8, 'acid'], ['al', 0, 2.5, 'red'], ['cl2', 1, 2.6, 'ox']], w = a * (1 - 352 / W), x0 = v.x - a / 2; L.forEach(([id, foe, s, k], i) => { const x = x0 + w * (i % 2 ? .74 : .29), y = v.y + v.h * (i < 2 ? .22 : -.24), c = TC(AT[k].c); G.lm = G.la; G.sp(0, x, y, -1, s * 1.15, c, .55); G.sp(0, x, y - s * .56, .1, s * .7, c, .7, 0, 0, 1, .2); G.lm = null; G.mol(id, x, y, 0, { s, ry: t * .5 + i, rx: .2, glow: .35, rim: foe ? [1, .07, .16] : [.16, .62, .8] }); }); }
// 相性表
function affTable() {
  const N = { acid: [92, 62], base: [92, 200], ox: [292, 62], red: [292, 200], org: [452, 131] }, arrow = (a, b, m, dx = 0, dy = 0, c = '#dbe8ff') => { const [x1, y1] = N[a], [x2, y2] = N[b], L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, s = 40, p = [x1 + ux * s + dx, y1 + uy * s + dy], q = [x2 - ux * s + dx, y2 - uy * s + dy], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; return `<path d="M${p}L${q}" stroke="${c}" stroke-width="3.5" marker-end="url(#ah)"/><g><rect x="${mx + (dx ? Math.sign(dx) * 26 : 0) - 21}" y="${my - 11}" width="42" height="22" rx="7" fill="#070c1d"/><text x="${mx + (dx ? Math.sign(dx) * 26 : 0)}" y="${my + 5.5}" text-anchor="middle" fill="${c}" style="font:700 16px var(--fm)">×${m}</text></g>`; };
  const node = k => `<g transform="translate(${N[k]})"><circle r="33" fill="#0c1634" stroke="${AT[k].c}" stroke-width="3"/><g transform="translate(-12,-22)"><path d="${AT[k].d}" fill="${AT[k].c}" fill-rule="evenodd"/></g><text y="20" text-anchor="middle" fill="#fff" style="font:900 13px var(--ui)">${AT[k].n}</text></g>`;
  const m = el(`<div class="modal" style="z-index:7"><div class="glass" style="width:660px;padding:12px 18px"><div style="display:flex;align-items:center"><h2 style="flex:1">${ttl('Affinity', '相性表')}</h2><button class="btn" data-x>閉じる</button></div><div style="display:grid;grid-template-columns:1fr 150px;gap:14px;align-items:center"><svg viewBox="0 0 530 262" style="width:100%;display:block"><defs><marker id="ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4.4" markerHeight="4.4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="context-stroke"/></marker></defs>${arrow('acid', 'base', 1.5, -12)}${arrow('base', 'acid', 1.5, 12)}${arrow('ox', 'red', 1.5, -12)}${arrow('red', 'ox', 1.5, 12)}${arrow('ox', 'org', 1.25, 0, 0, '#ffb067')}<path d="M478 156C520 190 446 214 446 172" stroke="#4fe481" stroke-width="3.5" fill="none" marker-end="url(#ah)"/><text x="488" y="212" text-anchor="middle" fill="#4fe481" style="font:700 16px var(--fm)">×1.25</text>${Object.keys(N).map(node).join('')}</svg><div style="font-size:12.5px;line-height:1.6"><b style="color:var(--na)">矢印は攻撃の向き</b><br>酸・塩基・酸化剤・還元剤は、同じ属性に ×0.7<br><br>${ico('acid', 14)}H⁺の＋ ${ico('base', 14)}OH⁻の−<br>${ico('ox', 14)}e⁻を受けとる<br>${ico('red', 14)}e⁻をわたす<br><br>${ico('neu', 14)} 中性は相性なし。5属性に入らない物質のことで、水溶液の液性とは別<br><br>2属性の相手には倍率を掛け、2属性の攻撃は有利な方で計算する</div></div></div></div>`);
  ui.appendChild(m); m.querySelector('[data-x]').onclick = () => { sfx.play('tap'); m.remove(); };
}
// ガチャは専用の舞台で見せ、終わったら選んだ背景に戻す
const gaUI = { chip() { }, boom() { }, card() { } }, ELC = e => EL[e] ? EL[e][0] : '#cfe0ff'; let GA = null;
function gaBg(v) { if (v && !GA.on) { GA.enter(); G.setTheme(THEMES.length); app.dataset.th = 'g'; } else if (v) GA.enter(); else if (GA.on) { GA.leave(); setBg0(); } }
// 新しい版が出ていれば、戦闘中でないときに読みなおす
const update = () => window.__up && window.__up(() => { if (scr === 'battle' || scr === 'tour' || scr === 'gacha') { window.__upb = 0; try { Object.keys(sessionStorage).filter(k => k.startsWith('gv-')).forEach(k => sessionStorage.removeItem(k)); } catch (e) { } return false; } save(); toast('新しい版に更新しています'); return true; });
function toast(t) { const o = $('#toast'); if (o) o.remove(); const e = el(`<div id="toast" class="glass lt hint" style="z-index:6${scr === 'battle' ? '' : ';top:auto;bottom:12px'}">${t}</div>`); ui.appendChild(e); setTimeout(() => e.remove(), t.length > 26 ? 4600 : 2600); }

// ---------- ガチャ ----------
const CEIL = 10, PRICE = 3, PULLS = n => n === 10 ? 11 : n; // 天井の回数、1回の結晶、10連は11回引ける
const pbtn = (n, again) => `<button class="btn ${n === 10 ? 'g' : 'p'}" data-n="${n}" ${S.gem < n * PRICE ? 'disabled' : ''}>${again ? 'もう' : ''}${n === 10 ? '10連' : '1回'}合成<i class="gm"></i>${n * PRICE}${n === 10 ? '<em>＋1回おまけ</em>' : ''}</button>`;
// モルに変えたときの量：制圧したステージが増えるほど多い（はじめ R 150・SR 500・UR 2000、全制圧で10倍）
const molOf = id => Math.round({ R: 150, SR: 500, UR: 2000 }[UNITS[id].rar] * (1 + 9 * Math.min(1, Object.values(S.clear).filter(Boolean).length / STAGES.length)) / 10) * 10;
function draw1() {
  const sure = (S.up || 0) >= CEIL - 1; let x = Math.random() * 100, rar = 'R'; for (const [r, p] of RATES) { if (x < p) { rar = r; break; } x -= p; } if (sure) rar = 'UR'; S.up = rar === 'UR' ? 0 : (S.up || 0) + 1;
  const pool = ORDER.filter(i => UNITS[i].rar === rar), id = pool[Math.random() * pool.length | 0], isNew = !S.own[id];
  if (isNew) { S.own[id] = { lv: Math.max(1, Math.round(S.deck.reduce((s, i) => s + S.own[i].lv, 0) / S.deck.length) - 1), plus: 0 }; if (S.deck.length < 8) S.deck.push(id); } else S.own[id].plus++; return { id, isNew, sure, plus: S.own[id].plus };
}
function pull(n, pre) {
  if (S.gem < n * PRICE || cur.st !== 'idle') return; S.gem -= n * PRICE; const list = pre || Array.from({ length: PULLS(n) }, draw1); save(); cur.list = list; cur.i = -1; next();
  function next() {
    cur.i++; if (cur.i >= list.length) { if (pre) go('gacha'); else results(list, n); return; } const q = list[cur.i], u = UNITS[q.id], d = DEX[q.id]; cur.st = 'run';
    const r = screen('gacha', `<div class="gin"></div><div class="nm ${u.rar}"><span class="tag">${u.rar}</span>${q.isNew ? '<span class="tag nw">新しい分子</span>' : `<span class="dup">重複　＋${q.plus}</span>`}<h3 style="font-size:${Math.min(40, 322 / [...d.name].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? .72 : 1), 0) | 0)}px">${d.name}</h3><div class="f">${d.f}</div><div class="abr">${badges(q.id, 14)}</div><p>${u.job}。${u.skill}</p></div><div class="cnt">${list.length > 1 ? `${cur.i + 1} / ${list.length}` : ''}</div><div class="gtp"></div><button class="gall" aria-label="とばす"></button>${list.length > 1 ? '<button class="btn gsk2">すべてとばす</button>' : ''}`);
    Object.assign(gaUI, { chip(e, n, sk) { const b = el(`<span class="${sk ? '' : 'gi'}" style="--c:${ELC(e)}"><b>${e}</b>${n ? `<i>×${n}</i>` : ''}</span>`); r.querySelector('.gin').appendChild(b); }, boom() { r.querySelector('.gin').classList.add('out'); }, card() { r.querySelector('.nm').classList.add('on'); r.querySelector('.gtp').textContent = cur.i + 1 < list.length ? 'タップで次の分子' : 'タップで進む'; } });
    r.querySelector('.gtp').textContent = 'タップでとばす'; GA.play(q); r.querySelector('.gall').onclick = () => { if (GA.shown4()) { sfx.play('tap'); next(); } else GA.skip(); }; on(r, '.gsk2', () => { sfx.play('tap'); results(list, n); });
  }
}
// 結果の一覧。いらない分子を選んで、モルに変えられる
function results(list, n) {
  cur.st = 'list'; GA.mode = 'list'; GA.hush(); let see = null, busy = false; const sel = new Set();
  const face = (q, i) => { const u = UNITS[q.id], d = DEX[q.id]; return `<button class="${u.rar}" data-c="${i}" style="--i:${i}" aria-pressed="false"><span class="tag">${u.rar}</span><em class="${q.isNew ? '' : 'd'}"></em><img src="${thumb(q.id)}" alt=""><b class="${[...d.name].length > 9 ? 'ln' : ''}">${d.name}</b><span class="f">${d.fs === d.name ? "" : d.fs || d.f}</span>${q.sure ? '<span class="sure">UR確定</span>' : ''}<i class="fr"></i><span class="mo"><i></i><b></b></span></button>`; };
  const r = screen('gacha', `<div class="gls"><div class="hd"><h2>${ttl('Result', '合成結果')}</h2>${curr()}</div><div class="gr ${list.length === 1 ? 'one' : ''}">${list.map(face).join('')}</div><div class="gif"></div><div class="bt"><button class="btn" data-b>戻る</button>${list.length > 1 ? '<button class="btn" data-d></button>' : ''}<button class="btn p" data-m></button>${pbtn(n, 1)}</div></div>`), C = [...r.querySelectorAll('[data-c]')], mc = r.querySelector('.cur .m');
  const own = id => S.own[id] ? S.own[id].plus + 1 : 0, left = id => list.filter((q, i) => q.id === id && sel.has(i)).length, dups = () => list.map((q, i) => i).filter(i => !list[i].mol && !list[i].isNew), sum = () => [...sel].reduce((s, i) => s + molOf(list[i].id), 0);
  function draw() {
    C.forEach((e, i) => { const q = list[i]; e.classList.toggle('sel', sel.has(i)); e.classList.toggle('see', see === i); e.setAttribute('aria-pressed', sel.has(i)); e.querySelector('em').textContent = q.isNew ? '新' : `＋${q.plus}`; e.querySelector('em').className = q.isNew ? '' : 'd'; e.querySelector('.mo b').innerHTML = mf(q.mol || molOf(q.id)); });
    const g = r.querySelector('.gif'), q = see == null ? null : list[see]; if (!q || q.mol) g.innerHTML = list.every(q => q.mol) ? '' : '<p class="ho">いらない分子はタップで選んで、モルに変えられる</p>'; else { const u = UNITS[q.id], d = DEX[q.id], o = S.own[q.id], k = left(q.id), a = own(q.id) - k; g.innerHTML = `<p><b>${d.name}</b>${u.job}。${u.skill}</p><span class="${a < 1 ? 'no' : ''}">Lv ${o.lv}<i></i>${!k ? `＋${o.plus}` : a < 1 ? '手放す' : `＋${o.plus} → ＋${a - 1}`}</span>`; }
    const D = dups(), all = D.length && D.every(i => sel.has(i)), b = r.querySelector('[data-d]'), m = r.querySelector('[data-m]'); if (b) { b.textContent = all ? '選択を外す' : `重複をぜんぶ選ぶ`; b.disabled = busy || !D.length; } m.innerHTML = sel.size ? `モルに変える<i class="ml"></i>${mf(sum())}` : 'モルに変える'; m.disabled = busy || !sel.size;
  }
  function conv() {
    const L = [...sel].sort((a, b) => a - b), gain = sum(), from = S.mol; busy = true; for (const i of L) { const q = list[i], o = S.own[q.id]; q.mol = molOf(q.id); if (o.plus > 0) o.plus--; else { delete S.own[q.id]; S.deck = S.deck.filter(x => x !== q.id); } } if (!S.deck.length) S.deck = [ORDER.find(i => S.own[i])];
    for (const id of new Set(list.map(q => q.id))) { const k = list.filter(q => q.id === id && !q.mol), lost = list.some(q => q.id === id && q.mol && q.isNew); if (lost && k.length) { list.forEach(q => { if (q.id === id && q.mol) q.isNew = false; }); k[0].isNew = true; } k.reverse().forEach((q, j) => q.plus = S.own[id].plus - j); } // 残ったカードの表示をつけなおす
    S.mol += gain; save(); sel.clear(); see = null; const box = r.getBoundingClientRect(), at = e => { const b = e.getBoundingClientRect(), [x0, y0] = loc({ clientX: b.left, clientY: b.top }), [x1, y1] = loc({ clientX: b.right, clientY: b.bottom }); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, s: Math.abs(x1 - x0) }; }, to = at(mc.querySelector('i')); let tk = 0; mc.lastChild.innerHTML = mf(from);
    const items = L.map(i => { const im = C[i].querySelector('img'); return { img: im, ...at(im), v: list[i].mol }; }); L.forEach((i, j) => { C[i].style.setProperty('--d', j * .055 + 's'); C[i].classList.add('cv'); C[i].disabled = true; }); sfx.play('gsuck'); draw();
    molFly(r, W, H, items, [to.x, to.y], (v, end) => { mc.lastChild.innerHTML = mf(from + v); const t = performance.now(); if (t - tk > 70) { tk = t; sfx.play('tick'); mc.classList.remove('hit'); void mc.offsetWidth; mc.classList.add('hit'); } if (end) { mc.lastChild.innerHTML = mf(S.mol); sfx.play('up'); busy = false; draw(); } });
  }
  function ask() {
    const ids = [...new Set([...sel].map(i => list[i].id))], gone = ids.filter(i => own(i) - left(i) < 1), ur = ids.filter(i => UNITS[i].rar === 'UR' && !gone.includes(i)); sfx.play('tap'); if (!gone.length && !ur.length) return conv(); const nm = L => L.map(i => DEX[i].name).join('、');
    const m = el(`<div class="modal"><div class="glass cvm"><h2>${ttl('Convert', 'モルに変える')}</h2>${gone.length ? `<p><b>${nm(gone)}</b> を手放す。図鑑では「未入手」に戻り、使うにはもう一度引く必要がある。</p>` : ''}${ur.length ? `<p>UR の <b>${nm(ur)}</b> の「＋」が減る。</p>` : ''}<div class="bt"><button class="btn" data-x>やめる</button><button class="btn p" data-y>変える<i class="ml"></i>${mf(sum())}</button></div></div></div>`); ui.appendChild(m); m.querySelector('[data-x]').onclick = () => { sfx.play('tap'); m.remove(); }; m.querySelector('[data-y]').onclick = () => { m.remove(); conv(); };
  }
  draw(); sfx.play('win'); on(r, '[data-b]', () => { sfx.play('tap'); go('gacha'); }); on(r, '[data-n]', () => { if (busy) return; cur.st = 'idle'; pull(n); }); on(r, '[data-m]', () => { if (!busy && sel.size) ask(); });
  on(r, '[data-c]', e => { const i = +e.dataset.c; if (busy || list[i].mol) return; sfx.play('tap'); sel.has(i) ? sel.delete(i) : sel.add(i); see = i; draw(); }); on(r, '[data-d]', () => { const D = dups(), all = D.every(i => sel.has(i)); sfx.play('tap'); D.forEach(i => all ? sel.delete(i) : sel.add(i)); draw(); });
}

// ---------- 戦闘 ----------
let fol = { x: 0, t: 0 }; // 長い戦場で、いま見ている場所
let hud = null, pops = [], popT = {}, lastHud = 0, zoom = { z: 1, x: 0, y: 0 }, runNew = [];
function startBattle(no, tutorial) {
  G.showBases(true); V.reset(); const deck = tutorial ? DECK : S.deck, spk = tutorial ? 'knall' : S.sp; B = new Battle(no, deck, S.own, spk, V.fx); G.temp = B.T0; G.T0 = B.T0; setBg0(); G.setEdge(B.edge); fol = { x: Math.min(0, EDGE - B.edge), t: 0 }; insp = null; thDown = false; paused = false; speed = tutorial ? 1 : ST.op('sp0'); zoom = { z: 1, x: 0, y: 0 }; pops = []; popT = {}; popQ = []; runNew = []; G.bmat.forEach(m => m.uL.value = 1); const sp = SPECIALS[spk];
  const r = screen('hud', `<div class="nmz"></div><div class="bh" style="left:10px"><i></i><span></span></div><div class="bh e" style="right:10px"><i></i><span></span></div><div class="mid">${STAGES[no].n}</div><button class="tb pz" aria-label="一時停止"></button><button class="tb spd">×${speed}</button><button class="tb nmb ${S.nm ? 'on' : ''}" aria-pressed="${!!S.nm}">名前</button><button class="tb crb ${ST.op('cr') ? 'on' : ''}" aria-label="分子の見た目：クリスタル" aria-pressed="${!!ST.op('cr')}">${GEM}</button><button class="tb r25" aria-label="${B.T0}℃に戻す"><svg viewBox="0 0 20 20"><path d="M4.2 7.2A6.6 6.6 0 1 1 3.6 12"/><path d="M4 2.6V7.4H8.8"/></svg>${B.T0 < 0 ? '−' + -B.T0 : B.T0}℃</button>
    <div class="bb" hidden><b></b><div><i></i></div><span class="bbs"></span></div>${SEC.map(s => `<div class="sl st${s.id}"><b>${['Gas', 'Liquid', 'Solid'][s.id]}</b>${s.name}</div>`).join('')}${B.edge > EDGE ? '<canvas class="mmp" width="1040" height="28"></canvas>' : ''}<div id="pops"></div>
    <div class="th" role="slider" aria-label="温度" aria-valuemin="-100" aria-valuemax="200"><div class="tube"></div><div class="hg"></div><div class="bulb"></div>${[200, 100, 0, -100].filter(t => Math.abs(t - B.T0) > 20 || t === B.T0).concat([0, 100].includes(B.T0) ? [] : B.T0).map(t => `<div class="tk ${t === B.T0 ? 't0' : ''}" data-t="${t}">${t}</div>`).join('')}<div class="kn"></div><div class="now"></div></div>
    <div class="dock"><div class="en glass lt"><div class="v"></div><button class="u"></button></div><div class="dk">${B.deck.map((s, i) => card(s.id, { at: `data-i="${i}"`, cls: s.ng ? 'ng' : '' })).join('')}</div><button class="spb" style="--c:${sp.col};--ch:0"><span>${sp.n.replace('テルミット反応', 'テル<br>ミット').replace('水素爆鳴気', '水素<br>爆鳴気').replace('ダニエル電池', 'ダニエル<br>電池').replace('液体窒素', '液体<br>窒素')}</span></button></div>`);
  hud = { r, b0: r.querySelectorAll('.bh')[0], b1: r.querySelectorAll('.bh')[1], v: r.querySelector('.en .v'), u: r.querySelector('.en .u'), cards: [...r.querySelectorAll('.dk .card')], th: r.querySelector('.th'), sp: r.querySelector('.spb'), bb: r.querySelector('.bb'), sl: [...r.querySelectorAll('.sl')], pops: r.querySelector('#pops'), r25: r.querySelector('.r25'), mm: r.querySelector('.mmp') }; hud.cards.forEach(c => c.insertAdjacentHTML('beforeend', '<i class="cwb"><i></i></i>')); NM.attach(r.querySelector('.nmz'));
  // カードのすき間やふちを押しても、いちばん近い1枚として受けとる。性能の欄が開いていたら、閉じてそのまま出撃する
  // 指を離すと出撃。0.6秒押し続けると、出撃せずに性能の欄を開く。押している指ごとに覚えるので、2本の指で続けて押しても取りこぼさない
  holds.clear(); want = []; r.querySelector('.dk').addEventListener('pointerdown', e => { e.preventDefault(); if (paused || B.over) return; let i = hud.cards.indexOf(e.target.closest('.card')); if (i < 0) { const x = loc(e)[0]; let bd = 1e9; hud.cards.forEach((c, j) => { const d = Math.abs(x - cardX(c)); if (d < bd) { bd = d; i = j; } }); if (bd > hud.cards[i].offsetWidth * .5 + 10) return; } if (insp && !TU.on) closeInsp(); drop(e.pointerId); const c = hud.cards[i]; c.classList.remove('hld'); void c.offsetWidth; c.classList.add('hld'); holds.set(e.pointerId, { i, c, t: e.timeStamp, n: performance.now(), p: 0 }); });
  hud.u.addEventListener('pointerdown', () => { if (!B.upgrade()) sfx.play('no'); hudTick(true); }); hud.sp.addEventListener('pointerdown', () => { if (B.useSpecial()) { banner(sp.n, fmt(sp.q), sp.col); } else sfx.play('no'); });
  on(r, '.pz', pause); on(r, '.spd', e => { speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; e.textContent = '×' + speed; sfx.play('tap'); }); on(r, '.nmb', () => { sfx.play('tap'); setNames(!S.nm); }); on(r, '.crb', () => { sfx.play('tap'); ST.set('cr', ST.op('cr') ? 0 : 1); ST.apply(); save(); crSync(); }); hud.r25.addEventListener('pointerdown', to25); hud.r25.addEventListener('click', to25);
  const th = hud.th; const y2T = e => { const R = th.getBoundingClientRect(), y = (loc(e)[1] - 66), h = th.offsetHeight; return Math.round(200 - (y - 12) / (h - 44) * 300); }; let dn = false; const mv = e => { let T = Math.max(-100, Math.min(200, y2T(e))); if (Math.abs(T - B.T0) < 9) T = B.T0; B.setTemp(T); tempTip(true); hudTick(true); }; th.addEventListener('pointerdown', e => { dn = thDown = true; th.setPointerCapture(e.pointerId); mv(e); }); th.addEventListener('pointermove', e => { if (dn) mv(e); }); const up = () => { dn = thDown = false; tempTip(false); }; th.addEventListener('pointerup', up); th.addEventListener('pointercancel', up);
  for (const q of STAGES[no].sp) S.seen[q[0]] = 1; layout(true); hudTick(true); if (tutorial) TU.guide(); else if (!S.lp) setTimeout(() => { if (B && B.no === no && scr === 'battle' && !S.lp) { S.lp = 1; save(); toast('カードを長押しすると、性能が見られる'); } }, 5200); const g = GIM[STAGES[no].g]; if (g && !tutorial) setTimeout(() => { if (B && B.no === no && B.t < 4) banner(g.n, limText(STAGES[no]) || g.d, '#5f95ff'); }, 350);
}
const limText = s => !s.lim ? '' : s.lim.one ? '出撃できるのは、編成のいちばん左の1種だけ' : s.lim.rar ? `出撃できるのは、レア度${s.lim.rar}の分子だけ` : '';
// 長い戦場：前線を追いかける。なぞった直後は、しばらくその場所を見せる
function follow(dt) {
  const L = B.edge - EDGE; if (fol.t > 0) fol.t -= dt; else if (!V.focus) { let a = -B.edge, b = B.edge; for (const u of B.units) { if (u.hp <= 0 || u.wall) continue; if (u.team) b = Math.min(b, u.x); else a = Math.max(a, u.x); } const to = Math.max(-L, Math.min(L, a <= -B.edge + 1 && b >= B.edge - 1 ? -L : (Math.max(a, -B.edge) * .55 + b * .45))); fol.x += (to - fol.x) * (1 - Math.exp(-dt * 1.5)); } if (!V.focus) layout();
  const c = hud.mm; if (!c) return; const g = c.getContext('2d'), w = c.width, h = c.height, X = x => 20 + (x + B.edge) / (2 * B.edge) * (w - 40); g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(160,190,255,.5)'; g.fillRect(20, h / 2 - 1, w - 40, 2);
  const a = X(Math.max(-B.edge, fol.x - EDGE)), b = X(Math.min(B.edge, fol.x + EDGE)); g.fillStyle = 'rgba(190,212,255,.20)'; g.fillRect(a, 3, b - a, h - 6); g.strokeStyle = 'rgba(225,236,255,.85)'; g.lineWidth = 2; g.strokeRect(a, 3, b - a, h - 6);
  for (const u of B.units) { if (u.hp <= 0 || u.wall) continue; g.fillStyle = u.team ? '#ff5f78' : '#86b8ff'; const r = u.sp.boss ? 9 : u.sp.tank ? 3 : 4.5; g.beginPath(); g.arc(X(Math.max(-B.edge, Math.min(B.edge, u.x))), h / 2, r, 0, 7); g.fill(); } g.fillStyle = '#7db8ff'; g.fillRect(8, 4, 7, h - 8); g.fillStyle = '#ff5f78'; g.fillRect(w - 15, 4, 7, h - 8);
}
// ちょうど気温（ふつうは25℃）に戻す。名前表示の切り替え
const NM = makeNames(); function to25() { if (!B || B.over || paused) return; if (B.Tset === B.T0) return; B.setTemp(B.T0); sfx.play('tap'); tempTip(false); hudTick(true); }
// 分子の見た目を、ふつうとクリスタルで切りかえるボタン
const GEM = '<svg viewBox="0 0 24 24"><path d="M7 3.5H17L22 9.5L12 21.5L2 9.5Z" fill="#7fb4ff"/><path d="M7 3.5L8 9.5H2Z" fill="#dcebff"/><path d="M7 3.5H17L16 9.5H8Z" fill="#fff"/><path d="M17 3.5L22 9.5H16Z" fill="#a9ccff"/><path d="M2 9.5H8L12 21.5Z" fill="#8fc0ff"/><path d="M8 9.5H16L12 21.5Z" fill="#c9e0ff"/><path d="M16 9.5H22L12 21.5Z" fill="#3f78e0"/></svg>';
const crSync = () => { const b = $('.crb'), v = !!ST.op('cr'); if (b) { b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); } };
function setNames(v) { S.nm = v ? 1 : 0; save(); const b = $('.nmb'); if (b) { b.classList.toggle('on', !!v); b.setAttribute('aria-pressed', !!v); } if (!v) NM.clear(); }
// 押しっぱなしで続けて出撃
const cardX = c => c.offsetLeft + c.parentNode.offsetLeft + c.parentNode.parentNode.offsetLeft + c.offsetWidth / 2; // カードの中心
const LONG = 600, holds = new Map(); let want = []; // want: 少し早く押したカード。用意ができしだい、押した順に出る
const say = (i, t) => { const c = hud.cards[i], o = ui.querySelector('.hud .cnt, #battle .cnt'); if (o) o.remove(); const e = el(`<div class="cnt">${t}</div>`); e.style.left = cardX(c) + 'px'; hud.r.appendChild(e); setTimeout(() => e.remove(), 1000); };
// 押されたが、いまは出せないとき：もうすぐ出せるなら予約し、そうでなければ理由を出す
function cant(i) {
  const s = B.deck[i], sp = UNITS[s.id], c = hud.cards[i], lack = (sp.cost - B.e) / B.rate, full = B.full(sp); if (want.includes(i)) return say(i, full ? '満員。空いたら出る' : '予約中');
  if (!s.ng && sp.cost <= B.cap && s.cd <= 6 && lack <= 6) { want.push(i); c.classList.add('rsv'); sfx.play('tap'); return say(i, full ? '満員。空いたら出る' : '予約'); }
  sfx.play('no'); say(i, s.ng ? 'このステージでは出撃できない' : sp.cost > B.cap ? '反応炉の強化が必要' : s.cd > 6 && s.cd >= lack ? `あと${Math.ceil(s.cd)}秒` : `あと${Math.ceil(sp.cost - B.e)}kJ`); c.classList.remove('nope'); void c.offsetWidth; c.classList.add('nope');
}
function unwant(i) { want = want.filter(q => q !== i); hud.cards[i].classList.remove('rsv'); }
function wantTick() { for (const i of [...want]) if (!put(i) && B.deck[i].cd <= 0 && !B.full(UNITS[B.deck[i].id])) break; } // 先の予約がkJを待つ間は、後の予約に使わせない
function put(i) { if (!B.deploy(i)) return false; if (want.includes(i)) unwant(i); const l = hud.sl[phaseAt(B.deck[i].id, B.T)], c = hud.cards[i]; l.classList.remove('go'); c.classList.remove('dep', 'nope'); void l.offsetWidth; l.classList.add('go'); c.classList.add('dep'); return true; }
// 押している指を1本終わらせる。fire なら出撃
function drop(id, fire) { const h = holds.get(id); if (!h) return; holds.delete(id); if (![...holds.values()].some(q => q.c === h.c)) h.c.classList.remove('hld'); if (!fire || !B || paused || B.over || !hud || hud.cards[h.i] !== h.c) return; if (!put(h.i)) cant(h.i); hudTick(true); }
// 画面が一瞬つっかえても長押しと間違えないよう、1コマで進む時間に上限をつけて数える。離したときは、指の触れていた時間で決める
function holdTick() { const n = performance.now(); for (const [id, h] of holds) { h.p += Math.min(90, n - h.n); h.n = n; if (paused || B.over) drop(id); else if (!TU.on && h.p >= LONG) look(id, h); } }
function look(id, h) { drop(id); S.lp = 1; openAlly(B.deck[h.i].id, null, h.i); }
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { const h = holds.get(e.pointerId); if (h && ev === 'pointerup' && !TU.on && B && !paused && !B.over && e.timeStamp - h.t >= LONG) look(e.pointerId, h); else drop(e.pointerId, true); }); // 途中で取り消された押し方も、出撃として受けとる
const tY = T => { const h = hud.th.offsetHeight; return 20 + (T + 100) / 300 * (h - 44); };
function tempTip(show) {
  let t = $('.tip'); if (!show) { if (t) t.remove(); return; } const T = B.Tset, ids = [...new Set([...S.deck, ...B.units.filter(u => !u.wall && !u.dead).map(u => u.id), ...STAGES[B.no].foe])].filter(i => PHASE[i]), g = {}; for (const i of ids) { const a = phaseAt(i, B.T0), b = phaseAt(i, T); if (a !== b) (g[a + '' + b] = g[a + '' + b] || []).push(DEX[i].f); }
  const nm = { '10': '液体 → 気体', '12': '液体 → 固体', '01': '気体 → 液体', '02': '気体 → 固体', '20': '固体 → 気体', '21': '固体 → 液体' }; const h = Object.keys(g).map(q => `<div><b class="st${q[1]}" style="padding:0 6px;border-radius:4px;color:#0a1230;padding:0 6px">${nm[q]}</b> <span class="f">${g[q].join('、')}</span></div>`).join('') || (T === B.T0 ? (T === 25 ? '室温。kJは減らない' : `この場所の気温 ${T}℃。kJは減らない`) : 'この温度では状態は変わらない'); if (!t) { t = el('<div class="tip glass lt"></div>'); hud.r.appendChild(t); } t.innerHTML = h;
}
function hudTick(force) {
  const n = performance.now(); if (!force && n - lastHud < 90) return; lastHud = n; const h = hud, b = B, pc = [0, 1].map(i => b.base[i].hp / b.base[i].max); [h.b0, h.b1].forEach((e, i) => { e.firstChild.style.transform = `scaleX(${Math.min(1, pc[i])})`; e.lastChild.textContent = Math.ceil(b.base[i].hp); });
  h.v.innerHTML = `${Math.floor(b.e)}<small>/${b.cap}kJ</small>`; const uc = b.upCost; h.u.innerHTML = uc ? `反応炉 Lv${b.elv}<br>${uc} kJで強化` : `反応炉 最大`; h.u.classList.toggle('ok', !!uc && b.e >= uc);
  h.cards.forEach((c, i) => { const s = b.deck[i]; c.style.setProperty('--cd', s.cd > 0 ? s.cd / (s.cdm || 1) : 0); const poor = b.e < UNITS[s.id].cost, full = b.full(UNITS[s.id]), rdy = !(s.cd > 0) && !poor && !full && !s.ng; c.classList.toggle('poor', poor); c.classList.toggle('full', full); c.classList.toggle('wt', s.cd > 0);
    // 出せない間は灰色。出せるようになった瞬間に一度だけ光る
    if (rdy !== c._r) { c.classList.toggle('gry', !rdy); c.classList.toggle('rdy', rdy); c.classList.remove('lit'); if (rdy && c._r === false && n - (c._l || 0) > 900) { c._l = n; void c.offsetWidth; c.classList.add('lit'); } c._r = rdy; } const q = phaseAt(s.id, b.T), st = c.querySelector('.st'); if (st.dataset.q !== '' + q) { st.dataset.q = q; st.className = 'st st' + q; st.textContent = SN[q]; } });
  h.sp.style.setProperty('--ch', b.charge); h.sp.classList.toggle('rdy', b.charge >= 1);
  const th = h.th, T = b.T, y = tY(T), col = T < 5 ? '#7fb8ff' : T < 45 ? '#dbe6fb' : '#ff6a4c'; th.querySelector('.hg').style.cssText = `height:${y - 10}px;background:linear-gradient(90deg,${col},#fff6 40%,${col});box-shadow:0 0 12px ${col}`; const bu = th.querySelector('.bulb'); bu.style.background = `radial-gradient(circle at 35% 30%,#fff,${col} 40%,#0a1230)`; bu.style.filter = `drop-shadow(0 0 8px ${col})`; th.querySelector('.kn').style.bottom = tY(b.Tset) + 'px'; const nw = th.querySelector('.now'); nw.style.bottom = y + 'px'; nw.style.color = col; nw.textContent = Math.round(T) + '℃'; th.querySelectorAll('.tk').forEach(e => { e.style.bottom = tY(+e.dataset.t) + 'px'; e.style.opacity = Math.abs(+e.dataset.t - T) < 24 ? 0 : .8; });
  h.r25.classList.toggle('on', b.Tset !== b.T0); h.r25.classList.toggle('go', b.Tset === b.T0 && Math.abs(T - b.T0) > .5);
  const bo = b.boss && b.boss.hp > 0 && !b.boss.dead; h.bb.hidden = !bo; if (bo) { const bn = h.bb.querySelector('b'); if (bn.dataset.i !== b.boss.id) { bn.dataset.i = b.boss.id; bn.innerHTML = at(b.boss.id).map(a => ico(a, 16)).join('') + ' ' + (b.boss.sp.big ? '巨大な' : '') + DEX[b.boss.id].name + '<i></i>'; } { const n = b.bossLeft, e = bn.querySelector('i'); if (e) e.textContent = n > 1 ? `　残り${n}体` : ''; } h.bb.querySelector('div>i').style.transform = `scaleX(${b.boss.hp / b.boss.max})`;
    const L = b.units.filter(u => u.team === 1 && u.sp.boss && u.hp > 0 && !u.dead), q = h.bb.querySelector('.bbs'), key = L.length > 1 ? L.map(u => u.uid).join() : ''; if (q.dataset.k !== key) { q.dataset.k = key; q.innerHTML = key ? L.map(u => `<u><img src="${thumb(u.id)}" alt="${DEX[u.id].name}"></u>`).join('') : ''; } if (key) L.forEach((u, i) => { const e = q.children[i]; e.style.setProperty('--h', u.hp / u.max); e.classList.toggle('on', u === b.boss); }); }
  SEC.forEach((s, i) => { const p = G.project(-15, s.y + (i === 2 ? 1.1 : 1.0), 2); h.sl[i].style.top = Math.max(66, p[1] / k - 9) + 'px'; });
}
function banner(t, s, c) { const e = el(`<div class="bn"><b style="text-shadow:0 0 34px ${c || '#ff1040'},0 5px 0 rgba(20,4,30,.9)">${t}</b><span class="f">${s || ''}</span></div>`); hud.r.appendChild(e); setTimeout(() => e.remove(), 2300); }
function onReaction(rx, x, y, key) {
  if (!B) return; if (scr === 'tour') { if (popQ.length < 2 && performance.now() - (popT[key] || 0) > 1500) { popT[key] = performance.now(); popQ.push({ rx, x, y, isNew: false }); } return; } TU.reacted(); buzz(RBZ[rx.cat] || RBZ[rx.k] || 35, 1); const isNew = !S.rx[key]; if (isNew) { S.rx[key] = 1; S.mol += 30; runNew.push(key); save(); } const n = performance.now(), pm = ST.op('pop'); if (!pm || pm === 1 && !isNew) return; if (!isNew && (n - (popT[key] || 0) < 5200 || popQ.length > 1)) return; popT[key] = n; const q = { rx, x, y, isNew }; if (isNew) popQ.unshift(q); else popQ.push(q); }
let popQ = [], popN = 0;
function popTick() {
  const n = performance.now(); pops = pops.filter(p => n < p.t); if (!popQ.length || pops.length >= 3 || n < popN) return; popN = n + 260; const { rx, x, y, isNew } = popQ.shift(); const wide = ['neutral', 'redox'].includes(rx.cat || rx.k) && scr !== 'tour', [px, py] = G.project(x, y + (!wide ? 1.3 : y > 1.6 ? -3.7 : 4)), X = scr === 'tour' ? Math.max(430, Math.min(W - 150, px / k)) : Math.max(165, Math.min(W - 215, px / k)); let Y = Math.max(92, Math.min(H - 122, py / k)); for (let i = 0; i < 6; i++) { const c = pops.find(p => Math.abs(p.x - X) < 340 && Math.abs(p.y - Y) < 45); if (!c) break; Y = c.y > H * .45 ? c.y - 46 : c.y + 46; } if (Y < 80 || Y > H - 100) Y = H * .4; pops.push({ x: X, y: Y, t: n + (isNew ? 2700 : 1600) });
  const col = { neutral: '#7fe9ff', redox: '#ffc93a', gas: '#cfeeff', dissolve: '#ffb05a', precip: '#fff', thermite: '#ff7a2a', explode: '#ffb03a', organic: '#ff7ac0', catal: '#ffd45a', passive: '#9fb4d8', complex: '#4a6bff' }[rx.k]; const e = el(`<div class="pop ${isNew ? 'new' : ''}" style="left:${X}px;top:${Y}px;--c:${col}"><b>${rx.n}</b><span>${fmt(rx.q)}</span></div>`); hud.pops.appendChild(e); setTimeout(() => e.remove(), isNew ? 3000 : 1900);
}
// 振動：ボスと拠点は必ず、反応はそれらの振動が終わってから。反応の強さは種類で変える
let bzT = 0, bzU = 0; const RBZ = { explode: [70, 30, 110], thermite: [60, 30, 90], neutral: [45, 35, 45], redox: [45, 35, 45], gas: 35, dissolve: 35, precip: 30, organic: 35, catal: 30, passive: 25, complex: 30 };
const buzz = (v, weak) => { const n = performance.now(); if (!ST.op('vib') || !navigator.vibrate || (weak ? n < bzU : n - bzT < 500)) return; if (!weak) bzT = n; bzU = n + [].concat(v).reduce((a, b) => a + b) + (weak ? 180 : 60); try { navigator.vibrate(v); } catch (e) { } };
function onEvent(ev, a, n) {
  if (!B) return; if (ev === 'base') { if (a === 0) buzz(70); return; } if (ev === 'boss') buzz([90, 60, 200]); if (ev === 'boss') { if (n > 1) { const L = B.units.filter(u => u.team === 1 && u.mode === 'leap').map(u => DEX[u.id].fs || DEX[u.id].f); banner(`ボス${n}体 同時出現`, L.join('　') + '<br>すべて倒すまで敵拠点はバリアで守られる'); } else banner((a.sp.big ? '巨大な' : '') + DEX[a.id].name, ENEMIES[a.id].type + '　倒すまで敵拠点はバリアで守られる'); } if (ev === 'toxic' && !B.toxicSaid) { B.toxicSaid = 1; toast('まぜるな危険。塩素系漂白剤と酸を混ぜると有毒な塩素が出る。現実では絶対に混ぜない'); } if (ev === 'wave') toast('敵拠点から増援が出た'); if (ev === 'tempOut') toast(B.T0 === 25 ? 'kJが尽きたため、室温に戻った' : `kJが尽きたため、もとの気温 ${B.T0}℃に戻った`); if (ev === 'bossDown') banner('撃破', DEX[a.id].name + 'を分解した' + (B.bossLeft ? `　残り${B.bossLeft}体` : ''), '#8fbcff'); if (ev === 'end') { const b = B; setTimeout(() => { if (B === b) result(a > 0); }, 2600); }
}
function pause() { if (B.over || TU.on) return; closeInsp(); paused = true; sfx.play('tap'); const m = el(`<div class="modal"><div class="glass pau" style="width:664px"><h2>${ttl('Pause', '一時停止')}</h2><p style="margin:8px 0 0">${STAGES[B.no].hint}</p><div class="bt" style="justify-content:space-between"><button class="btn" data-q>あきらめる</button><button class="btn" data-af>相性表</button><button class="btn" data-st>設定</button><button class="btn p" data-c>続ける</button></div></div></div>`); hud.r.appendChild(m); m.querySelector('[data-af]').onclick = affTable; m.querySelector('[data-st]').onclick = () => { sfx.play('tap'); m.style.display = 'none'; ST.open('battle', () => { m.style.display = ''; }); }; m.querySelector('[data-c]').onclick = () => { paused = false; m.remove(); }; m.querySelector('[data-q]').onclick = () => go('map', { sel: B.no }); }
function result(win) {
  const no = B.no, st = STAGES[no], first = win && !S.clear[no], mol = Math.round(win ? st.mol * (first ? 1 : .6) : st.mol * .25 * (1 - B.base[1].hp / B.base[1].max)) + (win ? 0 : 20), gem = win ? (first ? st.gem : 2) : 0; S.mol += mol; S.gem += gem; if (win) { S.clear[no] = 1; (S.cd = S.cd || {})[no] = { d: B.deck.map(x => x.id), s: B.special, t: Date.now(), m: Math.floor(B.t) }; } const lim = win ? grant(S).pop() : null; save(); paused = true;
  const used = [...B.log.entries()].sort((a, b) => b[1] - a[1]).map(([key, n]) => ({ ...ALLRX.find(r => r.key === key), c: n })).filter(r => r.q), sp = first && Object.values(SPECIALS).find(s => s.open === no + 1);
  const miss = !win && st.foe.map(f => ALLRX.find(r => r.t === f && !B.log.has(r.key) && ORDER.some(i => S.own[i] && UNITS[i].re === r.r))).filter(Boolean).slice(0, 3);
  const m = el(`<div class="modal"><div class="glass"><h2>${win ? ttl('Victory', '制圧完了') : ttl('Defeat', '拠点陥落')}</h2><div class="res"><div class="big"><small>獲得</small>${mf(mol)} mol${gem ? `<br>結晶 ${gem}` : ''}<small style="margin-top:8px">撃破 ${B.kills}体　${Math.floor(B.t / 60)}分${String(Math.floor(B.t % 60)).padStart(2, '0')}秒</small>${runNew.length ? `<small style="color:var(--na)">新発見の反応 ${runNew.length}件　＋${mf(runNew.length * 30)} mol</small>` : ''}${sp ? `<small style="color:var(--cu)">必殺技「${sp.n}」を解放</small>` : ''}${lim ? `<div class="lmg ${UNITS[lim].gr || 'N'}"><img src="${thumb(lim)}" alt=""><span><small>ボス撃破の報酬</small><b>${DEX[lim].name}</b></span></div>` : ''}</div><div class="rx"><div class="sc"><div class="rl">${miss && miss.length ? miss.map(r => `<div><b style="color:var(--cu)">次に試す反応　${r.n}</b><span class="f">${fmt(r.q)}</span></div>`).join('') : ''}${used.length ? used.map(r => `<div><b style="color:var(--na)">${r.n}</b>${r.c}回<span class="f">${fmt(r.q)}</span></div>`).join('') : '<div class="un">反応は起きなかった。相手の性質に合わせて試薬を選ぼう。</div>'}</div></div></div></div><div class="bt"><button class="btn" data-a="map">作戦図へ</button><button class="btn" data-a="deck">強化する</button><button class="btn ${win ? '' : 'p'}" data-a="re">もう一度</button>${lim ? '<button class="btn p" data-a="lim">新しい分子を受け取る</button>' : win && no < STAGES.length - 1 ? '<button class="btn p" data-a="nx">次のステージ</button>' : ''}</div></div></div>`);
  hud.r.appendChild(m); scroller(m.querySelector('.sc')); m.querySelectorAll('[data-a]').forEach(e => e.onclick = () => { sfx.play('tap'); const a = e.dataset.a; a === 'lim' ? (go('gacha'), pull(0, [{ id: lim, isNew: true, plus: 0 }])) : a === 're' ? go('battle', { no }) : a === 'nx' ? go('map', { sel: no + 1 }) : go(a, a === 'map' ? { sel: no } : {}); });
}
// ---------- ステージの傾向（段・属性・くせ） ----------
const SJ = ['気体', '液体', '固体'], AJ = { acid: '酸', base: '塩基', ox: '酸化剤', red: '還元剤', org: '有機', neu: '中性' };
const KI = { s: 'M5 5h3v3H5zM12 3h3v3h-3zM18 8h3v3h-3zM8 11h3v3H8zM14 13h3v3h-3zM4 17h3v3H4zM11 19h3v3h-3zM19 17h3v3h-3z', b: 'M12 1.5L21.5 7V17L12 22.5L2.5 17V7Z', f: 'M2 4L10 12L2 20H7L15 12L7 4ZM10.5 4L18.5 12L10.5 20H15L23 12L15 4Z', l: 'M12 2L21 5.5V12C21 17.4 17.2 21 12 22.5C6.8 21 3 17.4 3 12V5.5Z' };
function trend(st) {
  const M = st.mix, top = M.indexOf(Math.max(...M)), A = st.att.filter(a => a[1] >= .58).slice(0, 2), t = TRAIT[st.k];
  return `<div class="mx"><div class="mxb" role="img" aria-label="${M.map((v, i) => v > .02 ? SJ[i] + Math.round(v * 100) + '%' : '').join(' ')}">${M.map((v, i) => v < .02 ? '' : `<i class="st${i} ${i === top && v > .5 ? 'on' : ''}" style="flex:${v.toFixed(3)}">${i === top && v > .5 ? `${SJ[i]}<b>${Math.round(v * 100)}</b>%` : v > .3 ? SN[i] : ''}</i>`).join('')}</div>${A.length ? `<span class="mt">${A.map(a => ico(a[0], 13)).join('')}${A.length > 1 ? '' : AJ[A[0][0]]}が多い</span>` : ''}${t ? `<span class="mt k${st.k}" aria-label="${t.n}"><svg width="12" height="12" viewBox="0 0 24 24"><path d="${KI[st.k]}"/></svg>${t.s}</span>` : ''}</div>`;
}
// ---------- 前回クリアしたときの編成 ----------
const cdOf = i => { const q = S.cd && S.cd[i]; return q && q.d && q.d.length && q.d.every(x => UNITS[x]) ? q : null; }, same = q => q.d.join() === S.deck.join() && q.s === S.sp;
function cdUse(i, then) { const q = cdOf(i), L = q.d.filter(x => S.own[x]); if (!L.length) { sfx.play('no'); return toast('この編成の分子を、いまは1つも持っていない'); } S.deck = L; if (q.s && SPECIALS[q.s] && (S.clear[SPECIALS[q.s].open - 1] || !SPECIALS[q.s].open)) S.sp = q.s; S.dk = 1; save(); sfx.play('spawn'); toast(`Stage ${i + 1} をクリアした編成にした` + (L.length < q.d.length ? `（持っていない${q.d.length - L.length}種は外した）` : '')); then(); }
function cdSheet(only, then) { // only: そのステージだけ。なければ新しい順の一覧
  const L = (only != null ? [only] : Object.keys(S.cd || {}).map(Number).sort((a, b) => (S.cd[b].t || 0) - (S.cd[a].t || 0))).filter(cdOf), one = only != null;
  const row = i => { const q = cdOf(i); return `<div class="cdr ${same(q) ? 'now' : ''}"><div class="cdh"><b>Stage ${i + 1}</b><span>${STAGES[i].n}</span><small>必殺技　${(SPECIALS[q.s] || {}).n || 'なし'}${q.m ? `　${Math.floor(q.m / 60)}分${String(q.m % 60).padStart(2, '0')}秒` : ''}</small>${same(q) ? '<em>いまの編成</em>' : `<button class="btn p" data-u="${i}">この編成にする</button>`}</div><div class="cdc">${q.d.map(x => card(x, { cls: S.own[x] ? '' : 'off', ct: S.own[x] ? 'Lv ' + S.own[x].lv : '未入手', at: 'tabindex="-1"' })).join('')}</div></div>`; };
  const m = el(`<div class="modal"><div class="glass cdm"><div class="hh"><h2>${ttl('Cleared Deck', 'クリアしたときの編成')}</h2><button class="btn" data-x>閉じる</button></div>${L.length ? `<div class="sc ${one ? 'one' : ''}"><div>${L.map(row).join('')}</div></div>` : '<p class="un">まだ記録がない。ステージをクリアすると、そのときの編成がここに残る。</p>'}</div></div>`);
  ui.appendChild(m); sfx.play('tap'); if (!one && L.length) scroller(m.querySelector('.sc')); m.querySelector('[data-x]').onclick = () => { sfx.play('tap'); m.remove(); }; m.querySelectorAll('[data-u]').forEach(e => e.onclick = () => { m.remove(); cdUse(+e.dataset.u, then); });
}
// ---------- 敵をタップして弱点を見る ----------
let insp = null, thDown = false; // insp: 見ている敵か味方。枠から開いたときは { card: 枠の番号 }
const HINT = { mh: '温めるほど速く分解する。アセチレンの炎や水素の爆発で燃える', hg: '−39℃未満に冷やすと固まり、受け流せなくなって大ダメージ。硫黄、王水、オゾンも効く', h2so4: '水をぶつけると溶解熱で大ダメージ。10℃未満なら凍って固体の段へ落ちる', f2: '100℃以上にすると、水が水蒸気になって上の段まで届く。貴ガスのキセノンとも反応する', diamond: 'テルミットか爆鳴気で白熱させてから、O₃を当てると燃える' };
function rate(id, foe) { const u = UNITS[id], am = power(id, foe), rx = (RX[foe] || {})[u.re]; if (!u.atk && !rx) return { m: 0 }; return rx ? { m: rxMul(rx) * (rx.k === 'passive' ? 1 : Math.max(1, am)), rx } : { m: am * (ENEMIES[foe] && ENEMIES[foe].hard ? .6 : 1) }; }
function pick(p) { // 画面座標からいちばん近い敵
  if (!B || B.over || paused) return; if (insp) { if (!guideAsk()) closeInsp(); return; } let best = null, bd = 1; const sc = H / G.view.h; for (const u of B.units) { if (u.hp <= 0 || u.wall || u.mode === 'leap' || u.team !== 1 && TU.on || TU.want && u.id !== TU.want) continue; const q = G.project(u.x, u.y, u.z), d = Math.hypot(q[0] / k - p[0], q[1] / k - p[1]) / Math.max(30, u.sp.size * sc * (u.sp.span ? .5 : .62)) + (u.sp.span ? .25 : 0); if (d < bd) { bd = d; best = u; } } if (best && best.team === 0) return openAlly(best.id, best); if (best) openInsp(best);
}
const guideAsk = () => TU.on;
function openInsp(u) {
  closeInsp(); insp = u; sfx.play('tap'); const id = u.id, d = DEX[id], [px] = G.project(u.x, u.y, u.z), left = px / k > W * .52; S.seen[id] = 1;
  const row = i => { const q = rate(i, id), un = UNITS[i], reach = un.cross || phaseAt(i, B.T) === u.sec; return { i, ...q, reach, s: q.m * (reach ? 1 : .55) }; }, all = S.deck.length && !TU.on ? S.deck : B.deck.map(x => x.id), L = all.map(row).filter(x => x.m > 1.05).sort((a, b) => b.s - a.s).slice(0, 3);
  const more = L.length ? [] : ORDER.map(row).filter(x => x.m > 1.2 && !all.includes(x.i)).sort((a, b) => (S.own[b.i] ? 1 : 0) - (S.own[a.i] ? 1 : 0) || b.s - a.s).slice(0, 3);
  const li = x => `<div class="ir ${x.reach ? '' : 'far'}">${card(x.i, { ct: '', at: 'tabindex="-1"' })}<div><b>${DEX[x.i].name}</b><span>${x.rx ? x.rx.n.replace(/（.*/, '') : '相性'} <em>×${(Math.round(x.m * 10) / 10)}</em></span><small>${UNITS[x.i].cross ? 'どの段にも届く' : x.reach ? '同じ段に出る' : `今は${SEC[phaseAt(x.i, B.T)].name}の段に出るので届かない`}</small></div></div>`;
  hud.r.appendChild(el(`<div class="insp glass lt ${left ? 'l' : 'r'}"><div class="ih"><img src="${thumb(id)}" alt=""><div><h3>${d.name}<span class="f">${d.f}</span></h3><div class="ibd">${badges(id, 13)}</div><small>いま<b class="st${u.sec}">${SEC[u.sec].name}</b>の段　体力 ${Math.ceil(u.hp)}</small></div></div>${HINT[id] ? `<p>${HINT[id]}</p>` : ''}<h4>${L.length ? 'この編成で効く分子' : more.length ? '編成に、よく効く分子がいない。候補はこれ' : '特別に効く分子はいない。数で押そう'}</h4>${(L.length ? L : more).map(li).join('')}${TU.on ? '' : '<div class="ic">どこかをタップして閉じる</div>'}</div>`));
}
function closeInsp() { insp = null; V.sel = null; if (hud) hud.cards.forEach(c => c.classList.remove('see')); const e = $('.insp'); if (e) e.remove(); }
// 味方の性能：戦場の分子か、枠の i を押すと開く。開いているあいだは時間が止まり、ほかの枠を押すと見くらべられる
const STM = { hp: 4200, atk: 900, rng: 12, as: 1.2, spd: 3.4 };
function openAlly(id, u, i) {
  closeInsp(); insp = u || { card: i }; V.sel = u || null; sfx.play('tap'); const sp = u ? u.sp : UNITS[id], base = UNITS[id] || FUSED[id] || PRODUCTS[id] || sp, d = DEX[id], o = S.own[id], sl = B.deck.find(x => x.id === id), mul = u ? 1 : lvMul(sl.lv, sl.plus), sec = u ? u.sec : phaseAt(id, B.T), ci = u ? B.deck.findIndex(x => x.id === id) : i;
  const hp = Math.round(u ? u.max : sp.hp * mul), atk = Math.round(u ? u.atk : (sp.atk || 0) * mul), rng = u ? u.rng : sp.rng || 1.6, as = 1 / (sp.int || 1.4), spd = sp.spd || 1.7; if (ci >= 0) hud.cards[ci].classList.add('see');
  const px = u ? G.project(u.x, u.y, u.z)[0] / k : hud.cards[i].offsetLeft + hud.cards[i].parentNode.offsetLeft, left = u ? px > W * .5 : px > W * .5;
  const st = (n, v, q) => `<div><b>${n}</b><span>${v}</span><i><u style="width:${Math.round(Math.min(1, q) * 100)}%"></u></i></div>`, F = [...new Set(STAGES[B.no].sp.map(q => q[0]))], rt = UNITS[id] ? F.map(f => ({ f, ...rate(id, f) })) : F.map(f => ({ f, m: power(id, f) })), good = rt.filter(x => x.m > 1.05).sort((a, b) => b.m - a.m).slice(0, 5), bad = rt.filter(x => x.m < .95).sort((a, b) => a.m - b.m).slice(0, 5);
  const fl = (L, c) => L.map(x => `<div class="${c}"><img src="${thumb(x.f)}" alt="${DEX[x.f].name}"><em>×${Math.round(x.m * 10) / 10}</em></div>`).join(''), ef = UNITS[id] ? effText(id) : '', cr = ['N', 'R', 'SR', 'UR'].includes(base.rar) ? base.rar : '', fx = u ? [u.slowT > 0 && dbIcon('slow') + '鈍足', u.weakT > 0 && dbIcon('weak') + '攻撃力↓', u.stun > 0 && dbIcon('stop') + '停止', u.den && '失活', u.vul && '加硫', u.cat && '触媒で加速'].filter(Boolean) : [];
  hud.r.appendChild(el(`<div class="insp ally glass lt ${left ? 'l' : 'r'}"><div><div class="ih"><img src="${thumb(id)}" alt=""><div><h3 class="${d.name.length > 6 ? 'n' : ''}">${d.name}</h3><div class="ibd">${cr ? `<span class="tag ${cr}">${cr}</span>` : ''}${badges(id, 13)}</div></div></div><small><span class="f">${d.fs || d.f}</span>　${sl ? `Lv ${sl.lv}${sl.plus ? '+' + sl.plus : ''}　` : ''}${base.job || ''}　<b class="st${sec}">${SEC[sec].name}</b>${fx.length ? `　<q>${fx.join('・')}</q>` : ''}</small>
    ${u ? `<div class="hpb"><i style="transform:scaleX(${u.hp / u.max})"></i><span>体力 ${Math.ceil(u.hp)} / ${u.max}</span></div>` : ''}<div class="sts">${u ? '' : st('体力', hp, hp / mul / STM.hp)}${st('攻撃', atk, atk / (u ? u.mul || 1 : mul) / STM.atk)}${st('射程', Math.round(rng * 10) / 10, rng / STM.rng)}${st('攻撃間隔', sp.role === 'bomb' || !sp.atk ? '—' : Math.round((u ? u.int : sp.int || 1.4) * 10) / 10 + '秒', as / STM.as)}${st('足の速さ', Math.round(spd * 10) / 10, spd / STM.spd)}${u ? '' : st('再出撃', sp.cd + '秒', 1 - sp.cd / 64)}</div></div>
    <div>${base.skill ? `<p>${base.skill}</p>` : ''}${ef ? `<p class="ef">${ef}</p>` : ''}${good.length || bad.length ? `<h4>敵への倍率<s>${u ? 'タップで閉じる' : '長押しで見くらべる'}</s></h4><div class="fl">${fl(good, 'g')}${good.length < 6 ? fl(bad.slice(0, 6 - good.length), 'b') : ''}</div>` : ''}</div></div>`));
}
function teach() { const m = el('<div class="modal"><div class="glass" style="width:430px"><h2 style="font-size:24px">遊び方の説明を作り直した</h2><p style="margin:8px 0 0">3つの段、属性、温度の使い方を、図解と実戦で最初から教える。3分ほど。</p><div class="bt"><button class="btn" data-l>あとで</button><button class="btn p" data-y>教わる</button></div></div></div>'); ui.appendChild(m); m.querySelector('[data-l]').onclick = () => { S.tv = TV; save(); m.remove(); toast('作戦図のステージ1から、いつでも受けられる'); }; m.querySelector('[data-y]').onclick = () => { sfx.play('tap'); go('tour'); }; }

// ---------- カメラと背景の分子 ----------
const asp = () => W / H;
const posIn = e => { let x = 0, y = 0; while (e && e !== ui) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return [x, y]; };
function viewPos() { const b3 = ui.querySelector('.v3'); if (b3) { const h = G.view.h, u = h / H, [bx, by] = posIn(b3), x = bx + b3.offsetWidth / 2, y = by + b3.offsetHeight / 2; return { x: G.view.x + (x - W / 2) * u, y: G.view.y - (y - H / 2) * u, room: Math.min(b3.offsetWidth, b3.offsetHeight) * u, sec: 1 }; } const wide = 300, h = G.to.h, cx = scr === 'gacha' ? .5 : (W - 14 - wide / 2) / W, sec = cur.id && scr !== 'gacha' ? phaseAt(cur.id, 25) : 1, y = SEC[sec].y; const pn = ui.querySelector('.rp>.det,.rp>.dt'), y0 = 50, y1 = pn ? 54 + pn.offsetTop : H * .55, top = (y0 + y1) / 2 / H; return { room: (y1 - y0) / H * h, x: (cx - .5) * h * asp(), y: y + (scr === 'gacha' ? .06 : (.5 - top)) * h, sec }; }
function layout(snap) {
  if (!G) return; const o = G.to; if (litOn && scr !== 'battle') { o.x = 0; o.y = 0; o.h = 7; } else if (scr === 'tour') { const x0 = 282, w = W - x0, wide = $('#tour .tl') === null && !$('.tat'); o.h = wide ? Math.max(11, (EDGE * 2 + 5) * H / w) : 11; o.x = -(x0 + w / 2 - W / 2) * o.h / H; o.y = 0; } else if (scr === 'battle') { const top = 20, bot = 82; let h = 10.4 * H / (H - top - bot); h = Math.max(h, (EDGE * 2 + 1.4) * H / (W - 86)); o.h = h / zoom.z; const cy = -(bot - top) / 2 * h / H; o.x = zoom.x + fol.x + 20 * h / H / zoom.z; o.y = cy + zoom.y; } else if (scr === 'home') { o.x = 0; o.y = -.1; o.h = Math.max(10.6, 23 / asp()); } else if (scr === 'map') { o.x = 0; o.y = 0; o.h = 9; } else { const sec = scr === 'gacha' ? 1 : cur.id ? phaseAt(cur.id, 25) : 1; o.x = 0; o.y = SEC[sec].y; o.h = scr === 'gacha' ? 3.7 : 3.5; } if (snap) G.place(0, true); TU.relay();
}
function menuScene(dt) {
  const t = G.t; if (litOn) { litScene(t); return; } if (scr === 'home') { for (let i = 0; i < 2; i++) { G.bmat[i].uL.value = 1; G.bmat[i].uHit.value = 0; } }
  if (scr === 'dex' && cur.fx > 0) { dexAtk(dt, t); return; }
  if (scr === 'deck' || scr === 'dex') { const id = cur.id, p = viewPos(); if (!id) return; const s = Math.min(1.7, p.room * .98), tn = TC((SPD[id] || {}).tint || '#9fc8ff'); if (!drag) spin.y += dt * .55; const off = scr === 'deck' && !S.own[id]; G.lm = G.la; G.sp(0, p.x, p.y, -1.6, s * 1.5, tn, .5); G.lm = null; G.sp(9, p.x, p.y, -1.4, s * .64, tn, .3, 0, t * .12); G.sp(9, p.x, p.y, -1.5, s * .78, tn, .16, 0, -t * .08); G.mol(id, p.x, p.y, 0, { s, asm: scr === 'deck' ? DK.asm() : 1, ry: spin.y, rx: .22 + spin.x, glow: off ? 0 : .5, rim: ENEMIES[id] ? [.8, .08, .16] : [.14, .42, .55], col: off ? [.05, .04, .08] : null }); }
  if (scr === 'map' && mapLive && (mapLive.t += dt) > .03) { if (mapLive.r.isConnected) mapLive.f(Math.min(.1, mapLive.t)); else mapLive = null; if (mapLive) mapLive.t = 0; }
  if (scr === 'gacha') GA.tick(dt);
}
// 図鑑の「攻撃を見る」：少し引いて、的に向かって1回撃つ
function dexAtk(dt, t) {
  const id = cur.id, sp = SPD[id], foe = !!ENEMIES[id], d = foe ? -1 : 1; G.to.h = 7.4; cur.fx -= dt; const p = viewPos(), k = 1.5 - cur.fx, tn = TC(sp.tint), x0 = p.x - d * 1.7, x1 = p.x + d * 1.5, e = k < .35 ? -.25 * (k / .35) : k < .5 ? 1.5 * (k - .35) / .15 : Math.max(0, 1.5 * (1 - (k - .5) / .35)), lunge = sp.shot || sp.role === 'shot' ? e * .25 : e;
  if (k > .5 && !cur.hit) { cur.hit = 1; if (id === 'h3po4') V.ct.h3po4 = 2; if (id === 'cunh3') V.ct.cunh3 = 3; V.ld.fill(0); if (sp.beam) V.fx.beam({ id, sp, x: x0, y: p.y, sec: 1 }, { isBase: 1 }, [], x1 + 1.2); else V.atk({ id, team: foe ? 1 : 0, sp: { rar: 'SR', ...sp } }, x1, p.y, x0, p.y); }
  G.lm = G.la; G.sp(0, x0, p.y, -1.6, 1.9, tn, .45); G.lm = null; G.mol(id, x0 + d * lunge, p.y, 0, { s: Math.min(2.2, 1.1 + (sp.size || 1.6) * .32), ry: .4 * d + t * .2, rx: .2, rz: -d * lunge * .15, glow: .6 + Math.max(0, lunge), rim: foe ? [.8, .08, .16] : [.14, .42, .55] }); if (cur.fx <= 0) { cur.fx = 0; G.to.h = 3.5; G.shakeA = 0; DX.atkEnd(); }
}
const TCc = {}; const TC = h => { h = h || '#9fc8ff'; if (!TCc[h]) { const n = parseInt(h.slice(1), 16), f = v => Math.pow(v / 255, 2.2); TCc[h] = [f(n >> 16 & 255), f(n >> 8 & 255), f(n & 255)]; } return TCc[h]; };
// ---------- 入力（図鑑で回す・戦場を拡大） ----------
for (const t of ['pointerdown', 'pointerup', 'click']) app.addEventListener(t, e => { if (!TU.allow(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
let drag = null, tap = null; const ptr = new Map(); let pin = null;
app.addEventListener('pointerdown', e => { sfx.unlock(); if (e.target.closest('button,.card,.th,.modal,.sc,.dia,.car,.dsl')) return; const p = loc(e); ptr.set(e.pointerId, p); tap = ptr.size === 1 ? { p, t: performance.now() } : null; if (scr === 'battle') { if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pin = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: zoom.z }; } drag = p; } else drag = p; });
app.addEventListener('pointermove', e => { if (!ptr.has(e.pointerId)) return; const p = loc(e), o = ptr.get(e.pointerId); ptr.set(e.pointerId, p); if (tap && Math.hypot(p[0] - tap.p[0], p[1] - tap.p[1]) > 9) tap = null; if (scr === 'battle' && B) { if (ptr.size === 2 && pin) { const [a, b] = [...ptr.values()]; zoom.z = Math.max(1, Math.min(2.6, pin.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pin.d)); } else { const u = G.to.h / H; if (B.edge > EDGE && zoom.z < 1.02) { const L = B.edge - EDGE; fol.x = Math.max(-L, Math.min(L, fol.x - (p[0] - o[0]) * u)); fol.t = 5; } else zoom.x -= (p[0] - o[0]) * u; zoom.y += (p[1] - o[1]) * u; } clampZ(); } else { spin.y += (p[0] - o[0]) * .012; spin.x = Math.max(-1.4, Math.min(1.4, spin.x + (p[1] - o[1]) * .012)); } });
const pu = e => { if (e.type === 'pointerup' && tap && ptr.has(e.pointerId) && scr === 'battle' && performance.now() - tap.t < 450) pick(tap.p); tap = null; ptr.delete(e.pointerId); pin = null; if (!ptr.size) drag = null; }; app.addEventListener('pointerup', pu); app.addEventListener('pointercancel', pu);
cv.addEventListener('wheel', e => { if (scr === 'battle') { zoom.z = Math.max(1, Math.min(2.6, zoom.z * Math.exp(-e.deltaY * .0015))); clampZ(); } }, { passive: true });
function clampZ() { const m = 1 - 1 / zoom.z; zoom.x = Math.max(-15 * m, Math.min(15 * m, zoom.x)); zoom.y = Math.max(-6 * m, Math.min(6 * m, zoom.y)); layout(); }
addEventListener('keydown', e => { if (scr === 'deck') DK.key(e); if (scr !== 'battle' || !B || TU.on) return; if (insp) closeInsp(); const n = +e.key; if (n >= 1 && n <= 8 && B.deck[n - 1] && !put(n - 1)) cant(n - 1); if (e.key === '0' || e.key === 't') to25(); if (e.key === 'n') setNames(!S.nm); if (e.key === ' ') { e.preventDefault(); if (B.useSpecial()) banner(SPECIALS[S.sp].n, fmt(SPECIALS[S.sp].q), SPECIALS[S.sp].col); } if (e.key === 'u') B.upgrade(); if (e.key === 'ArrowUp') B.setTemp(B.Tset + 15); if (e.key === 'ArrowDown') B.setTemp(B.Tset - 15); });
addEventListener('pointerup', () => sfx.unlock()); addEventListener('click', () => sfx.unlock()); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); save(); setTimeout(() => location.reload(), 400); });
addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); { const C = sfx.ctx; if (C) document.hidden ? C.suspend().catch(() => { }) : C.resume().catch(() => { }); } if (document.hidden && scr === 'battle' && B && !B.over && !paused) pause(); });

// ---------- ループ ----------
let last = 0;
function tick(n) { requestAnimationFrame(tick); if (ST.op('fps') === 30 && n - last < 30) return; const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; frame(dt); }
// 場面に合った曲。ボスがいるあいだはボスの曲、勝敗が決まると静かになり、しばらくしてホームの曲に戻る
let overT = 0;
function bgmTick() {
  let k = 'home', d = 1; if (scr === 'load') k = ''; else if (scr === 'gacha') { k = 'gacha'; if (cur.st === 'run') d = .38; }
  else if (B && (scr === 'battle' || scr === 'tour')) { if (B.over) { overT = overT || performance.now(); k = performance.now() - overT > 6500 ? 'home' : ''; } else { overT = 0; k = B.bossUp ? 'boss' : 'battle'; if (paused || insp) d = .45; } }
  bgm.tick(k, d);
}
function frame(dt) {
  bgmTick(); if (scr === 'load') return; let vd = dt; G.begin(dt);
  if (scr === 'tour' && B) { TU.tourFrame(dt); popTick(); }
  else if (scr === 'battle' && B) {
    let ts = TU.on ? 1 : speed; if (V.stopT > 0) { V.stopT -= dt; ts = .04; } else if (V.slowT > 0) { V.slowT -= dt; ts = .3; } if (V.focus) { V.focus.t -= dt; ts = V.focus.ts || .45; if (V.focus.t <= 0) { V.focus = null; layout(); } else { if (B.edge > EDGE) fol.x = B.edge - EDGE; G.to.h = 10.6; G.to.x = B.edge + 2.4 - G.to.h * asp() / 2; G.to.y = .2; } }
    if (want.length && !paused && !insp && !B.over) wantTick();
    if (holds.size) holdTick();
    vd = paused || insp && !TU.on ? 0 : dt * ts * (paused ? 1 : TU.guideFrame(dt)); let r = vd; while (r > 0) { B.step(Math.min(r, 1 / 40)); r -= 1 / 40; if (!B) return; } V.names = !!S.nm && !TU.on && !V.focus; V.draw(B, vd); if (V.names) NM.draw(V.tags, (x, y, z) => { const q = G.project(x, y, z); return [q[0] / k, q[1] / k]; }, W); else NM.clear(); if (B && B.edge > EDGE) follow(dt); hudTick(); popTick();
  } else { if (scr === 'deck') DK.tick(dt); menuScene(dt); V.draw(null, dt); }
  G.end(dt);
}
const setBg0 = () => { if (!THEMES[S.th]) S.th = 0; G.setTheme(S.th, stageNow()); app.dataset.th = scr === 'map' ? 'm' : S.th; }; // 作戦図は、どの背景でも暗い空
// ---------- 起動 ----------
async function boot() {
  fit(); try { await Promise.race([Promise.all(['700 20px "Cormorant SC"', '700 20px "Alegreya Sans"', '800 20px "Shippori Mincho B1"', '700 20px "Zen Kaku Gothic New"'].map(f => document.fonts.load(f, '三態H2O'))), wait(3500)]); } catch (e) { }
  try { G = new Gfx(cv); } catch (e) { $('#lt').textContent = 'この端末ではWebGL2が使えないため、3Dを表示できません。別のブラウザで開いてください。'; return; }
  V = new View(G); GA = makeGacha({ G, V, sfx, UNITS, lin: rgb, elCol, ui: gaUI, f: DEX }); V.onReaction = onReaction; V.onEvent = onEvent; NF.m = ST.op('mn'); ST.apply(); setLight(); fit(); const ids = [...new Set([...ORDER, ...Object.keys(FUSED), ...Object.keys(ENEMIES), 'o2', 'n2', 's8', 'cu', 'fe', 'ag', 'agcl', 'nh4cl'])];
  { // 絵の先読み。いまの編成だけ待って、残りは裏で読む
    const get = id => new Promise(r => { const m = new Image(); m.onload = m.onerror = r; m.src = thumb(id); }), L = ids.filter(i => !S.deck.includes(i)); let n = 0; await Promise.race([Promise.all(S.deck.map(i => get(i).then(() => { $('#lb').style.width = 8 + 92 * ++n / S.deck.length + '%'; }))), wait(5000)]); (async () => { for (let i = 0; i < L.length; i += 6) await Promise.all(L.slice(i, i + 6).map(get)); })(); }
  setBg0(); { const id = sceneOf(S.th, stageNow()); if (id) await Promise.race([G.sn.load(id), wait(6000)]); } await fsGate(); go('home'); last = performance.now(); requestAnimationFrame(tick); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250)); window.__g = { bgm, pull, get GA() { return GA; }, get B() { return B; }, get S() { return S; }, set S(v) { S = v; }, G, V, go, frame, fit, get scr() { return scr; }, get cur() { return cur; }, get GA() { return GA; }, zoom, layout, TU };
}
boot();
