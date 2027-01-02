// 妨害の印：停止＝時計、鈍足＝足、攻撃力低下＝剣と青い下矢印。戦場では分子の左下、画面では文の前に付く
// 32×32 の枠に描く
export const DBF = {
  stop: { n: '停止', c: '#ffc53a' }, slow: { n: '鈍足', c: '#c58bff' }, weak: { n: '攻撃力↓', c: '#3f9dff' },
};
const arrow = (g, x, y, w, h, c) => { g.beginPath(); g.moveTo(x - w * .24, y); g.lineTo(x + w * .24, y); g.lineTo(x + w * .24, y + h * .46); g.lineTo(x + w * .5, y + h * .46); g.lineTo(x, y + h); g.lineTo(x - w * .5, y + h * .46); g.lineTo(x - w * .24, y + h * .46); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 3.4; g.strokeStyle = c('#060b22'); g.stroke(); g.fillStyle = c('#2f8dff'); g.fill(); g.lineWidth = .9; g.strokeStyle = c('#cfe6ff'); g.stroke(); };
// k 印の種類　C 色を変える関数（3Dの画面では光の量に直す）
export function drawDbf(g, k, C = c => c) {
  const d = DBF[k], rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  rr(.6, .6, 30.8, 30.8, 8); g.fillStyle = C('#03061a'); g.fill(); const q = g.createLinearGradient(0, 2, 0, 30); q.addColorStop(0, C('#2a3c86')); q.addColorStop(1, C('#0a1236')); rr(2.3, 2.3, 27.4, 27.4, 6.4); g.fillStyle = q; g.fill(); g.lineWidth = 2; g.strokeStyle = C(d.c); g.stroke();
  g.lineCap = g.lineJoin = 'round';
  if (k === 'stop') {
    g.fillStyle = C('#ffc53a'); rr(14, 4.4, 4, 3.4, 1); g.fill(); g.beginPath(); g.arc(16, 17, 9.8, 0, 7); g.fill(); g.beginPath(); g.arc(16, 17, 7.5, 0, 7); g.fillStyle = C('#fffaf0'); g.fill();
    g.strokeStyle = C('#c48a10'); g.lineWidth = 1.3; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.beginPath(); g.moveTo(16 + Math.cos(a) * 6.3, 17 + Math.sin(a) * 6.3); g.lineTo(16 + Math.cos(a) * 5.3, 17 + Math.sin(a) * 5.3); g.stroke(); }
    g.strokeStyle = C('#1a1030'); g.lineWidth = 2.3; g.beginPath(); g.moveTo(16, 11.7); g.lineTo(16, 17); g.lineTo(19.8, 19.3); g.stroke();
  } else if (k === 'slow') {
    // 長靴
    const p = new Path2D('M6.6 6.2H14.4V15.6C14.4 17.6 16.4 18.4 19.4 19.2C22.6 20 23.6 21.6 23.6 24.2H6.6Z'); g.lineWidth = 3; g.strokeStyle = C('#060b22'); g.stroke(p); g.fillStyle = C('#e9dcff'); g.fill(p); g.fillStyle = C('#9a5cf0'); g.fillRect(6.6, 6.2, 7.8, 3.3); rr(5.8, 23.2, 18.6, 3.2, 1.2); g.fill();
    g.strokeStyle = C('#9a5cf0'); g.lineWidth = 1.3; g.beginPath(); g.moveTo(14.2, 15.4); g.lineTo(11.6, 16.6); g.moveTo(15.6, 18); g.lineTo(13.2, 19.8); g.stroke();
    arrow(g, 22.6, 5.6, 9.6, 12, C);
  } else {
    // 左下から右上へ向く剣
    g.save(); g.translate(13.6, 15.4); g.rotate(Math.PI / 4); const s = new Path2D('M0 -14.2L2.5 -10.6V4H-2.5V-10.6Z'); g.lineWidth = 2.8; g.strokeStyle = C('#060b22'); g.stroke(s); g.fillStyle = C('#f4f8ff'); g.fill(s); g.fillStyle = C('#a9bde0'); g.fill(new Path2D('M0 -14.2L2.5 -10.6V4H0Z')); rr(-5.6, 3.8, 11.2, 2.7, 1.3); g.stroke(); g.fillStyle = C('#ffc53a'); g.fill(); rr(-1.5, 6.4, 3, 5.4, 1); g.stroke(); g.fillStyle = C('#b5713a'); g.fill(); g.beginPath(); g.arc(0, 12.6, 1.9, 0, 7); g.fillStyle = C('#ffc53a'); g.fill(); g.restore();
    arrow(g, 23, 13.4, 10.4, 14, C);
  }
}
const url = {}; export const dbIcon = k => { if (!url[k]) { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.scale(3, 3); drawDbf(g, k); url[k] = c.toDataURL(); } return `<img class="dbi" src="${url[k]}" alt="">`; };
