// SDF → Surface Nets メッシュ → AO・凹凸・斑の頂点色を焼き込み → model.bin.gz
// 使い方: node tools/bake.mjs [bodyStep] [headStep]
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { bodySDF, headSDF, fullSDF, BODY_BOX, HEAD_BOX, fbm, noise } from './sdf.mjs';

const BODY_H = +(process.argv[2] || 0.0042);
const HEAD_H = +(process.argv[3] || 0.0019);

function mesh(sdf, box, h) {
  const t0 = Date.now();
  const [x0, y0, z0] = [box[0] - 2 * h, box[1] - 2 * h, box[2] - 2 * h];
  const nx = Math.ceil((box[3] - box[0]) / h) + 5, ny = Math.ceil((box[4] - box[1]) / h) + 5, nz = Math.ceil((box[5] - box[2]) / h) + 5;
  const N = nx * ny * nz;
  const vals = new Float32Array(N);
  const B = 8, diag = Math.sqrt(3) * B * h * 0.5 * 1.05;
  let exact = 0;
  for (let bk = 0; bk < nz; bk += B) for (let bj = 0; bj < ny; bj += B) for (let bi = 0; bi < nx; bi += B) {
    const ci = Math.min(bi + B / 2, nx - 1), cj = Math.min(bj + B / 2, ny - 1), ck = Math.min(bk + B / 2, nz - 1);
    const dc = sdf(x0 + (bi + (B - 1) / 2) * h, y0 + (bj + (B - 1) / 2) * h, z0 + (bk + (B - 1) / 2) * h);
    const far = Math.abs(dc) > diag;
    for (let k = bk; k < Math.min(bk + B, nz); k++) for (let j = bj; j < Math.min(bj + B, ny); j++) for (let i = bi; i < Math.min(bi + B, nx); i++) {
      const id = i + nx * (j + ny * k);
      if (far) vals[id] = dc; else { vals[id] = sdf(x0 + i * h, y0 + j * h, z0 + k * h); exact++; }
    }
  }
  console.log(`grid ${nx}x${ny}x${nz} exact=${exact} ${(Date.now() - t0) / 1000}s`);
  // 頂点
  const cellV = new Int32Array(N).fill(-1);
  const pos = [];
  const off = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float64Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let neg = 0;
    for (let c = 0; c < 8; c++) { const o = off[c]; cv[c] = vals[(i + o[0]) + nx * ((j + o[1]) + ny * (k + o[2]))]; if (cv[c] < 0) neg++; }
    if (neg === 0 || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of edges) {
      if ((cv[a] < 0) === (cv[b] < 0)) continue;
      const t = cv[a] / (cv[a] - cv[b]);
      const oa = off[a], ob = off[b];
      sx += oa[0] + (ob[0] - oa[0]) * t; sy += oa[1] + (ob[1] - oa[1]) * t; sz += oa[2] + (ob[2] - oa[2]) * t; n++;
    }
    let px = x0 + (i + sx / n) * h, py = y0 + (j + sy / n) * h, pz = z0 + (k + sz / n) * h;
    // 面へ射影
    const cx = px, cy = py, cz = pz;
    for (let it = 0; it < 3; it++) {
      const d = sdf(px, py, pz), e = h * 0.25;
      const gx = sdf(px + e, py, pz) - sdf(px - e, py, pz), gy = sdf(px, py + e, pz) - sdf(px, py - e, pz), gz = sdf(px, py, pz + e) - sdf(px, py, pz - e);
      const gl = Math.hypot(gx, gy, gz) / (2 * e) || 1;
      const s = d / (gl * gl) / (2 * e);
      px -= gx * s; py -= gy * s; pz -= gz * s;
    }
    const mv = Math.hypot(px - cx, py - cy, pz - cz);
    if (mv > h) { const f = h / mv; px = cx + (px - cx) * f; py = cy + (py - cy) * f; pz = cz + (pz - cz) * f; }
    cellV[i + nx * (j + ny * k)] = pos.length / 3;
    pos.push(px, py, pz);
  }
  // 面
  const idx = [];
  const P = (a) => [pos[3 * a], pos[3 * a + 1], pos[3 * a + 2]];
  const d2 = (a, b) => (pos[3 * a] - pos[3 * b]) ** 2 + (pos[3 * a + 1] - pos[3 * b + 1]) ** 2 + (pos[3 * a + 2] - pos[3 * b + 2]) ** 2;
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) { const t = b; b = d; d = t; }
    if (d2(a, c) < d2(b, d)) idx.push(a, b, c, a, c, d); else idx.push(a, b, d, b, c, d);
  };
  const cid = (i, j, k) => cellV[i + nx * (j + ny * k)];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v0 = vals[i + nx * (j + ny * k)] < 0;
    if (i < nx - 1 && v0 !== (vals[i + 1 + nx * (j + ny * k)] < 0)) quad(cid(i, j - 1, k - 1), cid(i, j, k - 1), cid(i, j, k), cid(i, j - 1, k), !v0);
    if (j < ny - 1 && v0 !== (vals[i + nx * (j + 1 + ny * k)] < 0)) quad(cid(i - 1, j, k - 1), cid(i - 1, j, k), cid(i, j, k), cid(i, j, k - 1), !v0);
    if (k < nz - 1 && v0 !== (vals[i + nx * (j + ny * (k + 1))] < 0)) quad(cid(i - 1, j - 1, k), cid(i, j - 1, k), cid(i, j, k), cid(i - 1, j, k), !v0);
  }
  console.log(`verts=${pos.length / 3} tris=${idx.length / 3} ${(Date.now() - t0) / 1000}s`);
  return { pos, idx };
}

