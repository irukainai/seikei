// 中和と酸化還元の見せ方。「何が、どちらからどちらへ動いたか」を最初に見せてから、大きく光らせる
//   中和：赤いH⁺と青いOH⁻が引き合い、ぶつかって1つの水分子になる。熱と水しぶきが広がる
//   酸化還元：電子e⁻が、還元剤（金）から酸化剤（紫）へ弧をえがいて流れる。わたした側に「酸化された」、受けとった側に「還元された」
import { rgb } from './gfx.js';
import { K } from './sig.js';
import { MOLS } from './mols.js';
import { sfx } from './sfx.js';
const R = (a = 1, b) => b == null ? Math.random() * a : a + Math.random() * (b - a), TAU = Math.PI * 2, W = [1, 1, 1];
const RED = rgb('#ff3b30'), BLU = rgb('#2f74ff'), CY = rgb('#7fe9ff'), GOLD = rgb('#ffb52e'), VIO = rgb('#a64dff'), EL = rgb('#5cf2ff'), YEL = rgb('#ffe27a'), ICE = rgb('#d6f3ff');
const ease = k => k * k * (3 - 2 * k);

// ---- どの試薬が何をするか（キーは「相手+試薬」） ----
// 塩基側から出すもの → できるもの、塩基側の模型、できる分子の模型
const BASEOF = { OH: ['OH^-', 'H2O', 'h2o'], CaOH: ['OH^-', 'H2O', 'h2o'], AlOH4: ['OH^-', 'H2O', 'h2o'], NH3: ['NH3', 'NH4^+', 'nh3', 'nh4'], CuNH3: ['NH3', 'NH4^+', 'nh3', 'nh4'], ZnNH3: ['NH3', 'NH4^+', 'nh3', 'nh4'], PhNH2: ['C6H5NH2', 'C6H5NH3^+', 'aniline', 'anilinium'] };
// H⁺を受けとった形：NH4⁺は正四面体、アニリニウムイオンは窒素にHが3つ
function cations(g) {
  if (g.mols.nh4) return; const t = .589; g.mols.nh4 = g.prep('nh4', { a: [['N', 0, 0, 0], ['H', t, t, t], ['H', -t, -t, t], ['H', -t, t, -t], ['H', t, -t, -t]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] });
  const m = MOLS.aniline, a = m.a.slice(0, 11), u = [0, .940, .342], n = [0, 2.379, .619]; a.push(['N', ...n]); for (let i = 0; i < 3; i++) { const q = i / 3 * TAU, c = Math.cos(q) * .962, d = Math.sin(q) * .962; a.push(['H', n[0] + c, n[1] + u[1] * .34 + d * .342, n[2] + u[2] * .34 - d * .940]); }
  g.mols.anilinium = g.prep('anilinium', { a, b: [...m.b.slice(0, 11), m.b[11], [11, 12, 1], [11, 13, 1], [11, 14, 1]] });
}
const SPECIAL = { '*neutral': 'OH', '*neutralN': 'NH3', '*neutralA': 'PhNH2' };
// 試薬が電子をわたす側（還元剤）か、受けとる側（酸化剤）か
const GIVE = new Set(['Al', 'OXA', 'Na', 'C', 'Glc', 'H2', 'NH3', 'CO', 'Ga', 'FeCN', 'PbI2', 'Xe', 'H2O', 'OH', 'CaOH']), TAKE = new Set(['MnO4', 'O3', 'Cr2O7', 'ClO', 'Regia', 'Cl', 'NO2', 'Ag', 'AgNH3', 'CuSO4']);
// 1: 試薬→相手　-1: 相手→試薬　0: 同じ分子どうし（自己酸化還元）　null: 図にしない
export function eDir(key) { if (!key || key[0] === '*') return null; const [t, r] = key.split('+'); if ((t === 'cl2' || t === 'i2') && (r === 'OH' || r === 'CaOH')) return 0; return GIVE.has(r) ? 1 : TAKE.has(r) ? -1 : null; }
export const baseOf = key => BASEOF[SPECIAL[key] || (key || '').split('+')[1]] || null;

// 同じ場所で続けて起きたら、2回目からは短い形にする（重なると読めず、重くもなる）
function room(V, k, x, y, gap) { const L = V.rxl || (V.rxl = []); V.rxl = L.filter(e => V.t >= e.t && V.t - e.t < gap); if (V.p.length > 850 || V.rxl.length > 2 || V.rxl.some(e => Math.abs(e.x - x) < 4.4 && Math.abs(e.y - y) < 2)) return false; V.rxl.push({ k, x, y, t: V.t }); return true; }
// 出てきて、とどまり、消える文字
function word(V, s, x, y, c, h, l, o = {}) { V.prop(l, (q, G) => { const p = Math.min(1, q * 7), z = h * (p < 1 ? .5 + p * .68 : 1.18 - .18 * Math.min(1, (q - .143) * 9)); G.label(s, x, y + (o.up || 0) * q, 1.4, z, c, Math.min(1, (1 - q) * 4)); }); }

