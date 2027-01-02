import { Gfx, EL, rgb, elCol } from './gfx.js';
import { makeGacha } from './gacha.js';
import { molFly } from './molfx.js';
import { SIG } from './sig.js';
import { View } from './view.js';
import { sfx } from './sfx.js';
import { makeNames } from './names.js';
import { Battle, EDGE } from './battle.js';
import { UNITS, FUSED, ENEMIES, PRODUCTS, ORDER, STAGES, SPECIALS, SEC, PHASE, RATES, RX, RX2, KNAME, rxMul, LVMAX, phaseAt, allReactions, fmt, lvMul, lvCost } from './data.js';
import { DEX } from './dex.js';
import { AT, ATK, at, EFF, effText, goodVs, ico, badges, power } from './attr.js';
import { makeTut, TV, DECK } from './tut.js';
import { makeDeck } from './deck.js';
import { THEMES, sceneOf, sceneId } from './world.js';
import { CHAP, GIM, chapOf } from './stages.js';

const $ = s => document.querySelector(s), app = $('#app'), ui = $('#ui'), cv = $('#gl');
const SN = ['気', '液', '固'], ALLRX = allReactions(), SPD = { ...PRODUCTS, ...ENEMIES, ...FUSED, ...UNITS };
const N0 = ['h2o', 'ch4', 'hcl', 'naoh', 'br2'], N8 = [...N0, 'nacl', 'he', 'n2'], N3 = ['nacl', 'he', 'n2', 'glyc'], N4 = ['baso4', 'co', 'urea', 'acetone'], wait = t => new Promise(r => setTimeout(r, t));

// ---------- セーブ ----------
const fresh = () => ({ v: 6, ts: 0, mol: 150, gem: 4, own: Object.fromEntries(N8.map(i => [i, { lv: 1, plus: 0 }])), deck: [...N8], sp: 'thermite', clear: {}, rx: {}, seen: {}, up: 0, snd: 1, tv: 0, th: 0, nm: 1 });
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

let G = null, V = null, scr = 'load', B = null, cur = {}, spin = { x: 0, y: 0, vx: 0 }, TH = {}, speed = 1, paused = false;
const thumb = id => TH[id] || '';
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const curr = () => `<div class="cur"><span class="m"><i></i>${S.mol}</span><span class="g"><i></i>${S.gem}</span></div>`;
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
const DK = makeDeck({ get S() { return S; }, get G() { return G; }, get W() { return W; }, get H() { return H; }, ui, loc: e => loc(e), screen: (i, h) => screen(i, h), on: (r, q, f) => on(r, q, f), card: (i, o) => card(i, o), curr: () => curr(), ttl: (e, j) => ttl(e, j), go: (q, a) => go(q, a), save: () => save(), toast: t => toast(t), affTable: () => affTable(), layout: x => layout(x), cur(o) { cur = { ...cur, ...o }; },
  burst() { const p = viewPos(); V.ring(p.x, p.y, 1.2, [1, .75, .2], .6); V.ring(p.x, p.y, 1.6, [1, .9, .6], .8, 9); V.burst(26, p.x, p.y - .3, { T: 6, cs: [[1, .75, .2], [1, 1, 1]], ang: 1.57, sp: .9, v0: .6, v1: 2.2, l: .9, s0: .25, s1: .05 }); } });
