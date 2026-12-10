// 広目天（東大寺戒壇堂 四天王像を模したフィギュア）の距離関数モデル
// 座標: x=像の左手側(見る人の右), y=上, z=正面。単位はおよそ 1 = 像の高さの半分強。
const { sqrt, abs, min, max, sin, cos, atan2, PI } = Math;

export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp = (a, b, t) => a + (b - a) * t;

// ---- value noise ----
function hash(i, j, k) { let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let fx = x - i, fy = y - j, fz = z - k;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const a = lerp(lerp(hash(i, j, k), hash(i + 1, j, k), fx), lerp(hash(i, j + 1, k), hash(i + 1, j + 1, k), fx), fy);
  const b = lerp(lerp(hash(i, j, k + 1), hash(i + 1, j, k + 1), fx), lerp(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), fx), fy);
  return lerp(a, b, fz) * 2 - 1;
}
export const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.03, y * 2.03, z * 2.03) * 0.28 + noise(x * 4.1, y * 4.1, z * 4.1) * 0.17;

// ---- primitives ----
const sph = (x, y, z, c, r) => sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) - r;
function ellRaw(px, py, pz, rx, ry, rz) {
  const k0 = sqrt((px / rx) ** 2 + (py / ry) ** 2 + (pz / rz) ** 2);
  const k1 = sqrt((px / (rx * rx)) ** 2 + (py / (ry * ry)) ** 2 + (pz / (rz * rz)) ** 2);
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -min(rx, ry, rz);
}
const ell = (x, y, z, c, r) => ellRaw(x - c[0], y - c[1], z - c[2], r[0], r[1], r[2]);
// 回転付き楕円体 (deg: z回転, y回転)
function EL(c, r, rz = 0, ry = 0, rx = 0) {
  const a = rz * PI / 180, b = ry * PI / 180, g = rx * PI / 180;
  const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), cg = cos(g), sg = sin(g);
  // M = Rz*Ry*Rx ; local = M^T (p-c)
  const m = [
    [ca * cb, ca * sb * sg - sa * cg, ca * sb * cg + sa * sg],
    [sa * cb, sa * sb * sg + ca * cg, sa * sb * cg - ca * sg],
    [-sb, cb * sg, cb * cg],
  ];
  return (x, y, z) => {
    const px = x - c[0], py = y - c[1], pz = z - c[2];
    return ellRaw(m[0][0] * px + m[1][0] * py + m[2][0] * pz, m[0][1] * px + m[1][1] * py + m[2][1] * pz, m[0][2] * px + m[1][2] * py + m[2][2] * pz, r[0], r[1], r[2]);
  };
}
// round cone (iq)
function RC(a, b, r1, r2) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, srr = Math.sign(rr);
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const yy = px * bx + py * by + pz * bz, zz = yy - l2;
    const qx = px * l2 - bx * yy, qy = py * l2 - by * yy, qz = pz * l2 - bz * yy;
    const x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2;
    const k = srr * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(yy) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
    return (sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
  };
}
// 軸周りのトーラス (波打ち可)
function TOR(c, axis, R, r, wav = 0, wn = 0) {
  const u = norm(axis); let t = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const e1 = norm(cross(u, t)), e2 = cross(u, e1);
  return (x, y, z) => {
    const px = x - c[0], py = y - c[1], pz = z - c[2];
    const al = px * u[0] + py * u[1] + pz * u[2];
    const a1 = px * e1[0] + py * e1[1] + pz * e1[2], a2 = px * e2[0] + py * e2[1] + pz * e2[2];
    const rad = sqrt(a1 * a1 + a2 * a2);
    let d = sqrt((rad - R) ** 2 + al * al) - r;
    if (wav) { const ang = atan2(a2, a1); d -= wav * sin(ang * wn) * clamp((rad - R + r) / (2 * r), 0, 1); }
    return d;
  };
}
// 楕円の距離 (近似)
function ed2(px, pz, rx, rz) { const k0 = sqrt((px / rx) ** 2 + (pz / rz) ** 2); const k1 = sqrt((px / (rx * rx)) ** 2 + (pz / (rz * rz)) ** 2); return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -min(rx, rz); }
const ELT = (x, y, z, cx, cy, cz, Rx, Rz, r) => sqrt(ed2(x - cx, z - cz, Rx, Rz) ** 2 + (y - cy) ** 2) - r;
// 折れ線チューブ
function TUBE(pts, r1, r2 = r1) {
  const segs = []; const n = pts.length - 1;
  for (let i = 0; i < n; i++) segs.push(RC(pts[i], pts[i + 1], lerp(r1, r2, i / n), lerp(r1, r2, (i + 1) / n)));
  return (x, y, z) => { let d = 1e9; for (const s of segs) { const v = s(x, y, z); if (v < d) d = v; } return d; };
}
// 2D 凸多角形の距離
function poly2(pts) {
  return (px, py) => {
    let d = -1e9;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      let nx = b[1] - a[1], ny = -(b[0] - a[0]); const l = Math.hypot(nx, ny); nx /= l; ny /= l;
      d = max(d, (px - a[0]) * nx + (py - a[1]) * ny);
    }
    return d;
  };
}
// 境界箱チェック
function boxDist(x, y, z, b) {
  const dx = max(b[0] - x, 0, x - b[3]), dy = max(b[1] - y, 0, y - b[4]), dz = max(b[2] - z, 0, z - b[5]);
  return sqrt(dx * dx + dy * dy + dz * dz);
}
const M = 0.05; // 境界箱マージン
function bounded(b, f) { const bb = [b[0] - M, b[1] - M, b[2] - M, b[3] + M, b[4] + M, b[5] + M]; return (x, y, z) => { const o = boxDist(x, y, z, bb); return o > 0 ? o + M * 0.5 : f(x, y, z); }; }