// 後ろを暗く落として、明るい背景でも主役が見えるようにする
function shade(V, x, y, s, l) { if (V.g.th === 3) return; const c = [.012, .018, .06]; V.prop(l, (q, G) => G.sp(0, x, y, -1.2, s, c, .8 * Math.min(1, q * 6, (1 - q) * 5), 0, 0, 0)); }

// ================= 中和 =================
function splash(V, x, y, B) {
  const g = V.g; K.fire(V, x, y, 4.9 * B, [.30, .74, 1], .75); K.fire(V, x, y + .1, 2.7 * B, [1, .74, .42], .36); V.glow(x, y, 5.5 * B, CY, .24, .5); V.star(x, y, 7 * B, W, .32); K.beam(V, x, y - 2.6, 3.0 * B, CY, .5, { a: .7 });
  // 水：王冠の形にめくれて落ちる帯と、大粒のしぶき
  for (let i = 0; i < 10; i++) { const a = -1.25 + 2.5 * i / 9 + R(-.08, .08), q = R(2.6, 3.9) * B, h = R(1.9, 3.1) * B, z = R(.2, 1.1); V.rib([[x, y - .3, z], [x + Math.sin(a) * q * .35, y + h * Math.cos(a * .6), z], [x + Math.sin(a) * q * .8, y + h * .9 * Math.cos(a * .6), z], [x + Math.sin(a) * q * 1.15, y - 1.1, z]], i % 3 ? [.16, .62, 1] : ICE, { w: R(.22, .40), l: R(.55, .8), len: .62, d: i % 4 * .02 }); }
  for (let i = 0; i < 40; i++) { const a = -1.2 + 2.4 * i / 39; V.add({ T: 11, x: x + a * .5, y: y - .1, z: R(.2, 1.3), vx: Math.sin(a) * R(4, 9) * B, vy: Math.cos(a) * R(4.5, 9) * B, g: -15, s0: R(.2, .42), s1: .12, c: i % 4 ? CY : W, l: R(.7, 1.15), add: .1, r: .001 }); }
  V.burst(40, x, y, { T: 2, cs: [RED, BLU, W, CY], v0: 7, v1: 19, d: 3, l: .5, s0: .09, st: .07 });
  V.at(.16, () => K.smoke(V, 7, x, y + .6, [.62, .74, .86], { l: 1.1, s0: .6, s1: 1.9, a: .4, up: 1.5 }));
  const s = y > 1.6 ? 0 : y < -1.7 ? 2 : 1; g.shock(x, y, 1.3 * B); g.shake(.6 * B); g.bgpow[s] += .32;
}
export function neutralFx(V, x, y, key) {
  const b = baseOf(key) || BASEOF.OH; if (!room(V, 'n', x, y, .95)) { sfx.play('neutral'); V.am = V.dim(y, .9); K.ink(V, x - .7, y, 1.5, [.10, .26, 1], .4, { vx: 2 }); K.ink(V, x + .7, y, 1.5, [1, .12, .10], .4, { vx: -2 }); K.fire(V, x, y, 2.1, [.5, .86, 1], .4); V.star(x, y, 2.6, W, .22); K.drops(V, 9, x, y, CY); V.am = 1; return; }
  cations(V.g); const T = .46, dn = y < -1.7 ? 1 : -1, big = b[0].length > 4; sfx.play('ions'); shade(V, x, y, 7.5, T + .1);
  // 引き合う2つのイオン：左から塩基（青）、右から酸（赤）。らせんで近づき、最後に一気に吸いつく
  V.prop(T, (q, G, t) => {
    const e = q * q * q, d = 3.5 * (1 - e), a = .55 * Math.sin(q * 2.6) * (1 - e), px = [x - Math.cos(a) * d, x + Math.cos(a) * d], py = [y - Math.sin(a) * d * .9, y + Math.sin(a) * d * .9], n = Math.min(1, q * 6);
    G.sp(0, px[0], py[0], .4, 2.5 * n, BLU, 1); G.sp(0, px[1], py[1], .4, 2.4 * n, RED, .95);
    if (b[2] === 'h2o') { G.atom(px[0], py[0], .9, .82 * n, [.04, .16, .95], { glow: 1.1, rim: [.5, 1.0, 2.6] }); G.atom(px[0] - .70 * n, py[0] + .46 * n, 1, .39 * n, [.75, .86, 1], { glow: 1, rim: [.4, .7, 1.6] }); }
    else G.mol(b[2], px[0], py[0], .9, { s: (big ? 2.9 : 2.3) * n, ry: t * 7, rx: .4, glow: 1.2, rim: [.3, .7, 2.6] });
    G.atom(px[1], py[1], .9, .68 * n, [.95, .05, .04], { glow: 1.2, rim: [2.6, .7, .5] });
    G.label(b[0], px[0], py[0] + (b[2] === 'h2o' ? -.04 : 1.5 * dn), 1.6, (big ? .84 : 1.02) * n, W, n); G.label('H^+', px[1] + .05, py[1] - .02, 1.6, 1.05 * n, W, n);
    for (let i = 0; i < 2; i++) { V.add({ x: px[i] + R(-.16, .16), y: py[i] + R(-.16, .16), z: .5, s0: .95, s1: .06, c: i ? RED : BLU, l: .26, a: .8 }); if (Math.random() < .45) V.add({ T: 2, x: px[i], y: py[i], z: .8, vx: (x - px[i]) * 3, vy: (y - py[i]) * 3 + R(-2, 2), s0: .07, st: .06, c: W, l: .2 }); }
  }, () => {
    sfx.play('neutral'); sfx.play('splash'); K.ink(V, x - .7, y, 3.6, [.10, .26, 1], .55, { vx: -3.4 }); K.ink(V, x + .7, y, 3.6, [1, .12, .10], .55, { vx: 3.4 }); splash(V, x, y, 1);
    // できた分子が真ん中から浮かび上がる
    V.prop(1.3, (q, G, t) => { const p = Math.min(1, q * 6), o = 1 + .25 * Math.max(0, 1 - q * 5), Y = y + .1 + ease(q) * .5, f = Math.min(1, (1 - q) * 4); G.sp(0, x, Y, .3, 2.6 * f, CY, .7 * f); G.mol(b[3] || b[2], x, Y, 1.1, { s: (big ? 3.2 : 2.9) * p * o * (.35 + .65 * f), ry: t * 3.2, rx: .25, glow: 1.3, rim: [.5, 1.5, 2.2] }); G.label(b[1], x, Y + 1.75 * dn, 1.5, (big ? .95 : 1.35) * p * o, [.72, .96, 1], f); });
  });
}