// ---------- 画面 ----------
function go(s, a) { scr = s; cur = a || {}; insp = null; TU.stop(); DK.close(); spin.x = spin.y = 0; if (s !== 'battle') { B = null; V.reset(); G.temp = 25; G.T0 = 25; G.shakeA = G.flashA = 0; G.bmat.forEach(m => { m.uHit.value = 0; m.uL.value = 1; }); } if (s !== 'battle') G.setEdge(EDGE); G.showBases(s === 'battle' || s === 'tour'); gaBg(s === 'gacha'); G.wide = s === 'battle' || s === 'home' || s === 'tour' ? 0 : 9.6; PAGE[s](cur); if (s !== 'gacha') setBg0(); layout(s === 'battle' || s === 'tour'); }
const PAGE = {
  home() {
    const r = screen('home', `<h1 class="logo"><img src="img/logo.webp" alt="GIBBS PROTOCOL ΔG Shift Defense"><i class="sw"><u></u></i>${[[838, 236, 0], [200, 648, 1.7], [838, 748, 3.1], [1432, 374, 4.4]].map(q => `<b style="left:${(q[0] / 16.72).toFixed(1)}%;top:${(q[1] / 9.41).toFixed(1)}%;animation-delay:${q[2]}s"></b>`).join('')}</h1>${curr()}<nav><button class="btn p" data-g="map"><b>Deploy</b><small>出撃</small></button><button class="btn" data-g="deck"><b>Formation</b><small>編成と強化</small></button><button class="btn" data-g="gacha"><b>Synthesis</b><small>合成ガチャ</small></button><button class="btn" data-g="dex"><b>Archive</b><small>物質図鑑</small></button></nav><div class="hbt"><button class="snd">効果音 ${S.snd ? 'オン' : 'オフ'}</button><button class="snd bgb">背景　${THEMES[S.th].n}</button>${fsBtn()}</div>`); on(r, '.fsb', fsToggle); on(r, '.bgb', () => { sfx.play('tap'); bgPick(); });
    on(r, '[data-g]', e => { sfx.play('tap'); if (e.dataset.g === 'map' && S.tv !== TV && !S.clear[0]) return go('tour'); go(e.dataset.g); }); on(r, '.snd:not(.bgb,.fsb)', e => { S.snd = S.snd ? 0 : 1; sfx.enable(!!S.snd); sfx.play('tap'); e.textContent = '効果音 ' + (S.snd ? 'オン' : 'オフ'); save(); }); if (S.news) { const n = S.news; S.news = 0; save(); n === 3 ? news3() : n === 2 ? news2() : news(); } else if (S.tv !== TV && (S.ts || S.clear[0])) teach();
  },
  map(a) {
    const open = i => i === 0 || S.clear[i - 1], last = STAGES.reduce((m, _, i) => open(i) ? i : m, 0); let sel = a.sel != null ? a.sel : last; cur.sel = sel; const ci = chapOf(sel), C = CHAP[ci], st = STAGES[sel], done = S.clear[sel], gim = GIM[st.g], rw = rewOf(sel);
    const mw = W - 352, mh = H - 106, X = x => (x / 540 * mw).toFixed(1), Y = y => (y / 300 * mh).toFixed(1), nar = mw < 440, col = { S: '--mS', T: '--mT', L: '--mL', G: '--mG' };
    const node = (p, j) => {
      const i = C.s + j, o = open(i), c = S.clear[i], q = STAGES[i], b = q.boss, g = GIM[q.g], R = (b ? 25 : 21) * (nar ? .92 : 1), x = +X(p[0]), y = +Y(p[1]), on = i === sel, sp = (L, w) => [0, 1, 2, 3].map(r => `<path transform="rotate(${r * 90} ${x} ${y})" d="M${x - w} ${y - R + 1}Q${x - w * .2} ${y - R - L * .3} ${x} ${y - R - L}Q${x + w * .2} ${y - R - L * .3} ${x + w} ${y - R + 1}Z" fill="${on ? '#f2f7ff' : b ? '#ff8b9c' : '#a9bfe8'}"/>`).join('');
      return `<g data-i="${i}" style="cursor:pointer" opacity="${o ? 1 : .5}">${on ? `<image href="ui/flare.webp" x="${x - 74}" y="${y - 74}" width="148" height="148"/>` : ''}${on || b ? sp(on ? 14 : 8, 4.3) : ''}<circle cx="${x}" cy="${y}" r="${R + 6}" fill="#000" fill-opacity=".01"/><circle cx="${x}" cy="${y}" r="${R}" fill="#060b1d" fill-opacity=".94" stroke="${on ? '#f2f7ff' : b ? '#ff6078' : c ? '#7fb2ff' : '#8fa2cc'}" stroke-width="${on ? 3 : 1.8}"/><circle cx="${x}" cy="${y}" r="${R - 4}" fill="none" stroke="#a9c6ff" stroke-opacity="${on ? .55 : .25}"/>
        ${o ? `<image href="${thumb(q.boss || q.foe[0])}" x="${x - R * .86}" y="${y - R * .86}" width="${R * 1.72}" height="${R * 1.72}"/><rect x="${x - R * .78 - 11}" y="${y - R * .78 - 9}" width="22" height="18" rx="9" fill="${on ? '#f2f7ff' : c ? '#7fb2ff' : '#c6d3ee'}"/><text x="${x - R * .78}" y="${y - R * .78 + 5}" text-anchor="middle" style="font:700 15px var(--fm)" fill="#0a1230">${i + 1}</text>` : `<text x="${x}" y="${y + 8}" text-anchor="middle" style="font:700 23px var(--ti)" fill="#dfe9ff">${i + 1}</text>`}
        ${g ? `<g transform="translate(${x + R * .74} ${y + R * .74})"><path d="M0 -11L11 0L0 11L-11 0Z" fill="#dbe8ff" stroke="#0a1230" stroke-width="1.5"/><text y="4.3" text-anchor="middle" style="font:900 11.5px var(--ui)" fill="#0a1230">${g.k}</text></g>` : ''}</g>`;
    };
    const r = screen('map', `<div class="hd"><button class="btn back" aria-label="戻る">戻る</button><h2>${ttl('Phase Map', '作戦図')}</h2>${curr()}</div>
      <div class="dia glass"><div class="chs ${nar ? 'nr' : ''}">${CHAP.map((c, i) => `<button data-c="${i}" class="${i === ci ? 'sel' : ''}" ${open(c.s) ? '' : 'disabled'} aria-label="第${i + 1}章 ${c.n}">${c.k}<i>${STAGES.slice(c.s, c.s + c.c).filter((_, j) => S.clear[c.s + j]).length}/${c.c}</i></button>`).join('')}</div>
      <svg viewBox="0 0 ${mw} ${mh}"><defs>${Object.keys(col).map(k => `<linearGradient id="g${k}" x1="0" y1="0" x2="${k === 'L' ? 0 : 1}" y2="1"><stop offset="0" style="stop-color:${k === 'G' ? 'color-mix(in srgb,var(--mG) 26%,#04060f)' : `var(${col[k]})`}" stop-opacity=".86"/><stop offset="1" style="stop-color:${k === 'G' ? 'var(--mG)' : `color-mix(in srgb,var(${col[k]}) 28%,#04060f)`}" stop-opacity=".82"/></linearGradient>`).join('')}<filter id="bl" filterUnits="userSpaceOnUse" x="120" y="-200" width="700" height="600"><feGaussianBlur stdDeviation="15"/></filter></defs>
      <g transform="scale(${mw / 540} ${mh / 300})">${C.reg.map(q => `<path d="${q[0]}" fill="url(#g${q[1]})"/>`).join('')}${(C.dash || []).map(d => `<path d="${d}" fill="none" stroke="#9fc0ff" stroke-opacity=".6" stroke-width="1.3" stroke-dasharray="5 6" vector-effect="non-scaling-stroke"/>`).join('')}${C.sc ? `<path d="${C.sc}" fill="none" stroke="#34459e" stroke-width="74" stroke-linecap="round" filter="url(#bl)"/>` : ''}<path d="${C.ln.join('')}" fill="none" stroke="#8fb6ff" stroke-opacity=".28" stroke-width="7" vector-effect="non-scaling-stroke"/><path d="${C.ln.join('')}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.8" vector-effect="non-scaling-stroke"/></g>
      <g style="font:700 ${nar ? 26 : 34}px var(--ti)" fill="#dfeaff" fill-opacity=".30">${C.reg.filter(q => q[2]).map(q => `<text x="${X(q[4])}" y="${Y(q[5])}" text-anchor="${q[6] || 'start'}">${q[2]}<tspan ${q[7] ? `x="${+X(q[4]) + 2}" dy="${nar ? 15 : 18}"` : 'dx="6"'} style="font:800 ${nar ? 12 : 14}px var(--mi)">${q[3]}</tspan></text>`).join('')}</g>
      ${C.pt.map(q => `${q[5] ? '' : `<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="4" fill="#fff"/>`}${q[2] ? `<text x="${+X(q[0]) + q[3]}" y="${+Y(q[1]) + q[4]}" style="font:700 11.5px var(--ui);paint-order:stroke" stroke="#050918" stroke-width="3" stroke-opacity=".7" fill="#eaf2ff" fill-opacity=".92">${q[2]}</text>` : ''}`).join('')}${C.sc ? `<text x="${mw - 10}" y="${Y(ci === 5 ? 92 : ci ? 46 : 20)}" text-anchor="end" style="font:800 11.5px var(--mi)" fill="#dfeaff" fill-opacity=".55">超臨界流体</text>` : ''}<text x="${mw - 8}" y="${mh - 6}" text-anchor="end" style="font:700 10.5px var(--ui)" fill="#b9cbf0" fill-opacity=".75">温度 →</text><text x="7" y="13" style="font:700 10.5px var(--ui)" fill="#b9cbf0" fill-opacity=".75">↑ 圧力</text>
      ${C.P.map(node).join('')}</svg></div>
      <div class="inf glass"><div class="no"><b>Stage ${sel + 1}</b>第${ci + 1}章 ${C.n}${gim ? `<span class="gm">${gim.n}</span>` : ''}</div><h3>${st.n}</h3><div class="foes">${st.foe.map(f => `<div class="${ENEMIES[f].boss || st.g === 'big' && f === st.boss ? 'boss' : ''}"><span class="at">${at(f).map(a => ico(a, 13)).join('')}</span><img alt="${DEX[f].name}" src="${thumb(f)}">${DEX[f].fs || DEX[f].f}</div>`).join('')}${rw ? `<div class="lim ${UNITS[rw].gr || 'N'}"><em>${S.own[rw] ? '入手済み' : 'ボス報酬'}</em><img alt="ボスを倒すと ${DEX[rw].name} が仲間になる" src="${thumb(rw)}">${DEX[rw].fs || DEX[rw].f}</div>` : ''}</div><div class="gd"><b>有利</b>${goodVs(st.foe, st.boss).map(a => `<span class="ab" style="--a:${AT[a].c}">${ico(a, 13)}${AT[a].n}</span>`).join('') || 'なし'}${st.T0 != null && st.T0 !== 25 ? `<span class="t0b">気温 ${st.T0 < 0 ? '−' + -st.T0 : st.T0}℃</span>` : ''}</div><p class="${st.hint.length > 66 ? 'lg' : ''}">${st.hint}</p><div class="rw">${done ? `クリア済み　再戦 ${Math.round(st.mol * .6)} mol` : `初回 ${st.mol} mol　結晶 ${st.gem}`}${rw && !S.own[rw] ? '　<b class="lmn">＋N 1体</b>' : ''}</div>${sel === 0 ? '<button class="btn tu" data-tu>チュートリアルを受ける</button>' : ''}<button class="btn p" data-go><b class="e">Deploy</b>この編成で出撃</button></div>`);
    const pickCh = i => { const c = CHAP[i]; if (!c || !open(c.s)) return sfx.play('no'); let k = c.s; for (let j = c.s; j < c.s + c.c; j++) if (open(j)) k = j; sfx.play('tap'); go('map', { sel: k }); };
    on(r, '[data-tu]', () => { sfx.play('tap'); go('tour'); }); on(r, '.back', () => { sfx.play('tap'); go('home'); });
    const pickSt = i => { if (!open(i)) { sfx.play('no'); return; } sfx.play('tap'); go('map', { sel: i }); }; r.querySelectorAll('[data-c]').forEach(e => e.addEventListener('click', v => { if (v.detail === 0) pickCh(+e.dataset.c); }));
    { let x0 = null, t0 = null; const d = r.querySelector('.dia'); d.addEventListener('pointerdown', e => { x0 = loc(e)[0]; t0 = e.target; }); d.addEventListener('pointerup', e => { if (x0 == null) return; const dx = loc(e)[0] - x0, n = t0.closest('[data-i]'), c = t0.closest('[data-c]'); x0 = null; if (Math.abs(dx) > 60) pickCh(ci + (dx < 0 ? 1 : -1)); else if (Math.abs(dx) < 16) { if (n) pickSt(+n.dataset.i); else if (c && !c.disabled) pickCh(+c.dataset.c); } }); } // ふれて離したら選ぶ、横に払ったら次の章
    on(r, '[data-go]', () => { if (st.lim && !S.deck.some((id, i) => st.lim.one ? i === 0 : UNITS[id].rar === st.lim.rar)) { sfx.play('no'); return toast(limText(st) + '。編成を見直そう'); } sfx.play('up'); if (sel === 0 && S.tv !== TV) go('tour'); else go('battle', { no: sel }); });
  },
  deck(a) { DK.open(a); },
  gacha() {
const up = Math.min(CEIL - 1, S.up || 0), left = CEIL - up; screen('gacha', `<div class="hd"><button class="btn back" aria-label="戻る">戻る</button><h2>${ttl('Synthesis', '合成ガチャ')}</h2>${curr()}</div><div class="rt"><div class="ceil ${left === 1 ? 'on' : ''}"><p>${left === 1 ? '次は必ず<b class="u">UR</b>' : `UR確定まで あと<b>${left}</b>回`}</p><div>${Array.from({ length: CEIL }, (_, i) => `<i class="${i < up ? 'f' : ''}${i === CEIL - 1 ? ' u' : ''}" style="--i:${i}"></i>`).join('')}</div></div><b>排出率　UR ${RATES[0][1]}%　SR ${RATES[1][1]}%　R ${RATES[2][1]}%</b><br>${CEIL}回目までにURが出なければ、${CEIL}回目は必ずUR。途中で出たら数えなおし。重複は「＋1」で能力が6%上がる。いらない分子は、引いたあとモルに変えられる。N は出ない（ボスを倒すともらえる）。</div><div class="go">${pbtn(1)}${pbtn(10)}</div>`);
    cur.st = 'idle'; on(ui, '.back', () => { sfx.play('tap'); go('home'); }); on(ui, '[data-n]', e => pull(+e.dataset.n));
  },
  dex(a) {
    const tab = cur.tab = a.tab || 'm', ids = [...ORDER, ...Object.keys(FUSED), ...Object.keys(ENEMIES), ...['o2', 's8', 'cu', 'fe', 'ag', 'agcl', 'nh4cl']], has = i => S.own[i] || S.seen[i]; const id = cur.id = a.id || S.deck[0], d = DEX[id], n = ids.filter(has).length, nr = ALLRX.filter(r => S.rx[r.key]).length;
    const seg = () => { const p = PHASE[id], lo = -200, hi = 300, q = v => Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)); if (!p) return ''; const cut = p.sub != null ? [[2, q(p.sub)], [0, 100]] : [[2, q(p.mp)], [1, q(p.bp)], [0, 100]]; let x = 0; const bars = cut.map(([s, e]) => { const w = e - x; x = Math.max(x, e); return w > 0 ? `<span class="st${s}" style="width:${w}%">${w > 9 ? ['気体', '液体', '固体'][s] : ''}</span>` : ''; }).join(''); const m = p.sub != null ? [p.sub] : [p.mp, p.bp]; return `<div class="pb">${bars}</div><div class="pbt">${m.filter(v => v > lo && v < hi).map((v, i, a) => `<span style="left:${Math.max(6, Math.min(94, q(v) + (a.length > 1 && q(a[1]) - q(a[0]) < 11 ? (i ? 5 : -5) : 0)))}%">${v}℃</span>`).join('')}</div>${p.note ? `<div style="font-size:12px;color:var(--dim)">${p.note}</div>` : ''}`; };
    const rel = ALLRX.filter(r => r.t === id && S.rx[r.key]);
    const r = screen('dex', `<div class="hd"><button class="btn back" aria-label="戻る">戻る</button><h2>${ttl('Archive', '物質図鑑')}</h2><div class="tabs"><button data-t="m" class="${tab === 'm' ? 'sel' : ''}">物質 ${n}/${ids.length}</button><button data-t="r" class="${tab === 'r' ? 'sel' : ''}">反応 ${nr}/${ALLRX.length}</button></div></div>
      <div class="lp glass"><div class="sc">${tab === 'm' ? `<div class="dg">${ids.map(i => has(i) ? card(i, { cls: i === id ? 'sel' : '', ct: '', st: 0 }).replace('<span class="ct"></span>', '') : `<div class="card off" style="--c:#333"><i class="cb"></i><i class="fr"></i><span class="fm" style="bottom:22px;font-size:20px;line-height:24px">？</span></div>`).join('')}</div>` : `<div class="rl">${ALLRX.map(x => S.rx[x.key] ? `<div><b style="color:var(--na)">${x.n}</b><span class="f">${fmt(x.q)}</span></div>` : `<div class="un"><b>未発見</b>${x.t ? DEX[x.t].name + 'の' : ''}${KNAME[x.cat || x.k]}</div>`).join('')}</div>`}</div></div>
      <div class="rp"><div class="stage3d"><div class="abs">${badges(id, 14)}</div>${SIG[id] ? `<button class="btn atb2" data-atk>攻撃を見る</button>` : ''}</div><div class="dt glass"><div class="sc"><div class="in"><h3 style="padding-top:8px">${d.name}<span class="f">${d.f}</span></h3>${seg()}<dl><dt>分類</dt><dd>${d.cls}</dd><dt>形</dt><dd>${d.shape}</dd><dt>見た目</dt><dd>${d.look}</dd><dt>特徴</dt><dd>${d.fact}</dd><dt>製法</dt><dd>${d.make}</dd></dl><div class="ex"><b>入試のポイント</b><br>${d.exam}</div>${rel.length ? `<div class="ex" style="background:rgba(72,223,210,.12)"><b style="color:var(--cu)">見つけた反応</b>${rel.map(x => `<div class="f">${fmt(x.q)}</div>`).join('')}</div>` : ''}</div></div></div></div>`);
    on(r, '.back', () => { sfx.play('tap'); go('home'); }); on(r, '[data-atk]', () => { if (cur.fx > .2) return; cur.fx = 1.5; cur.hit = 0; }); on(r, '[data-t]', e => { sfx.play('tap'); PAGE.dex(cur = { ...cur, tab: e.dataset.t, fx: 0 }); }); on(r, '.card[data-id]', e => { sfx.play('tap'); const t = r.querySelector('.lp .sc').scrollTop; PAGE.dex(cur = { ...cur, id: e.dataset.id, fx: 0 }); G.to.h = 3.5; ui.querySelector('.lp .sc').scrollTop = t; }); r.querySelectorAll('.sc').forEach(scroller);
  },
  battle(a) { startBattle(a.no, a.tut); },
  tour() { TU.tour(0); },
};
// 手持ちに加わった分子のお知らせ
function news() {
  const m = el(`<div class="modal"><div class="glass nws"><h2>${ttl('New Molecules', '新しい分子が加わった')}</h2><div class="nwl">${N3.map(i => `<div>${card(i, { ct: UNITS[i].cost })}<b>${DEX[i].name}</b><small>${UNITS[i].job}</small></div>`).join('')}</div><p>壁役は1体30kJ。ほかの分子とは別に16体まで出せる。<br>戦闘中にカードを長押しすると、続けて出撃する。</p><div class="bt"><button class="btn" data-x>閉じる</button><button class="btn p" data-d>編成を見る</button></div></div></div>`);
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
function bgPick() {
  const m = el(`<div class="modal sheet"><div class="glass"><div class="hh"><h2>${ttl('Backdrop', '背景を選ぶ')}</h2><button class="btn p" data-x>これにする</button></div><div class="bgp">${THEMES.map((t, i) => `<button data-b="${i}" class="${i === S.th ? 'sel' : ''}">${BGT[i] ? `<img src="${BGT[i]}" alt="">` : '<div class="ph"></div>'}<i>${t.sec.map(c => `<u style="background:${c}"></u>`).join('')}</i><b>${t.n}</b><small>${t.d}</small></button>`).join('')}</div></div></div>`);
  ui.appendChild(m); m.querySelector('[data-x]').onclick = () => { sfx.play('tap'); m.remove(); const b = ui.querySelector('.bgb'); if (b) b.textContent = '背景　' + THEMES[S.th].n; };
  m.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const i = +b.dataset.b; if (i !== S.th) { setBg(i); sfx.play('up'); G.flash([.7, .8, .95], .5); } m.querySelectorAll('[data-b]').forEach(q => q.classList.toggle('sel', q === b)); });
  (async () => { for (let i = 0; i < THEMES.length; i++) { const id = sceneOf(i, stageNow()); if (BGT[i] && !id) continue; await wait(40); if (!m.isConnected) return; BGT[i] = id ? `bg/${sceneId(id)}.webp` : G.themeShot(i); const h = m.querySelector(`[data-b="${i}"] .ph`); if (h) h.outerHTML = `<img src="${BGT[i]}" alt="">`; } })();
}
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
  cur.st = 'list'; GA.mode = 'list'; GA.hush(); let see = null, busy = false; const sel = new Set(), num = v => v.toLocaleString('en-US');
  const face = (q, i) => { const u = UNITS[q.id], d = DEX[q.id]; return `<button class="${u.rar}" data-c="${i}" style="--i:${i}" aria-pressed="false"><span class="tag">${u.rar}</span><em class="${q.isNew ? '' : 'd'}"></em><img src="${thumb(q.id)}" alt=""><b class="${[...d.name].length > 9 ? 'ln' : ''}">${d.name}</b><span class="f">${d.fs === d.name ? "" : d.fs || d.f}</span>${q.sure ? '<span class="sure">UR確定</span>' : ''}<i class="fr"></i><span class="mo"><i></i><b></b></span></button>`; };
  const r = screen('gacha', `<div class="gls"><div class="hd"><h2>${ttl('Result', '合成結果')}</h2>${curr()}</div><div class="gr ${list.length === 1 ? 'one' : ''}">${list.map(face).join('')}</div><div class="gif"></div><div class="bt"><button class="btn" data-b>戻る</button>${list.length > 1 ? '<button class="btn" data-d></button>' : ''}<button class="btn p" data-m></button>${pbtn(n, 1)}</div></div>`), C = [...r.querySelectorAll('[data-c]')], mc = r.querySelector('.cur .m');
  const own = id => S.own[id] ? S.own[id].plus + 1 : 0, left = id => list.filter((q, i) => q.id === id && sel.has(i)).length, dups = () => list.map((q, i) => i).filter(i => !list[i].mol && !list[i].isNew), sum = () => [...sel].reduce((s, i) => s + molOf(list[i].id), 0);
  function draw() {
    C.forEach((e, i) => { const q = list[i]; e.classList.toggle('sel', sel.has(i)); e.classList.toggle('see', see === i); e.setAttribute('aria-pressed', sel.has(i)); e.querySelector('em').textContent = q.isNew ? '新' : `＋${q.plus}`; e.querySelector('em').className = q.isNew ? '' : 'd'; e.querySelector('.mo b').textContent = num(q.mol || molOf(q.id)); });
    const g = r.querySelector('.gif'), q = see == null ? null : list[see]; if (!q || q.mol) g.innerHTML = list.every(q => q.mol) ? '' : '<p class="ho">いらない分子はタップで選んで、モルに変えられる</p>'; else { const u = UNITS[q.id], d = DEX[q.id], o = S.own[q.id], k = left(q.id), a = own(q.id) - k; g.innerHTML = `<p><b>${d.name}</b>${u.job}。${u.skill}</p><span class="${a < 1 ? 'no' : ''}">Lv ${o.lv}<i></i>${!k ? `＋${o.plus}` : a < 1 ? '手放す' : `＋${o.plus} → ＋${a - 1}`}</span>`; }
    const D = dups(), all = D.length && D.every(i => sel.has(i)), b = r.querySelector('[data-d]'), m = r.querySelector('[data-m]'); if (b) { b.textContent = all ? '選択を外す' : `重複をぜんぶ選ぶ`; b.disabled = busy || !D.length; } m.innerHTML = sel.size ? `モルに変える<i class="ml"></i>${num(sum())}` : 'モルに変える'; m.disabled = busy || !sel.size;
  }
  function conv() {
    const L = [...sel].sort((a, b) => a - b), gain = sum(), from = S.mol; busy = true; for (const i of L) { const q = list[i], o = S.own[q.id]; q.mol = molOf(q.id); if (o.plus > 0) o.plus--; else { delete S.own[q.id]; S.deck = S.deck.filter(x => x !== q.id); } } if (!S.deck.length) S.deck = [ORDER.find(i => S.own[i])];
    for (const id of new Set(list.map(q => q.id))) { const k = list.filter(q => q.id === id && !q.mol), lost = list.some(q => q.id === id && q.mol && q.isNew); if (lost && k.length) { list.forEach(q => { if (q.id === id && q.mol) q.isNew = false; }); k[0].isNew = true; } k.reverse().forEach((q, j) => q.plus = S.own[id].plus - j); } // 残ったカードの表示をつけなおす
    S.mol += gain; save(); sel.clear(); see = null; const box = r.getBoundingClientRect(), at = e => { const b = e.getBoundingClientRect(), [x0, y0] = loc({ clientX: b.left, clientY: b.top }), [x1, y1] = loc({ clientX: b.right, clientY: b.bottom }); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, s: Math.abs(x1 - x0) }; }, to = at(mc.querySelector('i')); let tk = 0; mc.lastChild.textContent = from;
    const items = L.map(i => { const im = C[i].querySelector('img'); return { img: im, ...at(im), v: list[i].mol }; }); L.forEach((i, j) => { C[i].style.setProperty('--d', j * .055 + 's'); C[i].classList.add('cv'); C[i].disabled = true; }); sfx.play('gsuck'); draw();
    molFly(r, W, H, items, [to.x, to.y], (v, end) => { mc.lastChild.textContent = from + v; const t = performance.now(); if (t - tk > 70) { tk = t; sfx.play('tick'); mc.classList.remove('hit'); void mc.offsetWidth; mc.classList.add('hit'); } if (end) { mc.lastChild.textContent = S.mol; sfx.play('up'); busy = false; draw(); } });
  }
  function ask() {
    const ids = [...new Set([...sel].map(i => list[i].id))], gone = ids.filter(i => own(i) - left(i) < 1), ur = ids.filter(i => UNITS[i].rar === 'UR' && !gone.includes(i)); sfx.play('tap'); if (!gone.length && !ur.length) return conv(); const nm = L => L.map(i => DEX[i].name).join('、');
    const m = el(`<div class="modal"><div class="glass cvm"><h2>${ttl('Convert', 'モルに変える')}</h2>${gone.length ? `<p><b>${nm(gone)}</b> を手放す。図鑑では「未入手」に戻り、使うにはもう一度引く必要がある。</p>` : ''}${ur.length ? `<p>UR の <b>${nm(ur)}</b> の「＋」が減る。</p>` : ''}<div class="bt"><button class="btn" data-x>やめる</button><button class="btn p" data-y>変える<i class="ml"></i>${num(sum())}</button></div></div></div>`); ui.appendChild(m); m.querySelector('[data-x]').onclick = () => { sfx.play('tap'); m.remove(); }; m.querySelector('[data-y]').onclick = () => { m.remove(); conv(); };
  }
  draw(); sfx.play('win'); on(r, '[data-b]', () => { sfx.play('tap'); go('gacha'); }); on(r, '[data-n]', () => { if (busy) return; cur.st = 'idle'; pull(n); }); on(r, '[data-m]', () => { if (!busy && sel.size) ask(); });
  on(r, '[data-c]', e => { const i = +e.dataset.c; if (busy || list[i].mol) return; sfx.play('tap'); sel.has(i) ? sel.delete(i) : sel.add(i); see = i; draw(); }); on(r, '[data-d]', () => { const D = dups(), all = D.every(i => sel.has(i)); sfx.play('tap'); D.forEach(i => all ? sel.delete(i) : sel.add(i)); draw(); });
}