// ================= HEAD =================
const headParts = {
  cran: EL([0, 1.628, -0.006], [0.074, 0.088, 0.088]),
  jaw: EL([0, 1.538, 0.02], [0.061, 0.072, 0.064]),
  chin: EL([0, 1.48, 0.046], [0.03, 0.022, 0.026]),
  cheekL: EL([0.045, 1.574, 0.05], [0.022, 0.017, 0.022]),
  cheekR: EL([-0.045, 1.574, 0.05], [0.022, 0.017, 0.022]),
  jawL: EL([0.05, 1.512, 0.012], [0.02, 0.036, 0.03]),
  jawR: EL([-0.05, 1.512, 0.012], [0.02, 0.036, 0.03]),
  browL: EL([0.029, 1.61, 0.074], [0.027, 0.009, 0.013], 16, -18),
  browR: EL([-0.029, 1.61, 0.074], [0.027, 0.009, 0.013], -16, 18),
  browKnot: EL([0, 1.604, 0.08], [0.009, 0.01, 0.008]),
  sockL: EL([0.028, 1.589, 0.079], [0.02, 0.011, 0.012], 8, -15),
  sockR: EL([-0.028, 1.589, 0.079], [0.02, 0.011, 0.012], -8, 15),
  eyeL: EL([0.028, 1.588, 0.071], [0.015, 0.0095, 0.012], 0, -15),
  eyeR: EL([-0.028, 1.588, 0.071], [0.015, 0.0095, 0.012], 0, 15),
  lidL: EL([0.029, 1.595, 0.072], [0.017, 0.0045, 0.011], 14, -15),
  lidR: EL([-0.029, 1.595, 0.072], [0.017, 0.0045, 0.011], -14, 15),
  nose: RC([0, 1.597, 0.084], [0, 1.554, 0.098], 0.0078, 0.0125),
  wingL: EL([0.013, 1.55, 0.086], [0.0105, 0.009, 0.009]),
  wingR: EL([-0.013, 1.55, 0.086], [0.0105, 0.009, 0.009]),
  foldL: RC([0.021, 1.556, 0.081], [0.034, 1.522, 0.071], 0.0055, 0.004),
  foldR: RC([-0.021, 1.556, 0.081], [-0.034, 1.522, 0.071], 0.0055, 0.004),
  lipU: EL([0, 1.526, 0.084], [0.022, 0.0065, 0.008]),
  lipD: EL([0, 1.513, 0.081], [0.017, 0.0075, 0.008]),
  mouthL: EL([0.011, 1.5185, 0.088], [0.014, 0.0016, 0.012], 14),
  mouthR: EL([-0.011, 1.5185, 0.088], [0.014, 0.0016, 0.012], -14),
  mustL: RC([0.007, 1.535, 0.092], [0.031, 1.514, 0.077], 0.0048, 0.0028),
  mustR: RC([-0.007, 1.535, 0.092], [-0.031, 1.514, 0.077], 0.0048, 0.0028),
  goatee: RC([0, 1.499, 0.08], [0, 1.468, 0.069], 0.0062, 0.004),
  earL: EL([0.075, 1.585, 0.004], [0.012, 0.028, 0.018], 0, 20),
  earR: EL([-0.075, 1.585, 0.004], [0.012, 0.028, 0.018], 0, -20),
  hair: EL([0, 1.642, -0.012], [0.08, 0.082, 0.094]),
  knot0: RC([0, 1.69, -0.012], [0, 1.725, -0.01], 0.034, 0.027),
  knotT1: TOR([0, 1.706, -0.011], [0, 1, 0.08], 0.032, 0.0075),
  knotT2: EL([0, 1.74, -0.01], [0.037, 0.026, 0.035]),
  crest0: EL([0, 1.774, -0.006], [0.018, 0.027, 0.018], 0, 0, -8),
  crestL: EL([0.021, 1.766, -0.006], [0.012, 0.022, 0.014], -36),
  crestR: EL([-0.021, 1.766, -0.006], [0.012, 0.022, 0.014], 36),
  crestF: EL([0, 1.762, 0.022], [0.013, 0.019, 0.011], 0, 0, 30),
  orn: EL([0, 1.668, 0.084], [0.011, 0.011, 0.007]),
  neck: RC([0, 1.37, -0.006], [0, 1.505, 0.0], 0.05, 0.045),
  throat: EL([0, 1.46, 0.03], [0.03, 0.03, 0.02]),
};
function headRaw(x, y, z) {
  const P = headParts;
  let d = P.cran(x, y, z);
  d = smin(d, P.jaw(x, y, z), 0.035);
  d = smin(d, P.chin(x, y, z), 0.02);
  d = smin(d, min(P.cheekL(x, y, z), P.cheekR(x, y, z)), 0.02);
  d = smin(d, min(P.jawL(x, y, z), P.jawR(x, y, z)), 0.02);
  d = smin(d, smin(P.neck(x, y, z), P.throat(x, y, z), 0.02), 0.03);
  // 眼窩
  d = smax(d, -min(P.sockL(x, y, z), P.sockR(x, y, z)), 0.008);
  d = smin(d, min(P.eyeL(x, y, z), P.eyeR(x, y, z)), 0.004);
  d = smin(d, min(P.lidL(x, y, z), P.lidR(x, y, z)), 0.004);
  // 眉（しかめる）
  d = smin(d, min(P.browL(x, y, z), P.browR(x, y, z)), 0.01);
  d = smin(d, P.browKnot(x, y, z), 0.01);
  const furrow = min(RCcache.fur1(x, y, z), RCcache.fur2(x, y, z));
  d = smax(d, -furrow, 0.003);
  d = smin(d, P.nose(x, y, z), 0.012);
  d = smin(d, min(P.wingL(x, y, z), P.wingR(x, y, z)), 0.006);
  d = smax(d, -min(sph(x, y, z, [0.008, 1.543, 0.094], 0.0035), sph(x, y, z, [-0.008, 1.543, 0.094], 0.0035)), 0.002);
  d = smin(d, min(P.foldL(x, y, z), P.foldR(x, y, z)), 0.008);
  d = smin(d, min(P.lipU(x, y, z), P.lipD(x, y, z)), 0.005);
  d = smax(d, -min(P.mouthL(x, y, z), P.mouthR(x, y, z)), 0.002);
  d = smin(d, min(P.mustL(x, y, z), P.mustR(x, y, z)), 0.004);
  d = smin(d, P.goatee(x, y, z), 0.005);
  d = smin(d, min(P.earL(x, y, z), P.earR(x, y, z)), 0.01);
  // 髪
  const hl = 1.6 + 0.045 * max(z, 0) / 0.09 - 0.1 * max(-z, 0) / 0.09 - 0.01 * abs(x) / 0.08;
  let hair = smax(P.hair(x, y, z), hl - y, 0.01);
  const phi = atan2(x, z + 0.02);
  hair += 0.00028 * sin(phi * 24 + (y - 1.6) * 30);
  d = smin(d, hair, 0.006);
  // 鉢巻
  const bandY = 1.656 + 0.014 * z / 0.09;
  d = smin(d, ELT(x, y, z, 0, bandY, -0.01, 0.08, 0.094, 0.0042), 0.003);
  d = smin(d, P.orn(x, y, z), 0.004);
  // 髻
  let k = P.knot0(x, y, z);
  k = smin(k, P.knotT2(x, y, z), 0.012);
  k = smin(k, P.knotT1(x, y, z), 0.004);
  k = smin(k, P.crest0(x, y, z), 0.01);
  k = smin(k, min(P.crestL(x, y, z), P.crestR(x, y, z)), 0.01);
  k = smin(k, P.crestF(x, y, z), 0.008);
  k += 0.0003 * sin(atan2(x, z) * 12 + y * 50);
  d = smin(d, k, 0.012);
  return d;
}
const RCcache = {
  fur1: RC([0.006, 1.597, 0.09], [0.004, 1.618, 0.086], 0.0022, 0.0018),
  fur2: RC([-0.006, 1.597, 0.09], [-0.004, 1.618, 0.086], 0.0022, 0.0018),
};
export const HEAD_BOX = [-0.11, 1.36, -0.13, 0.11, 1.86, 0.14];
export const headSDF = bounded(HEAD_BOX, headRaw);

