/* 108選：読みと意味の無限テスト */
const $ = id => document.getElementById(id), app = $('app'), root = document.documentElement;
const NEED = 3, KEY = 'hyakuhachi.v1';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- 語 ---------- */
const WORDS = window.WORDS.map(([no, ji, oku, yomi, imi, note = '', alt = ''], i) => ({ i, no, ji, oku, yomi, imi, note, alt, id: no + '-' + ji + '-' + yomi, part: no <= 26 ? 1 : no <= 54 ? 2 : 3 }));
const PARTS = [{ name: 'すべて', from: 1, to: 108, face: null }, { name: '動詞', from: 1, to: 26, face: 0 }, { name: '名詞', from: 27, to: 54, face: 1 }, { name: 'その他', from: 55, to: 108, face: 2 }];
const byNo = {}; WORDS.forEach(w => (byNo[w.no] ||= []).push(w));

/* ---------- 記録（この端末に保存） ---------- */
let S = { mode: 'flip', part: 0, turn: 0, done: false, w: {} };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const rec = w => S.w[w.id] ||= { s: 0, m: 0, n: 0, t: -99 };
const streak = w => S.w[w.id]?.s || 0;
/* 1つの番号に2語あるものは、両方覚えて初めて灯る */
const studOf = no => Math.min(...byNo[no].map(w => Math.min(NEED, streak(w)))) / NEED;
const litIn = p => { let n = 0; for (let k = PARTS[p].from; k <= PARTS[p].to; k++) if (studOf(k) >= 1) n++; return n; };

/* ---------- 出題：間違えた語ほど出やすい ---------- */
function pick(last) {
  const pool = WORDS.filter(w => !S.part || w.part === S.part), few = Math.min(4, pool.length - 1);
  let sum = 0; const wt = pool.map(w => {
    const r = S.w[w.id], gap = r ? S.turn - r.t : 999; let v;
    if (w === last || gap <= few) v = 0;
    else if (!r || !r.n) v = 1;
    else if (r.s >= NEED) v = .10 + Math.min(.5, gap / 500);
    else v = gap <= few + r.s * 3 ? .05 : [5, 3, 2.6][r.s] * (1 + .35 * Math.min(r.m, 6));
    sum += v; return v;
  });
  let x = Math.random() * sum; for (let k = 0; k < pool.length; k++) if ((x -= wt[k]) < 0 && wt[k]) return pool[k];
  return pool.filter(w => w !== last).sort((a, b) => rec(a).t - rec(b).t)[0] || pool[0];
}

/* ---------- 読みの判定 ---------- */
const kana = s => s.normalize('NFKC').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[^ぁ-ゖー]/g, '');
const reads = w => { const a = [w.yomi, w.alt].join('・').split(/[・／]/).map(kana).filter(Boolean); return new Set([...a, kana(w.yomi)]); };

/* 縦書きの補足：数字は縦中横、「同：」は小さな札に */
const vert = s => esc(s).replace(/\d+/g, '<span class="tcy">$&</span>').replace(/^同：/, '<b>同</b>').replace('　', '<br>');

/* ---------- 札 ---------- */
const leaf = $('leaf'), turnEl = $('turn'), quiz = document.querySelector('.quiz');
const glyphs = w => `<div class="ji" data-n="${w.ji.length}">` + [...w.ji].map((c, k, a) => { const o = Array.isArray(w.oku) ? w.oku[k] : k === a.length - 1 ? w.oku : ''; return `<span>${c}${o === 'レ点' ? '<i class="re">レ</i>' : o ? `<i${o.length > 2 ? ' class="long"' : ''}>${o}</i>` : ''}</span>`; }).join('') + '</div>';
const dots = w => `<span class="dots" role="img" aria-label="連続正解 ${Math.min(NEED, streak(w))} / ${NEED}">${[0, 1, 2].map(k => `<i class="${NEED - 1 - k < streak(w) ? 'on' : ''}"></i>`).join('')}</span>`;
let cur = null, state = 'front', busy = false, bell = null;

