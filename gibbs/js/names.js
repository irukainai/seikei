// 戦闘中、物質の名前を、いつも体力バーのすぐ上に出す。重なってもよけない。同じ物質がほぼ同じ位置に重なったときだけ ×n にまとめる
import { DEX } from './dex.js';
import { WALLS } from './data.js';

const LH = 15, label = u => (u.wall && WALLS[u.wall] ? WALLS[u.wall].name : DEX[u.id] ? DEX[u.id].name : '').replace(/（.*?）/g, '');

export function makeNames() {
  let box = null; const live = new Map();
  const clear = () => { for (const L of live.values()) L.e.remove(); live.clear(); };
  function group(tags) { // 先頭の1体に名前を付け、すぐ後ろの同じ物質は ×n で数える
    const by = new Map(), out = []; for (const t of tags) { const k = (t.u.wall || t.u.id) + '|' + t.u.team + '|' + t.u.sec; (by.get(k) || by.set(k, []).get(k)).push(t); }
    for (const a of by.values()) { const d = a[0].u.team ? 1 : -1; a.sort((p, q) => (p.x - q.x) * d); let c = null, px = 0; for (const t of a) { if (c && Math.abs(t.x - px) < (t.u.nj ? .75 : .5) && Math.abs(t.x - c.x) < 1.5) { c.n++; t.u.nj = 1; } else { c = { ...t, n: 1 }; t.u.nj = 0; out.push(c); } px = t.x; } }
    return out;
  }
  function draw(tags, P, W) {
    if (!box) return; const G = group(tags.filter(t => { const x = P(t.x, t.y, t.z)[0]; return x > 6 && x < W - 6; })), seen = new Set();
    for (const t of G) {
      let L = live.get(t.u); if (!L) { const n = document.createElement('div'); n.className = `nu t${t.u.team}${t.boss ? ' bs' : ''}`; box.appendChild(n); L = { e: n, k: '', w: 0 }; live.set(t.u, L); } seen.add(t.u);
      const s = label(t.u), k = s + t.n; if (L.k !== k) { L.k = k; L.e.textContent = s; if (t.n > 1) { const i = document.createElement('i'); i.textContent = '×' + t.n; L.e.appendChild(i); } L.w = L.e.offsetWidth; }
      const [px, py] = P(t.x, t.y, t.z), h = L.w / 2, x = Math.max(h + 4, Math.min(W - h - 4, px)); // 画面の外へは出さない
      L.e.style.transform = `translate3d(${(x - h).toFixed(1)}px,${Math.max(1, py - LH).toFixed(1)}px,0)`;
    }
    for (const [u, L] of live) if (!seen.has(u)) { L.e.remove(); live.delete(u); }
  }
  return { draw, clear, attach(b) { clear(); box = b; } };
}