// ================= BODY =================
// --- 腕・手 ---
function makeArm(sg, S, E, W, rodA, rodB, rodR, H) {
  const pS = [sg * 0.214, 1.378, -0.012], pE = [sg * 0.257, 1.17, -0.02];
  const ax = norm(sub(pE, pS));
  const upper = RC(S, E, 0.05, 0.045);
  const paul = RC(pS, pE, 0.056, 0.08);
  const paulIn = RC(add(pS, mul(ax, 0.07)), add(pE, mul(ax, 0.03)), 0.045, 0.068);
  const paulRim = TOR(add(pE, mul(ax, 0.005)), ax, 0.078, 0.0075);
  const paulRim2 = TOR(add(pE, mul(ax, -0.03)), ax, 0.075, 0.004);
  const capTop = EL([sg * 0.19, 1.36, -0.012], [0.066, 0.034, 0.066], sg * -20);
  const lion = EL([sg * 0.29, 1.268, -0.012], [0.02, 0.036, 0.038], sg * 8);
  const lionEyes = [EL([sg * 0.307, 1.281, 0.006], [0.006, 0.0075, 0.009]), EL([sg * 0.307, 1.281, -0.03], [0.006, 0.0075, 0.009])];
  const lionSnout = EL([sg * 0.309, 1.257, -0.012], [0.01, 0.013, 0.017]);
  const lionMouth = EL([sg * 0.313, 1.243, -0.012], [0.008, 0.0025, 0.02]);
  const lionMane = TOR([sg * 0.293, 1.268, -0.012], [sg, -0.15, 0], 0.036, 0.007, 0.004, 10);
  const ea = norm(sub(S, E)), fa = norm(sub(W, E));
  const frill = TOR(add(E, mul(ea, 0.008)), ea, 0.05, 0.013, 0.0035, 13);
  const frill2 = TOR(add(E, mul(fa, 0.02)), fa, 0.045, 0.01, 0.003, 12);
  const fore = RC(E, W, 0.043, 0.031);
  const cuff = TOR(add(W, mul(fa, -0.006)), fa, 0.032, 0.008);
  const u = norm(sub(rodB, rodA));
  const rod = RC(rodA, rodB, rodR, rodR * 0.92);
  const fingers = [-0.021, -0.007, 0.007, 0.021].map((o, i) => TOR(add(H, mul(u, o)), u, rodR + 0.0115, 0.0115 - i * 0.0004));
  const back = RC(W, H, 0.029, 0.024);
  const thumb = RC(add(H, mul(u, -0.03)), add(add(H, mul(u, -0.012)), mul(norm(sub(H, W)), 0.012)), 0.01, 0.008);
  const len = Math.hypot(...sub(W, E));
  return (x, y, z) => {
    let d = upper(x, y, z);
    // 肩甲（中空）
    let p = smax(paul(x, y, z), -paulIn(x, y, z), 0.006);
    p = smin(p, paulRim(x, y, z), 0.004);
    p = smin(p, paulRim2(x, y, z), 0.003);
    p = smin(p, capTop(x, y, z), 0.02);
    // 獅噛
    let l = lion(x, y, z);
    l = smin(l, lionSnout(x, y, z), 0.006);
    l = smin(l, min(lionEyes[0](x, y, z), lionEyes[1](x, y, z)), 0.004);
    l = smax(l, -lionMouth(x, y, z), 0.002);
    l = smin(l, lionMane(x, y, z), 0.005);
    p = smin(p, l, 0.008);
    d = smin(d, p, 0.006);
    // 肘の袖口・前腕
    d = smin(d, min(frill(x, y, z), frill2(x, y, z)), 0.008);
    const t = clamp(((x - E[0]) * fa[0] + (y - E[1]) * fa[1] + (z - E[2]) * fa[2]) / len, 0, 1);
    let f = fore(x, y, z) - 0.0014 * sin(t * 22 + (x + z) * 30) * (1 - t * 0.6);
    d = smin(d, f, 0.012);
    d = smin(d, cuff(x, y, z), 0.004);
    // 拳
    let h = back(x, y, z);
    for (const fg of fingers) h = smin(h, fg(x, y, z), 0.005);
    h = smin(h, thumb(x, y, z), 0.005);
    d = smin(d, h, 0.008);
    // 持物
    d = min(d, rod(x, y, z));
    return d;
  };
}
// 右腕（像の右＝x<0）：筆
const brushA = [-0.247, 0.935, 0.04], brushB = [-0.29, 0.655, 0.112];
const brushU = norm(sub(brushB, brushA));
const brushH = add(brushA, mul(brushU, 0.085));
const armR = makeArm(-1, [-0.2, 1.31, -0.01], [-0.25, 1.09, -0.026], add(brushH, [0.004, 0.045, -0.028]), brushA, brushB, 0.0105, brushH);
const brushTip = RC(brushB, add(brushB, mul(brushU, 0.045)), 0.0112, 0.0015);
const brushCap = sph.bind(null);
// 左腕（x>0）：巻物
const scrA = [0.07, 1.026, 0.152], scrB = [0.37, 0.995, 0.182];
const scrU = norm(sub(scrB, scrA));
const scrH = add(scrA, mul(scrU, 0.122));
const armL = makeArm(1, [0.2, 1.31, -0.01], [0.256, 1.1, -0.036], [0.21, 1.03, 0.108], scrA, scrB, 0.0175, scrH);
const scrRings = [TOR(add(scrA, mul(scrU, 0.012)), scrU, 0.0178, 0.0022), TOR(add(scrB, mul(scrU, -0.012)), scrU, 0.0165, 0.0022)];
const scrKnobs = [RC(add(scrA, mul(scrU, -0.012)), scrA, 0.007, 0.009), RC(scrB, add(scrB, mul(scrU, 0.012)), 0.009, 0.007)];
const ARM_R_BOX = [-0.34, 0.6, -0.11, -0.12, 1.45, 0.16];
const ARM_L_BOX = [0.04, 0.95, -0.11, 0.4, 1.45, 0.22];
const armRB = bounded(ARM_R_BOX, (x, y, z) => min(armR(x, y, z), brushTip(x, y, z)));
const armLB = bounded(ARM_L_BOX, (x, y, z) => {
  let d = armL(x, y, z);
  d = smin(d, min(scrRings[0](x, y, z), scrRings[1](x, y, z)), 0.002);
  d = smin(d, min(scrKnobs[0](x, y, z), scrKnobs[1](x, y, z)), 0.003);
  return d;
});

