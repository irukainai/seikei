// 戦闘のシミュレーション。描画に依存しない（fx に演出の合図だけ送る）
import { at, aff, EFF } from './attr.js';
import { TRAIT } from './stages.js';
import { UNITS, FUSED, ENEMIES, PRODUCTS, WALLS, RX, RX2, rxBoost, rxMul, SEC, STAGES, SPECIALS, phaseAt, lvMul, PHASE } from './data.js';

export const EDGE = 13.4;
const NOP = new Proxy({}, { get: () => () => {} });
const ACID = { H: 1, HF: 1, H3PO4: 1, OXA: 1, AcOH: 1, Regia: 1 }, BASE = { OH: 1, NH3: 1, CaOH: 1, PhNH2: 1, CuNH3: 1, AlOH4: 1, ZnNH3: 1, AgNH3: 1 };
export const enzK = T => T >= 60 ? .22 : T < 0 ? .5 : .75 + .75 * Math.exp(-((T - 37) ** 2) / 260); // 酵素：37℃前後で最大、60℃以上で失活
export const BOSS = 2, EXT = .35, LEAP = .8, HEAVY = 2.8; // ボスの大きさの倍率、大きさに対する当たりの半径、飛びこみの秒数
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
let UID = 1;
// ノックバック：飛んでいるあいだは無敵で、狙われない。はねる回数は kb の数だけ。距離と時間の比は 体力の区切り：ふっとばす：ボス出現 ＝ 345:165:705、23:12:47フレーム（30fps）
const KB = { hp: [2.6, 23 / 30, [.667, .333]], proc: [1.25, 12 / 30, [1]], boss: [5.3, 47 / 30, [.46, .32, .22]] };
for (const k in KB) { const q = KB[k], w = q[2].map((d, i) => d * (1 - .2 * i)), W = w.reduce((a, b) => a + b); q.push(w.map(v => v / W)); }
// k（0〜1）の時点で、どれだけ進んだか（p）・何回目のはね（i）・そのはねの中の位置（q）・高さ（h）
export function hop(kind, k) {
  const [, T, d, w] = KB[kind]; let a = 0, p = 0; for (let i = 0; i < d.length; i++) { if (k < a + d[i] || i === d.length - 1) { const q = Math.min(1, (k - a) / d[i]), t = d[i] * T; return { p: p + w[i] * q, i, q, h: 16 * t * t * q * (1 - q) }; } a += d[i]; p += w[i]; }
}

// 個体の性質：巨大化した個体（big）、小さな個体（mini）、くせ（k）、ボスの体の大きさをあわせた強さ
export function variant(sp, v, half) {
  if (v && v.big) sp = { ...sp, size: sp.size * v.big, hp: sp.hp * v.hp, atk: sp.atk * 5, spd: Math.min(.55, sp.spd * .45), rng: (sp.rng || 1.6) + 1.6, kb: 3, kj: 900, boss: 1, area: 2.4, big: 1 }; else if (v && v.mini) sp = { ...sp, size: sp.size * .46, hp: sp.hp * .034, atk: sp.atk * .2, spd: Math.max(1.3, sp.spd * 2.6), rng: Math.max(1.5, sp.rng * .55), kb: 2, kj: 70, boss: 0, drops: 0, area: 0, mini: 1 }; else if (v && v.k) { const t = TRAIT[v.k]; sp = { ...sp, size: sp.size * t.size, hp: sp.hp * t.hp, atk: sp.atk * t.atk, spd: (sp.spd || 1.7) * t.spd, kj: Math.round(sp.kj * t.kj), int: (sp.int || 1.4) * (t.int || 1), tk: v.k }; }
  if (sp.boss && !half) { const q = v && v.big ? 1.5 : BOSS, d = sp.size * (q - 1); sp = { ...sp, size: sp.size + d, rng: sp.rng + d * EXT, area: Math.max(2.4, sp.area || 0) + .5, span: 1 }; } // ボスは体がとなりの段までまたがる（span）
  return sp;
}
export class Battle {
  constructor(stageNo, deck, own, special, fx = NOP, rnd = Math.random) {
    this.no = stageNo; this.st = STAGES[stageNo]; this.fx = fx; this.rnd = rnd;
    this.deck = deck.map(id => ({ id, cd: 0, lv: (own[id] || {}).lv || 1, plus: (own[id] || {}).plus || 0 }));
    this.special = special; this.charge = 0;
    this.units = []; this.shots = []; this.ions = []; this.waves = this.st.sp.map(s => ({ id: s[0], next: s[1], every: s[2], max: s[3], mag: s[4], tr: s[5] || 0, n: 0, o: s[6] || null, boss: !!(s[6] && s[6].big || ENEMIES[s[0]].boss && !(s[6] && s[6].mini)) })); this.nextBoss = 0;
    this.edge = this.st.len || EDGE; this.cap1 = this.st.cap || 16; { const L = this.st.lim; if (L) this.deck.forEach((s, i) => { s.ng = L.one && i > 0 || L.rar && UNITS[s.id].rar !== L.rar; }); }
    this.t = 0; this.T0 = this.st.T0 == null ? 25 : this.st.T0; this.T = this.T0; this.Tset = this.T0; this.cold = 0; // T0: その土地の気温
    this.e = this.st.e0 || 120; this.elv = 1;
    this.base = [{ hp: this.st.my || 1600 + stageNo * 420, x: -this.edge - 0.6 }, { hp: this.st.base, x: this.edge + 0.6 }];
    this.base.forEach(b => { b.max = b.hp; b.hit = 0; });
    this.over = 0; this.kills = 0; this.log = new Map(); this.bossOut = false; this.stop = 0;
    this.comboT = 0;
  }
  get rate() { return (15 + this.elv * 6.5) * (this.st.er || 1); }
  get cap() { return 350 + this.elv * 260; }
  get upCost() { return this.elv >= 8 ? 0 : 60 + this.elv * 70; }
  get speedByT() { return clamp(1 + (this.T - 25) / 420, 0.72, 1.35); }

  upgrade() { const c = this.upCost; if (c && this.e >= c) { this.e -= c; this.elv++; this.fx.upgrade(this.elv); return true; } return false; }
  spec(id) { return UNITS[id] || FUSED[id] || ENEMIES[id] || PRODUCTS[id]; }

  make(id, team, x, o = {}) {
    const sp = variant(this.spec(id), o.v, o.half);
    const mul = o.mul || 1, sec = o.sec != null ? o.sec : phaseAt(id, this.T);
    const u = {
      uid: UID++, id, sp, team, x, sec, y: SEC[sec].y, y0: 0, z: (this.rnd() - 0.5) * 2.6, oy: (this.rnd() - 0.5) * 0.7, mul,
      max: Math.round((o.hp || sp.hp) * mul), atk: (o.atk != null ? o.atk : sp.atk) * mul, cd: 0.3 + this.rnd() * 0.3,
      int: sp.int || 1.4, rng: sp.rng || 1.6, spd: (sp.spd || 1.7) * (0.94 + this.rnd() * 0.12), kbn: sp.kb || 0,
      mode: 'spawn', mt: 0, age: 0, a: 0, flash: 0, mark: 0, markT: 0, slow: 0, slowT: 0, weakT: 0, stun: 0, tr: 0, life: o.life || 0, prod: !!o.life,
      heat: 0, frost: 0, tick: 0, seed: this.rnd() * 10, home: phaseAt(id, 25), rush: 1,
    };
    if (sp.span) { u.oy *= .3; u.z = -1.8; } u.hp = u.max; u.y = this.yOf(u, sec);
    this.units.push(u); return u;
  }
  yOf(u, sec) { const S = u.sp.size || 1.6; return SEC[sec].y + (sec === 2 ? -1.55 + S * (u.sp.span ? .47 : .52) : u.oy - (u.sp.span && !sec ? Math.max(0, SEC[0].y + S * .45 - 5.5) : 0)); }
  // u のいる段と sec の差。またがっている段は 0
  gap(u, sec) { return Math.max(0, Math.abs(u.sec - sec) - (u.sp.span || 0)); }
  rad(u) { return u.sp.span ? u.sp.size * EXT : 0; }
  // 攻撃が当たる点。大きなボスには、体の手前のふちに当たる
  contact(x, y, e) { const q = this.rad(e); if (!q) return [e.x, e.y]; const d = e.x - x; return [e.x - Math.sign(d) * Math.min(Math.abs(d), q * .72), clamp(y, e.y - q * .7, e.y + q * .7)]; }
  // ボスの登場：拠点の奥から飛びこみ、着地の衝撃で味方をふっとばす。n体なら、間をあけずに次々と降りてくる
  enter(u, j, n) { const q = this.edge / EDGE, g = Math.min(3.4, 8.6 / Math.max(1, n - 1)) * q; u.mode = 'leap'; u.mt = -.35 - j * .42; u.lx = this.edge + 8; u.lx1 = this.edge - 3.2 * q - (n - 1 - j) * g; u.x = u.lx; u.z = -1.8 - j % 3 * 1.4; }