// ---------- 戦闘 ----------
let fol = { x: 0, t: 0 }; // 長い戦場で、いま見ている場所
let hud = null, pops = [], popT = {}, lastHud = 0, zoom = { z: 1, x: 0, y: 0 }, runNew = [];
function startBattle(no, tutorial) {
  G.showBases(true); V.reset(); const deck = tutorial ? DECK : S.deck, spk = tutorial ? 'knall' : S.sp; B = new Battle(no, deck, S.own, spk, V.fx); G.temp = B.T0; G.T0 = B.T0; setBg0(); G.setEdge(B.edge); fol = { x: Math.min(0, EDGE - B.edge), t: 0 }; insp = null; thDown = false; paused = false; speed = 1; zoom = { z: 1, x: 0, y: 0 }; pops = []; popT = {}; popQ = []; runNew = []; G.bmat.forEach(m => m.uL.value = 1); const sp = SPECIALS[spk];
  const r = screen('hud', `<div class="nmz"></div><div class="bh" style="left:10px"><i></i><span></span></div><div class="bh e" style="right:10px"><i></i><span></span></div><div class="mid">${STAGES[no].n}</div><button class="tb pz" aria-label="一時停止"></button><button class="tb spd">×1</button><button class="tb nmb ${S.nm ? 'on' : ''}" aria-pressed="${!!S.nm}">名前</button><button class="tb r25" aria-label="${B.T0}℃に戻す"><svg viewBox="0 0 20 20"><path d="M4.2 7.2A6.6 6.6 0 1 1 3.6 12"/><path d="M4 2.6V7.4H8.8"/></svg>${B.T0 < 0 ? '−' + -B.T0 : B.T0}℃</button>
    <div class="bb" hidden><b></b><div><i></i></div></div>${SEC.map(s => `<div class="sl st${s.id}"><b>${['Gas', 'Liquid', 'Solid'][s.id]}</b>${s.name}</div>`).join('')}${B.edge > EDGE ? '<canvas class="mmp" width="1040" height="28"></canvas>' : ''}<div id="pops"></div>
    <div class="th" role="slider" aria-label="温度" aria-valuemin="-100" aria-valuemax="200"><div class="tube"></div><div class="hg"></div><div class="bulb"></div>${[200, 100, 0, -100].filter(t => Math.abs(t - B.T0) > 20 || t === B.T0).concat([0, 100].includes(B.T0) ? [] : B.T0).map(t => `<div class="tk ${t === B.T0 ? 't0' : ''}" data-t="${t}">${t}</div>`).join('')}<div class="kn"></div><div class="now"></div></div>
    <div class="dock"><div class="en glass lt"><div class="v"></div><button class="u"></button></div><div class="dk">${B.deck.map((s, i) => card(s.id, { at: `data-i="${i}"`, cls: s.ng ? 'ng' : '' })).join('')}</div><button class="spb" style="--c:${sp.col};--ch:0"><span>${sp.n.replace('テルミット反応', 'テル<br>ミット').replace('水素爆鳴気', '水素<br>爆鳴気').replace('ダニエル電池', 'ダニエル<br>電池').replace('液体窒素', '液体<br>窒素')}</span></button></div>`);
  hud = { r, b0: r.querySelectorAll('.bh')[0], b1: r.querySelectorAll('.bh')[1], v: r.querySelector('.en .v'), u: r.querySelector('.en .u'), cards: [...r.querySelectorAll('.dk .card')], th: r.querySelector('.th'), sp: r.querySelector('.spb'), bb: r.querySelector('.bb'), sl: [...r.querySelectorAll('.sl')], pops: r.querySelector('#pops'), r25: r.querySelector('.r25'), mm: r.querySelector('.mmp') }; NM.attach(r.querySelector('.nmz'));
  hold = null; hud.cards.forEach((c, i) => c.addEventListener('pointerdown', e => { e.preventDefault(); if (paused) return; hold = { i, id: e.pointerId, t: performance.now() }; if (!put(i)) sfx.play('no'); hudTick(true); }));
  hud.u.addEventListener('pointerdown', () => { if (!B.upgrade()) sfx.play('no'); hudTick(true); }); hud.sp.addEventListener('pointerdown', () => { if (B.useSpecial()) { banner(sp.n, fmt(sp.q), sp.col); } else sfx.play('no'); });
  on(r, '.pz', pause); on(r, '.spd', e => { speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; e.textContent = '×' + speed; sfx.play('tap'); }); on(r, '.nmb', () => { sfx.play('tap'); setNames(!S.nm); }); hud.r25.addEventListener('pointerdown', to25); hud.r25.addEventListener('click', to25);
  const th = hud.th; const y2T = e => { const R = th.getBoundingClientRect(), y = (loc(e)[1] - 66), h = th.offsetHeight; return Math.round(200 - (y - 12) / (h - 44) * 300); }; let dn = false; const mv = e => { let T = Math.max(-100, Math.min(200, y2T(e))); if (Math.abs(T - B.T0) < 9) T = B.T0; B.setTemp(T); tempTip(true); hudTick(true); }; th.addEventListener('pointerdown', e => { dn = thDown = true; th.setPointerCapture(e.pointerId); mv(e); }); th.addEventListener('pointermove', e => { if (dn) mv(e); }); const up = () => { dn = thDown = false; tempTip(false); }; th.addEventListener('pointerup', up); th.addEventListener('pointercancel', up);
  for (const q of STAGES[no].sp) S.seen[q[0]] = 1; layout(true); hudTick(true); if (tutorial) TU.guide(); const g = GIM[STAGES[no].g]; if (g && !tutorial) setTimeout(() => { if (B && B.no === no && B.t < 4) banner(g.n, limText(STAGES[no]) || g.d, '#5f95ff'); }, 350);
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
function setNames(v) { S.nm = v ? 1 : 0; save(); const b = $('.nmb'); if (b) { b.classList.toggle('on', !!v); b.setAttribute('aria-pressed', !!v); } if (!v) NM.clear(); }
// 押しっぱなしで続けて出撃
let hold = null; function put(i) { if (!B.deploy(i)) return false; const l = hud.sl[phaseAt(B.deck[i].id, B.T)]; l.classList.remove('go'); void l.offsetWidth; l.classList.add('go'); return true; }
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (hold && hold.id === e.pointerId) hold = null; });
const tY = T => { const h = hud.th.offsetHeight; return 20 + (T + 100) / 300 * (h - 44); };
function tempTip(show) {
  let t = $('.tip'); if (!show) { if (t) t.remove(); return; } const T = B.Tset, ids = [...new Set([...S.deck, ...B.units.filter(u => !u.wall && !u.dead).map(u => u.id), ...STAGES[B.no].foe])].filter(i => PHASE[i]), g = {}; for (const i of ids) { const a = phaseAt(i, B.T0), b = phaseAt(i, T); if (a !== b) (g[a + '' + b] = g[a + '' + b] || []).push(DEX[i].f); }
  const nm = { '10': '液体 → 気体', '12': '液体 → 固体', '01': '気体 → 液体', '02': '気体 → 固体', '20': '固体 → 気体', '21': '固体 → 液体' }; const h = Object.keys(g).map(q => `<div><b class="st${q[1]}" style="padding:0 6px;border-radius:4px;color:#0a1230;padding:0 6px">${nm[q]}</b> <span class="f">${g[q].join('、')}</span></div>`).join('') || (T === B.T0 ? (T === 25 ? '室温。kJは減らない' : `この場所の気温 ${T}℃。kJは減らない`) : 'この温度では状態は変わらない'); if (!t) { t = el('<div class="tip glass lt"></div>'); hud.r.appendChild(t); } t.innerHTML = h;
}
function hudTick(force) {
  const n = performance.now(); if (!force && n - lastHud < 90) return; lastHud = n; const h = hud, b = B, pc = [0, 1].map(i => b.base[i].hp / b.base[i].max); [h.b0, h.b1].forEach((e, i) => { e.firstChild.style.transform = `scaleX(${Math.min(1, pc[i])})`; e.lastChild.textContent = Math.ceil(b.base[i].hp); });
  h.v.innerHTML = `${Math.floor(b.e)}<small>/${b.cap}kJ</small>`; const uc = b.upCost; h.u.innerHTML = uc ? `反応炉 Lv${b.elv}<br>${uc} kJで強化` : `反応炉 最大`; h.u.classList.toggle('ok', !!uc && b.e >= uc);
  h.cards.forEach((c, i) => { const s = b.deck[i]; c.style.setProperty('--cd', s.cd > 0 ? s.cd / (s.cdm || 1) : 0); c.classList.toggle('poor', b.e < UNITS[s.id].cost); const q = phaseAt(s.id, b.T), st = c.querySelector('.st'); if (st.dataset.q !== '' + q) { st.dataset.q = q; st.className = 'st st' + q; st.textContent = SN[q]; } });
  h.sp.style.setProperty('--ch', b.charge); h.sp.classList.toggle('rdy', b.charge >= 1);
  const th = h.th, T = b.T, y = tY(T), col = T < 5 ? '#7fb8ff' : T < 45 ? '#dbe6fb' : '#ff6a4c'; th.querySelector('.hg').style.cssText = `height:${y - 10}px;background:linear-gradient(90deg,${col},#fff6 40%,${col});box-shadow:0 0 12px ${col}`; const bu = th.querySelector('.bulb'); bu.style.background = `radial-gradient(circle at 35% 30%,#fff,${col} 40%,#0a1230)`; bu.style.filter = `drop-shadow(0 0 8px ${col})`; th.querySelector('.kn').style.bottom = tY(b.Tset) + 'px'; const nw = th.querySelector('.now'); nw.style.bottom = y + 'px'; nw.style.color = col; nw.textContent = Math.round(T) + '℃'; th.querySelectorAll('.tk').forEach(e => { e.style.bottom = tY(+e.dataset.t) + 'px'; e.style.opacity = Math.abs(+e.dataset.t - T) < 24 ? 0 : .8; });
  h.r25.classList.toggle('on', b.Tset !== b.T0); h.r25.classList.toggle('go', b.Tset === b.T0 && Math.abs(T - b.T0) > .5);
  const bo = b.boss && b.boss.hp > 0 && !b.boss.dead; h.bb.hidden = !bo; if (bo) { const bn = h.bb.querySelector('b'); if (bn.dataset.i !== b.boss.id) { bn.dataset.i = b.boss.id; bn.innerHTML = at(b.boss.id).map(a => ico(a, 16)).join('') + ' ' + (b.boss.sp.big ? '巨大な' : '') + DEX[b.boss.id].name + '<i></i>'; } { const n = b.bossLeft, e = bn.querySelector('i'); if (e) e.textContent = n > 1 ? `　残り${n}体` : ''; } h.bb.querySelector('div>i').style.transform = `scaleX(${b.boss.hp / b.boss.max})`; }
  SEC.forEach((s, i) => { const p = G.project(-15, s.y + (i === 2 ? 1.1 : 1.0), 2); h.sl[i].style.top = Math.max(66, p[1] / k - 9) + 'px'; });
}
function banner(t, s, c) { const e = el(`<div class="bn"><b style="text-shadow:0 0 34px ${c || '#ff1040'},0 5px 0 rgba(20,4,30,.9)">${t}</b><span class="f">${s || ''}</span></div>`); hud.r.appendChild(e); setTimeout(() => e.remove(), 2300); }
function onReaction(rx, x, y, key) {
  if (!B) return; if (scr === 'tour') { if (popQ.length < 2 && performance.now() - (popT[key] || 0) > 1500) { popT[key] = performance.now(); popQ.push({ rx, x, y, isNew: false }); } return; } TU.reacted(); const isNew = !S.rx[key]; if (isNew) { S.rx[key] = 1; S.mol += 30; runNew.push(key); save(); } const n = performance.now(); if (!isNew && (n - (popT[key] || 0) < 5200 || popQ.length > 1)) return; popT[key] = n; const q = { rx, x, y, isNew }; if (isNew) popQ.unshift(q); else popQ.push(q); }