const setState = s => { state = s; quiz.className = `quiz m-${S.mode} s-${s}`; leaf.classList.toggle('open', s === 'back' || s === 'miss'); $('flip').textContent = s === 'read' ? '意味をめくる' : '読みをめくる'; $('ng').textContent = s === 'read' ? '読めなかった' : 'まだ'; $('back').setAttribute('aria-hidden', !(s === 'back' || s === 'miss')); fit(); };
function draw(w, wrote) {
  $('front').innerHTML = glyphs(w) + dots(w) + `<span class="seal" aria-label="${w.no}番">${w.no}</span>`;
  const long = kana(w.yomi).length, y = w.yomi.split('／').join('／');
  $('back').innerHTML = `<div class="cols"><div class="cj">${glyphs(w)}</div><div class="cy"${long > 7 ? ` style="font-size:min(${Math.round(196 / (long + 1))}px,${(66 / (long + 1)).toFixed(1)}cqh)"` : ''}><p>${esc(y)}${wrote ? `<s>${esc(wrote)}</s>` : ''}</p></div><div class="cm"><p>${esc(w.imi).replace(/[^・／]+[・／]?/g, '<span>$&</span>')}</p></div>${w.note ? `<div class="cn"><p>${vert(w.note)}</p></div>` : ''}</div>`;
}
function deal(first) {
  cur = pick(cur); leaf.classList.add('noanim'); draw(cur); setState('front'); $('yomi').value = ''; label();
  leaf.style.transition = 'none'; leaf.style.transform = first ? 'translateY(30px)' : 'translateY(-16px) scale(.965)'; leaf.style.opacity = 0; marks(0);
  void leaf.offsetWidth; leaf.classList.remove('noanim'); leaf.style.transition = 'transform .3s cubic-bezier(.2,.8,.2,1),opacity .2s'; leaf.style.transform = ''; leaf.style.opacity = 1; busy = false;
}
const focusInput = () => { if (S.mode === 'type' && app.dataset.view === 'quiz') $('yomi').focus({ preventScroll: true }); };
function open() { if (busy || (state !== 'front' && state !== 'read')) return; if (state === 'read') return setState('back'); if (S.mode === 'flip') showRead(); }
/* 1段目：読み。2段目：意味。読めなかったら、その場で「まだ」にして答えを全部見せる */
const showRead = () => { $('front').insertAdjacentHTML('beforeend', `<span class="ruby">${esc(cur.yomi)}</span>`); setState('read'); };
const missRead = v => { draw(cur, v); setState('miss'); mark(false); };
function send() {
  if (busy || state !== 'front') return; const v = kana($('yomi').value);
  $('yomi').blur();
  if (v && reads(cur).has(v)) showRead(); else missRead(v);
}
/* 結果を記録する */
function mark(ok) {
  const w = cur, r = rec(w), before = studOf(w.no); S.turn++; r.n++; r.t = S.turn;
  if (ok) r.s = Math.min(NEED, r.s + 1); else { r.s = 0; r.m++; }
  const after = studOf(w.no), all = litIn(0); save();
  if (ok) bell?.strike(); else bell?.gust();
  if (after >= 1 && before < 1) { bell ? bell.ignite(w.no) : 0; $('count').classList.remove('up'); void $('count').offsetWidth; $('count').classList.add('up'); }
  else bell?.setStud(w.no, after);
  dawn(); tally();
  if (all === 108 && !S.done) { S.done = true; save(); return 'end'; }
}
function grade(ok, dx = 0) {
  if (busy || state !== 'back') return; busy = true; const fin = mark(ok), d = ok ? 1 : -1;
  if (ok) { const el = $('back'); el.style.setProperty('--x', 1); }
  leaf.style.transition = `transform ${still ? .01 : .26}s cubic-bezier(.5,.1,.8,.6),opacity .26s`; leaf.style.transform = `translate(${d * Math.max(420, innerWidth * .8)}px,${ok ? -30 : 40}px) rotate(${d * 14}deg)`; leaf.style.opacity = .2;
  if (fin === 'end') { setTimeout(finale, 420); return; }
  if (S.mode === 'type') { quiz.className = `quiz m-type s-front`; $('yomi').value = ''; label(); focusInput(); }
  setTimeout(() => deal(), still ? 20 : 250);
}
function next() { if (busy || state !== 'miss') return; busy = true; leaf.style.transition = 'transform .24s ease-in,opacity .24s'; leaf.style.transform = 'translate(-110vw,40px) rotate(-14deg)'; leaf.style.opacity = .2; quiz.className = `quiz m-${S.mode} s-front`; $('flip').textContent = '読みをめくる'; $('yomi').value = ''; label(); focusInput(); setTimeout(() => deal(), still ? 20 : 230); }
function finale() { view('end'); bell?.face(0); bell?.setPose('end'); }