// --- 胴 ---
const T = {
  chest: EL([0, 1.22, -0.006], [0.166, 0.17, 0.104]),
  shoulders: RC([-0.17, 1.325, -0.012], [0.17, 1.325, -0.012], 0.055, 0.055),
  waist: EL([0, 1.04, 0], [0.142, 0.1, 0.098]),
  bpL: EL([0.076, 1.255, 0.068], [0.08, 0.07, 0.038], 10),
  bpR: EL([-0.076, 1.255, 0.068], [0.08, 0.07, 0.038], -10),
  collarF: EL([0, 1.39, -0.01], [0.112, 0.034, 0.095]),
  lapL: RC([0.072, 1.405, 0.05], [0.004, 1.335, 0.1], 0.009, 0.006),
  lapR: RC([-0.072, 1.405, 0.05], [-0.004, 1.335, 0.1], 0.009, 0.006),
  neckStub: RC([0, 1.35, -0.006], [0, 1.425, -0.003], 0.042, 0.04),
  knot: sph.bind(null),
  loopL: TOR([0.02, 1.172, 0.104], [0.2, 0, 1], 0.012, 0.0048),
  loopR: TOR([-0.02, 1.172, 0.104], [-0.2, 0, 1], 0.012, 0.0048),
  tailL: RC([0.008, 1.165, 0.106], [0.022, 1.125, 0.1], 0.005, 0.0035),
  tailR: RC([-0.008, 1.165, 0.106], [-0.02, 1.122, 0.1], 0.005, 0.0035),
};
function torsoBase(x, y, z) {
  let d = smin(T.chest(x, y, z), T.shoulders(x, y, z), 0.05);
  d = smin(d, T.waist(x, y, z), 0.06);
  return d;
}
const apron2 = poly2([[-0.069, 0.975], [0.069, 0.975], [0.064, 0.83], [0, 0.735], [-0.064, 0.83]].reverse());
const sashPts = (dy, rs) => { const pts = []; for (let a = -115; a <= 115; a += 7.5) { const t = a * PI / 180; pts.push([0.16 * rs * sin(t), 0.95 + dy - 0.032 * cos(t) ** 2, 0.122 * rs * cos(t)]); } return pts; };
const sash1 = TUBE(sashPts(0, 1), 0.0105), sash2 = TUBE(sashPts(-0.024, 1.03), 0.0095);
function skirtR(y) { const t = clamp((0.99 - y) / 0.39, 0, 1.3); const s = t ** 0.85; return [lerp(0.148, 0.235, s), lerp(0.11, 0.166, s)]; }
const torsoB = bounded([-0.25, 0.5, -0.2, 0.25, 1.45, 0.2], (x, y, z) => {
  const tb = torsoBase(x, y, z);
  let d = tb;
  // 胸甲
  const bp = min(T.bpL(x, y, z), T.bpR(x, y, z));
  d = smin(d, bp, 0.02);
  d = smin(d, sqrt(bp * bp + tb * tb) - 0.0052, 0.003); // 胸甲の縁
  // 胸帯・腹の線
  d = smin(d, sqrt(tb * tb + (y - 1.172) ** 2) - 0.0085, 0.004);
  d = smin(d, smax(sqrt(tb * tb + (y - 1.115) ** 2) - 0.0045, -z, 0.01), 0.003);
  d = smin(d, smax(sqrt(tb * tb + (y - 1.07) ** 2) - 0.0045, -z, 0.01), 0.003);
  d = smin(d, max(sqrt(tb * tb + x * x) - 0.0045, abs(y - 1.27) - 0.1), 0.003);
  d = smin(d, sph(x, y, z, [0, 1.172, 0.104], 0.0135), 0.004);
  d = smin(d, min(T.loopL(x, y, z), T.loopR(x, y, z)), 0.003);
  d = smin(d, min(T.tailL(x, y, z), T.tailR(x, y, z)), 0.003);
  d = smin(d, sph(x, y, z, [0, 1.338, 0.098], 0.0095), 0.004);
  // 襟
  d = smin(d, ELT(x, y, z, 0, 1.403, -0.008, 0.074, 0.066, 0.024), 0.012);
  d = smin(d, T.collarF(x, y, z), 0.02);
  d = smin(d, min(T.lapL(x, y, z), T.lapR(x, y, z)), 0.006);
  d = smin(d, T.neckStub(x, y, z), 0.015);
  // 帯
  const belt = smax(ed2(x, z, 0.157, 0.116), abs(y - 0.985) - 0.021, 0.007);
  d = smin(d, belt, 0.006);
  d = smin(d, ELT(x, y, z, 0, 1.016, 0, 0.147, 0.107, 0.0115), 0.006);
  let buckle = sqrt(max(abs(x) - 0.03, 0) ** 2 + max(abs(y - 0.985) - 0.022, 0) ** 2 + max(abs(z - 0.122) - 0.008, 0) ** 2) - 0.003;
  buckle = smax(buckle, -(sqrt(max(abs(x) - 0.017, 0) ** 2 + max(abs(y - 0.985) - 0.01, 0) ** 2 + max(abs(z - 0.132) - 0.006, 0) ** 2) - 0.001), 0.002);
  d = smin(d, buckle, 0.004);
  d = smin(d, min(sash1(x, y, z), sash2(x, y, z)), 0.006);
  // 草摺（スカート）
  if (y < 1.05) {
    const [rx, rz] = skirtR(y);
    const side = ed2(x, z, rx, rz);
    let sk = smax(side, max(0.6 - y, y - 0.99), 0.006);
    const [irx, irz] = skirtR(min(y, 0.75));
    sk = smax(sk, -max(ed2(x, z, irx - 0.016, irz - 0.016), y - 0.72), 0.008);
    sk = smin(sk, sqrt(side * side + (y - 0.611) ** 2) - 0.0068, 0.003);
    sk = smin(sk, sqrt(side * side + (y - 0.64) ** 2) - 0.0042, 0.003);
    // 側面の切れ目
    for (const s of [-1, 1]) {
      const a0 = s * 1.25; const ca = cos(a0), sa = sin(a0);
      const pl = abs(x * ca - z * sa) - 0.0028;
      if (x * sa + z * ca > 0) sk = smax(sk, -max(pl, y - 0.9), 0.003);
    }
    if (z < 0) sk = smax(sk, -max(abs(x) - 0.003, y - 0.88), 0.003);
    // 下の裳裾
    if (y < 0.8) {
      const [crx, crz] = skirtR(y);
      const phi = atan2(x, z);
      let cl = ed2(x, z, crx - 0.01, crz - 0.008) - 0.0045 * sin(phi * 15) * clamp((0.75 - y) / 0.15, 0, 1);
      cl = smax(cl, max(0.535 - y, y - 0.78), 0.006);
      cl = smax(cl, -max(ed2(x, z, crx - 0.03, crz - 0.026), y - 0.7), 0.006);
      sk = min(sk, cl);
    }
    // 前垂れ
    const zs = rz * sqrt(max(0, 1 - (x / rx) ** 2));
    const a2 = apron2(x, y);
    const ap = smax(a2, abs(z - zs - 0.002) - 0.0065, 0.003);
    sk = smin(sk, ap, 0.003);
    sk = smin(sk, max(sqrt((a2 + 0.012) ** 2 + (z - zs - 0.0085) ** 2) - 0.0034, -z), 0.002);
    d = smin(d, sk, 0.012);
  }
  return d;
});

