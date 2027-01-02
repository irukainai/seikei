// 図鑑：左に一覧、中央に立体の分子と強さ、右に反応・戦い方・性質
import { UNITS, FUSED, ENEMIES, PRODUCTS, ORDER, STAGES, PHASE, KNAME, fmt, lvMul } from './data.js';
import { DEX } from './dex.js';
import { AT, ATK, at, aff, effText, ico, badges } from './attr.js';
import { variant } from './battle.js';
import { bookOf, howOf, membersOf } from './rxbook.js';
import { SIG } from './sig.js';
import { TRAIT } from './stages.js';
import { sfx } from './sfx.js';

export const KC = { neutral: '#5ff0d8', redox: '#ffb13d', gas: '#b6a8ff', dissolve: '#7fc4ff', precip: '#e6eefc', thermite: '#ff8a4d', explode: '#ff6f7d', organic: '#4fe481', catal: '#ffe27a', passive: '#9fb0d0', complex: '#d99bff' };
const PRO = ['o2', 's8', 'cu', 'fe', 'ag', 'agcl', 'nh4cl'], FOE = Object.keys(ENEMIES), ALLY = [...ORDER, ...Object.keys(FUSED), ...PRO];
// 敵ごとの、出てくるステージと、そこでの個体（同じ種類の個体はまとめる）
const WHERE = {}; STAGES.forEach((s, no) => { for (const q of s.sp) { const v = q[6], k = v && v.big ? 'big' : v && v.mini ? 'mini' : v && v.k || '', L = ((WHERE[q[0]] = WHERE[q[0]] || {})[no] = WHERE[q[0]][no] || []), o = L.find(x => x.k === k); if (o) o.mul = Math.max(o.mul, q[4]); else L.push({ k, v, mul: q[4] }); } });
const str = (id, w) => { const sp = variant(ENEMIES[id], w.v); return { sp, hp: Math.round(sp.hp * w.mul), atk: Math.round(sp.atk * w.mul), kj: Math.round((sp.kj || 0) * Math.sqrt(w.mul)) }; };
let HM = 1, AM = 1; for (const id in WHERE) for (const no in WHERE[id]) for (const w of WHERE[id][no]) { const q = str(id, w); HM = Math.max(HM, q.hp); AM = Math.max(AM, q.atk); }
const VN = { big: 'ボス', mini: '小さい個体', '': 'ふつう' }, vName = (id, w) => w.k in VN ? w.k === '' && ENEMIES[id].boss ? 'ボス' : VN[w.k] : TRAIT[w.k].s;
const num = v => v >= 1e5 ? (v / 1e4).toFixed(v >= 1e6 ? 0 : 1).replace(/\.0$/, '') + '万' : v.toLocaleString('en-US'), r1 = v => Math.round(v * 10) / 10;