  deploy(i) {
    const s = this.deck[i]; if (!s || s.ng || s.cd > 0 || this.over) return false;
    const sp = UNITS[s.id]; if (this.e < sp.cost || this.full(sp)) return false;
    this.e -= sp.cost; s.cd = sp.cd; s.cdm = sp.cd;
    const u = this.make(s.id, 0, -this.edge - 0.2, { mul: lvMul(s.lv, s.plus) });
    this.fx.spawn(u); return true;
  }
  count(team) { let n = 0; for (const u of this.units) if (u.team === team && !u.wall && !(team === 0 && u.sp.tank)) n++; return n; }
  // 出撃の上限。反応で生まれた分子や、倒れた分子は数えない
  full(sp) { if (sp.tank) return this.tanks() >= 16; let n = 0; for (const u of this.units) if (u.team === 0 && !u.wall && !u.sp.tank && !u.prod && !u.half && u.hp > 0 && !u.dead) n++; return n >= 36; }
  tanks() { let n = 0; for (const u of this.units) if (u.team === 0 && u.sp.tank && !u.prod && !u.half && u.hp > 0) n++; return n; }

  setTemp(T) { this.Tset = clamp(T, -100, 200); }

  react(rx, x, y, key, src, u) { // src=攻撃した分子 u=当てた相手
    const first = !this.log.has(key); this.log.set(key, (this.log.get(key) || 0) + 1);
    this.fx.reaction(rx, x, y, key, first, src, u);
  }

  wall(kind, x) {
    const w = WALLS[kind]; let same = this.units.find(u => u.wall === kind && Math.abs(u.x - x) < 2.4);
    if (same) { same.hp = Math.min(same.max * 1.4, same.hp + w.hp * 0.5); same.life = 14; same.flash = 0.6; return; }
    if (this.units.filter(u => u.wall).length > 5) return;
    const m = 1 + this.no * 0.35;
    const u = { uid: UID++, id: kind, wall: kind, sp: { size: w.size, tint: w.col, kb: 0 }, team: 0, x: clamp(x, -12, 12), sec: 2, z: (this.rnd() - 0.5) * 1.2, oy: 0, mul: 1,
      max: w.hp * m, hp: w.hp * m, atk: 0, cd: 0, int: 1, rng: 0, spd: 0, kbn: 0, mode: 'fall', mt: 0, age: 0, a: 0, flash: 0, mark: 0, markT: 0, slow: 0, slowT: 0, stun: 0, tr: 0, life: 14, heat: 0, frost: 0, tick: 0, seed: this.rnd() * 10 };
    u.y1 = this.yOf(u, 2); u.y = 0.6; this.units.push(u); this.fx.wall(u);
  }
  product(ids, t) {
    if (!ids || t.team !== 1) return;
    for (const id of ids) {
      if (this.units.filter(u => u.prod).length > 8) return;
      const u = this.make(id, 0, t.x, { hp: 90 + t.max * 0.22, atk: 16 + Math.min(t.atk * 0.45, 90), life: 15 });
      const to = u.sec; u.sec = to; u.y0 = t.y; u.y = t.y; u.mode = 'trans'; u.mt = 0; this.fx.product(u, t.sec, to);
    }
  }
  ion(kind, x) {
    const c = this.ions.find(i => i.k === kind && Math.abs(i.x - x) < 1.6);
    if (c) { c.t = 0; return; }
    if (this.ions.length > 9) this.ions.shift();
    this.ions.push({ k: kind, x, t: 0, life: 9, z: (this.rnd() - 0.5) * 2, seed: this.rnd() * 9 });
  }