/* ---------- 表示 ---------- */
const label = () => { const has = $('yomi').value.trim(), b = $('send'); b.textContent = has ? '決定' : 'わからない'; b.classList.toggle('lamp', !!has); b.classList.toggle('glass', !has); };
const tally = () => { $('count').innerHTML = `覚えた<b>${litIn(0)}</b>/ 108`; };
const ranges = () => { $('ranges').innerHTML = PARTS.map((p, i) => `<button role="radio" aria-checked="${i === S.part}" data-i="${i}">${p.name}<small>${litIn(i)} / ${p.to - p.from + 1}</small></button>`).join(''); };
const SHADE = [[11, 20, 48], [58, 30, 74], [58, 66, 104]];
function dawn(now) {
  const d = litIn(0) / 108, k = d < .8 ? d / .8 : 1 + (d - .8) / .2, i = Math.min(1, Math.floor(k)), f = Math.min(1, k - i);
  root.style.setProperty('--shade', SHADE[i].map((v, c) => Math.round(v + (SHADE[i + 1][c] - v) * f)).join()); bell?.setDawn(d, now);
}
function view(v) {
  app.dataset.view = v; for (const el of app.children) el.inert = !(el.matches('.title') ? v === 'title' : el.matches('.end') ? v === 'end' : v === 'quiz');
  if (v === 'title') { ranges(); $('yomi').blur(); bell?.setPose('title'); bell?.face(PARTS[S.part].face); }
  if (v === 'quiz') { bell?.setPose('quiz'); bell?.face(PARTS[S.part].face ?? 0); }
  fit();
}
const setMode = m => { S.mode = m; save(); document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-checked', b.dataset.mode === m)); };

/* ---------- 画面の大きさ（キーボードが出たら札を縮める） ---------- */
let baseH = 0, baseW = 0;
function fit() {
  const vv = window.visualViewport, h = vv ? vv.height : innerHeight, typing = document.activeElement === $('yomi');
  if (innerWidth !== baseW || !typing) { if (innerWidth !== baseW || Math.abs(innerHeight - baseH) > 1) { baseW = innerWidth; baseH = innerHeight; bell?.resize(baseW, baseH); $('bell').style.width = baseW + 'px'; $('bell').style.height = baseH + 'px'; } }
  root.style.setProperty('--h', h + 'px'); root.style.setProperty('--t', (vv ? vv.offsetTop : 0) + 'px'); root.style.setProperty('--stage', Math.round(baseH * .372) + 'px');
  quiz.classList.toggle('typing', h < baseH * .8);
}
addEventListener('resize', fit); window.visualViewport?.addEventListener('resize', fit); window.visualViewport?.addEventListener('scroll', fit);

/* ---------- 操作 ---------- */
$('start').onclick = () => { view('quiz'); deal(true); focusInput(); };
$('home').onclick = () => view('title');
$('more').onclick = () => { view('quiz'); deal(true); };
$('ranges').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.part = +b.dataset.i; save(); [...$('ranges').children].forEach((x, i) => x.setAttribute('aria-checked', i === S.part)); bell?.face(PARTS[S.part].face); };
document.querySelector('.seg').onclick = e => { const m = e.target.closest('button')?.dataset.mode; if (!m || m === S.mode) return; setMode(m); if (state === 'miss' || state === 'back') { quiz.classList.remove('m-flip', 'm-type'); quiz.classList.add('m-' + m); return; } draw(cur); setState('front'); focusInput(); };
$('dock').addEventListener('click', e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a === 'flip') open(); if (a === 'ok') grade(true); if (a === 'ng') state === 'read' ? missRead() : grade(false); if (a === 'next') next(); });
$('form').onsubmit = e => { e.preventDefault(); send(); };
$('send').addEventListener('pointerdown', e => e.preventDefault());
$('yomi').addEventListener('input', label);
$('yomi').addEventListener('keydown', e => { if (e.key === 'Enter' && e.isComposing) e.stopPropagation(); });
addEventListener('keydown', e => {
  if (app.dataset.view !== 'quiz' || $('sheet').open || e.target === $('yomi') || e.metaKey || e.ctrlKey) return;
  const k = e.key; if (k === ' ' || k === 'Enter') { if (e.target.closest?.('button')) return; e.preventDefault(); state === 'miss' ? next() : open(); }
  if (state === 'back' && (k === 'ArrowRight' || k === '2')) grade(true); if (state === 'back' && (k === 'ArrowLeft' || k === '1')) grade(false);
});
/* 札：たたくとめくれ、右へ払うと「わかった」、左へ払うと「まだ」 */
let drag = null;
const marks = x => { leaf.querySelector('.mark.ok').style.opacity = Math.min(1, Math.max(0, x / 90)); leaf.querySelector('.mark.ng').style.opacity = Math.min(1, Math.max(0, -x / 90)); };
leaf.addEventListener('pointerdown', e => { if (busy || e.button) return; drag = { x: e.clientX, y: e.clientY, t: performance.now(), dx: 0 }; leaf.setPointerCapture(e.pointerId); });
leaf.addEventListener('pointermove', e => { if (!drag) return; drag.dx = e.clientX - drag.x; if (state !== 'back' || Math.abs(drag.dx) < 6) return; leaf.style.transition = 'none'; leaf.style.transform = `translateX(${drag.dx}px) rotate(${drag.dx * .035}deg)`; marks(drag.dx); });
const drop = e => {
  if (!drag) return; const { dx, t, y } = drag, v = Math.abs(dx) / Math.max(1, performance.now() - t), tap = Math.abs(dx) < 9 && Math.abs(e.clientY - y) < 12; drag = null;
  if (state === 'back' && e.type === 'pointerup' && (Math.abs(dx) > 88 || (Math.abs(dx) > 34 && v > .5))) return grade(dx > 0);
  leaf.style.transition = 'transform .3s cubic-bezier(.2,.8,.2,1)'; leaf.style.transform = ''; marks(0);
  if (tap && e.type === 'pointerup') { if (state === 'miss') next(); else if (state === 'front' && S.mode === 'type') focusInput(); else open(); }
};
leaf.addEventListener('pointerup', drop); leaf.addEventListener('pointercancel', drop);

