// 分子をモルに変える演出：カードの絵を、そのままの色の粒にくだき、青い光に変えながらモルの残高へ吸いこむ
const SP = (c => { c.width = c.height = 32; const g = c.getContext('2d'), a = g.createRadialGradient(16, 16, 0, 16, 16, 16); a.addColorStop(0, 'rgba(225,240,255,1)'); a.addColorStop(.25, 'rgba(120,180,255,.75)'); a.addColorStop(1, 'rgba(40,90,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 32, 32); return c; })(document.createElement('canvas'));
// items: [{ img, x, y, s, v }]（画面の座標と大きさ、もらえる量）、to: [x, y]、on(得た量, 終わり)
export function molFly(host, W, H, items, to, on) {
  const q = Math.min(2, Math.max(1, host.getBoundingClientRect().width / W * (devicePixelRatio || 1))), cv = document.createElement('canvas'); cv.width = W * q; cv.height = H * q; cv.style.cssText = `position:absolute;inset:0;width:${W}px;height:${H}px;pointer-events:none;z-index:4`; host.appendChild(cv);
  const g = cv.getContext('2d'), P = [], N = Math.min(460, Math.floor(2600 / items.length)), R = Math.random, t = document.createElement('canvas'), M = 44; t.width = t.height = M; const tg = t.getContext('2d', { willReadFrequently: true });
  items.forEach((it, n) => {
    tg.clearRect(0, 0, M, M); let D = null; try { tg.drawImage(it.img, 0, 0, M, M); D = tg.getImageData(0, 0, M, M).data; } catch { } const px = []; if (D) for (let i = 0; i < M * M; i++) if (D[i * 4 + 3] > 90) px.push(i);
    const k = Math.min(N, px.length || N); it.n = k; it.d = n * .055; for (let j = 0; j < k; j++) {
      const i = px.length ? px[(R() * px.length) | 0] : (R() * M * M) | 0, X = (i % M + .5) / M - .5, Y = ((i / M | 0) + .5) / M - .5, a = Math.atan2(Y, X) + (R() - .5) * .8, v = 26 + R() * 74;
      P.push({ it, x0: it.x + X * it.s, y0: it.y + Y * it.s, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 12, c: D ? [D[i * 4], D[i * 4 + 1], D[i * 4 + 2]] : [150, 190, 255], d: it.d + Math.hypot(X, Y) * .16, l: .78 + R() * .5, w: (R() - .5) * 2.4, r: 1.1 + R() * 1.7, b: R() < .2, px: 0, py: 0 });
    }
  });
  let T = 0, last = performance.now(), left = P.length, got = 0; const all = items.reduce((s, i) => s + i.v, 0);
  const fr = now => {
    if (!cv.isConnected) return; const dt = Math.min(.12, (now - last) / 1000); last = now; T += dt; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.fillStyle = `rgba(0,0,0,${1 - Math.pow(.004, dt * 4)})`; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(q, 0, 0, q, 0, 0); g.globalCompositeOperation = 'lighter'; let add = 0;
    for (const p of P) {
      if (p.z) continue; const k = (T - p.d) / p.l; if (k <= 0) { g.fillStyle = `rgb(${p.c})`; g.globalAlpha = .8; g.fillRect(p.x0 - p.r * .6, p.y0 - p.r * .6, p.r * 1.2, p.r * 1.2); continue; }
      if (k >= 1) { p.z = 1; left--; add += p.it.v / p.it.n; continue; }
      const o = 1 - Math.pow(1 - Math.min(1, k * 1.9), 3), e = k < .26 ? 0 : Math.pow((k - .26) / .74, 2.3), x1 = p.x0 + p.vx * o, y1 = p.y0 + p.vy * o, dx = to[0] - x1, dy = to[1] - y1, s = Math.sin(e * Math.PI) * .22 * p.w, x = x1 + dx * e - dy * s, y = y1 + dy * e + dx * s, h = Math.min(1, Math.max(0, (k - .12) * 2.6)), c = p.c.map((v, i) => v + ([110, 175, 255][i] - v) * h | 0), r = p.r * (1 + .5 * o) * (1 - .45 * e);
      g.globalAlpha = .95; g.strokeStyle = `rgb(${c})`; g.lineWidth = r; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.px || x, p.py || y); g.lineTo(x + .01, y); g.stroke(); p.px = x; p.py = y; if (p.b) { const z = r * (4 + 5 * h); g.globalAlpha = .55 * h + .12; g.drawImage(SP, x - z / 2, y - z / 2, z, z); }
    }
    if (add) { got += add; on(Math.min(all, Math.round(got)), false); } if (left > 0) requestAnimationFrame(fr); else { on(all, true); cv.style.transition = 'opacity .3s'; cv.style.opacity = 0; setTimeout(() => cv.remove(), 320); }
  };
  requestAnimationFrame(fr);
}