  aoe(x, sec, r, dmg, o = {}) {
    for (const u of this.units) {
      if (u.team !== 1 || u.hp <= 0 || u === o.skip) continue;
      const ds = this.gap(u, sec); if (ds > (o.span || 0)) continue;
      const d = Math.max(0, Math.abs(u.x - x) - this.rad(u)); if (d > r) continue;
      this.damage(u, dmg * (ds ? 0.5 : 1) * (1 - 0.35 * d / (r + 0.8)), o);
      if (o.heat) u.heat = Math.max(u.heat, o.heat);
    }
    const b = this.base[1]; if (b.x - x < r * 0.8 && !o.nobase) this.hitBase(1, dmg * 0.5);
  }
  damage(u, d, o = {}) {
    if (u.hp <= 0 || u.mode === 'kb' || u.mode === 'leap' || u.mode === 'trans' && u.mt < 0.15 || u.inv > this.t) return;
    if (u.sp.def) d *= 1 - u.sp.def; if (u.sp.dual && u.sec === 2) d *= .65; if (u.form === 'n2o4') d *= .7;
    if (u.sp.hard && !o.chem) d *= u.sp.hard === 2 ? (u.heat > 0 ? 1.15 : 0.32) : 0.6;
    else if (u.sp.hard === 2) d *= u.heat > 0 ? 1.5 : 0.4;
    if (u.sec === 2 && u.home !== 2 && u.sp.job) d *= 0.85;
    if (u.id === 'hg') d *= u.sec === 2 ? 1.4 : .75; // 水銀：液体は攻撃を受け流し、固まると受け流せない
    const before = u.hp; u.hp -= d; u.flash = 1; if (u.imm && u.hp < u.max * .3) u.hp = u.max * .3; // imm: チュートリアル中は倒れない
    if (u.kbn > 0 && u.hp > 0) {
      const step = u.max / (u.kbn + 1), n = h => Math.ceil(h / step - 1e-6); if (n(before) > n(u.hp) && this.knock(u, 'hp') && u.sp.drops && !u.half) this.bead(u);
    }
    if (u.hp <= 0) this.die(u, o);
  }
  // のけぞって後ろへ飛ぶ。攻撃の途中なら取り消し、着地したらすぐ攻撃しなおせる
  knock(u, kind) {
    if (u.hp <= 0 || u.wall || u.mode === 'trans' || u.mode === 'kb' || u.mode === 'leap') return false;
    u.mode = 'kb'; u.mt = 0; u.tr = 0; u.kk = kind; u.kd = KB[kind][1]; u.kp = 0; u.ki = 0; if (u.wind > 0) { u.wind = 0; u.cd = 0; } u.tgt = null; u.a = 0; this.fx.kb(u); return true;
  }
  bead(u) { // 水銀の粒に分かれる
    for (let i = 0; i < u.sp.drops; i++) { const n = this.make('hg', 1, clamp(u.x - 1 - i * .8, 1.4 - this.edge, this.edge), { mul: 1, sec: u.sec, hp: u.max * .035, atk: u.sp.atk * .22, half: 1 }); n.half = 1; n.sp = { ...u.sp, boss: 0, span: 0, size: 1.15, spd: 2.4, kb: 1, area: 0, rng: 1.6, kj: 60, drops: 0 }; n.spd = 2.2 + this.rnd() * .5; n.int = 1.2; n.rng = 1.6; n.kbn = 1; n.y = n.y0 = this.yOf(n, n.sec); n.mode = 'walk'; n.inv = this.t + .3; }
  }
  die(u, o) {
    u.dead = true; let fly = !(o && o.chem) && !u.sp.boss && u.mode !== 'trans';
    if (u.team === 1) {
      this.kills++; const au = this.units.find(a => a.sp.rich && a.team === 0 && a.hp > 0 && Math.abs(a.x - u.x) < 7); if (au && u.sp.kj) this.fx.rich(au, u); this.e = Math.min(this.cap, this.e + (u.sp.kj || 0) * Math.sqrt(u.mul) * (au ? au.sp.rich : 1));
      if (u.id === 'phenol' && this.T <= 7) this.azo(u);
      if (o && o.prod) this.product(o.prod, u);
    } else if (u.id === 'etoh' && o && o.by && o.by.sp.dehyd) {
      fly = false; const n = this.make('c2h4', 0, u.x, { mul: u.mul }); n.y = u.y; n.y0 = u.y; n.mode = 'trans'; this.react(RX2.dehyd, u.x, u.y, '*dehyd'); this.fx.product(n, u.sec, 0);
    }
    else if (u.id === 'nacl' && !u.prod) { // へき開：イオン結晶は決まった面で割れる
      fly = false;
      if (u.half) { if (this.ions.filter(i => i.k === 'Cl').length < 3) this.ion('Cl', u.x); }
      else if (this.units.length < 70) for (const dx of [-.45, .45]) { const n = this.make('nacl', 0, u.x + dx, { mul: u.mul, sec: u.sec, hp: u.sp.hp * .38, atk: u.sp.atk * .5 }); n.half = 1; n.sp = { ...u.sp, size: u.sp.size * .68 }; n.y = n.y0 = this.yOf(n, n.sec); n.mode = 'walk'; n.inv = this.t + .25; n.pin = this.t + 1; }
    }
    else if (u.sp.morph && !u.gone) { fly = false; this.morph(u, o); }
    else if (u.sp.wallOut && !u.gone) { fly = false; this.react(RX2.aloh3, u.x, u.y, '*aloh3'); this.wall(u.sp.wallOut, u.x); }
    else if (u.id === 'tnt' && !u.lit2) { this.boomT(u, .6); return; }
    else if (u.id === 'glucose' && !u.prod && !u.kid) {
      fly = false;
      if (o && o.by && o.by.sp.dehyd) this.react(RX2.carbon, u.x, u.y, '*carbon');
      else { this.react(RX2.ferment, u.x, u.y, '*ferment'); for (const dx of [-.5, .5]) { const n = this.make('etoh', 0, u.x + dx, { mul: u.mul }); n.y = u.y; n.y0 = u.y; if (n.sec !== u.sec) { n.mode = 'trans'; n.mt = 0; } this.fx.product(n); } this.product(['co2'], { team: 1, x: u.x, y: u.y, max: u.max, atk: u.atk, sec: u.sec }); }
    }
    this.fx.die(u, fly);
  }
  // 倒れると別の物質に変わる（加水分解、けん化、ATP→ADP→AMP）
  morph(u, o) {
    const sp = u.sp, L = sp.morph; this.react(RX2[sp.mk], u.x, u.y, '*' + sp.mk); if (sp.mk === 'atp' || sp.mk === 'adp') this.e = Math.min(this.cap, this.e + 30);
    const out = L.map((id, i) => { const n = this.make(id, 0, clamp(u.x + (L.length > 1 ? (i - .5) * 1.1 : 0), -this.edge, this.edge), { mul: u.mul * (sp.mh && sp.mh < 1 ? sp.mh : 1) }); if (sp.mh && sp.mh < 1) { n.sp = { ...n.sp, size: n.sp.size * .72 }; n.kid = 1; } n.y = n.y0 = u.y; n.inv = this.t + .5; n.pin = this.t + 1.2; if (n.sec !== u.sec) { n.mode = 'trans'; n.mt = 0; } else n.mode = 'walk'; n.cd = .5; return n; });
    this.fx.morph(u, out);
  }
  // TNT：導火線 → 大爆発（m は威力の倍率）
  boomT(u, m = 1) {
    if (u.lit2) return; u.lit2 = 1; u.dead = true; u.hp = 0; this.react(RX2.tnt, u.x, u.y, '*tnt'); this.fx.tnt(u, m); const A = u.sp.area;
    for (const e of [...this.units]) if (e.team === 1 && e.hp > 0 && Math.abs(e.x - u.x) - this.rad(e) < A) { const ds = this.gap(e, u.sec), k = (1 - .4 * Math.max(0, Math.abs(e.x - u.x) - this.rad(e)) / A) * (ds === 0 ? 1 : ds === 1 ? .75 : .55); e.heat = Math.max(e.heat, 4); this.damage(e, u.atk * m * k * Math.max(1, this.aff(u, e)), { chem: 1 }); if (!e.sp.boss) this.knock(e, 'hp'); }
    if (this.base[1].x - u.x < A) this.hitBase(1, u.atk * m * .8); this.product(['n2', 'h2o'], { team: 1, x: u.x, y: u.y, max: u.max, atk: u.atk * .1, sec: u.sec });
  }
  get bossUp() { for (const u of this.units) if (u.team === 1 && u.sp.boss && u.hp > 0 && !u.dead) return true; return false; }
  get bossLeft() { let n = 0; for (const w of this.waves) if (w.boss) n += w.max - w.n; for (const u of this.units) if (u.team === 1 && u.sp.boss && u.hp > 0 && !u.dead) n++; return n; }
  get barrier() { return this.base[1].hp < this.base[1].max * 0.72 && this.bossLeft > 0; }
  hitBase(team, d) { const b = this.base[team]; if (this.over) return; if (team === 1 && this.barrier) { this.fx.barrier(); return; } b.hp = Math.max(0, b.hp - d); b.hit = 1; this.fx.base(team); if (b.hp <= 0) { this.over = team === 1 ? 1 : -1; this.fx.end(this.over); } }

  // 相性 × 特効（攻撃側 src、受ける側 u）
  aff(src, u) {
    if (u.wall || src.wall) return 1; let m = aff(at(src.id), at(u.id)); const e = EFF[src.id], d = EFF[u.id];
    if (e && e.k === 'super' && at(u.id).some(a => e.vs.includes(a))) m *= e.m;
    if (d && d.k === 'tough' && at(src.id).some(a => d.vs.includes(a))) m *= d.m;
    if (m !== 1) this.fx.aff(u, m, at(src.id)[0]); return m;
  }
  // 妨害：止める・遅くする・攻撃力を下げる・ふっとばす・白熱させる
  inflict(src, u) {
    const e = EFF[src.id]; if (!e || !e.p || u.hp <= 0 || u.wall || !at(u.id).some(a => e.vs.includes(a)) || this.rnd() > e.p) return; const k = u.sp.boss ? .35 : 1;
    if (e.k === 'stop') u.stun = Math.max(u.stun, e.t * k); else if (e.k === 'slow') { u.slow = Math.max(u.slow, .5 * (k < 1 ? .5 : 1)); u.slowT = Math.max(u.slowT, e.t); } else if (e.k === 'weak') u.weakT = Math.max(u.weakT, e.t * (k < 1 ? .6 : 1));
    else if (e.k === 'heat') u.heat = Math.max(u.heat, e.t); else if (e.k === 'kb' && u.sp.boss) return;
    this.fx.inflict(u, e.k, at(src.id)[0]); return e.k === 'kb';
  }
  // 味方の攻撃が敵に当たったとき
  chem(u, re, dmg, src) {
    if (u.mode === 'kb' || u.mode === 'leap') return; const push = src && u.mode !== 'trans' && this.inflict(src, u); this.chem1(u, re, dmg, src); if (push) this.knock(u, 'proc');
  }
  chem1(u, re, dmg, src) {
    const am = src ? this.aff(src, u) : 1, raw = dmg;
    let rx = (RX[u.id] || {})[re], key = u.id + '+' + re;
    if (u.id === 'diamond' && re === 'O3' && u.heat > 0) { rx = RX2.burnO3; key = '*burnO3'; }
    if (u.id === 'i2' && re === 'OH' && this.units.some(a => a.team === 0 && a.id === 'etoh' && Math.abs(a.x - u.x) < 6)) { rx = RX2.iodoform; key = '*iodoform'; }
    if (!rx) {
      dmg *= am;
      if (ACID[re] || BASE[re]) {
        const m = ACID[re] ? 1 : 2;
        if (u.mark && u.mark !== m) { const q = re === 'NH3' || u.markR === 'NH3' ? 'neutralN' : re === 'PhNH2' || u.markR === 'PhNH2' ? 'neutralA' : 'neutral'; u.mark = 0; this.react(RX2[q], u.x, u.y, '*' + q, src, u); const b = rxBoost(RX2[q]); this.damage(u, dmg * 2 * b, { chem: 1 }); this.aoe(u.x, u.sec, 3.2, raw * 1.5 * b, { chem: 1, span: 1, skip: u }); return; }
        u.mark = m; u.markT = 5; u.markR = re;
      }
      return this.damage(u, dmg);
    }
    const k = rx.k, b = rxBoost(rx), D = dmg * rxMul(rx) * (k === 'passive' ? 1 : Math.max(1, am)), x = u.x, y = u.y, sec = u.sec;
    this.react(rx, x, y, key, src, u);
    this.damage(u, D, { chem: 1, prod: rx.p });
    if (k === 'neutral') this.aoe(x, sec, 3.4, dmg * 1.3 * b, { chem: 1, span: 1, skip: u });
    else if (k === 'redox') this.chain(u, dmg * 0.9 * b, 4);
    else if (k === 'explode') this.aoe(x, sec, 3.0, dmg * 1.1 * b, { chem: 1, span: 1, skip: u });
    else if (k === 'thermite') { this.aoe(x, sec, 2.8, dmg * 1.2, { chem: 1, skip: u, heat: 3 }); u.heat = Math.max(u.heat, 4); }
    else if (k === 'gas') { this.aoe(x, sec, 2.2, dmg * 0.6 * b, { chem: 1, skip: u }); }
    if (rx.w) this.wall(rx.w, x - 0.6); if (rx.hold && u.hp > 0) u.stun = Math.max(u.stun, rx.hold * (u.sp.boss ? .35 : 1));
    if (rx.ion) this.ion(rx.ion, x);
  }
  chain(from, dmg, n) {
    const hit = new Set([from]); let cur = from; const path = [[from.x, from.y, from.z]];
    for (let i = 0; i < n; i++) {
      let best = null, bd = 6.5;
      for (const u of this.units) if (u.team === 1 && u.hp > 0 && u.mode !== 'kb' && u.mode !== 'leap' && !hit.has(u)) { const d = Math.hypot(u.x - cur.x, (u.y - cur.y) * 0.8); if (d < bd) { bd = d; best = u; } }
      if (!best) break; hit.add(best); path.push([best.x, best.y, best.z]); this.damage(best, dmg, { chem: 1 }); best.stun = Math.max(best.stun, best.sp.boss ? 0.1 : 0.45); cur = best;
    }
    this.fx.chain(path);
  }

