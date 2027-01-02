// 妨害の印：停止＝時計、鈍足＝足、攻撃力低下＝剣と青い下矢印。戦場では分子の左下、画面では文の前に付く
// 銀の縁に留めた色ガラスの板に、銀の絵を彫った見た目。32×32 の枠に描く
export const DBF = {
  stop: { n: '停止', c: '#ffc53a', g: ['#7a4a00', '#2a1400', '#ffb52e', '#ffe7a6'] }, slow: { n: '鈍足', c: '#c58bff', g: ['#5b2bb0', '#1a0745', '#a35cff', '#e4ccff'] }, weak: { n: '攻撃力↓', c: '#3f9dff', g: ['#174fb0', '#04123f', '#2f8dff', '#bfe0ff'] },
};
const INK = '#050920';
const P = s => new Path2D(s), oct = (a, k) => { const b = 32 - a; return P(`M${a + k} ${a}H${b - k}L${b} ${a + k}V${b - k}L${b - k} ${b}H${a + k}L${a} ${b - k}V${a + k}Z`); };
// 角度のついた金属の色：途中で明暗が切りかわると、面を切った銀に見える
const steel = (g, C, x0, y0, x1, y1, L = ['#ffffff', '#c9d8f4', '#7389b8', '#eef4ff', '#8fa4d0']) => { const q = g.createLinearGradient(x0, y0, x1, y1); [[0, 0], [.42, 1], [.5, 2], [.74, 3], [1, 4]].forEach(([t, i]) => q.addColorStop(t, C(L[i]))); return q; };
// 青い下矢印（宝石）。左右の面で明るさを変える
const arrow = (g, C, x, y, w, h, c = ['#8fd0ff', '#1f74ff', '#e9f6ff']) => {
  const a = w * .22, n = h * .44, o = P(`M${x - a} ${y}H${x + a}V${y + n}H${x + w / 2}L${x} ${y + h}L${x - w / 2} ${y + n}H${x - a}Z`);
  g.lineWidth = 3.2; g.strokeStyle = C(INK); g.stroke(o); g.fillStyle = C(c[1]); g.fill(o); g.fillStyle = C(c[0]); g.fill(P(`M${x - a} ${y}H${x}V${y + h}L${x - w / 2} ${y + n}H${x - a}Z`)); g.lineWidth = .8; g.strokeStyle = C(c[2]); g.stroke(o);
};
const glint = (g, C, x, y, r) => { g.fillStyle = C('#ffffff'); g.fill(P(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`)); };
// k 印の種類　C 色を変える関数（3Dの画面では光の量に直す）
export function drawDbf(g, k, C = c => c) {
  const [c0, c1, c2, c3] = DBF[k].g; g.lineJoin = g.lineCap = 'round';
  g.fillStyle = C(INK); g.fill(oct(.3, 7)); g.fillStyle = steel(g, C, 4, 1, 28, 31); g.fill(oct(1.3, 6.6));
  g.fillStyle = C(c1); g.fill(oct(3.1, 6)); g.save(); g.clip(oct(3.7, 5.8));
  // 板ガラスの面
  const f = (s, c) => { g.fillStyle = C(c); g.fill(P(s)); }; f('M0 0H32V32H0Z', c0); f('M0 32V13L16 17L32 32Z', c1); f('M32 0V32L16 17Z', c1);
  const q = g.createRadialGradient(24, 27, 1, 24, 27, 17); q.addColorStop(0, C(c2)); q.addColorStop(1, C(c1)); g.globalAlpha = .62; g.fillStyle = q; g.fillRect(0, 0, 32, 32); g.globalAlpha = .34; f('M0 0H19L0 19Z', c3); g.globalAlpha = .18; f('M22 0H26L0 26V22Z', c3); g.globalAlpha = 1; g.restore();
  g.lineWidth = .7; g.strokeStyle = C(c2); g.stroke(oct(3.6, 5.8));
  if (k === 'stop') {
    const ring = (r, c) => { g.beginPath(); g.arc(16, 17, r, 0, 7); g.fillStyle = c; g.fill(); };
    g.fillStyle = C(INK); g.fill(P('M12.4 3.9H19.6V8.5H12.4Z')); ring(11.1, C(INK)); g.fillStyle = steel(g, C, 13, 4, 19, 8, ['#fff3c9', '#ffd262', '#b97a10', '#ffe9a8', '#c98a1c']); g.fill(P('M13.4 4.8H18.6V7.6H13.4Z'));
    ring(10.1, steel(g, C, 8, 8, 24, 27, ['#fffbe6', '#ffd667', '#b87510', '#fff0b8', '#c98517'])); ring(7.7, C('#3a2203')); const w = g.createLinearGradient(10, 10, 22, 25); w.addColorStop(0, C('#ffffff')); w.addColorStop(.55, C('#eaf1ff')); w.addColorStop(1, C('#a9bde6')); ring(7.1, w);
    g.strokeStyle = C('#8a6216'); g.lineWidth = 1.2; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.beginPath(); g.moveTo(16 + Math.cos(a) * 6.1, 17 + Math.sin(a) * 6.1); g.lineTo(16 + Math.cos(a) * 5, 17 + Math.sin(a) * 5); g.stroke(); }
    g.strokeStyle = C('#10183c'); g.lineWidth = 2.1; g.stroke(P('M16 12.1V17L19.6 19.2')); g.fillStyle = C('#ffb52e'); g.beginPath(); g.arc(16, 17, 1.1, 0, 7); g.fill(); glint(g, C, 9.3, 10.6, 3);
  } else if (k === 'slow') {
    // 鎧の長靴
    const b = P('M6.4 6H14.6L14.2 15.6L21.6 19.4Q23.8 20.6 23.8 23.2V25.6H6.4L7.4 15.4Z'); g.lineWidth = 2.6; g.strokeStyle = C(INK); g.stroke(b); g.fillStyle = steel(g, C, 6, 6, 21, 26); g.fill(b);
    f2(g, C, 'M10.4 6H14.6L14.2 15.6L10.2 17.4Z', '#8ea3d2'); f2(g, C, 'M10.2 17.4L14.2 15.6L21.6 19.4L13.4 21.4Z', '#f6f9ff'); f2(g, C, 'M10.2 17.4L13.4 21.4L12.6 25.6H6.4L7.2 17.6Z', '#a9bce4'); f2(g, C, 'M5.6 5H15.4V8.4H5.6Z', '#a35cff'); f2(g, C, 'M5.6 5H15.4V6.4H5.6Z', '#e4ccff'); f2(g, C, 'M5.8 24.2H24.4V27H5.8Z', '#7b3fe0');
    arrow(g, C, 22.6, 5, 9.8, 12.4, ['#e2c8ff', '#9a4dff', '#ffffff']); glint(g, C, 8.4, 11, 2.6);
  } else {
    // 左下から右上へ向く剣。刃は左右の面で明るさがちがう
    g.save(); g.translate(13.4, 15.6); g.rotate(Math.PI / 4); const s = P('M0 -15L2.9 -10.8V4H-2.9V-10.8Z'), h = P('M-6.4 3.4L0 2.2L6.4 3.4L5.2 6.6H-5.2Z'), t = P('M-1.5 6.6H1.5V11.4L2.3 12.8L0 15L-2.3 12.8L-1.5 11.4Z'); g.lineWidth = 2.6; g.strokeStyle = C(INK); [s, h, t].forEach(p => g.stroke(p));
    g.fillStyle = C('#ffffff'); g.fill(s); g.fillStyle = C('#8fa6d8'); g.fill(P('M0 -15L2.9 -10.8V4H0Z')); g.fillStyle = C('#5f78b4'); g.fill(P('M-.5 -9.5H.5V4H-.5Z')); g.fillStyle = steel(g, C, -6, 2, 6, 7, ['#fff3c9', '#ffd262', '#b97a10', '#ffe9a8', '#c98a1c']); g.fill(h); g.fill(t); g.restore();
    arrow(g, C, 23.2, 13.2, 10.8, 14.2); glint(g, C, 20.6, 8.2, 2.8);
  }
}
const f2 = (g, C, s, c) => { g.fillStyle = C(c); g.fill(P(s)); };
const url = {}; export const dbIcon = k => { if (!url[k]) { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.scale(3, 3); drawDbf(g, k); url[k] = c.toDataURL(); } return `<img class="dbi" src="${url[k]}" alt="">`; };