const body = mesh(bodySDF, BODY_BOX, BODY_H);
const head = mesh(headSDF, HEAD_BOX, HEAD_H);
// 結合
const pos = body.pos.concat(head.pos);
const nb = body.pos.length / 3;
const idx = body.idx.concat(head.idx.map((v) => v + nb));
const nv = pos.length / 3;

// 法線・AO・曲率・色
const nrm = new Int8Array(nv * 4), col = new Uint8Array(nv * 4);
const dirs = [];
for (let i = 0; i < 14; i++) { const y = 1 - (i + 0.5) / 14 * 2, r = Math.sqrt(1 - y * y), t = i * 2.39996; dirs.push([r * Math.cos(t), y, r * Math.sin(t)]); }
let flipVote = 0;
const t1 = Date.now();
for (let v = 0; v < nv; v++) {
  const x = pos[3 * v], y = pos[3 * v + 1], z = pos[3 * v + 2];
  const sdf = fullSDF;
  const e = 0.0012;
  let gx = sdf(x + e, y, z) - sdf(x - e, y, z), gy = sdf(x, y + e, z) - sdf(x, y - e, z), gz = sdf(x, y, z + e) - sdf(x, y, z - e);
  const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
  nrm[4 * v] = Math.round(gx * 127); nrm[4 * v + 1] = Math.round(gy * 127); nrm[4 * v + 2] = Math.round(gz * 127);
  // 近距離AO
  let ao = 0, sc = 1;
  for (let i = 1; i <= 5; i++) { const hr = 0.004 * i; ao += (hr - sdf(x + gx * hr, y + gy * hr, z + gz * hr)) * sc; sc *= 0.7; }
  ao = Math.max(0, Math.min(1, 1 - 9 * ao));
  // 広域AO（半球方向）
  let occ = 0, cnt = 0;
  for (const d of dirs) {
    let dd = d[0] * gx + d[1] * gy + d[2] * gz; let dx = d[0], dy = d[1], dz = d[2];
    if (dd < 0) { dx = -dx; dy = -dy; dz = -dz; dd = -dd; }
    let vis = 1;
    for (const s of [0.015, 0.035, 0.07, 0.13]) {
      const q = sdf(x + (dx + gx * 0.3) * s, y + (dy + gy * 0.3) * s, z + (dz + gz * 0.3) * s);
      vis = Math.min(vis, Math.max(0, q / (s * 0.5)));
    }
    if (y + dy * 0.1 < 0) vis *= 0.6; // 地面
    occ += vis * dd; cnt += dd;
  }
  const wide = occ / cnt;
  // 曲率
  const ce = 0.0035, d0 = sdf(x, y, z);
  const lap = (sdf(x + ce, y, z) + sdf(x - ce, y, z) + sdf(x, y + ce, z) + sdf(x, y - ce, z) + sdf(x, y, z + ce) + sdf(x, y, z - ce) - 6 * d0) / (ce * ce);
  const curv = Math.max(-1, Math.min(1, lap / 60));
  // 斑（塑像の彩色が剥げたような灰緑）
  const m1 = fbm(x * 14 + 3.1, y * 14, z * 14 - 1.7);
  const m2 = fbm(x * 55, y * 55 + 9, z * 55);
  const mott = Math.max(0, Math.min(1, 0.5 + m1 * 0.9 + m2 * 0.35));
  let r = 0.36 + mott * 0.2, g = 0.41 + mott * 0.2, b = 0.42 + mott * 0.2;
  const blue = 0.5 + 0.5 * noise(x * 6, y * 6, z * 6);
  b += blue * 0.04; r -= blue * 0.02;
  const occl = Math.min(ao, 0.25 + 0.75 * wide);
  const shade = 0.32 + 0.68 * occl;
  r *= shade; g *= shade; b *= shade;
  // 凹部は墨入れ、凸部は白っぽく
  if (curv < 0) { const k = Math.min(1, -curv * 1.6); r = r * (1 - 0.55 * k); g = g * (1 - 0.5 * k); b = b * (1 - 0.45 * k); }
  else { const k = Math.min(1, curv * 1.3) * (0.6 + 0.4 * mott); r += (0.74 - r) * 0.5 * k; g += (0.78 - g) * 0.5 * k; b += (0.78 - b) * 0.5 * k; }
  const to8 = (c) => Math.max(0, Math.min(255, Math.round(Math.pow(Math.max(c, 0), 1) * 255)));
  col[4 * v] = to8(r); col[4 * v + 1] = to8(g); col[4 * v + 2] = to8(b); col[4 * v + 3] = to8(occl);
  if (v % 50000 === 0) console.log(`shade ${v}/${nv} ${(Date.now() - t1) / 1000}s`);
}
// 向き確認
for (let t = 0; t < idx.length; t += 3 * 97) {
  const a = idx[t], b = idx[t + 1], c = idx[t + 2];
  const ux = pos[3 * b] - pos[3 * a], uy = pos[3 * b + 1] - pos[3 * a + 1], uz = pos[3 * b + 2] - pos[3 * a + 2];
  const vx = pos[3 * c] - pos[3 * a], vy = pos[3 * c + 1] - pos[3 * a + 1], vz = pos[3 * c + 2] - pos[3 * a + 2];
  const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
  flipVote += Math.sign(fx * nrm[4 * a] + fy * nrm[4 * a + 1] + fz * nrm[4 * a + 2]);
}
console.log('orientation vote', flipVote);
if (flipVote < 0) for (let t = 0; t < idx.length; t += 3) { const s = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = s; }