  land(s) {
    const x = s.tx, re = s.re; let tgt = s.tg && s.tg.hp > 0 && !s.tg.dead && s.tg.mode !== 'kb' ? s.tg : null;
    if (!tgt && !s.base && !s.area) { let bd = 1.5; for (const u of this.units) if (u.team !== s.team && u.hp > 0 && !u.wall && this.gap(u, s.sec) === 0 && u.mode !== 'kb' && u.mode !== 'trans' && u.mode !== 'leap') { const d = Math.max(0, Math.abs(u.x - x) - this.rad(u)); if (d < bd) { bd = d; tgt = u; } } } // 狙った相手が飛んでいたら、そばにいる敵に当たる
    this.fx.impact(s);
    if (s.team === 1) {
      if (s.base) return this.hitBase(0, s.dmg);
      const H = this.units.filter(u => u.team === 0 && u.hp > 0 && (u === tgt || s.area && Math.abs(u.sec - s.sec) <= (s.src.sp.span || 0) && Math.abs(u.x - x) < s.area)); if (s.src.sp.span) this.fx.smash(s.src, H, x); for (const u of H) this.damage(u, s.dmg * this.aff(s.src, u) * (u.sp.vest ? .5 : 1), { by: s.src });
      return;
    }
    // 場に残ったイオンとの反応
    for (let i = this.ions.length - 1; i >= 0; i--) {
      const c = this.ions[i]; if (Math.abs(c.x - x) > 2.3) continue; let k = null;
      if (c.k === 'Cl' && re === 'Ag') k = 'agcl'; else if (c.k === 'Cu' && (re === 'OH' || re === 'CaOH')) k = 'cuoh2'; else if (c.k === 'Fe' && (re === 'OH' || re === 'NH3' || re === 'CaOH')) k = 'feoh3'; else if (c.k === 'Cu' && re === 'NH3') k = 'cunh3'; else if (c.k === 'Fe' && re === 'FeCN') k = 'pruss';
      if (!k) continue; const rx = RX2[k]; this.ions.splice(i, 1); this.react(rx, c.x, 0, '*' + k);
      if (rx.w) this.wall(rx.w, c.x);
      if (k === 'pruss') { this.aoe(c.x, 1, 4.4, s.dmg * 2, { chem: 1, span: 2 }); for (const u of this.units) if (u.team === 1 && u.hp > 0 && Math.abs(u.x - c.x) < 4.4) u.stun = Math.max(u.stun, u.sp.boss ? .8 : 2.4); }
      if (k === 'cunh3') { this.aoe(c.x, 1, 4.2, s.dmg * 3, { chem: 1, span: 2 }); for (const u of this.units) if (u.team === 1 && Math.abs(u.x - c.x) < 4.2) { u.slow = 0.5; u.slowT = 4; } }
      break;
    }
    if (re === 'H' || re === 'Regia') this.ion('Cl', x); if (s.src.sp.leave) this.ion(s.src.sp.leave, x);
    if (s.src.sp.delay) { // 閉じこめてから、遅れて大きな一撃
      const q = s.src.sp, L = () => this.units.filter(u => u.team === 1 && u.hp > 0 && !u.dead && this.gap(u, s.sec) === 0 && Math.abs(u.x - x) - this.rad(u) < q.area); for (const u of L()) if (u.mode !== 'trans') u.stun = Math.max(u.stun, (q.delay + .15) * (u.sp.boss ? .35 : 1));
      this.later(q.delay, () => { for (const u of L()) this.chem(u, re, s.dmg, s.src); if (s.base || this.base[1].x - x < q.area * .6) this.hitBase(1, s.dmg); }); return;
    }
    if (s.base) return this.hitBase(1, s.dmg);
    if (tgt) this.chem(tgt, re, s.dmg, s.src);
    if (s.area) for (const u of this.units) if (u.team === 1 && u !== tgt && u.hp > 0 && this.gap(u, s.sec) === 0 && Math.abs(u.x - x) - this.rad(u) < s.area) this.chem(u, re, s.dmg * 0.7, s.src);
  }