// ================= 酸化還元 =================
// 電子の列：(ax,ay)から(bx,by)へ、弧をえがいて1個ずつ飛ぶ
function electrons(V, ax, ay, bx, by, n, o = {}) {
  const H = o.h || 2.7, F = o.f || .34, gap = o.gap || .055, P = k => { const u = 1 - k, mx = (ax + bx) / 2, my = Math.max(ay, by) + H; return [u * u * ax + 2 * u * k * mx + k * k * bx, u * u * ay + 2 * u * k * my + k * k * by]; }, L = F + gap * n;
  const m = [(ax + bx) / 2, Math.max(ay, by) + H], c1 = [ax + (m[0] - ax) * .67, ay + (m[1] - ay) * .67, .7], c2 = [bx + (m[0] - bx) * .67, by + (m[1] - by) * .67, .7];
  V.rib([[ax, ay, .6], c1, c2, [bx, by, .6]], GOLD, { w: .5, l: L * .8, len: .8, a: .7 }); V.rib([[ax, ay, .7], c1, c2, [bx, by, .7]], EL, { w: .26, l: L, len: .75, d: .05 });
  V.prop(L, (q, G, t) => {
    for (let i = 0; i < n; i++) {
      const k = (t - i * gap) / F; if (k <= 0 || k >= 1) continue; const e = ease(k), p = P(e), p0 = P(Math.max(0, e - .10)), s = Math.min(1, k * 7, (1 - k) * 7);
      G.sp(0, p[0], p[1], .8, 1.3 * s, EL, 1); G.atom(p[0], p[1], 1.1, .47 * s, [.06, .50, .80], { glow: 1.5, rim: [.8, 2.2, 2.6] }); G.sp(0, p0[0], p0[1], .7, .5 * s, W, .5);
      G.label('e^-', p[0] + .04, p[1], 1.7, .92 * s, W, s); if (Math.random() < .5) V.add({ T: 2, x: p[0], y: p[1], z: .9, vx: R(-2, 2), vy: R(-2, 2), s0: .06, st: .05, c: EL, l: .22 });
    }
  });
  return L;
}
export function redoxFx(V, x, y, key, k) {
  const g = V.g, dir = eDir(key), sec = y > 1.6 ? 0 : y < -1.7 ? 2 : 1, main = k === 'redox';
  if (dir == null) return false; if (!room(V, 'e', x, y, 1.0)) { if (!main) return false; V.am = V.dim(y, .9); sfx.play('redox'); const s = dir < 0 ? 1 : -1; V.rib([[x + s * 1.6, y, .6], [x + s * .8, y + 1.3, .8], [x - s * .8, y + 1.3, .8], [x - s * 1.6, y, .6]], EL, { w: .2, l: .3, len: .6 }); V.at(.16, () => { V.star(x, y, 2.8, W, .22); V.glow(x, y, 2.6, VIO, .25, .8); K.spark(V, 10, x, y, [EL, W, VIO]); }); V.am = 1; return true; }
  // 相手は右(x)、試薬は左。自己酸化還元は、同じ分子の2つが左右に分かれる
  const w = dir === 0 ? 2.2 : 2.7, xr = x + (dir === 0 ? w : w - .6), xl = x - w - (dir === 0 ? 0 : .6), ax = dir === -1 ? xr : xl, bx = dir === -1 ? xl : xr, n = main ? 7 : 4; sfx.play('eflow'); shade(V, (xl + xr) / 2, y + .4, 7.5, .6 + .055 * n);
  const D = .12, L = .34 + .055 * n, end = D + L;
  // わたす側（金）：電子がまわり、出ていくたびに暗くなる。受けとる側（紫）：ふくらんで帯電する
  V.prop(end, (q, G, t) => {
    const a = Math.min(1, q * 7), out = Math.max(0, Math.min(1, (t - D) / (.055 * n))), inn = Math.max(0, Math.min(1, (t - D - .34) / (.055 * n + .01)));
    G.sp(0, ax, y, .2, 2.9 * a * (1 - .55 * out), GOLD, .95); G.atom(ax, y, .7, .76 * a * (1 - .28 * out), [1, .56, .10].map(v => v * (1 - .6 * out)), { metal: .8, glow: 1.3 - out, rim: [2.4 * (1 - out), 1.3 * (1 - out), .3] });
    const left = Math.round(n * (1 - out)); for (let i = 0; i < left; i++) { const r = t * 9 + i / n * TAU; G.atom(ax + Math.cos(r) * 1.3 * a, y + Math.sin(r) * .56 * a, .8 + Math.sin(r) * .7, .18, [.30, .92, 1], { glow: 2, rim: [.6, 1.8, 2.2] }); }
    const s = 1 + .55 * inn; G.sp(0, bx, y, .2, 2.4 * a * s, VIO, .7 + .4 * inn); G.atom(bx, y, .7, .66 * a * s, [.36, .08, .85], { glow: .7 + 1.6 * inn, rim: [1.4 + 1.2 * inn, .4, 2.6] });
    if (inn > .05 && Math.random() < .45) { const r = R(TAU); V.arc([[bx, y, .8], [bx + Math.cos(r) * 1.9, y + Math.sin(r) * 1.6, .8]], EL, .12, .15); }
  }, null);
  V.at(D, () => electrons(V, ax, y, bx, y, n));
  V.at(end, () => {
    const wy = y + (y < -1.7 ? 2.3 : -1.75); word(V, '酸化された', ax, wy, [1, .80, .34], .98, 1.35); V.at(.1, () => word(V, '還元された', bx, wy, [.90, .74, 1], .98, 1.25));
    K.ink(V, ax, y, 2.6, [.62, .26, .03], .7, { vy: .8 }); K.smoke(V, 4, ax, y, [.5, .3, .12], { a: .35 }); K.spark(V, 10, ax, y, [GOLD, YEL]);
    if (!main) { V.star(bx, y, 2.6, W, .24); V.glow(bx, y, 2.6, VIO, .3, .8); return; }
    // 放電：受けとった側から稲妻が枝分かれし、紫の結晶が立つ
    sfx.play('redox'); K.fire(V, bx, y, 4.8, [.52, .16, 1], .7); V.glow(bx, y, 5.5, VIO, .28, .6); V.star(bx, y, 7, W, .32); K.spike(V, bx, y, 4.2, VIO, .28);
    for (let j = 0; j < 2; j++) V.at(j * .11, () => { for (let i = 0; i < 6; i++) { const r = i / 6 * TAU + R(-.3, .3) + j * .5, q = R(3.2, 5.2), P = [[bx, y, .8]]; for (let h = 1; h <= 3; h++) P.push([bx + Math.cos(r + R(-.28, .28)) * q * h / 3, y + Math.sin(r + R(-.28, .28)) * q * .72 * h / 3, .8]); V.arc(P, i % 2 ? EL : VIO, R(.24, .4), .34 - j * .1); } });
    for (let i = 0; i < 8; i++) K.cry(V, bx + R(-.5, .5), y - 1.1, R(1.9, 3.5), Math.PI / 2 + (i - 3.5) * .30, i % 2 ? [.62, .30, 1] : [.36, .80, 1], .85);
    V.burst(46, bx, y, { T: 2, cs: [EL, W, VIO, YEL], v0: 7, v1: 19, d: 3.4, l: .5, s0: .08, st: .07 }); g.shock(bx, y, 1.25); g.shake(.55); g.bgpow[sec] += .3;
  });
  if (main) V.rdl = [V.t, end]; return true;
}
