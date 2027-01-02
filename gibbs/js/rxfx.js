// 中和と酸化還元の見せ方。絵は rxgl.js のシェーダーがかき、ここでは向き・大きさ・間合いと、衝撃や音を決める
import { sfx } from './sfx.js';
import { HIT, LEN } from './rxgl.js';

// ---- どの試薬が何をするか（キーは「相手+試薬」） ----
// 電子をわたす試薬（還元剤）と、受けとる試薬（酸化剤）
const GIVE = new Set(['Al', 'OXA', 'Na', 'C', 'Glc', 'H2', 'NH3', 'CO', 'Ga', 'FeCN', 'PbI2', 'Xe', 'H2O', 'OH', 'CaOH']);
const TAKE = new Set(['MnO4', 'O3', 'Cr2O7', 'ClO', 'Br', 'Regia', 'Cl', 'NO2', 'Ag', 'AgNH3', 'CuSO4']);
// 1: 試薬→相手　-1: 相手→試薬　0: 同じ分子どうし（自己酸化還元）　null: 絵にしない
export function eDir(key) { if (!key || key[0] === '*') return null; const [t, r] = key.split('+'); if ((t === 'cl2' || t === 'i2') && (r === 'OH' || r === 'CaOH')) return 0; return GIVE.has(r) ? 1 : TAKE.has(r) ? -1 : null; }

// すぐ近くで続けて起きたら、前置きを飛ばして小さく出す（重なると読めないため）
function near(V, x, y) { V.rxl = (V.rxl || []).filter(e => V.t >= e.t && V.t - e.t < .9); const n = V.rxl.length, hit = V.rxl.some(e => Math.abs(e.x - x) < 5 && Math.abs(e.y - y) < 2); V.rxl.push({ x, y, t: V.t }); return n > 7 ? 2 : hit || n > 2 ? 1 : 0; }
function play(V, type, x, y, o, from = 0) { const g = V.g, id = g.rx.take(), seed = Math.random(); V.prop(LEN[type] - from, (q, G, t) => G.rx.show(id, type, x, y, from + t, { ...o, seed })); }
const sec = y => y > 1.6 ? 0 : y < -1.7 ? 2 : 1;

export function neutralFx(V, x, y) {
  const m = near(V, x, y), g = V.g; if (m === 2) { V.glow(x, y, 2.4, [.4, .8, 1], .2, .7); return; }
  if (m) { sfx.play('neutral'); play(V, 0, x, y, { s: .55, a: .7 }, HIT[0]); g.shock(x, y, .6); g.shake(.15); return; }
  sfx.play('ions'); play(V, 0, x, y, {}); V.at(HIT[0], () => { sfx.play('neutral'); sfx.play('splash'); g.shock(x, y, 1.5); g.shake(.6); g.bgpow[sec(y)] += .30; });
}
export function redoxFx(V, x, y, key, k) {
  const dir = eDir(key), main = k === 'redox', g = V.g; if (dir == null) return false; const m = near(V, x, y); if (m === 2) { V.glow(x, y, 2.4, [1, .62, .12], .2, .7); return true; }
  // 相手の位置が、電子をわたす側か受けとる側の端に来るように置く
  const d = dir === 0 ? 2.2 : 2.9, sx = dir === -1 ? -1 : 1, cx = dir === 0 ? x : x - d * .72;
  if (m) { if (!main) return true; sfx.play('redox'); play(V, 1, x - d * .55 * sx, y, { s: .55, dir: sx, d, a: .75 }, HIT[1]); g.shake(.12); return true; }
  sfx.play('eflow'); play(V, 1, cx, y, { dir: sx, d, a: main ? 1 : .8 }); if (main) V.rdl = [V.t, HIT[1]];
  V.at(HIT[1], () => { sfx.play('redox'); g.shock(cx + d * sx, y, main ? 1.4 : .7); g.shake(main ? .6 : .25); g.bgpow[sec(y)] += .30; }); return true;
}