/* ---------- 一覧 ---------- */
$('list').onclick = () => {
  $('rows').innerHTML = PARTS.slice(1).map((p, i) => `<h3>${p.name}</h3><ul>` + WORDS.filter(w => w.part === i + 1).map(w => { const o = Array.isArray(w.oku) ? w.oku.filter(x => x !== 'レ点') : null; const k = o ? [...w.ji].map((c, j) => c + (w.oku[j] && w.oku[j] !== 'レ点' ? `<small>${w.oku[j]}</small>` : '')).join('') : w.ji + (w.oku ? `<small>${w.oku}</small>` : ''); return `<li><span class="n">${w.no}</span><span class="k">${k}</span><div><div class="y">${esc(w.yomi)}</div><div class="m">${esc(w.imi)}</div>${w.note ? `<div class="h">${esc(w.note)}</div>` : ''}</div>${dots(w)}</li>`; }).join('') + '</ul>').join('');
  $('sheet').showModal(); $('sheet').scrollTop = 0; bell?.pause(true);
};
$('close').onclick = () => $('sheet').close();
$('sheet').addEventListener('close', () => bell?.pause(false));
$('reset').onclick = () => { if (!confirm('覚えた記録をすべて消します。元にはもどせません。')) return; S.w = {}; S.turn = 0; S.done = false; save(); $('sheet').close(); ranges(); tally(); lamps(); dawn(); };

/* ---------- 起動 ---------- */
const lamps = now => bell?.setStuds(Array.from({ length: 108 }, (_, i) => studOf(i + 1)), now);
setMode(S.mode === 'type' ? 'type' : 'flip'); if (!PARTS[S.part]) S.part = 0; tally(); view('title'); dawn();
import('./bell.js').then(m => m.createScene($('bell'), 'tex/', { still })).then(b => {
  bell = b; b.resize(baseW, baseH); lamps(true); dawn(true); const v = app.dataset.view; b.setPose(v); b.face(v === 'title' ? PARTS[S.part].face : PARTS[S.part].face ?? 0);
  b.start(); requestAnimationFrame(() => requestAnimationFrame(() => $('bell').classList.add('on')));
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') b.pointer(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); }, { passive: true });
  document.addEventListener('visibilitychange', () => b.pause(document.hidden || $('sheet').open));
}).catch(e => console.warn('3Dを表示できません', e));