let popQ = [], popN = 0;
function popTick() {
  const n = performance.now(); pops = pops.filter(p => n < p.t); if (!popQ.length || pops.length >= 3 || n < popN) return; popN = n + 260; const { rx, x, y, isNew } = popQ.shift(); const wide = ['neutral', 'redox'].includes(rx.cat || rx.k) && scr !== 'tour', [px, py] = G.project(x, y + (!wide ? 1.3 : y > 1.6 ? -3.7 : 4)), X = scr === 'tour' ? Math.max(430, Math.min(W - 150, px / k)) : Math.max(165, Math.min(W - 215, px / k)); let Y = Math.max(92, Math.min(H - 122, py / k)); for (let i = 0; i < 6; i++) { const c = pops.find(p => Math.abs(p.x - X) < 340 && Math.abs(p.y - Y) < 45); if (!c) break; Y = c.y > H * .45 ? c.y - 46 : c.y + 46; } if (Y < 80 || Y > H - 100) Y = H * .4; pops.push({ x: X, y: Y, t: n + (isNew ? 2700 : 1600) });
  const col = { neutral: '#7fe9ff', redox: '#ffc93a', gas: '#cfeeff', dissolve: '#ffb05a', precip: '#fff', thermite: '#ff7a2a', explode: '#ffb03a', organic: '#ff7ac0', catal: '#ffd45a', passive: '#9fb4d8', complex: '#4a6bff' }[rx.k]; const e = el(`<div class="pop ${isNew ? 'new' : ''}" style="left:${X}px;top:${Y}px;--c:${col}"><b>${rx.n}</b><span>${fmt(rx.q)}</span></div>`); hud.pops.appendChild(e); setTimeout(() => e.remove(), isNew ? 3000 : 1900);
}
function onEvent(ev, a) {
  if (!B) return; if (ev === 'boss') { banner((a.sp.big ? '巨大な' : '') + DEX[a.id].name, ENEMIES[a.id].type + '　倒すまで敵拠点はバリアで守られる'); } if (ev === 'toxic' && !B.toxicSaid) { B.toxicSaid = 1; toast('まぜるな危険。塩素系漂白剤と酸を混ぜると有毒な塩素が出る。現実では絶対に混ぜない'); } if (ev === 'wave') toast('敵拠点から増援が出た'); if (ev === 'tempOut') toast(B.T0 === 25 ? 'kJが尽きたため、室温に戻った' : `kJが尽きたため、もとの気温 ${B.T0}℃に戻った`); if (ev === 'bossDown') banner('撃破', DEX[a.id].name + 'を分解した' + (B.bossLeft ? `　残り${B.bossLeft}体` : ''), '#8fbcff'); if (ev === 'end') { const b = B; setTimeout(() => { if (B === b) result(a > 0); }, 2600); }
}
function pause() { if (B.over || TU.on) return; closeInsp(); paused = true; sfx.play('tap'); const m = el(`<div class="modal"><div class="glass pau" style="width:664px"><h2>${ttl('Pause', '一時停止')}</h2>${fsBtn('position:absolute;right:24px;top:20px')}<p style="margin:8px 0 0">${STAGES[B.no].hint}</p><div class="bt" style="justify-content:space-between"><button class="btn" data-q>あきらめる</button><button class="btn" data-af>相性表</button><button class="btn" data-bg>背景</button><button class="btn" data-s>効果音 ${S.snd ? 'オン' : 'オフ'}</button><button class="btn p" data-c>続ける</button></div></div></div>`); hud.r.appendChild(m); if (m.querySelector('.fsb')) m.querySelector('.fsb').onclick = fsToggle; m.querySelector('[data-af]').onclick = affTable; m.querySelector('[data-bg]').onclick = () => { sfx.play('tap'); m.style.display = 'none'; bgPick(); const s = ui.querySelector('.sheet [data-x]'), f = s.onclick; s.onclick = () => { f(); m.style.display = ''; }; }; m.querySelector('[data-c]').onclick = () => { paused = false; m.remove(); }; m.querySelector('[data-q]').onclick = () => go('map', { sel: B.no }); m.querySelector('[data-s]').onclick = e => { S.snd = S.snd ? 0 : 1; sfx.enable(!!S.snd); e.target.textContent = '効果音 ' + (S.snd ? 'オン' : 'オフ'); save(); }; }
function result(win) {
  const no = B.no, st = STAGES[no], first = win && !S.clear[no], mol = Math.round(win ? st.mol * (first ? 1 : .6) : st.mol * .25 * (1 - B.base[1].hp / B.base[1].max)) + (win ? 0 : 20), gem = win ? (first ? st.gem : 2) : 0; S.mol += mol; S.gem += gem; if (win) S.clear[no] = 1; const lim = win ? grant(S).pop() : null; save(); paused = true;
  const used = [...B.log.entries()].sort((a, b) => b[1] - a[1]).map(([key, n]) => ({ ...ALLRX.find(r => r.key === key), c: n })).filter(r => r.q), sp = first && Object.values(SPECIALS).find(s => s.open === no + 1);
  const miss = !win && st.foe.map(f => ALLRX.find(r => r.t === f && !B.log.has(r.key) && ORDER.some(i => S.own[i] && UNITS[i].re === r.r))).filter(Boolean).slice(0, 3);
  const m = el(`<div class="modal"><div class="glass"><h2>${win ? ttl('Victory', '制圧完了') : ttl('Defeat', '拠点陥落')}</h2><div class="res"><div class="big"><small>獲得</small>${mol} mol${gem ? `<br>結晶 ${gem}` : ''}<small style="margin-top:8px">撃破 ${B.kills}体　${Math.floor(B.t / 60)}分${String(Math.floor(B.t % 60)).padStart(2, '0')}秒</small>${runNew.length ? `<small style="color:var(--na)">新発見の反応 ${runNew.length}件　＋${runNew.length * 30} mol</small>` : ''}${sp ? `<small style="color:var(--cu)">必殺技「${sp.n}」を解放</small>` : ''}${lim ? `<div class="lmg ${UNITS[lim].gr || 'N'}"><img src="${thumb(lim)}" alt=""><span><small>ボス撃破の報酬</small><b>${DEX[lim].name}</b></span></div>` : ''}</div><div class="rx"><div class="sc"><div class="rl">${miss && miss.length ? miss.map(r => `<div><b style="color:var(--cu)">次に試す反応　${r.n}</b><span class="f">${fmt(r.q)}</span></div>`).join('') : ''}${used.length ? used.map(r => `<div><b style="color:var(--na)">${r.n}</b>${r.c}回<span class="f">${fmt(r.q)}</span></div>`).join('') : '<div class="un">反応は起きなかった。相手の性質に合わせて試薬を選ぼう。</div>'}</div></div></div></div><div class="bt"><button class="btn" data-a="map">作戦図へ</button><button class="btn" data-a="deck">強化する</button><button class="btn ${win ? '' : 'p'}" data-a="re">もう一度</button>${lim ? '<button class="btn p" data-a="lim">新しい分子を受け取る</button>' : win && no < STAGES.length - 1 ? '<button class="btn p" data-a="nx">次のステージ</button>' : ''}</div></div></div>`);
  hud.r.appendChild(m); scroller(m.querySelector('.sc')); m.querySelectorAll('[data-a]').forEach(e => e.onclick = () => { sfx.play('tap'); const a = e.dataset.a; a === 'lim' ? (go('gacha'), pull(0, [{ id: lim, isNew: true, plus: 0 }])) : a === 're' ? go('battle', { no }) : a === 'nx' ? go('map', { sel: no + 1 }) : go(a, a === 'map' ? { sel: no } : {}); });
}
// ---------- 敵をタップして弱点を見る ----------
let insp = null, thDown = false;
const HINT = { mh: '温めるほど速く分解する。アセチレンの炎や水素の爆発で燃える', hg: '−39℃未満に冷やすと固まり、受け流せなくなって大ダメージ。硫黄、王水、オゾンも効く', h2so4: '水をぶつけると溶解熱で大ダメージ。10℃未満なら凍って固体の段へ落ちる', f2: '100℃以上にすると、水が水蒸気になって上の段まで届く。貴ガスのキセノンとも反応する', diamond: 'テルミットか爆鳴気で白熱させてから、O₃を当てると燃える' };
function rate(id, foe) { const u = UNITS[id], am = power(id, foe), rx = (RX[foe] || {})[u.re]; if (!u.atk && !rx) return { m: 0 }; return rx ? { m: rxMul(rx) * (rx.k === 'passive' ? 1 : Math.max(1, am)), rx } : { m: am * (ENEMIES[foe] && ENEMIES[foe].hard ? .6 : 1) }; }
function pick(p) { // 画面座標からいちばん近い敵
  if (!B || B.over || paused) return; if (insp) { if (!guideAsk()) closeInsp(); return; } let best = null, bd = 1e9; const sc = H / G.view.h; for (const u of B.units) { if (u.team !== 1 || u.hp <= 0 || TU.want && u.id !== TU.want) continue; const q = G.project(u.x, u.y, u.z), d = Math.hypot(q[0] / k - p[0], q[1] / k - p[1]); if (d < Math.max(30, u.sp.size * sc * .62) && d < bd) { bd = d; best = u; } } if (best) openInsp(best);
}
const guideAsk = () => TU.on;
function openInsp(u) {
  closeInsp(); insp = u; sfx.play('tap'); const id = u.id, d = DEX[id], [px] = G.project(u.x, u.y, u.z), left = px / k > W * .52; S.seen[id] = 1;
  const row = i => { const q = rate(i, id), un = UNITS[i], reach = un.cross || phaseAt(i, B.T) === u.sec; return { i, ...q, reach, s: q.m * (reach ? 1 : .55) }; }, all = S.deck.length && !TU.on ? S.deck : B.deck.map(x => x.id), L = all.map(row).filter(x => x.m > 1.05).sort((a, b) => b.s - a.s).slice(0, 3);
  const more = L.length ? [] : ORDER.map(row).filter(x => x.m > 1.2 && !all.includes(x.i)).sort((a, b) => (S.own[b.i] ? 1 : 0) - (S.own[a.i] ? 1 : 0) || b.s - a.s).slice(0, 3);
  const li = x => `<div class="ir ${x.reach ? '' : 'far'}">${card(x.i, { ct: '', at: 'tabindex="-1"' })}<div><b>${DEX[x.i].name}</b><span>${x.rx ? x.rx.n.replace(/（.*/, '') : '相性'} <em>×${(Math.round(x.m * 10) / 10)}</em></span><small>${UNITS[x.i].cross ? 'どの段にも届く' : x.reach ? '同じ段に出る' : `今は${SEC[phaseAt(x.i, B.T)].name}の段に出るので届かない`}</small></div></div>`;
  hud.r.appendChild(el(`<div class="insp glass lt ${left ? 'l' : 'r'}"><div class="ih"><img src="${thumb(id)}" alt=""><div><h3>${d.name}<span class="f">${d.f}</span></h3><div class="ibd">${badges(id, 13)}</div><small>いま<b class="st${u.sec}">${SEC[u.sec].name}</b>の段　体力 ${Math.ceil(u.hp)}</small></div></div>${HINT[id] ? `<p>${HINT[id]}</p>` : ''}<h4>${L.length ? 'この編成で効く分子' : more.length ? '編成に、よく効く分子がいない。候補はこれ' : '特別に効く分子はいない。数で押そう'}</h4>${(L.length ? L : more).map(li).join('')}${TU.on ? '' : '<div class="ic">どこかをタップして閉じる</div>'}</div>`));
}
function closeInsp() { insp = null; const e = $('.insp'); if (e) e.remove(); }
function teach() { const m = el('<div class="modal"><div class="glass" style="width:430px"><h2 style="font-size:24px">遊び方の説明を作り直した</h2><p style="margin:8px 0 0">3つの段、属性、温度の使い方を、図解と実戦で最初から教える。3分ほど。</p><div class="bt"><button class="btn" data-l>あとで</button><button class="btn p" data-y>教わる</button></div></div></div>'); ui.appendChild(m); m.querySelector('[data-l]').onclick = () => { S.tv = TV; save(); m.remove(); toast('作戦図のステージ1から、いつでも受けられる'); }; m.querySelector('[data-y]').onclick = () => { sfx.play('tap'); go('tour'); }; }

