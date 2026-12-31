// 大法廷:進行、図鑑、正誤問題、記録の保存
{
const C = window.CASES, ART = window.ART, AX = window.AXTRA, EX = window.EXAM, F = window.FIELDS;
const by = Object.fromEntries(C.map(c => [c.id, c]));
const $ = i => document.getElementById(i);
const NUM = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];
const kind = v => v === '違憲' ? 'iken' : v === '合憲' || v === '適法' ? 'gouken' : v === '回避' ? 'kaihi' : 'other';
const vname = v => v === '回避' ? '憲法判断せず' : v === '終了' ? '訴訟終了' : v;
const chip = c => `<span class="chip ${kind(c.v)}">${vname(c.v)}</span>`;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];

// ---- 記録 ----
// S.c[事件id] = {n:審理した回数, b:最高正解率, l:前回の正解率, t:時刻, k:正解した判断の累計, m:答えた判断の累計}  S.q[問題] = {r:正解数, w:誤答数, l:前回正解なら1, t:時刻}
const KEY = 'daihotei.v1';
let S = { c: {}, q: {}, mute: 0 };
const num = (x, d) => Number.isFinite(+x) ? +x : d;
function merge(o) {
  if (!o || typeof o !== 'object') return;
  for (const id in o.c || {}) if (by[id]) { const a = o.c[id], b = S.c[id]; if (!b || num(a.t, 0) > b.t) S.c[id] = { n: Math.max(num(a.n, 1), b ? b.n : 0), b: Math.max(num(a.b, 0), b ? b.b : 0), l: num(a.l, 0), t: num(a.t, 0), k: Math.max(num(a.k, 0), b ? b.k || 0 : 0), m: Math.max(num(a.m, 0), b ? b.m || 0 : 0) }; }
  for (const k in o.q || {}) if (/^\w+-\d$/.test(k)) { const a = o.q[k], b = S.q[k]; if (!b || num(a.t, 0) > b.t) S.q[k] = { r: num(a.r, 0), w: num(a.w, 0), l: num(a.l, 0), t: num(a.t, 0) }; }
}
try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); merge(o); if (o && o.mute) S.mute = 1; } catch (e) {}
let ref = null, saving = false, again = false, tm = 0;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  clearTimeout(tm); tm = setTimeout(push, 1200);
}
async function push() {
  if (!ref) return; if (saving) { again = true; return; }
  saving = true; try { await ref.set({ c: S.c, q: S.q }); } catch (e) {}
  saving = false; if (again) { again = false; push(); }
}
// アカウントに保存できる環境なら、端末をまたいで記録を引き継ぐ
(async () => {
  try {
    if (!window.claude || !claude.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const d = db.doc('data/users/' + id + '/progress'), s = await d.get();
    if (s.exists) merge(s.data()); else if (s.metadata && s.metadata.fromCache) return;
    ref = d; save(); if (view === 'title') home(); if (view === 'shelf') shelf();
  } catch (e) {}
})();

// ---- 音 ----
let AC = null;
function ac() { if (S.mute) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { return null; } return AC; }
function tone(f, d, g, type, at, f2) { const a = ac(); if (!a) return; const t = a.currentTime + (at || 0), o = a.createOscillator(), v = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(v).connect(a.destination); o.start(t); o.stop(t + d + .02); }
function noise(d, g, fr, at) { const a = ac(); if (!a) return; const t = a.currentTime + (at || 0), n = a.sampleRate * d | 0, b = a.createBuffer(1, n, a.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); const s = a.createBufferSource(), q = a.createBiquadFilter(), v = a.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = fr; q.Q.value = .8; v.gain.value = g; s.connect(q).connect(v).connect(a.destination); s.start(t); }
const SND = {
  gavel() { noise(.09, .9, 1500); tone(190, .22, .8, 'triangle', 0, 62); tone(74, .5, .6, 'sine', .01, 44); for (let i = 1; i < 5; i++) noise(.16, .16 / i, 700, i * .085); },
  ok() { tone(523, .5, .1, 'sine'); tone(784, .8, .09, 'sine', .09); tone(1568, .7, .02, 'sine', .09); },
  ng() { tone(150, .3, .22, 'triangle', 0, 92); },
  page() { noise(.13, .12, 2600); }
};

// ---- 画面の切り替え ----
let view = 'title', T = null, Q = null, fil = 'all';
function show(v) {
  view = v; for (const s of document.querySelectorAll('.view')) s.classList.toggle('on', s.id === v);
  Court.sleep(v === 'shelf' || v === 'quiz');
  if (v === 'title' || v === 'trial') Court.layout(v === 'title' ? 'title' : 'panel');
  const p = $(v); if (p.classList.contains('page')) p.scrollTop = 0;
}
const played = () => C.filter(c => S.c[c.id]);
const best = () => C.filter(c => S.c[c.id] && S.c[c.id].b >= 1);
// 次の事件:出題を確認できた未審理 → そのほかの未審理 → 間違いの残る事件 → 久しぶりの事件
function nextCase(not) {
  const a = C.filter(c => c.id !== not), un = a.filter(c => !S.c[c.id]);
  const ex = c => (EX[c.id] || '').split('・').filter(Boolean).length;
  if (un.length) { const m = Math.max(...un.map(ex)); return un.find(c => ex(c) === m); }
  const old = x => x.sort((p, q) => S.c[p.id].t - S.c[q.id].t)[0];
  return old(a.filter(c => S.c[c.id].l < 1)) || old(a);
}
function home() {
  T = null; Q = null; show('title'); Court.mood('none'); Court.shot('title', 1700);
  const n = played().length, r = C.length - n, now = new Date(), d = Math.round((new Date(2027, 0, 16) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  $('tdone').innerHTML = `審理した事件 <b>${n}</b>/${C.length}`;
  $('tday').innerHTML = d > 0 ? `共通テストまで <b>${d}</b>日` : `名判決 <b>${best().length}</b>件`;
  const c = nextCase(); $('tnext').textContent = (n ? '次の事件 ' : '最初の事件 ') + c.n;
  $('tpace').textContent = r && d > 0 && n ? `残り${r}件。1日${Math.ceil(r / d)}件で本番に間に合います。` : !r ? `全${C.length}件を審理済み。間違いの残る事件から再審します。` : '木槌は演出です。実際の日本の法廷では使われません。';
  $('bsnd').textContent = S.mute ? '音を出す' : '音を消す';
}

// ---- 審理 ----
const lowLabel = s => /先例/.test(s) ? '先例' : /第二次訴訟/.test(s) ? '別の訴訟' : /と第二審/.test(s) ? '下級審' : /第二審/.test(s) ? '二審' : '一審';
function plan(c) {
  const st = [];
  st.push({ k: '争点', q: 'この裁判の争点は?', o: c.iq.map(x => ({ h: x })), x: c.ix, shot: 'stand' });
  st.push({ k: '条文', q: c.aq || '問題になった憲法の条文は?', o: c.a.map(k => ({ h: `<b>${ART[k][0]}</b><small>${ART[k][1]}</small>`, n: `${ART[k][0]}は「${ART[k][1]}」の条文です。` })), x: c.ax || AX[c.id] || `${ART[c.a[0]][0]}は「${ART[c.a[0]][1]}」を定めています。`, shot: 'bench' });
  (c.low || []).forEach((l, i) => st.push({ k: lowLabel(l.c), q: `${l.c}は、どう判断した?`, o: l.o.map(x => ({ h: x })), x: l.x, shot: i % 2 ? 'low' : 'bench' }));
  st.push({ k: '主文', main: 1, q: `${c.c}の裁判長として、主文を言い渡してください。`, o: c.m.map(x => ({ h: `<b>${x[0]}</b><small>${x[1]}</small>`, s: x[0] })), x: c.mx, shot: 'desk' });
  st.push({ k: '理由', q: 'そう判断した決め手は?', o: c.w.map(x => ({ h: x[0], n: x[1] })), x: c.wx, shot: 'low' });
  st.forEach(s => s.ord = shuffle(s.o.map((_, i) => i)));
  return st;
}
// T = {id, i:いまの段階(-3〜-1は記録と弁論、最後は判決書), st:段階, res:[正誤], sel:選んだ番号}
function start(id, keep) {
  const c = by[id]; if (!c) return home();
  closeDlg(); T = { id, i: -3, st: plan(c), res: [], sel: null };
  if (keep && Array.isArray(keep.ord) && keep.ord.length === T.st.length) { T.i = keep.i; T.res = keep.res; T.sel = keep.sel; T.saved = keep.saved; T.st.forEach((s, i) => s.ord = keep.ord[i]); }
  $('cname').textContent = c.n; show('trial'); Court.mood('none'); $('rule').className = ''; $('sheet').classList.remove('down'); draw();
}
function steps() { $('steps').innerHTML = T.st.map((s, i) => `<li class="${T.res[i] === 1 ? 'ok' : T.res[i] === 0 ? 'ng' : i === T.i ? 'now' : ''}">${s.k}${T.res[i] === 1 ? ' ○' : T.res[i] === 0 ? ' ×' : ''}</li>`).join(''); }
function put(html, focus) { $('body').innerHTML = html; $('sheet').scrollTop = 0; const h = $('body').querySelector('[tabindex="-1"]'); if (h && focus !== false) h.focus({ preventScroll: true }); }
const facts = c => `<h3 tabindex="-1">事件の記録</h3><p>${c.t}</p>`;
function draw() {
  const c = by[T.id], i = T.i; steps();
  $('brec').style.visibility = i >= 0 && i < T.st.length ? 'visible' : 'hidden';
  if (i === -3) { Court.shot('record', 1500); put(`<div class="paper">${facts(c)}</div><div class="acts"><button class="sub" data-a="skip">弁論を省く</button><button class="go" data-a="next">弁論を聞く</button></div>`); return; }
  if (i < 0) {
    const s = i === -2 ? c.P : c.D; Court.shot(i === -2 ? 'plaintiff' : 'defendant', 1200);
    put(`<div class="paper"><p class="who" tabindex="-1">${s[0]}</p><p class="say">「${s[1].replace(/。$/, '')}」</p></div><div class="acts"><button class="go" data-a="next">${i === -2 ? '相手の言い分を聞く' : '審理に入る'}</button></div>`); return;
  }
  if (i >= T.st.length) return verdict();
  const s = T.st[i]; if (T.sel == null) Court.shot(s.shot, 1300);
  quest(s);
}
function quest(s) {
  const c = by[T.id], done = T.sel != null, hit = T.sel === 0, last = T.i === T.st.length - 1;
  const row = (k, n) => `<button class="opt${s.main ? ' big' : ''}${done ? k === 0 ? ' hit' : ' miss' : ''}" ${done ? 'disabled' : `data-o="${k}"`}><i>${done ? k === 0 ? '○' : '×' : NUM[n]}</i><span>${s.o[k].h}</span></button>`;
  const list = s.ord.map((k, n) => done && k !== 0 && k !== T.sel ? '' : row(k, n)).join('');
  let r = '';
  if (done) {
    const wrong = hit ? '' : s.o[T.sel].n ? `<p>${s.o[T.sel].n}</p>` : '';
    r = `<div class="res"><div class="paper"><h3 tabindex="-1"><span>${hit ? '判例と一致' : '判例と不一致'}</span></h3>${wrong}<p${wrong ? ' class="why"' : ''}>${s.x}</p></div><div class="acts"><button class="go" data-a="next">${last ? '判決書を読む' : '次へ進む'}</button></div></div>`;
  }
  put(`<h2 class="q" ${done ? '' : 'tabindex="-1"'}>${s.q}</h2><div class="opts">${list}</div>${r}`);
}
function answer(k) {
  const s = T.st[T.i]; if (T.sel != null) return; T.sel = k; T.res[T.i] = k === 0 ? 1 : 0;
  if (!s.main) { SND[k === 0 ? 'ok' : 'ng'](); steps(); return quest(s); }
  // 主文:木槌を打ち、実際の判決を示す
  const c = by[T.id], V = $('rule'), me = T; $('sheet').classList.add('down'); Court.layout('full'); ac();
  let over = false; const fin = () => { if (over) return; over = true; V.className = ''; V.onclick = null; if (T !== me) return; Court.layout('panel'); Court.shot(kind(c.v) === 'iken' ? 'low' : 'bench', 900); $('sheet').classList.remove('down'); steps(); quest(s); };
  Court.strike(() => {
    if (T !== me) return; SND.gavel(); Court.mood(kind(c.v));
    const v = s.o[0].s; V.innerHTML = `<div class="v" style="--n:${v.length + 1}">${v}</div><p class="s">${k === 0 ? `あなたの主文は、${c.c}の判断と一致した。` : `あなたの主文は「${s.o[k].s}」。${c.c}の判断は違った。`}</p>`;
    V.className = 'on'; V.onclick = fin; setTimeout(fin, k === 0 ? 2100 : 2700);
  });
}
function step() { if (T.i >= 0) T.sel = null; T.i++; SND.page(); draw(); }
const tcy = s => s.replace(/\d+/g, d => d.length < 4 ? `<span class="tcy">${d}</span>` : d.split('').map(x => '〇一二三四五六七八九'[x]).join(''));
function verdict() {
  const c = by[T.id], n = T.st.length, ok = T.res.reduce((a, b) => a + b, 0);
  if (!T.saved) { const o = S.c[c.id]; S.c[c.id] = { n: (o ? o.n : 0) + 1, b: Math.max(o ? o.b : 0, ok / n), l: ok / n, t: Date.now(), k: (o && o.k || 0) + ok, m: (o && o.m || 0) + n }; T.saved = 1; save(); if (ok === n) { SND.ok(); } }
  Court.shot('after', 1900); const nx = nextCase(c.id);
  put(`<div class="score"><b tabindex="-1">${ok === n ? '名判決' : `${n}問中${ok}問`}</b><span>${ok === n ? 'すべての判断が判例と一致した。図鑑に金の印がつく。' : '間違えたのは' + T.st.filter((_, i) => !T.res[i]).map(s => s.k).join('、') + '。この事件はあとで再審に回る。'}</span></div>
  <div class="doc"><h3>判決</h3><p>${tcy(c.key)}</p><p class="c">${tcy(String(c.y))}年 ${c.c}</p><p class="c">${c.n}</p><div class="seal">${vname(c.v)}</div></div>
  <div class="memo"><h3>ひっかけに注意</h3><p>${c.trap}</p></div>
  <div class="memo"><h3>見分けたい事件</h3><div class="rel">${c.rel.map(r => `<button data-d="${r}"><span>${by[r].n}</span>${chip(by[r])}</button>`).join('')}</div></div>
  <div class="acts"><button class="sub" data-a="home">法廷を出る</button><button class="go" data-a="case" data-id="${nx.id}">次の事件へ</button></div>`);
}

// ---- 図鑑 ----
function shelf() {
  show('shelf'); const n = played().length;
  $('sstat').textContent = `${C.length}件のうち${n}件を審理、名判決は${best().length}件。裁いた事件の背表紙に、結論の色がつきます。金の印は名判決です。`;
  $('sfil').innerHTML = [['all', 'すべて'], ['ex', '共通テストで確認済み'], ['un', '未審理'], ['re', '間違いあり']].map(([k, l]) => `<button data-f="${k}" aria-pressed="${fil === k}">${l}</button>`).join('');
  const f = { all: () => 1, ex: c => EX[c.id], un: c => !S.c[c.id], re: c => S.c[c.id] && S.c[c.id].l < 1 }[fil];
  $('rows').innerHTML = F.map(([k, l]) => { const a = C.filter(c => c.f === k), b = a.filter(f); return b.length ? `<div class="row"><h3>${l}<span>${a.filter(c => S.c[c.id]).length}/${a.length}</span></h3><div class="sp">${b.map(c => { const s = S.c[c.id]; return `<button class="bk ${s ? kind(c.v) : 'no'}" data-d="${c.id}" aria-label="${c.n}${s ? ' ' + vname(c.v) : ' 未審理'}"><span>${c.n.replace(/訴訟$|事件$/, m => c.n.length > 9 ? '' : m)}</span>${s && s.b >= 1 ? '<em>金印</em>' : ''}</button>`; }).join('')}</div></div>` : ''; }).join('') || '<p class="lead" style="margin-top:24px">あてはまる事件はありません。</p>';
}
let dlgBack = null;
function dlg(id) {
  const c = by[id], s = S.c[id], D = $('dlg'); if (!D.classList.contains('on')) dlgBack = document.activeElement;
  const ex = EX[id] ? `共通テスト ${EX[id]}で扱われた` : id === 'keibi' ? '新しい違憲判決' : '教科書の定番';
  D.innerHTML = `<div class="paper"><div class="hd"><h2 id="dn" tabindex="-1">${c.n}</h2><button class="back" data-a="close">閉じる</button></div>
  <p class="meta">${c.y}年 ${c.c}<br>${ex}</p><h3>事件の記録</h3><p>${c.t}</p>
  ${s || T ? `<h3>結論 ${chip(c)}</h3><p>${c.key}</p><h3>条文</h3><p>${ART[c.a[0]][0]} ${ART[c.a[0]][1]}</p>${c.low ? `<h3>審級ごとの判断</h3><ul class="chain">${c.low.map(l => `<li><b>${l.c}</b><span>${l.o[0]}</span></li>`).join('')}<li><b>${c.c}</b><span>${c.m[0][0]}。${c.m[0][1]}</span></li></ul>` : ''}<h3>ひっかけに注意</h3><p>${c.trap}</p>` : '<h3>結論</h3><p>まだ審理していません。裁くと、結論と要点がここに綴じられます。</p>'}
  ${s ? `<p class="meta" style="margin-top:12px">審理 ${s.n}回、最高正解率 ${Math.round(s.b * 100)}%</p>` : ''}
  ${T && T.i < T.st.length ? '' : `<div class="acts"><button class="go" data-a="case" data-id="${id}">${s ? 'もう一度裁く' : 'この事件を裁く'}</button></div>`}</div>`;
  D.classList.add('on'); D.scrollTop = 0; $('dn').focus({ preventScroll: true });
}
function closeDlg() { if (!$('dlg').classList.contains('on')) return; $('dlg').classList.remove('on'); if (dlgBack && dlgBack.isConnected) dlgBack.focus({ preventScroll: true }); dlgBack = null; }

// ---- 正誤問題 ----
// Q = {m:'c'組合せ|'s'1文ずつ, r:'all'|'done', set:[[{id,k}...]], i, sel, res}
let qm = 'c', qr = 'all';
const COMBO = [0, 1, 2, 3, 4, 5, 6, 7].map(n => [n < 4 ? 1 : 0, n % 4 < 2 ? 1 : 0, n % 2 ? 0 : 1]);
function quizHome() {
  Q = null; show('quiz'); const w = Object.values(S.q).filter(x => !x.l).length, n = Object.keys(S.q).length, all = C.reduce((a, c) => a + c.tf.length, 0);
  $('qb').innerHTML = `<h2 class="h">正誤問題</h2><p class="lead">共通テストの公民でおなじみの形式です。全${all}文のうち${n}文を解き、まだ間違えたままなのは${w}文。間違えた文から優先して出ます。</p>
  <h3 class="q" style="margin:18px 0 0">形式</h3><div class="seg" id="qm">${[['c', 'ア・イ・ウの組合せ'], ['s', '1文ずつ正誤']].map(([k, l]) => `<button data-qm="${k}" aria-pressed="${qm === k}">${l}</button>`).join('')}</div>
  <h3 class="q" style="margin:14px 0 0">範囲</h3><div class="seg" id="qr">${[['all', '全事件'], ['done', '審理した事件だけ']].map(([k, l]) => `<button data-qr="${k}" aria-pressed="${qr === k}">${l}</button>`).join('')}</div>
  <p class="lead" id="qe" role="status"></p><div class="acts"><button class="go" data-a="qstart">10問はじめる</button></div>`;
}
function quizStart() {
  const src = qr === 'done' ? played() : C, pool = shuffle(src.flatMap(c => c.tf.map((_, k) => ({ id: c.id, k }))));
  const st = p => S.q[p.id + '-' + p.k], rank = p => { const s = st(p); return !s ? 1 : s.l ? 2 : 0; }; pool.sort((a, b) => rank(a) - rank(b));
  const set = [], used = new Set(), key = p => p.id + p.k;
  if (qm === 's') set.push(...pool.slice(0, 10).map(p => [p]));
  else for (let n = 0; n < 10; n++) {
    // 同じ分野から、別々の事件の3文を組む
    const free = pool.filter(p => !used.has(key(p))); let got = null;
    for (const h of free) { const seen = new Set([h.id]), a = [h]; for (const p of free) if (a.length < 3 && !seen.has(p.id) && (by[p.id].f === by[h.id].f || by[h.id].rel.includes(p.id))) { a.push(p); seen.add(p.id); } if (a.length === 3) { got = shuffle(a); break; } }
    if (!got) { const seen = new Set(), a = []; for (const p of free) if (a.length < 3 && !seen.has(p.id)) { a.push(p); seen.add(p.id); } if (a.length === 3) got = a; }
    if (!got) break; got.forEach(p => used.add(key(p))); set.push(got);
  }
  if (!set.length) { $('qe').textContent = '審理した事件がまだ足りません。3件以上裁くか、「全事件」を選んでください。'; return; }
  Q = { m: qm, set, i: 0, sel: null, res: [] }; quizDraw();
}
function quizDraw() {
  const n = Q.set.length; if (Q.i >= n) return quizEnd();
  const g = Q.set[Q.i], tf = g.map(p => by[p.id].tf[p.k]), done = Q.sel != null, one = Q.m === 's', ans = one ? (tf[0][0] ? 0 : 1) : COMBO.findIndex(c => c.every((v, i) => v === tf[i][0]));
  const L = ['ア', 'イ', 'ウ'], w = v => v ? '正' : '誤';
  const op = (k, h) => `<button class="opt${done ? k === ans ? ' hit' : k === Q.sel ? ' miss' : '' : ''}" ${done ? 'disabled' : `data-c="${k}"`}><i>${one ? '' : NUM[k]}</i>${h}</button>`;
  $('qb').innerHTML = `<div class="pips">${Q.set.map((_, i) => `<i class="${Q.res[i] === 1 ? 'ok' : Q.res[i] === 0 ? 'ng' : i === Q.i ? 'now' : ''}"></i>`).join('')}</div>
  <h2 class="q" tabindex="-1" style="margin:0">${done ? (Q.sel === ans ? '正解' : '不正解。正しくは' + (one ? '「' + (tf[0][0] ? '正しい' : '誤り') + '」' : NUM[ans])) : one ? '次の記述は正しいか、誤りか。' : '記述ア〜ウの正誤の組合せとして正しいものを、①〜⑧から選べ。'}</h2>
  <ol class="st">${g.map((p, i) => `<li><b>${one ? '問' : L[i]}</b><span>${tf[i][1]}</span>${done ? `<div class="ex"><b>${tf[i][0] ? '正しい' : '誤り'}</b> ${tf[i][2]}(${by[p.id].n})</div>` : ''}</li>`).join('')}</ol>
  ${done ? `<div class="acts" style="margin:0 0 14px"><button class="go" data-a="qnext">${Q.i === n - 1 ? '結果を見る' : '次の問題へ'}</button></div>` : ''}
  ${one ? `<div class="cb t2">${op(0, '<b>正しい</b>')}${op(1, '<b>誤り</b>')}</div>` : `<div class="cbh"><span>${L.map(x => `<b>${x}</b>`).join('')}</span><span>${L.map(x => `<b>${x}</b>`).join('')}</span></div><div class="cb">${[0, 4, 1, 5, 2, 6, 3, 7].map(k => op(k, `<span>${COMBO[k].map(v => `<b style="font:inherit">${w(v)}</b>`).join('')}</span>`)).join('')}</div>`}`;
  $('qb').querySelector('.q').focus({ preventScroll: true });
  Q.ans = ans;
}
function quizAnswer(k) {
  if (Q.sel != null) return; Q.sel = k; const ok = k === Q.ans; Q.res[Q.i] = ok ? 1 : 0; SND[ok ? 'ok' : 'ng']();
  Q.set[Q.i].forEach((p, i) => { const id = p.id + '-' + p.k, s = S.q[id] || { r: 0, w: 0 }, t = by[p.id].tf[p.k][0], me = Q.m === 's' ? (k === 0 ? 1 : 0) : COMBO[k][i], g = me === t; S.q[id] = { r: s.r + (g ? 1 : 0), w: s.w + (g ? 0 : 1), l: g ? 1 : 0, t: Date.now() }; });
  save(); quizDraw(); $('quiz').scrollTop = 0;
}
function quizEnd() {
  const ok = Q.res.filter(Boolean).length, bad = [...new Set(Q.set.flatMap((g, i) => Q.res[i] ? [] : g).filter(p => !S.q[p.id + '-' + p.k].l).map(p => p.id))];
  $('qb').innerHTML = `<h2 class="h" tabindex="-1">結果</h2><p class="total">${ok}<span style="font-size:26px"> / ${Q.set.length}問</span></p>
  ${bad.length ? `<div class="memo"><h3>読み直したい事件</h3><div class="rel">${bad.map(r => `<button data-d="${r}"><span>${by[r].n}</span>${S.c[r] ? chip(by[r]) : '<span class="lead">未審理</span>'}</button>`).join('')}</div></div>` : '<p class="lead">全問正解。間違えた文は残っていません。</p>'}
  <div class="acts"><button class="sub" data-a="quiz">設定に戻る</button><button class="go" data-a="qstart">もう10問解く</button></div>`;
  $('quiz').scrollTop = 0;
}

// ---- 操作 ----
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { if (e.target.id === 'dlg') closeDlg(); return; }
  const d = b.dataset;
  if (d.o != null) return answer(+d.o);
  if (d.c != null) return quizAnswer(+d.c);
  if (d.d) return dlg(d.d);
  if (d.f) { fil = d.f; const y = $('shelf').scrollTop; shelf(); $('shelf').scrollTop = y; return; }
  if (d.qm) { qm = d.qm; return quizHome(); } if (d.qr) { qr = d.qr; return quizHome(); }
  if ('home' in d) return home();
  switch (d.a) {
    case 'next': return step();
    case 'skip': T.i = -1; return step();
    case 'home': return home();
    case 'case': SND.page(); return start(d.id);
    case 'close': return closeDlg();
    case 'quiz': return quizHome();
    case 'qstart': return quizStart();
    case 'qnext': Q.i++; Q.sel = null; $('quiz').scrollTop = 0; return quizDraw();
  }
  switch (b.id) {
    case 'bgo': SND.page(); return start(nextCase().id);
    case 'bshelf': return shelf();
    case 'bquiz': return quizHome();
    case 'bsnd': S.mute = S.mute ? 0 : 1; b.textContent = S.mute ? '音を出す' : '音を消す'; if (!S.mute) SND.gavel(); return save();
    case 'xt': return home();
    case 'brec': return dlgRec();
  }
});
function dlgRec() { const c = by[T.id], D = $('dlg'); dlgBack = document.activeElement; D.innerHTML = `<div class="paper"><div class="hd"><h2 id="dn" tabindex="-1">事件の記録</h2><button class="back" data-a="close">閉じる</button></div><p>${c.t}</p><h3>${c.P[0]}</h3><p>${c.P[1]}</p><h3>${c.D[0]}</h3><p>${c.D[1]}</p></div>`; D.classList.add('on'); D.scrollTop = 0; $('dn').focus({ preventScroll: true }); }
addEventListener('keydown', e => {
  if (e.key === 'Escape') return closeDlg(); if ($('dlg').classList.contains('on') || e.metaKey || e.ctrlKey || e.altKey) return;
  const n = +e.key; if (n) { const o = [...document.querySelectorAll(view === 'trial' ? '#body [data-o]' : '#qb [data-c]')]; const t = view === 'quiz' ? o.find(x => +x.dataset.c === n - 1) : o[n - 1]; if (t) t.click(); }
  if (e.key === 'Enter' && !(e.target.closest && e.target.closest('button'))) { const g = document.querySelector('.view.on .go'); if (g) g.click(); }
});
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (view === 'title' || view === 'trial') Court.layout(view === 'title' ? 'title' : $('sheet').classList.contains('down') ? 'full' : 'panel'); }, 120); });

// ---- 起動 ----
function boot(d) {
  d = d || {}; if (!d.v && location.hash === '#shelf') d.v = 'shelf'; if (d.fil) fil = d.fil;
  if (d.v === 'trial' && d.T) start(d.T.id, d.T); else if (d.v === 'shelf') shelf(); else if (d.v === 'quiz') { quizHome(); if (d.Q && d.Q.set.every(g => g.every(p => by[p.id] && by[p.id].tf[p.k]))) { Q = d.Q; quizDraw(); } } else home();
}
const hot = window.claude && claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ v: view, fil, T: T && { id: T.id, i: T.i, res: T.res, sel: T.sel, saved: T.saved, ord: T.st.map(s => s.ord) }, Q }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
// 3Dの読み込みは画面を出したあとに行う。失敗しても遊べる
const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
s.onload = () => { try { if (buildCourt($('cv'))) { $('cv').classList.add('on'); if (view === 'title') { Court.layout('title'); Court.shot('title', 2600); } else if (view === 'trial') { Court.layout('panel'); Court.shot('bench', 1200); } else Court.sleep(true); } } catch (e) {} };
document.body.append(s);
}