  strike(u, tg) {
    const sp = u.sp; let d = u.atk * (u.weakT > 0 ? .5 : 1) * (u.pw || 1);
    if (u.team === 0) { if (sp.enz) d *= enzK(this.T); if (u.form === 'cuso4w') d *= 1.5; if (sp.pay && !tg.isBase) { this.e = Math.min(this.cap, this.e + sp.pay); this.fx.pay(u, sp.pay); } if (u.id === 'ag2cro4') this.mohr(u, tg, d); }
    if (sp.beam) { // 狙った段をまっすぐ貫く光線
      const sec = tg.sec, x1 = u.x + sp.rng + 1.5, hn = u.id === 'ne' && this.units.find(a => a.team === 0 && a.id === 'he' && a.hp > 0 && Math.abs(a.x - u.x) < 5), L = this.units.filter(e => e.team === 1 && e.hp > 0 && this.gap(e, sec) === 0 && e.mode !== 'trans' && e.mode !== 'kb' && e.mode !== 'leap' && e.x > u.x - .6 && e.x < x1).sort((a, b) => a.x - b.x), end = this.base[1].x < x1; if (hn) { d *= 1.6; if (!(u.rest > this.t)) { u.rest = this.t + 8; this.react(RX2.hene, u.x, u.y, '*hene'); } } this.fx.beam(u, tg, L, end ? this.base[1].x : x1, hn); let k = 1;
      for (const e of L) { this.chem(e, sp.re, d * k, u); k = Math.max(.5, k * .86); } if (end) this.hitBase(1, d * (tg.isBase ? 1 : .5)); return;
    }
    if (sp.shot || sp.role === 'shot') {
      const base = tg.isBase, [tx, ty] = base ? [tg.x, SEC[u.sec].y] : this.contact(u.x, u.y, tg), dist = Math.abs(tx - u.x);
      for (let n = 0; n < (sp.burst || 1); n++) { const s = { uid: UID++, re: sp.shot || sp.re, team: u.team, x: u.x, y: u.y + 0.2, z: u.z, x0: u.x, y0: u.y + 0.2, z0: u.z, tx, ty, tz: base ? 0 : tg.z, sec: base ? u.sec : tg.sec, tg: base ? null : tg, base, t: -n * .45, dur: 0.25 + (dist + Math.abs(ty - u.y)) / 15, arc: 0.5 + dist * 0.07, dmg: d, area: sp.area || 0, src: u };
      this.shots.push(s); if (!n) this.fx.shoot(u, s); } return;
    }
    if (sp.fuse) { if (!u.lit) { u.lit = this.t; u.hold = 1; this.fx.fuse(u, sp.fuse); this.later(sp.fuse, () => { if (u.hp > 0 && !u.dead) this.boomT(u); }); } return; }
    if (sp.role === 'bomb') {
      const o2 = this.units.find(a => a.team === 0 && a.id === 'o2' && a.hp > 0 && Math.abs(a.x - u.x) < 3.5);
      let m = 1; if (o2) { o2.dead = true; o2.hp = 0; m = 2.6; this.react(RX2.knall, u.x, u.y, '*knall'); this.fx.knallHeat && 0; }
      u.dead = true; u.hp = 0; this.fx.bomb(u, m);
      const list = this.units.filter(e => e.team === 1 && e.hp > 0 && Math.abs(e.x - (tg.isBase ? u.x : tg.x)) - (e === tg ? 0 : this.rad(e)) < sp.area * (m > 1 ? 1.6 : 1) && (tg.isBase || e === tg || this.gap(e, tg.sec) <= (m > 1 ? 1 : 0)));
      for (const e of list) { if (m > 1 && e.id === 'diamond') e.heat = 7; this.chem(e, 'H2', d * m * (e === tg ? 1 : 0.6), u); }
      if (tg.isBase) this.hitBase(1, d * m); return;
    }
    // 近距離
    if (tg.isBase) { this.fx.melee(u, tg.x - Math.sign(tg.x) * 0.3, u.y); return this.hitBase(1 - u.team, d * (sp.siege || 1)); }
    this.fx.melee(u, ...this.contact(u.x, u.y, tg)); const reach = e => Math.max(0, this.gap(e, u.sec) - (sp.span || 0));
    const list = sp.pierce ? this.units.filter(e => e.team !== u.team && e.hp > 0 && this.gap(e, u.sec) === 0 && e.mode !== 'trans' && e.x + this.rad(e) > u.x - 1 && e.x - this.rad(e) < u.x + u.rng + .6) : sp.area ? this.units.filter(e => e.team !== u.team && e.hp > 0 && (!reach(e) || sp.cross && e.sec === tg.sec) && (e === tg || Math.abs(e.x - tg.x) - this.rad(e) < sp.area)) : [tg]; if (sp.span) this.fx.smash(u, list, tg.x);
    for (const e of list) {
      if (u.team === 0) {
        if (sp.re && !u.prod) this.chem(e, sp.re, d, u); else this.damage(e, d * this.aff(u, e));
        if (sp.slow) { e.slow = sp.slow * (e.sp.boss ? 0.5 : 1); e.slowT = 2.5; }
        if (sp.push && !e.sp.boss) e.x += sp.push * (e.sp.hard ? 0.4 : 1);
      } else this.damage(e, d * (sp.dehyd && e.sp.org ? 1.3 : 1) * this.aff(u, e), { by: u });
    }
  }

  // クロム酸銀：足もとのCl⁻をAgClに変える
  mohr(u, tg, d) { const i = this.ions.findIndex(c => c.k === 'Cl' && Math.abs(c.x - u.x) < 3.6); if (i < 0) return; const c = this.ions[i]; this.ions.splice(i, 1); this.react(RX2.mohr, c.x, SEC[u.sec].y, '*mohr'); this.wall('agcl', c.x); this.aoe(c.x, u.sec, 3.2, d * 2, { chem: 1, span: 1 }); }

  target(u) {
    const dir = u.team ? -1 : 1, sp = u.sp; let best = null, bd = 1e9;
    const cross = sp.cross || sp.shot && (sp.boss || u.team === 0);
    for (const e of this.units) {
      if (e.team === u.team || e.hp <= 0 || e.mode === 'leap' || e.mode === 'spawn' && e.team === 1 && e.mt < 0.2) continue;
      const ds = Math.max(0, this.gap(e, u.sec) - (sp.span || 0)); if (ds && !cross) continue; if (e.mode === 'trans' || e.mode === 'kb') continue;
      let dx = (e.x - u.x) * dir; const half = (e.sp.size || 1.5) * EXT; if (dx < -Math.max(1.6, e.sp.span ? half : 0)) continue;
      const d = Math.max(0, Math.abs(dx) - half) + (sp.role === 'bomb' ? 0 : ds * 1.3); if (d <= u.rng && d < bd) { bd = d; best = e; }
    }
    if (best) return best;
    const b = this.base[1 - u.team]; if ((b.x - u.x) * dir <= u.rng + 0.5) return { isBase: true, x: b.x, y: u.y, z: 0, sec: u.sec };
    return null;
  }

  useSpecial() {
    if (this.charge < 1 || this.over) return false; this.charge = 0; const k = this.special, pow = 1 + this.no * 0.55 + (this.spLv || 0);
    this.fx.special(k);
    if (k === 'thermite') { this.react(RX2.thermite, 0, SEC[2].y, '*thermite'); this.lava = { x: .4 - this.edge, dmg: 420 * pow, hit: new Set() }; }
    if (k === 'knall') { this.react(RX2.knall, 0, SEC[0].y, '*knall'); this.later(0.35, () => { for (const u of this.units) if (u.team === 1 && this.gap(u, 0) === 0) { this.damage(u, 480 * pow, { chem: 1 }); if (u.mode !== 'trans' && !u.sp.boss) u.x += 1.6; } for (const u of this.units) if (u.id === 'diamond') u.heat = 6; }); this.later(1.3, () => { for (const u of this.units) if (u.team === 0 && u.sec === 1 && !u.wall) { u.hp = Math.min(u.max, u.hp + u.max * 0.45); this.fx.heal(u); } }); }
    if (k === 'daniell') { this.react(RX2.daniell, 0, SEC[1].y, '*daniell'); this.later(0.4, () => { for (const u of this.units) if (u.team === 1) { this.damage(u, 250 * pow, { chem: 1 }); u.stun = u.sp.boss ? 1.2 : 2.6; } this.hitBase(1, 150 * pow); }); }
    if (k === 'ln2') { this.cold = 5; for (const u of this.units) if (u.team === 1) { u.stun = u.sp.boss ? 2 : 4; u.frost = 4; this.damage(u, 130 * pow, { chem: 1 }); } }
    return true;
  }
  sodium(u) { // 融けたナトリウムが水に触れる
    u.hp = 0; u.dead = true; this.react(RX2.nawater, u.x, u.y, '*nawater'); this.fx.bomb(u, 2); this.aoe(u.x, 1, 3.8, u.atk * 1.8, { chem: 1, span: 1 });
    for (const e of this.units) if (e.team === 1 && e.hp > 0 && Math.abs(e.x - u.x) < 3.8 && !e.mark) { e.mark = 2; e.markT = 5; e.markR = 'OH'; } this.product(['h2'], { team: 1, x: u.x, y: u.y, max: u.max, atk: u.atk, sec: 1 });
  }
  // 5℃以下でアニリンと塩酸がそろっているとき、倒したフェノールから染料をつくる
  azo(u) {
    const A = this.units.filter(a => a.team === 0 && a.hp > 0 && !a.wall && Math.abs(a.x - u.x) < 9), an = A.find(a => a.id === 'aniline'), hc = A.find(a => a.id === 'hcl'); if (!an || !hc || this.units.filter(a => a.id === 'azo' && a.team === 0).length > 2) return;
    this.react(RX2.diazo, an.x, an.y, '*diazo'); this.react(RX2.coupling, u.x, u.y, '*coupling'); const n = this.make('azo', 0, u.x - .4, { mul: an.mul, life: 30 }); n.prod = false; n.y = n.y0 = u.y; if (n.sec !== u.sec) { n.mode = 'trans'; n.mt = 0; } this.fx.product(n, u.sec, n.sec);
  }
  later(t, f) { (this.q = this.q || []).push({ t: this.t + t, f }); }