// 書き出し: header(u32 nv, u32 ni, f32 min3, f32 max3) | u16 pos*3 (pad) | i8 nrm*4 | u8 col*4 | u32 idx
let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
for (let v = 0; v < nv; v++) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], pos[3 * v + a]); mx[a] = Math.max(mx[a], pos[3 * v + a]); }
const qp = new Uint16Array(nv * 3 + (nv * 3) % 2);
for (let v = 0; v < nv; v++) for (let a = 0; a < 3; a++) qp[3 * v + a] = Math.round((pos[3 * v + a] - mn[a]) / (mx[a] - mn[a]) * 65535);
// インデックスは差分符号化（圧縮率向上）
const id32 = new Int32Array(idx.length);
let prev = 0; for (let i = 0; i < idx.length; i++) { id32[i] = idx[i] - prev; prev = idx[i]; }
const head32 = new ArrayBuffer(32); const hv = new DataView(head32);
hv.setUint32(0, nv, true); hv.setUint32(4, idx.length, true);
for (let a = 0; a < 3; a++) { hv.setFloat32(8 + 4 * a, mn[a], true); hv.setFloat32(20 + 4 * a, mx[a], true); }
const parts = [Buffer.from(head32), Buffer.from(qp.buffer), Buffer.from(nrm.buffer), Buffer.from(col.buffer), Buffer.from(id32.buffer)];
const raw = Buffer.concat(parts);
const gz = gzipSync(raw, { level: 9 });
writeFileSync(new URL('../model.bin.gz', import.meta.url), gz);
console.log(`raw ${(raw.length / 1e6).toFixed(2)}MB gz ${(gz.length / 1e6).toFixed(2)}MB`);