export function makeDex(c) {
  const S = () => c.S, $ = s => c.ui.querySelector(s), foe = i => !!ENEMIES[i], own = i => foe(i) || PRO.includes(i) || S().own[i] || S().seen[i], nm = i => DEX[i].name; let D = null;
  const openTo = () => STAGES.reduce((m, _, i) => i === 0 || S().clear[i - 1] ? i : m, 0);
  const pic = (i, x = '') => `<button class="pc ${foe(i) ? 'e' : ''} ${own(i) ? '' : 'no'}" data-to="${i}" aria-label="${nm(i)}"><img src="${c.thumb(i)}" alt="">${x || `<span>${DEX[i].fs || DEX[i].f}</span>`}</button>`;

  function open(a) {
    const id = a.id || S().deck[0]; D = { id, tab: a.tab === 'r' ? 'r' : foe(id) ? 'e' : 'a', sub: a.sub || 'rx', no: a.no, from: a.from, sel: a.sel, h: [], vi: 0, k: '' }; draw();
  }
  function draw() {
    const W = c.W, lw = Math.round(Math.max(196, Math.min(252, W * .262))), mw = Math.round(Math.max(176, Math.min(228, W * .242))), rx = c.ALL, seen = rx.filter(r => S().rx[r.key]).length, n = ALLY.filter(own).length;
    const r = c.screen('dex', `<div class="hd"><button class="btn back" aria-label="戻る">戻る</button><h2>${c.ttl('Archive', '図鑑')}</h2><div class="tabs">${[['e', `敵 ${FOE.length}`], ['a', `味方 ${n}/${ALLY.length}`], ['r', `反応 ${seen}/${rx.length}`]].map(([k, t]) => `<button data-t="${k}" class="${D.tab === k ? 'sel' : ''}">${t}</button>`).join('')}</div></div>
      ${D.tab === 'r' ? `<div class="ra glass"><div class="kf">${['', ...Object.keys(KC).filter(k => rx.some(x => (x.cat || x.k) === k))].map(k => `<button data-k="${k}" class="${D.k === k ? 'sel' : ''}" style="--a:${KC[k] || '#dfe9ff'}">${KNAME[k] || 'すべて'}</button>`).join('')}</div><div class="rab"><div class="sc"></div></div></div>`
      : `<div class="lp glass"><div class="sc"></div></div><div class="dmd"><div class="mh"></div><div class="v3"></div><div class="mst glass"></div></div><div class="pn glass"><div class="st3"></div><div class="pb2"><div class="sc"></div></div></div>`}`);
    r.style.setProperty('--lw', lw + 'px'); r.style.setProperty('--mw', mw + 'px');
    c.on(r, '.back', () => { sfx.play('tap'); if (D.h.length) { const o = D.h.pop(), same = o.tab === D.tab; Object.assign(D, o); same ? pick(o.id, 1) : draw(); return; } D.from ? c.go(D.from, { sel: D.sel }) : c.go('home'); });
    c.on(r, '.tabs [data-t]', e => { sfx.play('tap'); const t = e.dataset.t; if (t === D.tab) return; D.tab = t; D.h = []; if (t !== 'r' && foe(D.id) !== (t === 'e')) { D.id = t === 'e' ? FOE[0] : S().deck[0]; D.no = null; D.vi = 0; } draw(); });
    if (D.tab === 'r') { c.on(r, '[data-k]', e => { sfx.play('tap'); D.k = e.dataset.k; r.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('sel', b === e)); all(); }); c.scroller(r.querySelector('.sc')); all(); c.cur({ id: '', fx: 0 }); return; }
    list(); r.querySelectorAll('.sc').forEach(c.scroller); pick(D.id, 1);
  }
  // 左の一覧。ステージから来たときは、そこに出る敵を先に並べる
  function list() {
    const e = D.tab === 'e', here = e && D.from && D.sel != null ? [...new Set(STAGES[D.sel].sp.map(q => q[0]))].sort((p, q) => (WHERE[q][D.sel].some(w => vName(q, w) === 'ボス') ? 1 : 0) - (WHERE[p][D.sel].some(w => vName(p, w) === 'ボス') ? 1 : 0)) : [], G = e ? here.length ? [[`Stage ${D.sel + 1} の敵`, here], ['ほかの敵', FOE.filter(i => !here.includes(i))]] : [['', FOE]] : [['', ORDER], ['合体・変化で生まれる', Object.keys(FUSED)], ['反応で生まれる', PRO]];
    const o = S().own, L = $('.lp .sc'); L.innerHTML = G.filter(g => g[1].length).map(([t, I]) => `${t ? `<h4>${t}</h4>` : ''}<div class="dg">${(e ? I : [...I].sort((p, q) => (own(q) ? 1 : 0) - (own(p) ? 1 : 0))).map(i => c.card(i, { cls: own(i) ? '' : 'nh', ct: '', st: 0 }).replace('<span class="ct"></span>', '')).join('')}</div>`).join('');
    c.on(L, '.card[data-id]', b => { sfx.play('tap'); D.h = []; D.no = null; D.vi = 0; pick(b.dataset.id); });
  }
  // ほかの分子へ飛ぶ。戻るで、もとの分子に帰れる
  function jump(id) { if (id === D.id || !DEX[id]) return; sfx.play('tap'); D.h.push({ id: D.id, tab: D.tab, sub: D.sub, no: D.no, vi: D.vi }); D.no = null; D.vi = 0; D.id = id; const t = foe(id) ? 'e' : 'a'; if (t !== D.tab) { D.tab = t; draw(); } else pick(id, 1); }
  function pick(id, see) {
    D.id = id; c.cur({ id, fx: 0 }); c.ui.querySelectorAll('.lp .card').forEach(b => { const on = b.dataset.id === id; b.classList.toggle('sel', on); if (on && see) { const L = $('.lp .sc'), y = b.offsetTop, h = b.offsetHeight; if (y < L.scrollTop + 4 || y + h > L.scrollTop + L.clientHeight - 4) L.scrollTop = y - (L.clientHeight - h) / 2; } });
    const d = DEX[id], n = d.name.length; $('.mh').innerHTML = `<h3 class="${n > 14 ? 'x' : n > 9 ? 'n' : ''}">${d.name}</h3><div><span class="f">${d.f}</span>${badges(id, 13)}</div>`; $('.v3').innerHTML = SIG[id] ? '<button class="snd" data-atk>攻撃を見る</button>' : '';
    c.on($('.v3'), '[data-atk]', () => { if (c.atk()) { sfx.play('tap'); $('#dex').classList.add('atk'); } }); stats(); side(); c.layout();
  }
  const atkEnd = () => { const e = $('#dex'); if (e) e.classList.remove('atk'); };
  // ---------- 強さ ----------
  const bar = (t, v, q) => `<div><b>${t}</b><i><u style="transform:scaleX(${Math.max(.02, Math.min(1, q)).toFixed(3)})"></u></i><span>${v}</span></div>`;
  function stats() {
    const id = D.id, m = $('.mst'), lg = (v, M, lo) => Math.log(Math.max(1, v / lo)) / Math.log(M / lo); m.style.display = '';
    if (foe(id)) {
      const A = Object.keys(WHERE[id] || {}).map(Number), to = openTo(); if (D.no == null || !A.includes(D.no)) { D.no = D.from && A.includes(D.sel) ? D.sel : A.filter(i => i <= to).pop(); if (D.no == null) D.no = A[0]; }
      const L = [...WHERE[id][D.no]].sort((p, q) => str(id, q).hp - str(id, p).hp), w = L[D.vi % L.length], q = str(id, w), k = A.indexOf(D.no);
      m.innerHTML = `<div class="sh"><button data-p ${k ? '' : 'disabled'} aria-label="前のステージ">‹</button><b>Stage ${D.no + 1}</b><button data-n ${k < A.length - 1 ? '' : 'disabled'} aria-label="次のステージ">›</button><button class="vn ${L.length > 1 ? 'm' : ''}" ${L.length > 1 ? 'data-v' : 'disabled'}>${vName(id, w)}${L.length > 1 ? `<s>${D.vi % L.length + 1}/${L.length}</s>` : ''}</button></div>
        ${bar('体力', num(q.hp), lg(q.hp, HM, 60))}${bar('攻撃力', num(q.atk), lg(q.atk, AM, 8))}${bar('射程', r1(q.sp.rng || 1.6), (q.sp.rng || 1.6) / 10)}${bar('攻撃間隔', r1(q.sp.int || 1.4) + '秒', 1 / (q.sp.int || 1.4) / 1.2)}${bar('足の速さ', r1(q.sp.spd || 1.7), (q.sp.spd || 1.7) / 4.5)}${bar('倒すと', num(q.kj) + 'kJ', lg(q.kj, 9000, 8))}`;
      const mv = k => { sfx.play('tap'); D.no = A[k]; D.vi = 0; stats(); }; c.on(m, '[data-p]', () => mv(k - 1)); c.on(m, '[data-n]', () => mv(k + 1)); c.on(m, '[data-v]', () => { sfx.play('tap'); D.vi = (D.vi + 1) % L.length; stats(); }); return;
    }
    const u = UNITS[id] || FUSED[id]; if (!u) { m.innerHTML = `<p>${PRODUCTS[id] ? '敵を反応で倒すと生まれ、15秒のあいだ味方として戦う。体力と攻撃力は、倒した敵が強いほど高い。' : '沈殿の壁。敵の足を止める盾になる。'}</p>`; return; }
    const o = S().own[id], ml = o ? lvMul(o.lv, o.plus) : 1, ST = c.STM; m.innerHTML = `<div class="sh"><span class="tag ${u.rar}">${u.rar}</span><b>${UNITS[id] ? o ? `Lv ${o.lv}${o.plus ? '+' + o.plus : ''}` : '未入手 Lv 1' : 'Lv は元の分子と同じ'}</b></div>
      ${bar('体力', num(Math.round(u.hp * ml)), u.hp / ST.hp)}${bar('攻撃力', u.atk ? num(Math.round(u.atk * ml)) : '—', (u.atk || 0) / ST.atk)}${bar('射程', r1(u.rng || 1.6), (u.rng || 1.6) / ST.rng)}${bar('攻撃間隔', u.role === 'bomb' || !u.atk && !u.beam ? '—' : r1(u.int || 1.4) + '秒', u.role === 'bomb' || !u.atk && !u.beam ? 0 : 1 / (u.int || 1.4) / ST.as)}${bar('足の速さ', r1(u.spd || 1.7), (u.spd || 1.7) / ST.spd)}${UNITS[id] ? bar('出撃', u.cost + 'kJ', u.cost / 1500) + bar('再出撃', u.cd + '秒', u.cd / 64) : ''}`;
  }
  // ---------- 右の欄 ----------
  function side() {
    const id = D.id, B = bookOf(id, foe(id) ? 'e' : 'a', nm), T = [['rx', `反応 ${B.length}`], ['fi', '戦い方'], ['ch', '性質']], t = $('.st3'), s = $('.pb2 .sc'); if (!B.length && D.sub === 'rx') D.sub = 'fi';
    t.innerHTML = T.map(([k, n]) => `<button data-s="${k}" class="${D.sub === k ? 'sel' : ''}" ${k === 'rx' && !B.length ? 'disabled' : ''}>${n}</button>`).join(''); c.on(t, '[data-s]', e => { if (D.sub === e.dataset.s) return; sfx.play('tap'); D.sub = e.dataset.s; side(); });
    s.innerHTML = D.sub === 'rx' ? book(id, B) : D.sub === 'fi' ? fight(id) : chem(id); s.scrollTop = 0; c.on(s, '[data-to]', e => jump(e.dataset.to)); c.on(s, '[data-go]', e => { sfx.play('tap'); c.go('map', { sel: +e.dataset.go }); }); c.on(s, '[data-dk]', () => { sfx.play('tap'); c.go('deck', { id }); });
  }
  const one = x => { const k = x.rx.cat || x.rx.k, ok = S().rx[x.key]; return `<div class="rxi ${ok ? 'ok' : ''}" style="--a:${KC[k] || '#dfe9ff'}"><div class="rh"><b>${x.rx.n}</b>${x.rx.n.includes(KNAME[k]) ? '' : `<small>${KNAME[k]}</small>`}${x.mul ? `<em>×${r1(x.mul)}</em>` : ''}<s>${ok ? '発見' : '未発見'}</s></div><div class="f">${fmt(x.rx.q)}</div>${x.who.length || x.to ? `<div class="rp2">${x.who.map(i => pic(i)).join('')}${x.to ? '<i>→</i>' + x.to.map(i => pic(i)).join('') : ''}</div>` : ''}${x.how || x.fx ? `<p>${x.how || x.fx}</p>` : ''}</div>`; };
  function book(id, B) {
    const H = foe(id) ? ['この敵に当てると起きる', '組み合わせや条件で起きる', 'この物質が生まれる反応'] : ['敵に当てると起きる', '組み合わせや条件で起きる', 'この物質が生まれる反応'];
    return [0, 1, 2].map(g => { const L = B.filter(x => (x.g || 0) === g); return L.length ? `<h4>${H[g]}<s>${L.length}</s>${g < 2 && L.some(x => x.mul) && !(g && B.some(x => !x.g)) ? '<small>×は攻撃力の何倍か</small>' : ''}</h4>${L.map(one).join('')}` : ''; }).join('');
  }
  const x10 = v => '×' + r1(v), fl = L => `<div class="fl2">${L.map(x => pic(x.i, `<em class="${x.m < 1 ? 'b' : ''}">${x10(x.m)}</em>`)).join('')}</div>`;
  function fight(id) {
    if (foe(id)) {
      const e = ENEMIES[id], F = [e.type + 'の敵。'], A = Object.keys(WHERE[id] || {}).map(Number), to = openTo(), R = ORDER.map(i => ({ i, m: c.rate(i, id).m })).filter(x => x.m > 1.3).sort((p, q) => (own(q.i) ? 1 : 0) - (own(p.i) ? 1 : 0) || q.m - p.m).slice(0, 18);
      if (e.shot) F.push('離れた所から撃ってくる。'); if (e.area && !e.boss) F.push('まわりの味方もまとめて攻撃する。'); if (e.boss) F.push('体がとなりの段までまたがり、広い範囲を攻撃する。妨害の効き目は3割ほどになる。'); if (e.hard === 1) F.push('かたい結晶で、反応しない攻撃のダメージは6割になる。'); if (e.hard === 2) F.push('白熱していないと、反応しない攻撃は3割、反応でも4割しか効かない。'); if (e.dehyd) F.push('有機の味方に1.3倍のダメージ。エタノールとグルコースは脱水される。'); if (e.drops) F.push(`ふきとぶたびに、小さな粒が${e.drops}つ飛び出す。`); if (e.kb) F.push(`倒れるまでに${e.kb}回ふきとぶ。`);
      return `<h4>属性の効き目</h4><div class="am">${ATK.map(k => { const m = aff([k], at(id)); return `<span class="${m > 1 ? 'g' : m < 1 ? 'b' : ''}" style="--a:${AT[k].c}">${ico(k, 13)}${AT[k].n}<em>${x10(m)}</em></span>`; }).join('')}</div><h4>特徴</h4><p>${F.join('')}</p>${c.HINT[id] ? `<p>${c.HINT[id]}。</p>` : ''}<h4>よく効く分子</h4>${R.length ? fl(R) : '<p>特別に効く分子はいない。数で押そう。</p>'}<h4>出てくるステージ</h4><div class="sg">${A.map(i => `<button class="snd" ${i <= to ? `data-go="${i}"` : 'disabled'}>${i + 1}</button>`).join('')}</div>`;
    }
    const u = UNITS[id] || FUSED[id]; if (!u) return `<p>${DEX[id].fact}</p>`; const R = FOE.map(i => ({ i, m: UNITS[id] ? c.rate(id, i).m : c.power(id, i) })).sort((p, q) => q.m - p.m), g = R.filter(x => x.m > 1.05), b = R.filter(x => x.m < .95 && x.m > 0), ef = effText(id), how = !UNITS[id] ? '' : u.bs != null ? `<p>Stage ${u.bs + 1} のボスを倒すと仲間になる。</p>${u.bs <= openTo() ? `<div class="sg"><button class="snd" data-go="${u.bs}">Stage ${u.bs + 1} へ</button></div>` : ''}` : `<p>${u.rar === 'N' ? '最初から仲間にいる。' : '合成ガチャで手に入る。'}</p>`;
    return `<h4>${u.job || '役割'}</h4><p>${u.skill || ''}</p>${ef ? `<p class="ef">${ef}</p>` : ''}${u.atk ? `${g.length ? `<h4>よく効く敵</h4>${fl(g)}` : ''}${b.length ? `<h4>効きにくい敵</h4>${fl(b)}` : ''}` : ''}${how ? `<h4>手に入れ方</h4>${how}` : ''}${UNITS[id] ? '<div class="sg"><button class="snd" data-dk>編成画面で見る</button></div>' : ''}`;
  }
  function chem(id) {
    const d = DEX[id], p = PHASE[id], lo = -200, hi = 300, q = v => Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)); let seg = '';
    if (p) { const cut = p.sub != null ? [[2, q(p.sub)], [0, 100]] : [[2, q(p.mp)], [1, q(p.bp)], [0, 100]]; let x = 0; const bars = cut.map(([s, e]) => { const w = e - x; x = Math.max(x, e); return w > 0 ? `<span class="st${s}" style="width:${w}%">${w > 9 ? ['気体', '液体', '固体'][s] : ''}</span>` : ''; }).join(''), m = p.sub != null ? [p.sub] : [p.mp, p.bp];
      seg = `<div class="pb">${bars}</div><div class="pbt">${m.filter(v => v > lo && v < hi).map((v, i, a) => `<span style="left:${Math.max(6, Math.min(94, q(v) + (a.length > 1 && q(a[1]) - q(a[0]) < 11 ? (i ? 5 : -5) : 0)))}%">${v}℃</span>`).join('')}</div>${p.note ? `<div class="pnt">${p.note}</div>` : ''}`; }
    return `<h4>三態と温度</h4>${seg || '<p>温度で状態が変わらない物質。</p>'}<dl>${[['分類', d.cls], ['形', d.shape], ['見た目', d.look], ['特徴', d.fact], ['製法', d.make]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><div class="ex"><b>入試のポイント</b><br>${d.exam}</div>`;
  }
  // ---------- 反応の一覧 ----------
  function all() {
    const L = c.ALL.filter(x => !D.k || (x.cat || x.k) === D.k), s = $('.rab .sc'); s.innerHTML = `<div class="rag">${L.map(x => one({ key: x.key, rx: x, who: membersOf(x), how: x.key[0] === '*' ? howOf(x.key.slice(1)) : '' })).join('')}</div>`; s.scrollTop = 0;
    c.on(s, '[data-to]', e => { sfx.play('tap'); const id = e.dataset.to; D.h.push({ id: D.id, tab: 'r', sub: D.sub, k: D.k }); D.id = id; D.no = null; D.vi = 0; D.sub = 'rx'; D.tab = foe(id) ? 'e' : 'a'; draw(); });
  }
  return { open, atkEnd };
}