  step(dt) {
    if (this.stop > 0) { this.stop -= dt; return; }
    this.t += dt;
    if (this.q) this.q = this.q.filter(e => e.t > this.t || (e.f(), false));
    if (this.over) { this.move(dt, true); return; }
    // 資源と温度
    const away = Math.abs(this.Tset - this.T0); this.e = Math.min(this.cap, this.e + this.rate * dt);
    if (away > 4) { this.e -= dt * (3 + away * 0.075); if (this.e <= 0) { this.e = 0; this.Tset = this.T0; this.fx.tempOut(); } }
    let goal = this.Tset, sp = 55; if (this.cold > 0) { this.cold -= dt; goal = -100; sp = 260; }
    this.T += clamp(goal - this.T, -sp * dt, sp * dt);
    const wasC = this.charge; this.charge = Math.min(1, this.charge + dt / 38); if (wasC < 1 && this.charge >= 1) this.fx.ready();
    for (const s of this.deck) if (s.cd > 0) s.cd = Math.max(0, s.cd - dt);
    // 敵の出現
    // tr つきの群れは、敵拠点のHPがその割合を切ったときに増援として出る
    for (const w of this.waves) if (w.tr && this.base[1].hp < this.base[1].max * w.tr) { w.tr = 0; w.next = this.t + w.next; this.fx.wave(); }
    const calm = !this.bossUp && this.t >= this.nextBoss, low = this.base[1].hp < this.base[1].max * .72;
    for (const w of this.waves) if (!w.tr && w.n < w.max && (w.boss ? this.t >= w.next || low && calm : this.t >= w.next && this.count(1) < this.cap1)) {
      if (w.boss && this.t < this.nextBoss) continue; w.n++; w.next = this.t + (w.every || 1e9) * (0.85 + this.rnd() * 0.3);
      if (w.boss) { // 同じ組（g）のボスは、いっせいに飛びこんでくる
        const G = w.o && w.o.g ? this.waves.filter(q => q.boss && q.o && q.o.g && (q === w || q.n < q.max)) : [w], L = G.map(q => { if (q !== w) q.n++; q.next = 1e9; const u = this.make(q.id, 1, this.edge + 8, { mul: q.mag, v: q.o }); return u; });
        L.forEach((u, j) => this.enter(u, j, L.length)); this.nextBoss = this.t + 5; this.bossOut = true; this.boss = L[0]; this.fx.boss(L[0], L.length); break;
      } const u = this.make(w.id, 1, this.edge + 0.2, { mul: w.mag, v: w.o }); this.fx.spawn(u);
    }
    if (this.boss && (this.boss.dead || this.boss.hp <= 0)) { const n = this.units.find(u => u.team === 1 && u.sp.boss && u.hp > 0 && !u.dead); if (n) this.boss = n; }
    // 溶けた鉄の波
    if (this.lava) { const L = this.lava; L.x += 15 * dt; for (const u of this.units) if (u.team === 1 && this.gap(u, 2) === 0 && !L.hit.has(u) && u.x - this.rad(u) < L.x) { L.hit.add(u); u.heat = 7; this.damage(u, L.dmg * (u.id === 'diamond' ? 1 : 1), { chem: 1 }); } if (L.x > this.edge + .6) { this.hitBase(1, L.dmg * 0.5); this.lava = null; } }
    this.combos(dt); this.move(dt, false);
    for (const c of this.ions) {
      c.t += dt; if (c.k === 'Fe') for (const u of this.units) if (u.id === 'phenol' && u.sec === 1 && Math.abs(u.x - c.x) < 1.4 && u.stun <= 0 && !u.fe) { u.fe = 1; u.stun = 3; this.react(RX2.fephenol, u.x, u.y, '*fephenol'); this.damage(u, u.max * 0.3, { chem: 1 }); }
    }
    this.ions = this.ions.filter(c => c.t < c.life);
    for (const s of this.shots) {
      s.t += dt / s.dur; if (s.t < 0) { s.x0 = s.x = s.src.x; s.y0 = s.y = s.src.y + .2; continue; } if (s.tg && s.tg.hp > 0) { [s.tx, s.ty] = this.contact(s.x0, s.y0, s.tg); s.tz = s.tg.z; s.sec = s.tg.sec; }
      const k = Math.min(1, s.t); s.px = s.x; s.py = s.y; s.x = s.x0 + (s.tx - s.x0) * k; s.y = s.y0 + (s.ty - s.y0) * k + Math.sin(Math.PI * k) * s.arc; s.z = s.z0 + (s.tz - s.z0) * k;
      if (s.t >= 1) { s.done = true; this.land(s); }
    }
    // 空中でぶつかる酸と塩基
    this.shots = this.shots.filter(s => !s.done);
    this.units = this.units.filter(u => !u.dead);
    for (const b of this.base) b.hit = Math.max(0, b.hit - dt * 3);
  }

  combos(dt) {
    this.comboT -= dt; if (this.comboT > 0) return; this.comboT = 0.4;
    const A = this.units.filter(u => u.team === 0 && !u.wall && u.hp > 0 && u.mode !== 'trans' && u.mode !== 'spawn' && !u.prod);
    const near = (a, b, r) => a.sec === b.sec && Math.abs(a.x - b.x) < r;
    for (const a of A) if (a.id === 'etoh' && !a.used) for (const b of A) if (b.id === 'acoh' && !b.used && near(a, b, 1.5)) {
      a.used = b.used = 1; this.merge([a, b], 'etoac', 'ester'); const w = this.make('h2o', 0, a.x - 0.6, { hp: 200, atk: 14, life: 15 }); this.fx.product(w, a.sec, w.sec); return;
    }
    for (const a of A) if (a.id === 'aniline' && !a.used) for (const b of A) if (b.id === 'acoh' && !b.used && near(a, b, 1.5)) { a.used = b.used = 1; this.merge([a, b], 'acetanilide', 'amide'); return; }
    for (const a of A) if (a.id === 'naclo' && !(a.rest > this.t)) for (const b of A) if (b.id === 'hcl' && near(a, b, 1.4)) { // まぜるな危険：敵も味方も傷つく事故
      a.rest = this.t + 9; const x = (a.x + b.x) / 2; this.react(RX2.chlorine, x, a.y, '*chlorine'); this.fx.toxic(x, a.y);
      for (const u of [...this.units]) if (u.hp > 0 && !u.wall && Math.abs(u.sec - a.sec) <= 1 && Math.abs(u.x - x) < 3) this.damage(u, u.team ? a.atk * 1.1 : u.max * .22, { chem: 1 }); return;
    }
    for (const a of A) if (a.id === 'regia' && !(a.rest > this.t)) for (const b of A) if ((b.id === 'au' || b.id === 'pt') && Math.abs(a.sec - b.sec) < 2 && Math.abs(a.x - b.x) < 1.8) { // 王水は金も白金も溶かす
      a.rest = this.t + 12; const key = b.id === 'au' ? 'aurum' : 'platin'; this.react(RX2[key], b.x, b.y, '*' + key); this.damage(b, b.max * .22, { chem: 1 }); this.aoe(b.x + 1, b.sec, 5, a.atk * 1.1, { chem: 1, span: 1 }); return;
    }
    const y = A.filter(u => u.id === 'c2h2' && !u.used); for (const a of y) { const g = y.filter(b => near(a, b, 2.4)).slice(0, 3); if (g.length === 3) { g.forEach(u => u.used = 1); this.merge(g, 'benzene', 'trimer'); return; } }
    for (const a of A) if (a.id === 'glucose' && !(a.rest > this.t)) { const o = this.units.find(u => u.id === 'o2' && u.team === 0 && u.hp > 0 && Math.abs(u.x - a.x) < 5); if (o) { o.hp = 0; o.dead = true; a.rest = this.t + 4; this.e = Math.min(this.cap, this.e + 160); a.hp = Math.min(a.max, a.hp + a.max * .3); this.react(RX2.resp, a.x, a.y, '*resp'); this.fx.heal(a); return; } }
    if (this.T >= 150) for (const a of A) if (a.id === 'n2' && !a.used) for (const b of A) if (b.id === 'h2' && !b.used && near(a, b, 2.2)) { // 高温でアンモニア合成
      a.used = b.used = 1; this.merge([a, b], 'nh3', 'haber'); const n = this.make('nh3', 0, a.x - .8, { mul: Math.max(a.mul, b.mul) }); n.y = n.y0 = a.y; n.mode = 'walk'; this.fx.product(n, a.sec, n.sec); return;
    }
    const vc = A.filter(u => u.id === 'vc' && !u.used); for (const a of vc) { const g = vc.filter(b => near(a, b, 2.2)).slice(0, 3); if (g.length === 3) { g.forEach(u => u.used = 1); this.merge(g, 'pvc', 'pvc'); return; } }
    for (const a of A) if (a.id === 'rubber' && !a.vul) { const o = this.units.find(u => u.id === 's8' && u.team === 0 && u.hp > 0 && Math.abs(u.x - a.x) < 5); if (o) { o.hp = 0; o.dead = true; a.vul = 1; a.pw = 2.6; a.max = Math.round(a.max * 1.9); a.hp = a.max; a.sp = { ...a.sp, size: a.sp.size * 1.18, def: .2 }; this.react(RX2.vulc, a.x, a.y, '*vulc'); this.fx.heal(a); return; } }
    const e = A.filter(u => u.id === 'c2h4' && !u.used);
    for (const a of e) { const g = e.filter(b => near(a, b, 2.0)).slice(0, 3); if (g.length === 3) { g.forEach(u => u.used = 1); this.merge(g, 'pe', 'poly'); return; } }
    for (const a of e) { const w = this.units.find(u => u.team === 0 && u.id === 'h2o' && u.sec === 0 && !u.used && u.hp > 0 && u.mode !== 'trans' && Math.abs(u.x - a.x) < 1.6); if (w) { a.used = w.used = 1; this.merge([a, w], 'etoh', 'hydra'); return; } }
  }
  merge(list, id, key) {
    const x = list.reduce((s, u) => s + u.x, 0) / list.length, y = list[0].y, mul = Math.max(...list.map(u => u.mul));
    list.forEach(u => { u.dead = true; u.hp = 0; });
    const n = this.make(id, 0, x, { mul }); n.y = y; n.y0 = y; if (n.sec !== list[0].sec) { n.mode = 'trans'; n.mt = 0; } else { n.mode = 'walk'; }
    n.flash = 1; this.react(RX2[key], x, y, '*' + key); this.fx.merge(list, n);
  }

