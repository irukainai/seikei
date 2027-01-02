// 中和と酸化還元の見せ方。絵は rxgl.js のシェーダーがかき、ここでは攻撃した分子と当てた相手の位置・色・間合いと、衝撃や音を決める
import { sfx } from './sfx.js';
import { HIT, LEN } from './rxgl.js';
import { at } from './attr.js';

// ---- どの試薬が何をするか（キーは「相手+試薬」） ----
// 電子をわたす試薬（還元剤）と、受けとる試薬（酸化剤）
const GIVE = new Set(['Chl', 'Al', 'OXA', 'Na', 'C', 'Glc', 'H2', 'NH3', 'CO', 'Ga', 'FeCN', 'PbI2', 'Xe', 'H2O', 'OH', 'CaOH']);
const TAKE = new Set(['MnO4', 'O3', 'Cr2O7', 'ClO', 'Br', 'Regia', 'Cl', 'NO2', 'Ag', 'AgNH3', 'CuSO4']);
// 1: 試薬→相手　-1: 相手→試薬　0: 同じ分子どうし（自己酸化還元）　null: 絵にしない
export function eDir(key) { if (!key || key[0] === '*') return null; const [t, r] = key.split('+'); if ((t === 'cl2' || t === 'i2') && (r === 'OH' || r === 'CaOH')) return 0; return GIVE.has(r) ? 1 : TAKE.has(r) ? -1 : null; }

// すぐ近くで続けて起きたら、前置きを飛ばして小さく出す（重なると読めないため）
function near(V, x, y) { V.rxl = (V.rxl || []).filter(e => V.t >= e.t && V.t - e.t < .9); const n = V.rxl.length, hit = V.rxl.some(e => Math.abs(e.x - x) < 5 && Math.abs(e.y - y) < 2); V.rxl.push({ x, y, t: V.t }); return n > 7 ? 2 : hit || n > 2 ? 1 : 0; }
const sec = y => y > 1.6 ? 0 : y < -1.7 ? 2 : 1, COL = { acid: [2.1, .10, .14], base: [.06, .30, 2.1], ox: [2, .46, .02], red: [1.9, 1.2, .18] }, ACI = new Set(['H', 'HNO3', 'H2SO4', 'AcOH', 'Regia', 'OXA']);
// 攻撃した分子 src から相手 u へ。ca=攻撃側の色 ct=相手の色
function strike(V, type, x, y, ca, ct, src, u, big) {
  const g = V.g, m = near(V, x, y); let dx = 3, dy = 0; if (src) { dx = x - src.x; dy = y - src.y; } const S = dx < 0 ? -1 : 1; if (Math.hypot(dx, dy) < 1.5) { dx = 1.5 * S; dy *= .5; } const ang = Math.atan2(dy, dx), L = Math.hypot(dx, dy), c = Math.cos(ang), n = Math.sin(ang);
  if (src) src.fr = { t: V.t, x: c, y: n, c: ca, k: m ? .5 : 1 }; if (u && !u.sp.boss) u.rc = { t: V.t + (m ? .04 : HIT), x: c, y: n, k: m ? .5 : 1 };
  if (m === 2) { V.glow(x, y, 2.4, ca.map(v => Math.min(1, v)), .2, .7); return m; }
  const id = g.rx.take(), o = { s: m ? .6 : big ? 1 : .8, a: m ? .8 : 1, ang, L, seed: Math.random(), ca, ct }; V.prop(LEN[type], (q, G, t) => G.rx.show(id, type, x, y, t, o));
  V.at(HIT, () => { g.shock(x, y, m ? .5 : 1.1); g.shake(m ? .14 : .5); if (!m) { g.bgpow[sec(y)] += .22; if (V.t - (V.stp || -9) > .7) { V.stp = V.t; V.stopT = .06; } } }); return m;
}
export function neutralFx(V, x, y, key, src, u) {
  const a = src ? at(src.id) : [], r = (key || '').split('+')[1], ac = a.includes('acid') || !a.includes('base') && ACI.has(r), m = strike(V, 0, x, y, ac ? COL.acid : COL.base, ac ? COL.base : COL.acid, src, u, 1);
  if (!m) sfx.play('ions'); V.at(HIT, () => { sfx.play('neutral'); });
}
export function redoxFx(V, x, y, key, k, src, u) {
  const dir = eDir(key), main = k === 'redox'; if (dir == null) return false;
  if (dir === 0 && src && at(src.id).includes('base')) { // 自己酸化還元：塩基はきっかけで、電子は相手の分子どうしでやりとりされる
    const m = strike(V, 1, x, y, COL.base, COL.ox, src, u, main); if (main) { V.rdl = [V.t, HIT]; if (!m) sfx.play('eflow'); } V.at(HIT, () => { sfx.play('redox'); if (m === 2) return; const Y = [1, .8, .2], O = [1, .42, .06]; for (const d of [-1, 1]) V.glow(x + d * 1.1, y + .1, 1.7, d < 0 ? Y : O, .5, 1); for (let i = 0; i < 3; i++) V.at(i * .07, () => V.arc([[x - 1.1, y + .1, .7], [x, y + (i - 1) * .9, .9], [x + 1.1, y + .1, .7]], i % 2 ? O : Y, .24, .16)); }); return true;
  }
  const ox = dir === -1 || dir === 0 && src && at(src.id).includes('ox'), m = strike(V, 1, x, y, ox ? COL.ox : COL.red, ox ? COL.red : COL.ox, src, u, main);
  if (main) { V.rdl = [V.t, HIT]; if (!m) sfx.play('eflow'); } V.at(HIT, () => sfx.play('redox')); return true;
}
