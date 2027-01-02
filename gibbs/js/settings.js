// 設定：ホームの左下と、戦闘中の一時停止から開く
import { sfx } from './sfx.js';
import { bgm } from './bgm.js';
import { mf } from './data.js';

// 設定の初期値。S.op に、変えたものだけを入れる
export const OPD = { mus: 1, bv: 60, sv: 60, shk: 2, fls: 2, q: 0, fps: 60, sp0: 1, pop: 2, vib: 0, mn: 0, cr: 1 };
export function makeSettings(c) {
  const op = k => { const o = c.S.op || {}; return o[k] == null ? OPD[k] : o[k]; }, set = (k, v) => { c.S.op = { ...c.S.op, [k]: v }; };
  // 設定を、音・画面・戦闘へ反映する
  function apply() {
    bgm.set(op('bv'), op('mus')); sfx.vol(op('sv')); sfx.enable(!!c.S.snd); const G = c.G; if (!G) return;
    G.crystal(op('cr')); G.kS = [0, .4, 1][op('shk')]; G.kF = [0, .35, 1][op('fls')]; const q = op('q'); G.auto = !q; const v = q === 1 ? .6 : 1; if (G.qs !== q) { G.qs = q; G.quality = v; G.slow = 0; if (G.W) G.resize(G.W, G.H); }
  }
  const TAB = [['snd', '音'], ['scr', '画面'], ['bat', '戦闘'], ['num', '表記'], ['dat', 'データ']];
  const sw = (k, v) => `<button class="op-sw ${v ? 'on' : ''}" data-sw="${k}" role="switch" aria-checked="${!!v}"><i></i></button>`, seg = (k, L, v) => `<div class="op-seg">${L.map(([n, x]) => `<button data-sg="${k}" data-v="${x}" class="${x === v ? 'on' : ''}">${n}</button>`).join('')}</div>`, sld = (k, v) => `<div class="sld" data-sl="${k}"><i><u style="width:${v}%"></u></i><s style="left:${v}%"></s></div><em>${v}</em>`;
  const row = (t, d, x, k = '') => `<div class="op-r ${k}"><div><b>${t}</b>${d ? `<small>${d}</small>` : ''}</div>${x}</div>`, btn = (k, t, x = '') => `<button class="btn ${x}" data-b="${k}">${t}</button>`;

  function open(where, done) {
    let tab = c.optab || 'snd'; const bat = where === 'battle', T = TAB.filter(t => !bat || t[0] !== 'dat'); if (!T.some(t => t[0] === tab)) tab = 'snd';
    const m = c.el(`<div class="modal op"><div class="glass"><div class="op-h"><h2>${c.ttl('Settings', '設定')}</h2><button class="btn p" data-x>閉じる</button></div><div class="op-b"><nav>${T.map(([k, n]) => `<button data-tb="${k}">${n}</button>`).join('')}</nav><div class="op-m"><div class="sc"></div></div></div></div></div>`), s = m.querySelector('.sc');
    const close = () => { bgm.preview(''); m.remove(); c.save(); if (done) done(); };
    const sub = f => { m.style.display = 'none'; f(() => { m.style.display = ''; draw(); }); };
    const body = {
      snd: () => row('BGM', '', `${sw('mus', op('mus'))}${sld('bv', op('bv'))}`, op('mus') ? 'w' : 'w off') + row('効果音', '', `${sw('snd', c.S.snd)}${sld('sv', op('sv'))}`, c.S.snd ? 'w' : 'w off') + `<h4>曲を聴く</h4><div class="op-j">${Object.entries(bgm.TRACKS).map(([k, t]) => `<button data-pv="${k}"><i></i><b>${t.n}</b><small>${t.d}</small></button>`).join('')}</div><p>曲は、パイプオルガンと合唱。戦闘とボスの曲には、中世の聖歌「怒りの日」の旋律が入っている。</p>`,
      scr: () => row('背景', c.theme(), btn('bg', '選ぶ')) + row('分子の見た目', '戦闘中は、左上の宝石のボタンでも替わる', seg('cr', [['ふつう', 0], ['クリスタル', 1]], op('cr'))) + row('分子の光', `まとう光 ${c.S.lg[0]}　反射 ${c.S.lg[1]}`, btn('lg', '調節')) + (c.app ? '' : row('全画面', '開いたときも、この設定で始まる', sw('fs', c.fsNow()))) + row('画面の揺れ', 'ボスの登場や爆発のとき', seg('shk', [['なし', 0], ['ひかえめ', 1], ['ふつう', 2]], op('shk'))) + row('画面の点滅', '大きな反応で画面が光るとき', seg('fls', [['なし', 0], ['ひかえめ', 1], ['ふつう', 2]], op('fls'))) + row('画質', '自動は、重いときだけ下げる', seg('q', [['自動', 0], ['軽い', 1], ['きれい', 2]], op('q'))) + row('なめらかさ', '30は電池が長もちする', seg('fps', [['60', 60], ['30', 30]], op('fps'))),
      bat: () => row('はじめの速さ', '戦闘が始まったときの速さ', seg('sp0', [['×1', 1], ['×2', 2], ['×3', 3]], op('sp0'))) + row('分子の名前', '戦場の分子に化学式を付ける', sw('nm', c.S.nm)) + row('反応式の表示', '起きた反応の名前と式を画面に出す', seg('pop', [['すべて', 2], ['初めてだけ', 1], ['出さない', 0]], op('pop'))) + (navigator.vibrate ? row('振動', '反応が起きたとき、ボスの登場、拠点への攻撃で震える', sw('vib', op('vib'))) : ''),
      num: () => row('mol の表記', `例：23,950 は <b class="f">${mf(23950)}</b>`, seg('mn', [['12,345', 0], ['1.2×10<sup>4</sup>', 2], ['1.23×10<sup>4</sup>', 3]], op('mn'))) + `<div class="op-ex"><b>科学的な表し方</b><p>大きな数は A×10<sup>n</sup>（1 ≦ A < 10）で書く。A の桁数が、有効数字の桁数になる。たとえば 150 mol は、有効数字3桁なら 1.50×10<sup>2</sup> mol。最後の 0 も、測った値として意味をもつ。</p></div><table class="op-t">${[['いま持っている mol', c.S.mol], ['0.1 倍', c.S.mol / 10], ['1000 倍', c.S.mol * 1000]].map(([t, v]) => `<tr><td>${t}</td><td class="f">${mf(Math.round(v))} mol</td></tr>`).join('')}</table>`,
      dat: () => row('遊び方の説明', '図解と実戦で、最初から教わる。3分ほど', btn('tut', '教わる')) + row('書き出す', '進み具合を文字にして、控えておく', btn('ex', '書き出す')) + row('読みこむ', '控えた文字から、進み具合を戻す', btn('im', '読みこむ')) + (c.bak() ? row('ひとつ前に戻す', '読みこみや、やり直しの前の状態', btn('bk', '戻す')) : '') + row('最初からやり直す', '分子もステージもすべて消える', btn('rs', 'やり直す')) + `<p>進み具合は、このブラウザの中に保存している。ブラウザのデータを消すと失われるので、ときどき書き出しておくと安心。</p>`,
    };
    function draw(keep) {
      const y = s.scrollTop; m.querySelectorAll('[data-tb]').forEach(b => b.classList.toggle('sel', b.dataset.tb === tab)); s.innerHTML = `<div class="op-i">${body[tab]()}</div>`; s.scrollTop = keep ? y : 0;
      const on = (q, f) => s.querySelectorAll(q).forEach(e => e.addEventListener('click', () => f(e)));
      on('[data-sw]', e => { const k = e.dataset.sw; if (k === 'fs') { c.fsToggle(); setTimeout(() => m.isConnected && draw(1), 500); return; } if (k === 'snd') c.S.snd = c.S.snd ? 0 : 1; else if (k === 'nm') c.names(!c.S.nm); else set(k, op(k) ? 0 : 1); apply(); if (k === 'vib' && op('vib')) navigator.vibrate(60); sfx.play('tap'); c.save(); draw(1); });
      on('[data-sg]', e => { const k = e.dataset.sg, v = +e.dataset.v; if (op(k) === v) return; set(k, v); apply(); c.changed(k, v); sfx.play('tap'); c.save(); draw(1); if (k === 'shk') c.G.shake(.8); if (k === 'fls') c.G.flash([.8, .9, 1], .7); });
      s.querySelectorAll('.sld').forEach(e => { const k = e.dataset.sl; let o = false; const mv = ev => { const v = Math.round(Math.max(0, Math.min(1, (c.loc(ev)[0] - c.offX(e)) / e.offsetWidth)) * 20) * 5; if (v === op(k)) return; set(k, v); e.querySelector('u').style.width = e.querySelector('s').style.left = v + '%'; e.nextElementSibling.textContent = v; apply(); if (k === 'sv') sfx.play('tap'); }; e.onpointerdown = ev => { ev.stopPropagation(); o = true; try { e.setPointerCapture(ev.pointerId); } catch (_) { } mv(ev); }; e.onpointermove = ev => { if (o) mv(ev); }; e.onpointerup = e.onpointercancel = () => { if (o) c.save(); o = false; }; });
      const jk = () => s.querySelectorAll('[data-pv]').forEach(b => b.classList.toggle('on', bgm.state.pv === b.dataset.pv)); jk(); on('[data-pv]', e => { const k = e.dataset.pv; bgm.preview(bgm.state.pv === k ? '' : k); bgm.set(op('bv'), op('mus')); jk(); });
      on('[data-b]', e => { sfx.play('tap'); ({ bg: () => sub(c.bgPick), lg: () => sub(c.litPick), tut: () => { m.remove(); c.go('tour'); }, ex: () => out(), im: () => inp(), bk: () => ask('ひとつ前に戻す', 'いまの進み具合と入れかえる。もう一度押すと元に戻せる。', '戻す', c.swap), rs: () => ask('最初からやり直す', '分子、レベル、ステージ、図鑑、mol、結晶がすべて最初の状態になる。直後なら「ひとつ前に戻す」で取り消せる。', 'すべて消す', c.reset) })[e.dataset.b](); });
    }
    // 確認・書き出し・読みこみの小さな窓
    const box = h => { const b = c.el(`<div class="modal op2"><div class="glass">${h}</div></div>`); m.after(b); b.querySelectorAll('[data-n]').forEach(q => q.onclick = () => { sfx.play('tap'); b.remove(); }); return b; };
    function ask(t, d, y, f) { const b = box(`<h2>${t}</h2><p>${d}</p><div class="bt"><button class="btn" data-n>やめる</button><button class="btn p" data-y>${y}</button></div>`); b.querySelector('[data-y]').onclick = () => { b.remove(); m.remove(); f(); }; }
    function out() { const t = c.pack(), b = box(`<h2>書き出す</h2><p>この文字をすべてコピーして、メモなどに残す。</p><textarea readonly></textarea><div class="bt"><button class="btn" data-n>閉じる</button><button class="btn p" data-y>コピーする</button></div>`), a = b.querySelector('textarea'); a.value = t; b.querySelector('[data-y]').onclick = async e => { let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (_) { a.focus(); a.select(); a.setSelectionRange(0, t.length); try { ok = document.execCommand('copy'); } catch (_) { } } sfx.play(ok ? 'up' : 'no'); e.target.textContent = ok ? 'コピーした' : '長押しでコピーしてください'; }; }
    function inp() { const b = box(`<h2>読みこむ</h2><p>控えておいた文字を貼りつける。</p><textarea placeholder="ここに貼りつけ"></textarea><p class="op-w"></p><div class="bt"><button class="btn" data-n>やめる</button><button class="btn p" data-y>確かめる</button></div>`), a = b.querySelector('textarea'); b.querySelector('[data-y]').onclick = () => { const r = c.unpack(a.value); if (!r) { sfx.play('no'); b.querySelector('.op-w').textContent = '読みとれない。はじめから終わりまで、すべてコピーできているか確かめて。'; return; } sfx.play('tap'); b.remove(); ask('このデータにする', `クリアしたステージ ${r.st}、分子 ${r.n}種類、${mf(r.mol)} mol。いまの進み具合と入れかえる。`, '読みこむ', () => c.load(r.s)); }; }
    m.querySelector('[data-x]').onclick = () => { sfx.play('tap'); close(); }; m.querySelectorAll('[data-tb]').forEach(b => b.onclick = () => { if (tab === b.dataset.tb) return; sfx.play('tap'); c.optab = tab = b.dataset.tb; draw(); });
    (where === 'battle' ? c.hud() : c.ui).appendChild(m); c.scroller(s); draw(); return close;
  }
  return { open, apply, op, set };
}