  move(dt, idle) {
    const byT = this.speedByT, pts = this.units.filter(u => u.sp.aura && u.team === 0 && u.hp > 0);
    for (const u of this.units) {
      if (u.hp <= 0) continue;
      u.age += dt; u.mt += dt; u.flash = Math.max(0, u.flash - dt * 5); u.a = Math.max(0, u.a - dt * 2.6);
      u.heat = Math.max(0, u.heat - dt); u.frost = Math.max(0, u.frost - dt);
      if (u.markT > 0 && (u.markT -= dt) <= 0) u.mark = 0; if (u.slowT > 0 && (u.slowT -= dt) <= 0) u.slow = 0; if (u.weakT > 0) u.weakT -= dt;
      if (u.life && u.age > u.life) { u.hp = 0; u.dead = true; this.fx.fade(u); continue; }
      if (u.wall) { if (u.mode === 'fall') { const k = Math.min(1, u.mt / 0.55); u.y = 0.6 + (u.y1 - 0.6) * k * k; if (k >= 1) { u.mode = 'idle'; this.fx.land(u); } } continue; }
      if (u.heat > 0 && u.team === 1 && u.id === 'diamond') { u.tick += dt; if (u.tick > 0.5) { u.tick = 0; this.damage(u, u.max * 0.004, { chem: 1 }); const o = this.units.find(a => a.id === 'o2' && a.team === 0 && a.hp > 0 && Math.abs(a.x - u.x) < 7); if (o) { o.hp = 0; o.dead = true; this.react(RX2.burnO2, u.x, u.y, '*burnO2'); this.damage(u, u.max * 0.05, { chem: 1 }); } } }
      if (u.id === 'mh' && u.team === 1 && this.T > -80) { u.tick += dt; if (u.tick > .5) { u.tick = 0; if (this.t - (u.said || -9) > 7) { u.said = this.t; this.react(RX2.hydrate, u.x, u.y, '*hydrate'); } this.damage(u, u.max * .0095 * clamp((this.T + 80) / 100, .1, 2.2), { chem: 1 }); } }
      if (u.id === 'hg' && u.team === 1) { u.tick += dt; if (u.tick > .6) { u.tick = 0; const o = this.units.find(a => a.id === 's8' && a.team === 0 && a.hp > 0 && Math.abs(a.x - u.x) < 6); if (o) { o.hp = 0; o.dead = true; this.react(RX2.hgs, u.x, u.y, '*hgs'); this.damage(u, u.half || u.sp.mini ? u.max : u.max * .05, { chem: 1 }); } } }
      if (u.id === 'dna' && u.team === 0 && u.mode === 'walk') { // 温めるとほどけ、冷ますとそれぞれが鋳型になって2組に増える
        if (!u.melt && this.T >= 92) { u.melt = 1; this.react(RX2.melt, u.x, u.y, '*melt'); this.fx.melt(u); }
        else if (u.melt && this.T <= 65) { u.melt = 0; this.fx.melt(u); if (this.units.filter(a => a.id === 'dna' && a.hp > 0).length < 4) { this.react(RX2.pcr, u.x, u.y, '*pcr'); const n = this.make('dna', 0, u.x - .9, { mul: u.mul }); n.hp = u.hp = Math.min(u.max, u.hp * .5 + u.max * .25); n.y = n.y0 = u.y; n.mode = 'walk'; n.pin = this.t + 2; this.fx.copy(u, n); } }
      }
      if (u.team === 0 && u.hp > 0) {
        if (u.sp.gain) { this.e = Math.min(this.cap, this.e + u.sp.gain * dt); }
        if (u.sp.slowAura && u.mode !== 'spawn') { u.tick += dt; if (u.tick > .4) { u.tick = 0; for (const e of this.units) if (e.team === 1 && e.hp > 0 && Math.abs(e.x - u.x) < u.sp.slowAura && Math.abs(e.sec - u.sec) < 2) { e.slow = Math.max(e.slow, e.sp.boss ? .15 : .35); e.slowT = Math.max(e.slowT, .8); } } }
        if (u.id === 'no2') { const f = this.T < 21 ? 'n2o4' : ''; if (f !== (u.form || '')) { u.form = f; if (u.mode !== 'spawn') this.react(RX2.n2o4, u.x, u.y, '*n2o4'); } }
        if (u.id === 'cuso4') { const f = this.T >= 150 ? 'cuso4w' : ''; if (f !== (u.form || '')) { u.form = f; if (f) this.react(RX2.dehydr, u.x, u.y, '*dehydr'); this.fx.hydr(u); } }
        if (u.sp.enz) { if (!u.den && this.T >= 60) { u.den = 1; this.react(RX2.denat, u.x, u.y, '*denat'); } else if (u.den && this.T < 50) u.den = 0; }
      }
      // 状態変化
      const want = phaseAt(u.id, this.T);
      if (want !== u.sec && u.sp.role !== 'bomb' && u.mode !== 'trans' && u.mode !== 'spawn' && u.mode !== 'kb' && u.mode !== 'leap' && !(u.pin && this.t < u.pin)) {
        const from = u.sec; u.sec = want; u.mode = 'trans'; u.mt = 0; u.y0 = u.y; u.tr = 0; u.pin = this.t + 2; this.fx.phase(u, from, want);
      }
      if (u.mode === 'trans') {
        const k = Math.min(1, u.mt / 0.85), e = k * k * (3 - 2 * k), y1 = this.yOf(u, u.sec); u.y = u.y0 + (y1 - u.y0) * e; if (k >= 1) { u.mode = 'walk'; u.cd = 0.25; if (u.id === 'na' && u.sec === 1) this.sodium(u); } continue;
      }
      if (u.mode === 'spawn') { if (u.mt > 0.45) u.mode = 'walk'; else { u.x += (u.team ? -1 : 1) * dt * 2.2; continue; } }
      if (u.mode === 'leap') {
        const k = clamp(u.mt / LEAP, 0, 1); u.x = u.lx + (u.lx1 - u.lx) * k; if (k >= 1) { u.mode = 'walk'; u.mt = 0; u.cd = .8; this.fx.slam(u); for (const a of this.units) if (a.team === 0 && !a.wall && a.x > u.x - 6.5) this.knock(a, 'boss'); } continue;
      }
      if (u.mode === 'kb') {
        const [L, T] = KB[u.kk], k = Math.min(1, u.mt / T), q = hop(u.kk, k); u.x = clamp(u.x + (u.team ? 1 : -1) * (q.p - u.kp) * L, -this.edge, this.edge); u.kp = q.p; u.cd -= dt;
        if (q.i > u.ki) { u.ki = q.i; this.fx.bound(u, q.i); } if (k >= 1) { u.mode = 'walk'; u.mt = 0; this.fx.bound(u, q.i + 1); } continue;
      }
      if (u.stun > 0) { u.stun -= dt; continue; }
      if (idle || u.hold) continue;
      const dir = u.team ? -1 : 1; let as = byT * (1 - u.slow), ms = byT * (1 - u.slow) * (u.sec === 0 ? 1.12 : u.sec === 2 && u.home !== 2 ? 0.85 : 1);
      if (u.sp.fast) { if (u.sp.hop) ms *= (u.age * 2.3 + u.seed) % 1 < .34 ? 2.5 : .23; if (u.id === 'he') ms *= byT; }
      if (u.sp.dual && u.sec === 1) { ms *= 1.6; as *= 1.5; }
      if (u.team === 0) for (const p of pts) if (p !== u && Math.abs(p.x - u.x) < p.sp.aura) { as *= 1.4; u.cat = 1; break; } else u.cat = 0;
      if (u.sp.aura) { // 白金：過酸化水素を分解
        u.cd -= dt; if (u.cd <= 0) { u.cd = u.int; const t = this.units.find(e => e.team === 1 && e.id === 'h2o2' && e.hp > 0 && Math.abs(e.x - u.x) < u.sp.aura); if (t) { u.a = 1; this.react(RX.h2o2.Pt, t.x, t.y, 'h2o2+Pt'); this.damage(t, 130 * u.mul, { chem: 1, prod: RX.h2o2.Pt.p }); } }
        const ahead = this.units.some(e => e.team === 1 && e.x - u.x < u.rng && e.x > u.x - 1), lead = this.units.reduce((m, a) => a.team === 0 && a !== u && !a.wall ? Math.max(m, a.x) : m, -99);
        if (!ahead && u.x < lead - 1.5 && u.x < this.edge - 1.4) u.x += dt * u.spd * ms; continue;
      }
      u.cd -= dt * as;
      if (u.wind > 0) { u.wind -= dt * as; if (u.wind <= 0) { u.wind = 0; const tg = u.tgt && (u.tgt.isBase || u.tgt.hp > 0 && !u.tgt.dead && u.tgt.mode !== 'kb') ? u.tgt : this.target(u); if (tg) this.strike(u, tg); u.tgt = null; } continue; }
      const tg = this.target(u);
      if (tg) {
        u.idle = 1; if (u.sp.role === 'bomb' && !tg.isBase && !u.sp.fuse) { if (this.gap(tg, u.sec)) u.sec = tg.sec; const cy = this.contact(u.x, u.y, tg)[1]; u.y += (cy - u.y) * Math.min(1, dt * 9); u.x += dt * 5; if (Math.abs(u.x - tg.x) - this.rad(tg) * .8 > 1.1) continue; }
        if (u.cd <= 0) { const hv = u.int >= HEAVY && !u.team; u.cd = u.int; u.wind = hv ? .46 : .16; u.a = hv ? 1.9 : 1; u.tgt = tg; } // 間隔の長い味方は、ためてから重い一撃を入れる
      } else { u.idle = 0; u.x += dir * u.spd * ms * dt; u.x = clamp(u.x, -this.edge, this.edge); }
    }
  }
}

