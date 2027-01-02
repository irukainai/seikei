// 編成画面：上の出撃枠へドラッグして編成。下の一覧はレア度ごとの棚で、横にスライドして選び、下へ払うか見出しで棚を替える
import { UNITS, ORDER, SPECIALS, LVMAX, lvMul, lvCost, fmt, mf } from './data.js';
import { DEX } from './dex.js';
import { AT, ATK, at, EFF, effText, ico, badges } from './attr.js';
import { sfx } from './sfx.js';

const CW = 66, CH = 84, PITCH = 77, MAX = 8, TOP = 54, SH = 68, GAP = 8, PAD = 18;

export function makeDeck(c) {
  const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  let D = null; const S = () => c.S, $ = s => c.ui.querySelector(s);
  const slotW = () => (c.W - PAD * 2 - GAP * (MAX - 1)) / MAX, slotAt = (x, y) => y < TOP + SH + 26 ? Math.max(0, Math.min(MAX - 1, Math.floor((x - PAD) / (slotW() + GAP)))) : -1;
  const KIND = { tank: '壁役', fast: '速攻', ctl: '足止め', boss: 'ボス報酬' }, isK = (i, t) => t === 'ctl' ? /stop|slow/.test((EFF[i] || {}).k) || UNITS[i].slowAura : t === 'boss' ? UNITS[i].bs != null : UNITS[i][t], TABS = ['N', 'R', 'SR', 'UR', '']; let last = null;
  const list = (r, t) => ORDER.filter(i => (!r || UNITS[i].rar === r) && (!t || (KIND[t] ? isK(i, t) : at(i).includes(t)))).sort((p, q) => (S().own[q] ? 1 : 0) - (S().own[p] ? 1 : 0));

  function open(a) {
    const r0 = a.id ? UNITS[a.id].rar : last == null ? UNITS[S().deck[0]].rar : last; D = { r: r0, at: '', ids: list(r0, ''), off: 0, to: null, v: 0, sel: '', t0: 0, m: null };
    c.screen('deck', `<div class="hd"><button class="btn back" aria-label="戻る">戻る</button><h2>${c.ttl('Formation', c.W < 760 ? '編成' : '編成と強化')}</h2><button class="snd spc"></button><button class="snd" data-cl>${c.W < 760 ? '前回' : '前回の編成'}</button><button class="snd" data-af>相性表</button><span id="dcur"></span></div>
      <div class="dsl"></div><div class="v3"></div><div class="din glass"></div>
      <div class="rtb">${TABS.map(k => `<button data-r="${k}" class="${k || 'ALL'}"><b>${k || 'すべて'}</b><i></i></button>`).join('')}<button class="flt"></button></div>
      <div class="car"><div class="rwm"></div><div class="crm">ここで離すと編成から外れる</div><div class="ctr"></div><button class="cn l" aria-label="前の分子"></button><button class="cn r" aria-label="次の分子"></button></div><svg class="tov dh"></svg>`);
    c.on(c.ui, '.back', () => { sfx.play('tap'); c.go('home'); }); c.on(c.ui, '[data-af]', () => { sfx.play('tap'); c.affTable(); }); c.on(c.ui, '[data-cl]', () => c.cdList(() => c.go('deck'))); c.on(c.ui, '.spc', () => { sfx.play('tap'); specials(); });
    // 一覧をはじいた直後は、ブラウザがタップを読み捨てることがある。棚と絞り込みは、ふれた瞬間に動かす
    const press = (q, f) => c.ui.querySelectorAll(q).forEach(e => { e.addEventListener('pointerdown', () => { if (!D.m) f(e); }); e.addEventListener('click', v => { if (v.detail === 0) f(e); }); });
    press('[data-r]', e => { if (e.dataset.r !== D.r && !e.disabled) { sfx.play('tap'); tabTo(e.dataset.r, D.at); } }); press('.flt', () => { sfx.play('tap'); filter(); }); c.on(c.ui, '.cn.l', () => step(-1)); c.on(c.ui, '.cn.r', () => step(1));
    const r = $('#deck'); r.addEventListener('pointerdown', down); r.addEventListener('pointermove', move); r.addEventListener('pointerup', up); r.addEventListener('pointercancel', up); $('.car').addEventListener('wheel', e => { e.preventDefault(); D.to = null; D.off = clamp(D.off + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * .006); D.v = 0; clearTimeout(D.wt); D.wt = setTimeout(() => D && (D.to = Math.round(D.off)), 120); }, { passive: false });
    slots(); head(); build(a.id && D.ids.includes(a.id) ? a.id : first());
  }
  const clamp = v => Math.max(0, Math.min(D.ids.length - 1, v));
  function head() { $('#dcur').innerHTML = c.curr(); $('.spc').innerHTML = `必殺技　${SPECIALS[S().sp].n}`;
    c.ui.querySelectorAll('[data-r]').forEach(b => { const L = list(b.dataset.r, D.at); b.classList.toggle('sel', b.dataset.r === D.r); b.disabled = !L.length; b.lastChild.textContent = `${L.filter(i => S().own[i]).length}/${L.length}`; });
    const f = $('.flt'), w = $(".rwm"); f.classList.toggle('on', !!D.at); f.innerHTML = D.at ? (KIND[D.at] || ico(D.at, 12) + AT[D.at].n) + '<u>×</u>' : '絞り込み'; $('.car').className = 'car ' + (D.r || 'ALL'); w.textContent = D.r || ''; }
  const first = () => S().deck.find(i => D.ids.includes(i)) || D.ids[0];
  // 棚を替える。上ほどレア度が高いので、上げるときは上から降りてくる
  function tabTo(r, t, dir) { const keep = D.sel, k = dir || Math.sign(TABS.indexOf(r) - TABS.indexOf(D.r)); if (!list(r, t).length) r = ''; D.r = last = r; D.at = t; D.ids = list(r, t); head(); build(D.ids.includes(keep) ? keep : first(), k); }
  function roll(k) { let i = TABS.indexOf(D.r); do i = (i + k + TABS.length) % TABS.length; while (!list(TABS[i], D.at).length); sfx.play('tap'); tabTo(TABS[i], D.at, k); }
  function filter() {
    const o = $('.fpop'); if (o) return o.remove(); const m = el(`<div class="fpop glass lt">${['', 'tank', 'fast', 'ctl', 'boss', ...ATK].map(k => `<button data-f="${k}" class="${k === D.at ? 'sel' : ''}">${KIND[k] || (k ? ico(k, 13) + AT[k].n : '絞り込まない')}</button>`).join('')}</div>`); $('#deck').appendChild(m);
    m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { sfx.play('tap'); m.remove(); tabTo(D.r, b.dataset.f); });
  }
  function build(id, dir = 0) { // 棚に並べ直す
    const o = $('.ctr:not(.bye)'); let q = o; if (dir) { o.classList.add('bye'); o.style.transform = `translateY(${dir * 74}px)`; setTimeout(() => o.remove(), 260); q = el('<div class="ctr"></div>'); q.style.transform = `translateY(${-dir * 74}px)`; q.style.opacity = 0; o.after(q); } D.ct = q;
    q.innerHTML = D.ids.map(i => c.card(i, { cls: (S().own[i] ? '' : 'off ') + (S().deck.includes(i) ? 'in' : ''), ct: S().own[i] ? 'Lv ' + S().own[i].lv + (S().own[i].plus ? '+' + S().own[i].plus : '') : '未入手' })).join(''); D.el = [...q.children];
    D.el.forEach((e, i) => e.addEventListener('click', v => { if (v.detail === 0) { if (Math.round(D.off) === i) toggle(D.ids[i]); else D.to = i; } })); D.off = Math.max(0, D.ids.indexOf(id)); D.to = null; D.sel = ''; place(true); if (dir) { void q.offsetWidth; q.style.transform = ''; q.style.opacity = ''; }
  }
  function slots(pop = -1) { const d = S().deck; $('.dsl').innerHTML = Array.from({ length: MAX }, (_, i) => `<div class="sl8 ${i === pop ? 'put' : ''} ${d[i] ? '' : 'emp'}" data-s="${i}">${d[i] ? c.card(d[i], { cls: d[i] === D.sel ? 'sel' : '' }) : `<i>${i + 1}</i>`}</div>`).join(''); c.ui.querySelectorAll('.dsl .card').forEach(e => e.addEventListener('click', v => { if (v.detail === 0) goTo(e.dataset.id); })); hint(); }
  function info() {
    const id = D.sel, u = UNITS[id], o = S().own[id], d = DEX[id], inD = S().deck.includes(id), lv = o ? o.lv : 1, m = lvMul(lv, o ? o.plus : 0), cost = lvCost(lv), b = $('.din');
    b.className = 'din glass ' + u.rar; b.innerHTML = `<div class="dtx ${d.name.length > 13 ? 'nl' : ''}"><h3${d.name.length > 11 && d.name.length < 14 ? ' style="font-size:15px"' : ''}>${d.name}<span class="f">${d.f}</span></h3><div><span class="tag">${u.rar}</span>${badges(id, 13)}<small>${u.job}</small></div><p>${u.skill}</p><p class="ef">${effText(id)}</p></div>
      <div class="dbt"><div class="stt"><span><b>体力</b>${Math.round(u.hp * m)}</span><span><b>攻撃</b>${Math.round(u.atk * m)}</span><span><b>射程</b>${u.rng}</span><span><b>間隔</b>${u.beam || u.atk && u.role !== 'bomb' ? u.int + '秒' : '—'}</span><span><b>出撃</b>${u.cost}kJ</span><span><b>再出撃</b>${u.cd}秒</span></div>${o ? `<button class="btn" data-d>${inD ? '編成から外す' : '編成に入れる'}</button><button class="btn p" data-l ${lv >= LVMAX || S().mol < cost ? 'disabled' : ''}>${lv >= LVMAX ? '最大レベル' : `強化 ${mf(cost)} mol`}</button>` : u.bs != null ? `<button class="btn" data-m>Stage ${u.bs + 1} の報酬</button>` : '<button class="btn p" data-g>ガチャで手に入れる</button>'}</div>`;
    { const t = b.querySelector('.dtx'), h = t.querySelector('h3'); if (h.scrollWidth > h.clientWidth + 1) t.classList.add('nl'); if (t.scrollHeight > t.clientHeight + 1) { t.classList.add('lg'); if (t.scrollHeight > t.clientHeight + 1) t.classList.add('xs'); } } // 欄からはみ出す長い説明は、字を少し小さくする
    const q = (k, f) => { const e = b.querySelector(k); if (e) e.onclick = f; }; q('[data-d]', () => toggle(id)); q('[data-g]', () => c.go('gacha')); q('[data-m]', () => { sfx.play('tap'); c.go('map'); }); q('[data-l]', () => { S().mol -= cost; o.lv++; sfx.play('up'); c.save(); c.burst(); head(); info(); const i = D.ids.indexOf(id); if (i >= 0) D.el[i].querySelector('.ct').textContent = 'Lv ' + o.lv + (o.plus ? '+' + o.plus : ''); });
  }
  const mark = () => D.el.forEach((e, i) => e.classList.toggle('in', S().deck.includes(D.ids[i])));
  function place(force) {
    const n = Math.round(clamp(D.off)), cx = c.W / 2 - 14, id = D.ids[n]; D.el.forEach((e, i) => { const d = i - D.off, k = Math.min(1, Math.abs(d)), x = cx + d * PITCH + Math.sign(d) * k * 11, s = 1.2 - .2 * k; const far = Math.abs(x - cx) > c.W / 2 + 60; e.style.visibility = far || D.m && D.m.drag && D.m.from < 0 && D.m.id === D.ids[i] ? 'hidden' : ''; if (!far) { e.style.transform = `translate(${x - CW / 2}px,${(1 - k) * -4}px) scale(${s})`; e.style.zIndex = 20 - Math.abs(Math.round(d)); } });
    if (id !== D.sel) { if (!force) sfx.play('tick'); D.sel = id; D.t0 = c.G.t; c.cur({ id }); D.el.forEach((e, i) => e.classList.toggle('sel', i === n)); c.ui.querySelectorAll('.dsl .card').forEach(e => e.classList.toggle('sel', e.dataset.id === id)); info(); c.layout(); hint(); }
  }
  const step = k => { sfx.play('tap'); D.to = clamp(Math.round(D.to == null ? D.off : D.to) + k); };
  function goTo(id) { sfx.play('tap'); if (D.ids.includes(id)) D.to = D.ids.indexOf(id); else { const k = Math.sign(TABS.indexOf(UNITS[id].rar) - TABS.indexOf(D.r)) || 1; D.r = last = UNITS[id].rar; D.at = ''; D.ids = list(D.r, ''); head(); build(id, k); } }

  // ---- 編成の変更 ----
  function commit(pop) { S().dk = 1; c.save(); slots(pop); mark(); info(); }
  function toggle(id) { const d = S().deck; if (!S().own[id]) return no(); if (d.includes(id)) { if (d.length < 2) return c.toast('1体は残しておこう'); S().deck = d.filter(i => i !== id); sfx.play('no'); commit(-1); } else { if (d.length >= MAX) return no('枠がいっぱい。入れたい枠までドラッグすると入れ替わる'); d.push(id); sfx.play('spawn'); commit(d.length - 1); } }
  const no = t => { sfx.play('no'); if (t) c.toast(t); };
  function drop(id, from, to) { // from: もとの枠（一覧からなら-1）
    const d = S().deck, was = d.indexOf(id); if (to < 0) { if (from < 0) return false; if (d.length < 2) { c.toast('1体は残しておこう'); return false; } d.splice(from, 1); sfx.play('no'); commit(-1); return true; }
    if (was >= 0) { const t = Math.min(to, d.length - 1); [d[was], d[t]] = [d[t], d[was]]; to = t; } else if (to < d.length) d[to] = id; else { d.push(id); to = d.length - 1; } sfx.play('spawn'); commit(to); return true;
  }

  // ---- 指の動き：横ならスライド、上ならつかむ、下なら次の棚 ----
  function down(e) {
    const fp = $('.fpop'); if (fp && !e.target.closest('.fpop,.flt')) fp.remove(); if (D.m || e.target.closest('.modal,.hd,.din,.rtb,.fpop,.cn')) return; const p = c.loc(e), card = e.target.closest('.card'), inCar = e.target.closest('.car'), sl = e.target.closest('.sl8'); if (!card && !inCar) return;
    D.m = { pid: e.pointerId, p, p0: p, off: D.off, id: card && card.dataset.id, from: sl ? +sl.dataset.s : -1, car: !!inCar, t: performance.now(), lx: p[0], vt: performance.now(), v: 0 }; D.to = null; D.v = 0; try { $('#deck').setPointerCapture(e.pointerId); } catch (x) { }
    if (card) D.m.lp = setTimeout(() => { if (D && D.m && !D.m.drag && !D.m.slide) grab(); }, 420);
  }
  function grab() {
    const m = D.m; clearTimeout(m.lp); if (!m.id) return; if (!S().own[m.id]) { no(UNITS[m.id].bs != null ? `まだ持っていない分子。Stage ${UNITS[m.id].bs + 1} のボスを倒すともらえる` : 'まだ持っていない分子。ガチャで手に入る'); m.slide = m.dead = true; return; } m.drag = true; sfx.play('tick'); const u = UNITS[m.id];
    m.g = el(`<div class="ghost">${c.card(m.id, { ct: u.cost })}</div>`); m.r = 0; c.ui.appendChild(m.g); const src = m.from < 0 ? null : c.ui.querySelector(`.sl8[data-s="${m.from}"]`); if (src) src.classList.add('lift'); $('#deck').classList.add('dg'); if (m.from >= 0) $('#deck').classList.add('rm'); if (navigator.vibrate) try { navigator.vibrate(12); } catch (x) { } ghost(); place(true); hint();
  }
  function ghost() { const m = D.m; m.r += ((m.p[0] - m.lx) * 1.4 - m.r) * .25; m.lx = m.p[0]; m.g.style.transform = `translate(${m.p[0] - CW / 2}px,${m.p[1] - CH * .72}px) rotate(${Math.max(-16, Math.min(16, m.r))}deg) scale(1.16)`; const s = slotAt(...m.p), n = S().deck.length, was = S().deck.indexOf(m.id), t = s < 0 ? -1 : was >= 0 ? Math.min(s, n - 1) : Math.min(s, n); c.ui.querySelectorAll('.sl8').forEach((x, i) => x.classList.toggle('over', i === t)); $('#deck').classList.toggle('out', s < 0 && m.from >= 0); m.t2 = t; }
  function move(e) {
    const m = D.m; if (!m || e.pointerId !== m.pid) return; const p = c.loc(e), dx = p[0] - m.p0[0], dy = p[1] - m.p0[1]; m.p = p;
    if (m.dead) return; if (m.drag) return ghost(); if (m.vert) { if (Math.abs(dy) > 40) { m.dead = true; D.ct.classList.remove('hold'); roll(dy > 0 ? 1 : -1); } else D.ct.style.transform = `translateY(${dy * .6}px)`; return; }
    if (!m.slide) { if (Math.hypot(dx, dy) < 8) return; clearTimeout(m.lp); if (m.id && (m.from >= 0 || dy < 0 && Math.abs(dy) > Math.abs(dx) * .9)) { if (m.from < 0 || Math.hypot(dx, dy) > 8) { grab(); if (m.drag) return ghost(); } } if (m.car && !m.dead && Math.abs(dy) > Math.abs(dx) * 1.2) { m.vert = m.slide = true; D.ct.classList.add('hold'); return; } m.slide = true; m.p0 = p; m.off = D.off; return; }
    if (!m.car || m.dead) return; const now = performance.now(), want = m.off - (p[0] - m.p0[0]) / PITCH, hi = D.ids.length - 1, o = want < 0 ? want * .35 : want > hi ? hi + (want - hi) * .35 : want; m.v = .6 * m.v + .4 * (o - D.off) / Math.max(4, now - m.vt) * 16; m.vt = now; D.off = o; place();
  }
  function up(e) {
    const m = D.m; if (!m || e.pointerId !== m.pid) return; clearTimeout(m.lp);
    if (m.drag) {
      const g = m.g, t = e.type === 'pointercancel' ? -2 : m.t2; let ok = false; D.m = null; $('#deck').classList.remove('dg', 'rm', 'out'); c.ui.querySelectorAll('.sl8').forEach(x => x.classList.remove('over', 'lift')); if (t !== -2) ok = drop(m.id, m.from, t);
      if (ok && t >= 0) { const w = slotW(), i = S().deck.indexOf(m.id); g.style.transition = 'transform .13s ease-out,opacity .13s'; g.style.transform = `translate(${PAD + i * (w + GAP) + w / 2 - CW / 2}px,${TOP + SH / 2 - CH / 2}px) scale(1)`; g.style.opacity = 0; } else { g.style.transition = 'transform .2s ease-in,opacity .2s'; g.style.opacity = 0; g.style.transform += ' scale(.6)'; } setTimeout(() => g.remove(), 220); place(true); hint(); return;
    }
    D.m = null; if (m.vert && !m.dead) { D.ct.classList.remove('hold'); D.ct.style.transform = ''; return; } if (!m.slide) { // ふれただけ
      if (m.id) { if (m.from >= 0) goTo(m.id); else { const i = D.ids.indexOf(m.id); if (Math.round(D.off) === i) { if (!S().deck.includes(m.id) && S().own[m.id]) toggle(m.id); } else { D.to = i; sfx.play('tap'); } } } else D.to = Math.round(clamp(D.off)); return;
    }
    if (m.dead || performance.now() - m.vt > 90) m.v = 0; D.to = clamp(Math.round(D.off + Math.max(-7, Math.min(7, m.v * 9))));
  }
  function tick(dt) { if (!D || !$('.car')) return; if (D.to != null && !(D.m && D.m.slide)) { D.off += (D.to - D.off) * (1 - Math.exp(-dt * 11)); if (Math.abs(D.to - D.off) < .004) { D.off = D.to; D.to = null; } place(); } }
  function hint() { // 初めてのときだけ、運び先を矢印で示す
    const h = $('.dh'); if (!h) return; const n = S().deck.length; if (S().dk || n >= MAX || D.m && D.m.drag) { h.innerHTML = ''; return; } const w = slotW(), x = PAD + n * (w + GAP) + w / 2; h.setAttribute('viewBox', `0 0 ${c.W} ${c.H}`);
    h.innerHTML = `<defs><marker id="dah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#dbe8ff"/></marker></defs><path class="dash" d="M${c.W / 2} ${c.H - 112}Q${c.W / 2 + 10} ${TOP + SH + 70} ${x} ${TOP + SH + 8}" fill="none" stroke="#02040c" stroke-width="8"/><path class="dash" d="M${c.W / 2} ${c.H - 112}Q${c.W / 2 + 10} ${TOP + SH + 70} ${x} ${TOP + SH + 8}" fill="none" stroke="#dbe8ff" stroke-width="4" marker-end="url(#dah)"/><rect x="16" y="${c.H - 152}" width="184" height="46" rx="10" fill="#070c1d" fill-opacity=".92" stroke="#dbe8ff" stroke-width="2"/><g fill="#fff" text-anchor="middle" style="font:900 13.5px var(--ui)"><text x="108" y="${c.H - 133}">横にスライドして選ぶ</text><text x="108" y="${c.H - 114}">上の枠へドラッグで編成</text></g>`;
  }
  function specials() {
    const m = el(`<div class="modal" style="z-index:7"><div class="glass" style="width:640px;padding:14px 18px"><div style="display:flex;align-items:center"><h2 style="flex:1">${c.ttl('Special', '必殺技を選ぶ')}</h2><button class="btn" data-x>閉じる</button></div><div class="spl">${Object.keys(SPECIALS).map(k => { const q = SPECIALS[k], op = !q.open || S().clear[q.open - 1]; return `<button style="--c:${q.col}" class="${S().sp === k ? 'sel' : ''}" data-k="${k}" ${op ? '' : 'disabled'}><b>${q.n}</b><small>${op ? q.d : 'ステージ' + q.open + 'をクリアすると使える'}</small><span class="f">${fmt(q.q)}</span></button>`; }).join('')}</div></div></div>`);
    c.ui.appendChild(m); m.querySelector('[data-x]').onclick = () => { sfx.play('tap'); m.remove(); }; m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { S().sp = b.dataset.k; sfx.play('up'); c.save(); m.remove(); head(); });
  }
  function key(e) { if (!D || $('.modal')) return; if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowUp') roll(1); if (e.key === 'ArrowDown') roll(-1); }
  return { open, tick, key, relay() { if (D && $('.car')) { place(true); hint(); } }, asm: () => D ? Math.min(1, .4 + (c.G.t - D.t0) / .32 * .6) : 1, close() { if (D && D.m && D.m.g) D.m.g.remove(); D = null; } };
}