// --- 脚 ---
function makeLeg(heel, toe, ankle, knee, hip) {
  const foot = RC(heel, toe, 0.038, 0.029);
  const shin = RC(ankle, knee, 0.034, 0.043);
  const gv = norm(sub(knee, ankle));
  const greave = RC(add(ankle, mul(gv, 0.05)), add(ankle, mul(gv, 0.17)), 0.043, 0.05);
  const gRim = TOR(add(ankle, mul(gv, 0.172)), gv, 0.05, 0.006);
  const gRim2 = TOR(add(ankle, mul(gv, 0.052)), gv, 0.043, 0.005);
  const puff = EL(add(knee, [0, 0.025, -0.004]), [0.058, 0.055, 0.058]);
  const thigh = RC(knee, hip, 0.058, 0.075);
  const strap = TOR(add(ankle, [0, 0.02, 0]), gv, 0.037, 0.005);
  return (x, y, z) => {
    let d = smin(foot(x, y, z), shin(x, y, z), 0.02);
    d = smin(d, smax(greave(x, y, z), -(z - ankle[2] + 0.03), 0.01), 0.006);
    d = smin(d, min(gRim(x, y, z), gRim2(x, y, z)), 0.003);
    d = smin(d, strap(x, y, z), 0.003);
    const puffD = puff(x, y, z) - 0.003 * sin(atan2(x - knee[0], z - knee[2]) * 9 + y * 60);
    d = smin(d, puffD, 0.02);
    d = smin(d, thigh(x, y, z), 0.03);
    return d;
  };
}
const legR = makeLeg([-0.1, 0.238, -0.04], [-0.112, 0.226, 0.085], [-0.1, 0.262, -0.004], [-0.094, 0.46, 0.002], [-0.085, 0.85, -0.01]);
const legL = makeLeg([0.122, 0.24, -0.028], [0.138, 0.226, 0.098], [0.118, 0.265, 0.008], [0.106, 0.46, 0.006], [0.085, 0.85, -0.01]);
const legsB = bounded([-0.2, 0.18, -0.12, 0.22, 0.9, 0.16], (x, y, z) => min(legR(x, y, z), legL(x, y, z)));