// ---------- カメラと背景の分子 ----------
const asp = () => W / H;
function viewPos() { const b3 = ui.querySelector('.v3'); if (b3) { const h = G.view.h, u = h / H, x = b3.offsetLeft + b3.offsetWidth / 2, y = b3.offsetTop + b3.offsetHeight / 2; return { x: G.view.x + (x - W / 2) * u, y: G.view.y - (y - H / 2) * u, room: Math.min(b3.offsetWidth, b3.offsetHeight) * u, sec: 1 }; } const wide = scr === 'dex' ? 374 : 300, h = G.to.h, cx = scr === 'gacha' ? .5 : (W - 14 - wide / 2) / W, sec = cur.id && scr !== 'gacha' ? phaseAt(cur.id, 25) : 1, y = SEC[sec].y; const pn = ui.querySelector('.rp>.det,.rp>.dt'), y0 = 50, y1 = pn ? 54 + pn.offsetTop : H * .55, top = (y0 + y1) / 2 / H; return { room: (y1 - y0) / H * h, x: (cx - .5) * h * asp(), y: y + (scr === 'gacha' ? .06 : (.5 - top)) * h, sec }; }
function layout(snap) {
  if (!G) return; const o = G.to; if (scr === 'tour') { const x0 = 282, w = W - x0, wide = $('#tour .tl') === null && !$('.tat'); o.h = wide ? Math.max(11, (EDGE * 2 + 5) * H / w) : 11; o.x = -(x0 + w / 2 - W / 2) * o.h / H; o.y = 0; } else if (scr === 'battle') { const top = 20, bot = 82; let h = 10.4 * H / (H - top - bot); h = Math.max(h, (EDGE * 2 + 1.4) * H / (W - 86)); o.h = h / zoom.z; const cy = -(bot - top) / 2 * h / H; o.x = zoom.x + fol.x + 20 * h / H / zoom.z; o.y = cy + zoom.y; } else if (scr === 'home') { o.x = 0; o.y = -.1; o.h = Math.max(10.6, 23 / asp()); } else if (scr === 'map') { o.x = 0; o.y = 0; o.h = 9; } else { const sec = scr === 'gacha' ? 1 : cur.id ? phaseAt(cur.id, 25) : 1; o.x = 0; o.y = SEC[sec].y; o.h = scr === 'gacha' ? 3.7 : 3.5; } if (snap) G.place(0, true); TU.relay();
}
function menuScene(dt) {
  const t = G.t; if (scr === 'home') { for (let i = 0; i < 2; i++) { G.bmat[i].uL.value = 1; G.bmat[i].uHit.value = 0; } }
  if (scr === 'dex' && cur.fx > 0) { dexAtk(dt, t); return; }
  if (scr === 'deck' || scr === 'dex') { const id = cur.id, p = viewPos(); if (!id) return; const s = Math.min(1.7, p.room * .98), tn = TC((SPD[id] || {}).tint || '#9fc8ff'); if (!drag) spin.y += dt * .55; const off = scr === 'deck' && !S.own[id]; G.sp(0, p.x, p.y, -1.6, s * 1.5, tn, .5); G.sp(9, p.x, p.y, -1.4, s * .64, tn, .3, 0, t * .12); G.sp(9, p.x, p.y, -1.5, s * .78, tn, .16, 0, -t * .08); G.mol(id, p.x, p.y, 0, { s, asm: scr === 'deck' ? DK.asm() : 1, ry: spin.y, rx: .22 + spin.x, glow: off ? 0 : .5, rim: ENEMIES[id] ? [.8, .08, .16] : [.14, .42, .55], col: off ? [.05, .04, .08] : null }); }
  if (scr === 'map') { const f = STAGES[cur.sel || 0].foe[0]; }
  if (scr === 'gacha') GA.tick(dt);
}
// 図鑑の「攻撃を見る」：少し引いて、的に向かって1回撃つ
function dexAtk(dt, t) {
  const id = cur.id, sp = SPD[id], foe = !!ENEMIES[id], d = foe ? -1 : 1; G.to.h = 7.4; cur.fx -= dt; const p = viewPos(), k = 1.5 - cur.fx, tn = TC(sp.tint), x0 = p.x - d * 1.7, x1 = p.x + d * 1.5, e = k < .35 ? -.25 * (k / .35) : k < .5 ? 1.5 * (k - .35) / .15 : Math.max(0, 1.5 * (1 - (k - .5) / .35)), lunge = sp.shot || sp.role === 'shot' ? e * .25 : e;
  if (k > .5 && !cur.hit) { cur.hit = 1; if (id === 'h3po4') V.ct.h3po4 = 2; if (id === 'cunh3') V.ct.cunh3 = 3; V.ld.fill(0); if (sp.beam) V.fx.beam({ id, sp, x: x0, y: p.y, sec: 1 }, { isBase: 1 }, [], x1 + 1.2); else V.atk({ id, team: foe ? 1 : 0, sp: { rar: 'SR', ...sp } }, x1, p.y, x0, p.y); }
  G.sp(0, x0, p.y, -1.6, 1.9, tn, .45); G.mol(id, x0 + d * lunge, p.y, 0, { s: Math.min(2.2, 1.1 + (sp.size || 1.6) * .32), ry: .4 * d + t * .2, rx: .2, rz: -d * lunge * .15, glow: .6 + Math.max(0, lunge), rim: foe ? [.8, .08, .16] : [.14, .42, .55] }); if (cur.fx <= 0) { cur.fx = 0; G.to.h = 3.5; G.shakeA = 0; }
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
addEventListener('keydown', e => { if (scr === 'deck') DK.key(e); if (scr !== 'battle' || !B || TU.on) return; if (insp) closeInsp(); const n = +e.key; if (n >= 1 && n <= 8) B.deploy(n - 1); if (e.key === '0' || e.key === 't') to25(); if (e.key === 'n') setNames(!S.nm); if (e.key === ' ') { e.preventDefault(); if (B.useSpecial()) banner(SPECIALS[S.sp].n, fmt(SPECIALS[S.sp].q), SPECIALS[S.sp].col); } if (e.key === 'u') B.upgrade(); if (e.key === 'ArrowUp') B.setTemp(B.Tset + 15); if (e.key === 'ArrowDown') B.setTemp(B.Tset - 15); });
addEventListener('pointerup', () => sfx.unlock()); addEventListener('click', () => sfx.unlock()); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); save(); setTimeout(() => location.reload(), 400); });
addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('visibilitychange', () => { if (document.hidden && scr === 'battle' && B && !B.over && !paused) pause(); });