// 自動プレイ（バランス確認用）。seed付き乱数で再現できる
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// 平均的な人間を模したボット：欲しい分子を決めて貯金し、前衛と後衛を混ぜ、反応できる試薬を優先する
export function autoplay(no, deck, own, special, { seed = 1, max = 420, dt = 1 / 30, hot, lag = 1 } = {}) {
  const r = mulberry(seed), b = new Battle(no, deck, own, special, undefined, r);
  if (hot === undefined) hot = no === 5 && deck.includes('h2o') ? 110 : null;
  let think = 0, want = -1, wantT = 0, bossAt = null, bossDead = null, midT = null, heating = false;
  const buy = i => { if (b.deploy(i)) { want = -1; return true; } return false; };
  while (!b.over && b.t < max) {
    b.step(dt);
    if (b.bossOut && bossAt == null) bossAt = b.t;
    if (bossAt != null && bossDead == null && (b.boss.dead || b.boss.hp <= 0)) bossDead = b.t;
    if (midT == null && b.units.some(u => u.team === 1 && u.x < 0)) midT = b.t;
    think -= dt; if (think > 0) continue; think = (0.35 + r() * 0.3) * lag; // lag: 反応の遅さ（初心者は4くらい）
    const foes = b.units.filter(u => u.team === 1 && u.hp > 0), mine = b.units.filter(u => u.team === 0 && !u.wall && !u.prod && u.hp > 0);
    const near = foes.reduce((m, u) => Math.min(m, u.x), 99), danger = near < 7.4 - b.edge, bossUp = bossAt != null && bossDead == null;
    if (b.charge >= 1 && (foes.length >= 3 || bossUp || danger && foes.length)) b.useSpecial();
    if (hot != null && bossUp) {
      if (!heating && b.e > 220) heating = true; else if (heating && b.e < 40) heating = false;
      b.setTemp(heating ? hot : b.T0);
    } else if (heating) { heating = false; b.setTemp(b.T0); }
    // エネルギーレベルは早めに上げる
    if (b.upCost && !danger) {
      if (b.elv < 3 && mine.length >= b.elv) { if (b.upgrade()) continue; if (b.upCost - b.e < 90) continue; }
      else if (b.elv < 6 && mine.length >= 4 && (b.e > b.upCost + 150 || b.e >= b.cap * 0.9)) { if (b.upgrade()) continue; }
    }
    const n = {}; mine.forEach(u => n[u.id] = (n[u.id] || 0) + 1);
    const front = mine.filter(u => u.sp.role === 'melee').length, back = mine.filter(u => u.sp.role === 'shot').length;
    const score = i => {
      const id = b.deck[i].id, sp = UNITS[id], sec = phaseAt(id, b.T);
      let react = 0; for (const e of foes) if ((RX[e.id] || {})[sp.re] && (sp.cross || e.sec === sec)) react += e.sp.boss ? 2 : 1;
      let v = r() * 1.5 + Math.min(3, react) * 0.9 + sp.cost / 500 - (n[id] || 0) * 0.8;
      if (sp.role === 'melee') {
        const here = foes.filter(e => e.sec === sec).length, guard = mine.filter(u => u.sp.role === 'melee' && u.sec === sec).length;
        v += here ? 1.2 + Math.max(-1.5, Math.min(2.5, here * 0.8 - guard)) : foes.length ? -1 : 0;
      } else if (sp.role === 'shot') v += front ? Math.max(-1, Math.min(2.5, (front + 1) * 0.8 - back)) : -0.5;
      else if (sp.role === 'bomb') v += react || foes.length >= 4 ? 0.8 : -3;
      else if (sp.role === 'aura') v += !n[id] && mine.length >= 3 ? 2.5 : -4;
      return v;
    };
    const ok = i => !b.deck[i].ng && UNITS[b.deck[i].id].cost <= b.cap, ready = i => !b.deck[i].ng && b.deck[i].cd <= 0 && UNITS[b.deck[i].id].cost <= b.e;
    const all = b.deck.map((s, i) => i);
    // 押し込まれたら、すぐ出せるものを出す
    if (danger || !mine.length && foes.length) {
      const c = all.filter(ready).map(i => [score(i), i]).sort((p, q) => q[0] - p[0]);
      if (c.length) buy(c[0][1]);
      continue;
    }
    if (want < 0 || b.t - wantT > 8 || b.deck[want].cd > 2) {
      const c = all.filter(i => ok(i) && b.deck[i].cd <= 1.5).map(i => [score(i), i]).sort((p, q) => q[0] - p[0]);
      want = c.length ? c[0][1] : -1; wantT = b.t;
    }
    if (want >= 0 && ready(want)) buy(want);
    else if (b.e >= b.cap * 0.95) { const c = all.filter(ready); if (c.length) buy(c[Math.floor(r() * c.length)]); }
  }
  let total = 0; for (const v of b.log.values()) total += v;
  return { win: b.over, t: Math.round(b.t), my: Math.round(100 * b.base[0].hp / b.base[0].max), foe: Math.round(100 * b.base[1].hp / b.base[1].max), rx: b.log.size, total, keys: [...b.log.keys()], bossAt: bossAt && Math.round(bossAt), kill: bossDead && Math.round(bossDead - bossAt), mid: midT && Math.round(midT), boss: b.boss ? Math.round(100 * Math.max(0, b.boss.hp) / b.boss.max) : null };
}