// --- 邪鬼 ---
const D = {
  torso: RC([-0.2, 0.11, -0.055], [0.05, 0.112, 0.01], 0.1, 0.094),
  back: EL([-0.06, 0.15, -0.025], [0.14, 0.072, 0.092], 0, 15),
  spineL: EL([-0.06, 0.168, -0.005], [0.12, 0.03, 0.03], 0, 15),
  butt: EL([-0.225, 0.128, -0.065], [0.078, 0.072, 0.082]),
  head: EL([0.155, 0.118, 0.072], [0.085, 0.082, 0.08], 0, -35),
  jawD: EL([0.19, 0.08, 0.11], [0.06, 0.04, 0.05], 0, -35),
  armF1: RC([0.06, 0.1, 0.06], [0.055, 0.05, 0.2], 0.045, 0.036),
  armF2: RC([0.055, 0.05, 0.2], [0.08, 0.026, 0.31], 0.036, 0.028),
  handF: EL([0.085, 0.02, 0.335], [0.036, 0.018, 0.045], 0, 10),
  armB1: RC([0.1, 0.1, -0.06], [0.24, 0.05, -0.08], 0.044, 0.036),
  armB2: RC([0.24, 0.05, -0.08], [0.3, 0.028, 0.01], 0.036, 0.028),
  handB: EL([0.305, 0.02, 0.035], [0.04, 0.018, 0.036], 0, 40),
  leg1a: RC([-0.24, 0.1, -0.02], [-0.37, 0.06, 0.05], 0.058, 0.046),
  leg1b: RC([-0.37, 0.06, 0.05], [-0.34, 0.045, 0.16], 0.044, 0.032),
  foot1: EL([-0.33, 0.04, 0.195], [0.036, 0.03, 0.05], 0, -10),
  leg2a: RC([-0.22, 0.09, -0.1], [-0.36, 0.05, -0.15], 0.056, 0.045),
  leg2b: RC([-0.36, 0.05, -0.15], [-0.43, 0.08, -0.06], 0.044, 0.034),
  foot2: EL([-0.445, 0.11, -0.03], [0.03, 0.045, 0.032], 0, 0, -20),
};
const face = norm([0.62, 0.15, 0.77]);
const faceSide = norm(cross([0, 1, 0], face));
const hc = [0.155, 0.118, 0.072];
const fp = (f, s, u) => [hc[0] + face[0] * f + faceSide[0] * s, hc[1] + face[1] * f + u, hc[2] + face[2] * f + faceSide[2] * s];
const fl = (x, y, z) => { const px = x - hc[0], py = y - hc[1], pz = z - hc[2]; return [px * faceSide[0] + pz * faceSide[2], py, px * face[0] + py * face[1] + pz * face[2]]; };
const dEyes = [fp(0.066, 0.032, 0.012), fp(0.066, -0.032, 0.012)];
const dPup = [fp(0.082, 0.032, 0.012), fp(0.082, -0.032, 0.012)];
const dBrow = RC(fp(0.064, 0.056, 0.036), fp(0.064, -0.056, 0.036), 0.012, 0.012);
const dBrowC = fp(0.078, 0, 0.03);
const dNose = fp(0.084, 0, -0.012);
const dFang = [RC(fp(0.07, 0.022, -0.035), fp(0.074, 0.02, -0.052), 0.006, 0.001), RC(fp(0.07, -0.022, -0.035), fp(0.074, -0.02, -0.052), 0.006, 0.001)];
const tufts = [];
for (let i = 0; i < 60; i++) {
  const yy = 1 - (i + 0.5) / 60 * 2, rr = sqrt(1 - yy * yy), th = i * 2.39996;
  const dir = [rr * cos(th), yy, rr * sin(th)];
  const fd = dir[0] * face[0] + dir[1] * face[1] + dir[2] * face[2];
  if (fd < 0.35 && dir[1] > -0.35) tufts.push([hc[0] + dir[0] * 0.082, hc[1] + dir[1] * 0.08, hc[2] + dir[2] * 0.08]);
}
const demonB = bounded([-0.5, 0, -0.24, 0.36, 0.25, 0.4], (x, y, z) => {
  let d = smin(D.torso(x, y, z), D.back(x, y, z), 0.04);
  d = smin(d, D.spineL(x, y, z), 0.02);
  d = smin(d, D.butt(x, y, z), 0.04);
  let h = smin(D.head(x, y, z), D.jawD(x, y, z), 0.03);
  for (const t of tufts) h = smin(h, sph(x, y, z, t, 0.02), 0.01);
  
  const [lx, ly, lz] = fl(x, y, z);
  h = smin(h, ellRaw(lx, ly + 0.035, lz - 0.055, 0.05, 0.022, 0.035), 0.015); // 口元のふくらみ
  h = smax(h, -ellRaw(lx, ly + 0.044, lz - 0.08, 0.034, 0.011, 0.03), 0.004); // 開いた口
  for (const f of dFang) h = smin(h, f(x, y, z), 0.002);
  for (const e of dEyes) h = smin(h, sph(x, y, z, e, 0.0175), 0.004);
  for (const e of dPup) h = smax(h, -sph(x, y, z, e, 0.0055), 0.002);
  h = smin(h, dBrow(x, y, z), 0.01);
  h = smin(h, sph(x, y, z, dBrowC, 0.012), 0.01);
  h = smin(h, sph(x, y, z, dNose, 0.017), 0.008);
  h = smax(h, -min(sph(x, y, z, fp(0.095, 0.009, -0.022), 0.005), sph(x, y, z, fp(0.095, -0.009, -0.022), 0.005)), 0.002);
  d = smin(d, h, 0.035);
  d = smin(d, smin(D.armF1(x, y, z), D.armF2(x, y, z), 0.02), 0.03);
  d = smin(d, D.handF(x, y, z), 0.015);
  for (let i = 0; i < 4; i++) {
    const ox = 0.06 + i * 0.016;
    d = smin(d, RCf[i](x, y, z), 0.006);
  }
  d = smin(d, smin(D.armB1(x, y, z), D.armB2(x, y, z), 0.02), 0.03);
  d = smin(d, D.handB(x, y, z), 0.015);
  d = smin(d, smin(D.leg1a(x, y, z), D.leg1b(x, y, z), 0.02), 0.03);
  d = smin(d, D.foot1(x, y, z), 0.015);
  d = smin(d, smin(D.leg2a(x, y, z), D.leg2b(x, y, z), 0.02), 0.03);
  d = smin(d, D.foot2(x, y, z), 0.015);
  
  return d;
});
const RCf = [0, 1, 2, 3].map((i) => RC([0.06 + i * 0.016, 0.02, 0.36], [0.052 + i * 0.021, 0.012, 0.392 - abs(i - 1.5) * 0.006], 0.0085, 0.006));

export const BODY_BOX = [-0.5, 0, -0.25, 0.42, 1.45, 0.42];
export function bodySDF(x, y, z) {
  let d = demonB(x, y, z);
  d = smin(d, legsB(x, y, z), 0.02);
  d = smin(d, torsoB(x, y, z), 0.01);
  d = smin(d, armRB(x, y, z), 0.008);
  d = smin(d, armLB(x, y, z), 0.008);
  return max(d, -y);
}
export function fullSDF(x, y, z) { return min(bodySDF(x, y, z), headSDF(x, y, z)); }

// 解説用のホットスポット座標
export const HOTSPOTS = {
  brush: brushB, scroll: scrB, face: [0, 1.58, 0.1], knot: [0, 1.8, 0], armor: [0.07, 1.26, 0.12], demon: fp(0.09, 0, 0.0), lion: [0.31, 1.27, -0.01],
};