// ---------- ループ ----------
let last = 0;
function tick(n) { requestAnimationFrame(tick); const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; frame(dt); }
function frame(dt) {
  if (scr === 'load') return; let vd = dt; G.begin(dt);
  if (scr === 'tour' && B) { TU.tourFrame(dt); popTick(); }
  else if (scr === 'battle' && B) {
    let ts = TU.on ? 1 : speed; if (V.stopT > 0) { V.stopT -= dt; ts = .04; } else if (V.slowT > 0) { V.slowT -= dt; ts = .3; } if (V.focus) { V.focus.t -= dt; ts = .45; if (V.focus.t <= 0) { V.focus = null; layout(); } else { const f = V.focus.u; G.to.x = Math.min(B.edge - 5.4, f.x - 3.4); if (B.edge > EDGE) fol.x = Math.max(EDGE - B.edge, Math.min(B.edge - EDGE, f.x)); G.to.y = f.y * .8; G.to.h = 7.4; } }
    if (hold && !paused && !insp && !TU.on && !B.over && performance.now() - hold.t > 280 && B.deck[hold.i].cd <= 0 && B.e >= UNITS[B.deck[hold.i].id].cost) put(hold.i);
    vd = paused || insp && !TU.on ? 0 : dt * ts * (paused ? 1 : TU.guideFrame(dt)); let r = vd; while (r > 0) { B.step(Math.min(r, 1 / 40)); r -= 1 / 40; if (!B) return; } V.names = !!S.nm && !TU.on; V.draw(B, vd); if (V.names) NM.draw(V.tags, (x, y, z) => { const q = G.project(x, y, z); return [q[0] / k, q[1] / k]; }, W); else NM.clear(); if (B && B.edge > EDGE) follow(dt); hudTick(); popTick();
  } else { if (scr === 'deck') DK.tick(dt); menuScene(dt); V.draw(null, dt); }
  G.end(dt);
}
const setBg0 = () => { if (!THEMES[S.th]) S.th = 0; G.setTheme(S.th, stageNow()); app.dataset.th = S.th; };
// ---------- 起動 ----------
async function boot() {
  fit(); try { await Promise.race([Promise.all(['700 20px "Cormorant SC"', '700 20px "Alegreya Sans"', '800 20px "Shippori Mincho B1"', '700 20px "Zen Kaku Gothic New"'].map(f => document.fonts.load(f, '三態H2O'))), wait(3500)]); } catch (e) { }
  try { G = new Gfx(cv); } catch (e) { $('#lt').textContent = 'この端末ではWebGL2が使えないため、3Dを表示できません。別のブラウザで開いてください。'; return; }
  V = new View(G); GA = makeGacha({ G, V, sfx, UNITS, lin: rgb, elCol, ui: gaUI, f: DEX }); V.onReaction = onReaction; V.onEvent = onEvent; sfx.enable(!!S.snd); fit(); const ids = [...new Set([...ORDER, ...Object.keys(FUSED), ...Object.keys(ENEMIES), 'o2', 'n2', 's8', 'cu', 'fe', 'ag', 'agcl', 'nh4cl'])];
  for (let i = 0; i < ids.length; i++) { TH[ids[i]] = G.thumb(ids[i], 176, { sec: phaseAt(ids[i], 25), rim: ENEMIES[ids[i]] ? [.7, .06, .12] : undefined }); if (i % 4 === 3) { $('#lb').style.width = 8 + 92 * i / ids.length + '%'; await wait(0); } }
  setBg0(); { const id = sceneOf(S.th, stageNow()); if (id) await Promise.race([G.sn.load(id), wait(6000)]); } await fsGate(); go('home'); last = performance.now(); requestAnimationFrame(tick); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250)); window.__g = { pull, get GA() { return GA; }, get B() { return B; }, get S() { return S; }, set S(v) { S = v; }, G, V, go, frame, fit, get scr() { return scr; }, get cur() { return cur; }, get GA() { return GA; }, zoom, layout, TU };
}
boot();
