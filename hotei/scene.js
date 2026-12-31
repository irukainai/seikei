// 大法廷の3Dシーン。window.Court として、カメラ移動(shot)、木槌(strike)、光の色(mood)を提供する。
// three.js が読めない、または WebGL が使えない環境では Court.ok が false のままで、背景は CSS の絵になる。
window.Court = { ok:false, shot(){}, strike(cb){ setTimeout(cb, 250); }, mood(){}, sleep(){}, layout(){} };

window.buildCourt = function (canvas) {
  const T = window.THREE;
  if (!T) return false;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let R;
  try { R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { return false; }
  T.ColorManagement.legacyMode = false;
  R.outputEncoding = T.sRGBEncoding;
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.12;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  R.shadowMap.autoUpdate = false;

  const S = new T.Scene();
  S.background = new T.Color('#0b0706');
  S.fog = new T.Fog('#140c08', 16, 46);
  const cam = new T.PerspectiveCamera(50, 1, 0.05, 80);

  // ---- 乱数と質感 ----
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  function tex(w, h, draw, rx, ry, srgb) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx || 1, ry || 1);
    t.anisotropy = 4; if (srgb !== false) t.encoding = T.sRGBEncoding;
    return t;
  }
  function woodDraw(base, dark, light) {
    return (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) {
        const x = rnd() * w, r = 30 + rnd() * 90, gr = g.createLinearGradient(x - r, 0, x + r, 0);
        const c = rnd() > .5 ? dark : light;
        gr.addColorStop(0, c + '00'); gr.addColorStop(.5, c + '55'); gr.addColorStop(1, c + '00');
        g.fillStyle = gr; g.fillRect(x - r, 0, r * 2, h);
      }
      for (let i = 0; i < 230; i++) {
        const x = rnd() * w, a = 2 + rnd() * 9, p = rnd() * 6.3, k = 1 + Math.floor(rnd() * 2);
        g.strokeStyle = rnd() > .3 ? dark : light; g.globalAlpha = .06 + rnd() * .22; g.lineWidth = .5 + rnd() * 1.7;
        g.beginPath();
        for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y / h * 6.283 * k + p) * a, y);
        g.stroke();
      }
      g.globalAlpha = .35; g.fillStyle = dark;
      for (let i = 0; i < 1500; i++) g.fillRect(rnd() * w, rnd() * h, 1, 3 + rnd() * 9);
      g.globalAlpha = 1;
    };
  }
  const wTex = tex(512, 512, woodDraw('#5b3219', '#241006', '#8c5630'));
  const wDark = tex(512, 512, woodDraw('#3a1e10', '#150803', '#5e351d'));
  const stoneTex = tex(512, 512, (g, w, h) => {
    g.fillStyle = '#7d7265'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.globalAlpha = .05 + rnd() * .16; g.fillStyle = rnd() > .5 ? '#4b4238' : '#a99c8b'; const s = 1 + rnd() * 3; g.fillRect(rnd() * w, rnd() * h, s, s); }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {
      g.globalAlpha = rnd() * .22; g.fillStyle = rnd() > .5 ? '#2f2821' : '#b5a896'; g.fillRect(c * w / 2 + (r % 2 ? w / 4 : 0), r * h / 4, w / 2, h / 4);
    }
    g.globalAlpha = .75; g.strokeStyle = '#28211a'; g.lineWidth = 3;
    for (let r = 0; r < 4; r++) {
      g.beginPath(); g.moveTo(0, r * h / 4); g.lineTo(w, r * h / 4); g.stroke();
      for (let c = 0; c < 2; c++) { const x = c * w / 2 + (r % 2 ? w / 4 : 0); g.beginPath(); g.moveTo(x, r * h / 4); g.lineTo(x, (r + 1) * h / 4); g.stroke(); }
    }
    g.globalAlpha = 1;
  });
  const floorTex = tex(512, 512, (g, w, h) => {
    const n = 8, s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = 26 + rnd() * 16; g.fillStyle = `rgb(${v * 1.9 | 0},${v | 0},${v * .56 | 0})`; g.fillRect(x * s, y * s, s, s);
      g.globalAlpha = .22; g.strokeStyle = '#0b0402';
      for (let i = 0; i < 7; i++) { const p = rnd() * s; g.beginPath(); if ((x + y) % 2) { g.moveTo(x * s + p, y * s); g.lineTo(x * s + p, y * s + s); } else { g.moveTo(x * s, y * s + p); g.lineTo(x * s + s, y * s + p); } g.stroke(); }
      g.globalAlpha = .8; g.strokeRect(x * s, y * s, s, s); g.globalAlpha = 1;
    }
  }, 5, 7);
  const carpetTex = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#3a0a0e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.globalAlpha = .25; g.fillStyle = rnd() > .5 ? '#1c0305' : '#561318'; g.fillRect(rnd() * w, rnd() * h, 1.6, 1.6); }
    g.globalAlpha = 1;
  }, 2, 12);

  // ---- 金属やニスに映る光(環境マップ) ----
  const envS = new T.Scene(); envS.background = new T.Color('#0d0805');
  const glow = (c, i, x, y, z, w, h, d) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); envS.add(m); };
  glow('#fff0d2', 16, 0, 9, 0, 5, .2, 5); glow('#ffb766', 5, -9, 3, -5, .2, 3, 1); glow('#ffb766', 5, 9, 3, -5, .2, 3, 1); glow('#9db8d8', 3, 0, 4, 11, 8, 3, .2); glow('#5b3219', 1.2, 0, -5, 0, 20, .2, 20);
  const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(envS, .04).texture; pm.dispose();

  const M = (o) => new T.MeshStandardMaterial(o);
  const mWood = M({ map: wTex, bumpMap: wTex, bumpScale: .004, roughness: .42, envMapIntensity: .55 });
  const mWoodD = M({ map: wDark, bumpMap: wDark, bumpScale: .0035, roughness: .38, envMapIntensity: .6 });
  const mStone = M({ map: stoneTex, roughness: .93, envMapIntensity: .12 });
  const mBrass = M({ color: '#c59345', metalness: 1, roughness: .27, envMapIntensity: 1.3 });
  const mLeather = M({ color: '#3d0f10', roughness: .5, envMapIntensity: .5 });
  const mRobe = M({ color: '#0d0b0c', roughness: .72, envMapIntensity: .35 });
  const mSuit = M({ color: '#15171d', roughness: .8, envMapIntensity: .3 });
  const mSkin = M({ color: '#8f6348', roughness: .7, envMapIntensity: .2 });
  const mHair = M({ color: '#0b0807', roughness: .85, envMapIntensity: .3 });
  const mWhite = M({ color: '#d9d4c8', roughness: .9, envMapIntensity: .2 });

  function box(w, h, d, m, x, y, z, ry, parent) {
    const g = new T.BoxGeometry(w, h, d), b = new T.Mesh(g, m); b.position.set(x, y, z); if (ry) b.rotation.y = ry;
    // 木目が大きさに合わせてくり返すように UV を調整する
    if (m.map === wTex || m.map === wDark || m.map === stoneTex) {
      const k = m.map === stoneTex ? 6 : 2.2, uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const n = f * 4 + i; uv.setXY(n, uv.getX(n) * dims[f][0] / k, uv.getY(n) * dims[f][1] / k); }
    }
    b.castShadow = b.receiveShadow = true; (parent || S).add(b); return b;
  }
  function inst(g, m, list, cast) {
    const I = new T.InstancedMesh(g, m, list.length), o = new T.Object3D();
    list.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.rotation.set(p[5] || 0, p[3] || 0, 0); o.scale.setScalar(p[4] || 1); if (p[6]) o.scale.set(p[6][0], p[6][1], p[6][2]); o.updateMatrix(); I.setMatrixAt(i, o.matrix); });
    I.castShadow = cast !== false; I.receiveShadow = true; I.frustumCulled = false; S.add(I); return I;
  }

  // ---- 部屋 ----
  const floor = new T.Mesh(new T.PlaneGeometry(30, 40), M({ map: floorTex, roughness: .46, envMapIntensity: .55 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 4); floor.receiveShadow = true; S.add(floor);
  const carpet = new T.Mesh(new T.PlaneGeometry(2.5, 25), M({ map: carpetTex, roughness: 1, envMapIntensity: .05 }));
  carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, .012, 8.5); carpet.receiveShadow = true; S.add(carpet);
  for (const s of [-1, 1]) { box(.05, .02, 25, mBrass, s * 1.28, .012, 8.5).castShadow = false; }

  box(30, 13, .6, mStone, 0, 6.5, -15.3);
  box(30, 13, .6, mStone, 0, 6.5, 22);
  box(.6, 13, 38, mStone, -13.3, 6.5, 3.4); box(.6, 13, 38, mStone, 13.3, 6.5, 3.4);
  for (const s of [-1, 1]) { box(.14, 3.2, 37, mWoodD, s * 12.92, 1.6, 3.4); box(.24, .12, 37, mBrass, s * 12.9, 3.25, 3.4); }
  // 側壁の細い窓
  const mSlit = new T.MeshBasicMaterial({ color: new T.Color('#9fb6cf').multiplyScalar(.85), fog: true });
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const m = new T.Mesh(new T.PlaneGeometry(.42, 5.4), mSlit); m.position.set(s * 12.96, 7.2, -8 + i * 4.6); m.rotation.y = -s * Math.PI / 2; S.add(m);
    box(.12, 5.7, .1, mWoodD, s * 12.94, 7.2, -8 + i * 4.6 - .27); box(.12, 5.7, .1, mWoodD, s * 12.94, 7.2, -8 + i * 4.6 + .27);
  }
  // 正面の壁。縦の格子を並べ、中央を高くする
  box(17, 11, .3, mWoodD, 0, 6.2, -14.8);
  const fins = [];
  for (let i = -24; i <= 24; i++) { const a = Math.abs(i); if (a < 4) continue; fins.push([i * .34, 6.3, -14.45, 0, 1]); }
  inst(new T.BoxGeometry(.13, 10.6, .42), mWood, fins);
  box(2.6, 9.6, .22, mWood, 0, 6.6, -14.55); box(.09, 9.9, .34, mBrass, -1.36, 6.5, -14.42); box(.09, 9.9, .34, mBrass, 1.36, 6.5, -14.42);
  // 中央の紋。天秤を抽象化した、真鍮の円と竿
  const em = new T.Group(); em.position.set(0, 7.9, -14.38); S.add(em);
  const ring = new T.Mesh(new T.TorusGeometry(.86, .045, 10, 72), mBrass); em.add(ring);
  const beam = new T.Mesh(new T.CylinderGeometry(.028, .028, 1.18, 10), mBrass); beam.rotation.z = Math.PI / 2; beam.position.y = .33; em.add(beam);
  const post = new T.Mesh(new T.CylinderGeometry(.03, .045, 1.0, 12), mBrass); post.position.y = -.05; em.add(post);
  const foot = new T.Mesh(new T.CylinderGeometry(.24, .3, .06, 24), mBrass); foot.position.y = -.56; em.add(foot);
  for (const s of [-1, 1]) {
    const pan = new T.Mesh(new T.SphereGeometry(.23, 24, 10, 0, 6.3, Math.PI / 2, Math.PI / 2.6), mBrass.clone()); pan.material.side = T.DoubleSide; pan.position.set(s * .57, .02, 0); pan.scale.y = .6; em.add(pan);
    for (const q of [-1, 1]) { const st = new T.Mesh(new T.CylinderGeometry(.008, .008, .38, 5), mBrass); st.position.set(s * .57 + q * .1, .16, 0); st.rotation.z = q * .52; em.add(st); }
  }
  // 天井と丸い天窓
  const ceil = new T.Mesh(new T.RingGeometry(3.6, 30, 64), M({ color: '#241710', roughness: .95, envMapIntensity: .05, side: T.DoubleSide }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 12.4, -5); S.add(ceil);
  const well = new T.Mesh(new T.CylinderGeometry(3.6, 3.1, 2.4, 64, 1, true), new T.MeshBasicMaterial({ color: new T.Color('#e8cfa0').multiplyScalar(.6), side: T.BackSide, fog: false }));
  well.position.set(0, 13.6, -5); S.add(well);
  const sky = new T.Mesh(new T.CircleGeometry(3.1, 64), new T.MeshBasicMaterial({ color: new T.Color('#fff3d8').multiplyScalar(1.5), fog: false }));
  sky.rotation.x = Math.PI / 2; sky.position.set(0, 14.7, -5); S.add(sky);
  for (const [r, y] of [[3.62, 12.38], [4.5, 12.34], [5.4, 12.3]]) { const t = new T.Mesh(new T.TorusGeometry(r, r < 4 ? .1 : .035, 10, 90), mBrass); t.rotation.x = Math.PI / 2; t.position.set(0, y, -5); S.add(t); }

  // ---- 法壇(弧を描く長い机) ----
  const CZ = 8, RI = 17, span = .56;
  box(26, 1.2, 7, mWoodD, 0, .6, -12.1);
  box(8, .4, .8, mWoodD, 0, .2, -8.3);
  const arc = (r0, r1, h, m, y, a) => {
    const sh = new T.Shape(); sh.absarc(0, 0, r1, Math.PI / 2 - a, Math.PI / 2 + a, false); sh.absarc(0, 0, r0, Math.PI / 2 + a, Math.PI / 2 - a, true);
    const g = new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2, curveSegments: 72 });
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .45, uv.getY(i) * .45);
    const o = new T.Mesh(g, m); o.rotation.x = -Math.PI / 2; o.position.set(0, y, CZ); o.castShadow = o.receiveShadow = true; S.add(o); return o;
  };
  arc(RI, RI + 1.3, .11, mWoodD, 2.44, span);
  arc(RI + .1, RI + .24, 1.3, mWood, 1.18, span - .01);
  arc(RI - .02, RI + .06, .05, mBrass, 2.4, span);
  arc(RI + .02, RI + .3, .1, mWoodD, 1.2, span);
  const ribs = [], pan = [];
  for (let i = -23; i <= 23; i++) { const a = i * .0237; ribs.push([Math.sin(a) * (RI + .06), 1.86, CZ - Math.cos(a) * (RI + .06), -a, 1]); }
  inst(new T.BoxGeometry(.07, 1.1, .08), mWoodD, ribs);

  // 高い背もたれの椅子を15脚。中央の1脚だけが空いている
  const cs = new T.Shape(); { const w = .4, h = 1.75, r = .2; cs.moveTo(-w, 0); cs.lineTo(-w, h - r); cs.quadraticCurveTo(-w, h, -w + r, h); cs.quadraticCurveTo(0, h + .13, w - r, h); cs.quadraticCurveTo(w, h, w, h - r); cs.lineTo(w, 0); }
  const backG = new T.ExtrudeGeometry(cs, { depth: .1, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 3 });
  const cushG = new T.ExtrudeGeometry(cs, { depth: .05, bevelEnabled: true, bevelSize: .03, bevelThickness: .04, bevelSegments: 3 }); cushG.scale(.8, .86, 1); cushG.translate(0, .1, .12);
  const seats = [], heads = [], robes = [], hairs = [], bands = [];
  for (let i = -7; i <= 7; i++) {
    const a = i * .0735, r = RI + 2.15, x = Math.sin(a) * r, z = CZ - Math.cos(a) * r, k = i ? 1 : 1.13;
    seats.push([x, 1.62, z, -a, 1, 0, [k, k, 1]]);
    if (i) { const r2 = r - .42, x2 = Math.sin(a) * r2, z2 = CZ - Math.cos(a) * r2, j = .96 + rnd() * .08; robes.push([x2, 1.75, z2, -a, j]); heads.push([x2, 1.75 + 1.38 * j, z2 + .02, -a, 1, .05, [.122, .16, .14]]); hairs.push([x2, 1.75 + 1.395 * j, z2 + .008, -a, 1, -.62, [.134, .162, .154]]); bands.push([x2, 1.75 + 1.14 * j, z2 + .1, -a, 1]); }
  }
  inst(backG, mWoodD, seats); inst(cushG, mLeather, seats);
  const robeG = new T.LatheGeometry([[.42, 0], [.36, .45], [.33, .8], [.29, 1.0], [.2, 1.1], [.085, 1.16], [.07, 1.24], [0, 1.25]].map(p => new T.Vector2(p[0], p[1])), 20); robeG.scale(1, 1, .72); robeG.computeVertexNormals();
  inst(robeG, mRobe, robes);
  const ball = new T.SphereGeometry(1, 24, 18), cap2 = new T.SphereGeometry(1, 24, 14, 0, 6.2832, 0, 1.75);
  inst(ball, M({ color: '#5a3b2a', roughness: .8, envMapIntensity: .15 }), heads); inst(cap2, M({ color: '#1a1513', roughness: .8, envMapIntensity: .3 }), hairs); inst(new T.BoxGeometry(.07, .15, .05), mWhite, bands);

  // ---- 机の上(あなたの席) ----
  const TY = 2.58, desk = new T.Group(); S.add(desk);
  function bookStack(x, z, ry, n, cols) { let y = TY; for (let i = 0; i < n; i++) { const h = .035 + rnd() * .03, m = M({ color: cols[i % cols.length], roughness: .8, envMapIntensity: .2 }); const b = box(.3, h, .42, m, x + (rnd() - .5) * .03, y + h / 2, z + (rnd() - .5) * .03, ry + (rnd() - .5) * .16, desk); box(.285, h * .72, .425, mWhite, b.position.x + .004, y + h / 2, b.position.z, b.rotation.y, desk); y += h; } }
  bookStack(.98, -9.75, .2, 4, ['#4a1616', '#20303f', '#5a4526', '#2b1a12']);
  bookStack(-1.75, -9.7, -.24, 3, ['#20303f', '#4a1616', '#5a4526']);
  const sheet = box(.46, .006, .34, mWhite, .18, TY + .004, -9.62, .06, desk);
  const cord = box(.012, .009, .34, M({ color: '#8f1d1d', roughness: .8 }), -.02, TY + .007, -9.62, .06, desk);
  // 灯り
  const lamp = new T.Group(); lamp.position.set(1.55, TY, -9.55); desk.add(lamp);
  const lb = new T.Mesh(new T.CylinderGeometry(.1, .13, .035, 24), mBrass), lp = new T.Mesh(new T.CylinderGeometry(.013, .013, .42, 10), mBrass), ls = new T.Mesh(new T.CylinderGeometry(.07, .17, .16, 28, 1, true), M({ color: '#1d4a36', roughness: .25, emissive: '#2c7a55', emissiveIntensity: .55, side: T.DoubleSide }));
  lp.position.y = .22; ls.position.y = .46; lamp.add(lb, lp, ls);
  const bulb = new T.Mesh(new T.SphereGeometry(.045, 12, 10), new T.MeshBasicMaterial({ color: new T.Color('#ffd28a').multiplyScalar(2.4) })); bulb.position.y = .41; lamp.add(bulb);

  // ---- 木槌 ----
  const lathe = (pts, m, n) => { const o = new T.Mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n || 40), m); o.castShadow = o.receiveShadow = true; return o; };
  const mGav = M({ map: wTex, roughness: .24, envMapIntensity: 1, color: '#e0b48c' });
  const blk = lathe([[0, 0], [.176, 0], [.176, .008], [.168, .026], [.155, .034], [.168, .04], [.165, .055], [.15, .062], [0, .062]], mGav, 56);
  const GX = -.62, GZ = -9.55; blk.position.set(GX, TY, GZ); S.add(blk);
  const br = new T.Mesh(new T.TorusGeometry(.157, .006, 8, 56), mBrass); br.rotation.x = Math.PI / 2; br.position.set(GX, TY + .034, GZ); S.add(br);
  const gav = new T.Group(); gav.position.set(GX - .02, TY + .152, GZ - .62); S.add(gav);
  const hd = new T.Group(); hd.position.set(0, 0, .62); gav.add(hd);
  const hm = lathe([[0, -.155], [.07, -.155], [.083, -.146], [.086, -.115], [.074, -.104], [.082, -.092], [.082, -.05], [.07, -.036], [.072, 0], [.07, .036], [.082, .05], [.082, .092], [.074, .104], [.086, .115], [.083, .146], [.07, .155], [0, .155]], mGav, 48); hm.rotation.z = 0; hd.add(hm);
  hm.rotation.x = 0; hm.position.y = 0; hd.rotation.x = 0;
  for (const y of [-.07, .07]) { const b = new T.Mesh(new T.TorusGeometry(.0825, .0065, 8, 48), mBrass); b.rotation.x = Math.PI / 2; b.position.y = y; hd.add(b); }
  const hdl = lathe([[0, 0], [.02, 0], [.026, .03], [.021, .08], [.016, .2], [.018, .36], [.027, .48], [.024, .56], [.012, .585], [0, .59]], mGav, 24); hdl.rotation.x = Math.PI / 2; hdl.position.z = .0; hdl.scale.y = 1; gav.add(hdl);
  gav.position.y = TY + .062 + .155; // 槌の面が台に触れる高さ
  const rest = () => { gav.rotation.set(0, 0, 0); };
  rest();
  // 衝撃の輪と光
  const shock = new T.Mesh(new T.RingGeometry(.9, 1, 64), new T.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
  shock.rotation.x = -Math.PI / 2; shock.position.set(GX, TY + .07, GZ); S.add(shock);
  const flash = new T.PointLight('#ffcf8a', 0, 6, 1.6); flash.position.set(GX, TY + .5, GZ + .1); S.add(flash);

  // ---- 当事者席と証言台 ----
  function person(x, z, ry, suit, h, long) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(h); S.add(g);
    const add = (geo, m, px, py, pz, sx, sy, sz, rx, rz) => { const o = new T.Mesh(geo, m); o.position.set(px, py, pz); o.scale.set(sx, sy, sz); o.rotation.set(rx || 0, 0, rz || 0); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const cap = new T.CapsuleGeometry(1, 2.2, 6, 14);
    const body = new T.Mesh(new T.LatheGeometry([[0, .7], [.2, .7], [.205, .8], [.18, .98], [.21, 1.17], [.225, 1.32], [.18, 1.4], [.085, 1.445], [.065, 1.49], [0, 1.5]].map(p => new T.Vector2(p[0], p[1])), 20), suit); body.scale.z = .62; body.castShadow = true; g.add(body);
    add(cap, suit, -.09, .42, 0, .085, .2, .09); add(cap, suit, .09, .42, 0, .085, .2, .09);
    add(cap, suit, -.255, 1.1, .03, .055, .135, .06, -.18, -.1); add(cap, suit, .255, 1.1, .03, .055, .135, .06, -.18, .1);
    add(ball, mSkin, -.275, .8, .1, .045, .06, .045); add(ball, mSkin, .275, .8, .1, .045, .06, .045);
    add(ball, mSkin, 0, 1.65, .01, .09, .122, .108); add(ball, mSkin, 0, 1.585, .035, .062, .062, .07);
    add(cap2, mHair, 0, 1.662, .002, .099, .124, .118, -.6); if (long) { add(ball, mHair, 0, 1.6, -.05, .098, .16, .075); }
    for (const q of [-1, 1]) add(ball, mSkin, q * .09, 1.64, 0, .014, .028, .018);
    add(new T.CylinderGeometry(1, 1, 1, 10), mSkin, 0, 1.51, 0, .045, .09, .045);
    add(new T.BoxGeometry(1, 1, 1), mWhite, 0, 1.36, .125, .075, .15, .02, -.12);
    return g;
  }
  for (const s of [-1, 1]) {
    const g = new T.Group(); g.position.set(s * 5.6, 0, -.6); g.rotation.y = -s * 1.02; S.add(g);
    box(4.2, .09, 1.05, mWoodD, 0, .98, 0, 0, g); box(4.0, .92, .07, mWood, 0, .5, .42, 0, g); box(.08, .95, .95, mWood, -2, .48, 0, 0, g); box(.08, .95, .95, mWood, 2, .48, 0, 0, g); box(4.22, .025, .03, mBrass, 0, .955, .53, 0, g);
    for (let i = 0; i < 9; i++) box(.05, .8, .03, mWoodD, -1.8 + i * .45, .5, .47, 0, g);
    box(.36, .05, .28, mWhite, -.9, 1.05, .1, .2, g); box(.34, .09, .26, M({ color: s > 0 ? '#20303f' : '#4a1616', roughness: .8 }), .95, 1.07, .05, -.15, g);
  }
  // 原告側(傍聴席から見て左)と被告側。法壇を向いて立つ
  person(-5.9, .55, Math.PI - .42, mSuit, 1.0); person(-7.0, -.35, Math.PI - .62, M({ color: '#3b2420', roughness: .85, envMapIntensity: .25 }), .95, 1);
  person(5.9, .55, Math.PI + .42, M({ color: '#1b2230', roughness: .8, envMapIntensity: .3 }), 1.02); person(7.0, -.35, Math.PI + .62, mSuit, .98);
  // 証言台
  const ws = new T.Group(); ws.position.set(0, 0, -.8); S.add(ws);
  box(1.5, .1, 1.1, mWoodD, 0, .05, .2, 0, ws); box(1.15, .92, .08, mWood, 0, .56, -.25, 0, ws); box(1.25, .06, .5, mWoodD, 0, 1.05, -.12, 0, ws); box(1.27, .02, .02, mBrass, 0, 1.03, -.38, 0, ws);
  for (const s of [-1, 1]) box(.07, .92, .42, mWood, s * .55, .56, -.08, 0, ws);

  // ---- 柵と傍聴席 ----
  for (const s of [-1, 1]) {
    box(10.6, .1, .14, mWoodD, s * 7.1, 1.02, 4.4); box(10.6, .1, .12, mWoodD, s * 7.1, .1, 4.4);
    const bal = []; for (let i = 0; i < 27; i++) bal.push([s * (1.95 + i * .4), .56, 4.4, 0, 1]);
    inst(new T.LatheGeometry([[.02, -.42], [.045, -.38], [.03, -.2], [.05, 0], [.03, .2], [.045, .38], [.02, .42]].map(p => new T.Vector2(p[0], p[1])), 10), mWood, bal);
    box(.16, 1.2, .2, mWoodD, s * 1.72, .6, 4.4); const kn = new T.Mesh(ball, mBrass); kn.scale.setScalar(.09); kn.position.set(s * 1.72, 1.27, 4.4); S.add(kn);
  }
  const gb = [], gh = [], gr = [], benches = [];
  for (let r = 0; r < 6; r++) for (const s of [-1, 1]) {
    benches.push([s * 6.6, .62, 6.7 + r * 1.75, 0, 1]);
    for (let i = 0; i < 9; i++) if (rnd() < .78) { const x = s * (2.1 + i * 1.08 + rnd() * .2), z = 6.35 + r * 1.75, k = .92 + rnd() * .14; gb.push([x, .42, z, Math.PI + (rnd() - .5) * .4, k * .92]); gh.push([x, .42 + 1.27 * k, z - .02, Math.PI, 1, 0, [.105, .135, .12]]); gr.push([x, .42 + 1.285 * k, z - .008, Math.PI, 1, .6, [.116, .138, .132]]); }
  }
  inst(new T.BoxGeometry(9.6, .9, .09), mWoodD, benches);
  const crowd = [mSuit, M({ color: '#2a201c', roughness: .9, envMapIntensity: .2 })];
  inst(robeG, crowd[0], gb.filter((_, i) => i % 2)); inst(robeG, crowd[1], gb.filter((_, i) => !(i % 2)));
  inst(ball, mSkin, gh, false); inst(cap2, mHair, gr, false);
  // 入口の大扉
  box(5.4, 7, .3, mWood, 0, 3.5, 21.6); for (const s of [-1, 1]) { for (let j = 0; j < 3; j++) box(1.9, 1.75, .1, mWoodD, s * 1.25, 1.35 + j * 2.1, 21.42); const h = new T.Mesh(new T.TorusGeometry(.17, .025, 8, 28), mBrass); h.position.set(s * .32, 2.6, 21.3); S.add(h); }
  const seam = new T.Mesh(new T.PlaneGeometry(.05, 6.8), new T.MeshBasicMaterial({ color: new T.Color('#ffe2ae').multiplyScalar(2) })); seam.position.set(0, 3.4, 21.4); seam.rotation.y = Math.PI; S.add(seam);

  // ---- 光 ----
  S.add(new T.HemisphereLight('#a89478', '#2a1309', .33));
  const key = new T.SpotLight('#ffe6bd', 5.2, 40, .3, .55, .55); key.position.set(0, 14.4, -5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .02; key.shadow.camera.near = 4; key.shadow.camera.far = 30;
  S.add(key, key.target);
  const wash = new T.SpotLight('#ffb468', 1.5, 26, .85, .9, .6); wash.position.set(0, 11.5, -10.5); wash.target.position.set(0, 4.5, -14.6); S.add(wash, wash.target);
  const front = new T.SpotLight('#ffd9a8', 1.5, 34, .55, 1, .5); front.position.set(0, 10.5, 9); front.target.position.set(0, 1.8, -10); S.add(front, front.target);
  const sides = [-1, 1].map(s => { const l = new T.SpotLight('#ffd7a6', 0, 24, .34, .8, .4); l.position.set(s * 8.2, 9.6, 6.4); l.target.position.set(s * 6.2, 1.1, 0); S.add(l, l.target); return l; });
  const rimL = new T.DirectionalLight('#8fb0d6', .22); rimL.position.set(-9, 8, 18); S.add(rimL);
  const lampL = new T.PointLight('#ffbf75', 1.1, 4.2, 1.7); lampL.position.set(1.5, TY + .34, -9.5); S.add(lampL);
  const deskL = new T.SpotLight('#ffe2b4', 0, 9, .42, .8, .6); deskL.position.set(-.1, 6.4, -9.2); deskL.target.position.set(GX, TY, GZ); S.add(deskL, deskL.target);

  // 天窓から落ちる光の柱。縁ほど薄く、下へ行くほど消える
  const shaftM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
    uniforms: { c: { value: new T.Color('#ffdba0') }, k: { value: .5 }, t: { value: 0 } },
    vertexShader: 'varying vec2 u;varying vec3 n;varying vec3 v;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform vec3 c;uniform float k;uniform float t;varying vec2 u;varying vec3 n;varying vec3 v;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),2.4);float s=.72+.16*sin(u.x*44.+t*.13)+.12*sin(u.x*97.-t*.09);float f=smoothstep(0.,.35,u.y)*mix(.45,1.,u.y);gl_FragColor=vec4(c*e*s*f*k,1.);}' });
  const shaftG = new T.CylinderGeometry(1, 1, 1, 96, 1, true); shaftG.translate(0, -.5, 0); shaftG.rotateX(-Math.PI / 2);
  { const p = shaftG.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), w = z < .5 ? 1.7 : 2.15; p.setX(i, p.getX(i) * w); p.setY(i, p.getY(i) * w); } shaftG.computeVertexNormals(); }
  const shaft = new T.Mesh(shaftG, shaftM), shaft2 = new T.Mesh(shaftG, shaftM); shaft2.scale.set(.6, .6, 1); S.add(shaft, shaft2);
  // ほこり
  const DN = 420, dp = new Float32Array(DN * 3), ds = new Float32Array(DN); for (let i = 0; i < DN; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * 2.6; dp[i * 3] = Math.cos(a) * r; dp[i * 3 + 1] = rnd() * 11 + 1; dp[i * 3 + 2] = Math.sin(a) * r; ds[i] = rnd(); }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3)); dg.setAttribute('s', new T.BufferAttribute(ds, 1));
  const dustM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: 1 }, o: { value: V(0, 0, -5) } },
    vertexShader: 'attribute float s;uniform float t,px;uniform vec3 o;varying float a;void main(){vec3 p=position;p.y=mod(p.y-t*(.05+s*.09),11.)+1.;p.x+=sin(t*.23+s*40.)*.35;p.z+=cos(t*.19+s*70.)*.35;vec4 m=modelViewMatrix*vec4(p+o,1.);a=.35+.65*sin(t*.8+s*90.)*.5+.2;gl_PointSize=px*(9.+s*22.)/-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.86,.62)*smoothstep(.5,0.,d)*a*.55,1.);}' });
  const dust = new T.Points(dg, dustM); dust.frustumCulled = false; S.add(dust);
  // 灯りのにじみ
  const gT = tex(128, 128, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,214,150,1)'); q.addColorStop(.25, 'rgba(255,176,94,.35)'); q.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
  const spr = (x, y, z, s, o) => { const p = new T.Sprite(new T.SpriteMaterial({ map: gT, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, fog: false })); p.position.set(x, y, z); p.scale.setScalar(s); S.add(p); return p; };
  spr(1.55, TY + .4, -9.55, 1.1, .5); spr(0, 13.2, -5, 11, .38);
  const hit = spr(GX, TY + .1, GZ, 1.6, 0);
  // 壁の灯り
  for (const s of [-1, 1]) for (const z of [-11, -2.5, 6, 14.5]) { const m = new T.Mesh(new T.CylinderGeometry(.09, .15, .5, 16, 1, true), new T.MeshBasicMaterial({ color: new T.Color('#ffc37a').multiplyScalar(1.6), side: T.DoubleSide })); m.position.set(s * 12.65, 4.3, z); S.add(m); spr(s * 12.5, 4.35, z, 3, .42); }

  // ---- カメラ割り ----
  // p:位置 l:注視点 f:画角 t:光の落ちる先 b:[天窓の光, 正面, 左右の当事者席, 机]
  const A = V(0, 1.9, -11.1), B = V(0, .6, -.8);
  const SH = {
    title: { p: V(0, 2.5, 4.6), l: V(0, 4.5, -13), f: 54, t: A, b: [5.4, 1.4, 0, 0, 0] },
    record: { p: V(.05, 3.45, -10.72), l: V(-.1, 1.75, 3), f: 54, t: B, b: [5, .5, 3, 3, 1.4] },
    plaintiff: { p: V(-2.2, 1.9, -5.6), l: V(-6.3, 1.3, .1), f: 33, t: B, b: [2.6, .5, 3, .5, .2] },
    defendant: { p: V(2.2, 1.9, -5.6), l: V(6.3, 1.3, .1), f: 33, t: B, b: [2.6, .5, .5, 3, .2] },
    stand: { p: V(0, 3.1, -7.4), l: V(0, .75, 1.6), f: 50, t: B, b: [5.4, .4, 5, 5, .3] },
    bench: { p: V(-3.2, 2.1, -1.8), l: V(.5, 4.1, -13), f: 52, t: A, b: [5.2, 1.6, .4, .4, .4] },
    low: { p: V(3.0, 1.6, -.6), l: V(-.4, 4.9, -13.5), f: 54, t: A, b: [5, 1.5, .4, .4, .4] },
    desk: { p: V(.62, 3.42, -10.7), l: V(-.4, 2.5, -9.3), f: 52, t: B, b: [3.4, .4, .6, .6, 2.6] },
    gavel: { p: V(-1.75, 3.12, -10.5), l: V(-.6, 2.74, -9.62), f: 42, t: B, b: [1.4, .15, .3, .3, 6] },
    after: { p: V(0, 5.4, 2.5), l: V(0, 3.4, -12.5), f: 56, t: A, b: [6.2, 1.8, .4, .4, .6] },
    aisle: { p: V(0, 1.7, 13), l: V(0, 3.4, -12), f: 40, t: A, b: [5.4, 1.4, .8, .8, 0] }
  };
  const cur = { p: SH.aisle.p.clone(), l: SH.aisle.l.clone(), f: 40, t: A.clone(), b: SH.aisle.b.slice(), ox: 0, oy: 0 };
  let from = null, to = null, t0 = 0, dur = 0, W = 1, H = 1, off = [0, 0], cover = 0, asleep = false, shake = 0, shadowDirty = 3, tint = new T.Color('#ffe6bd'), tintTo = new T.Color('#ffe6bd'), strikeT = -1, strikeCb = null, hitDone = false;
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const snap = () => ({ p: cur.p.clone(), l: cur.l.clone(), f: cur.f, t: cur.t.clone(), b: cur.b.slice(), ox: cur.ox, oy: cur.oy });
  function shot(n, d) { const s = SH[n]; if (!s) return; from = snap(); to = s; t0 = performance.now(); dur = still ? 1 : (d == null ? 1500 : d); shadowDirty = 2; wake(); }

  // 画面のうち、操作パネルで隠れない部分の中央に被写体が来るように投影をずらす
  function layout(mode) {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, W * H > 900000 ? 1.5 : 2);
    R.setPixelRatio(dpr); R.setSize(W, H, false); dustM.uniforms.px.value = dpr * H / 700;
    cam.aspect = W / H; const wide = W > 900;
    off = mode === 'full' ? [0, .04] : mode === 'panel' ? (wide ? [.22, 0] : [0, .25]) : mode === 'title' ? (wide ? [-.0, .02] : [0, .06]) : [0, 0];
    cover = mode === 'panel' && !wide ? .5 : 0; wake();
  }
  function place(now) {
    if (to) {
      const x = Math.min(1, (now - t0) / dur), e = ease(x);
      cur.p.lerpVectors(from.p, to.p, e); cur.l.lerpVectors(from.l, to.l, e); cur.t.lerpVectors(from.t, to.t, e);
      cur.f = from.f + (to.f - from.f) * e; cur.b = from.b.map((v, i) => v + (to.b[i] - v) * e);
      if (from.t.distanceTo(to.t) > .1 && x < 1) shadowDirty = 1;
      if (x >= 1) { to = null; shadowDirty = 2; }
    }
    cur.ox += (off[0] - cur.ox) * .12; cur.oy += (off[1] - cur.oy) * .12;
    const s = still ? 0 : now * .00022, wob = still ? 0 : 1;
    cam.position.set(cur.p.x + Math.sin(s * 1.3) * .045 * wob + (rnd() - .5) * shake, cur.p.y + Math.sin(s * 1.9) * .03 * wob + (rnd() - .5) * shake, cur.p.z);
    cam.fov = cur.f * (cam.aspect > 1.2 ? .86 : 1.12); cam.lookAt(cur.l);
    cam.setViewOffset(W, H, W * cur.ox, H * cur.oy, W, H); cam.updateProjectionMatrix();
    key.target.position.copy(cur.t); key.intensity = cur.b[0]; front.intensity = cur.b[1]; sides[0].intensity = cur.b[2]; sides[1].intensity = cur.b[3]; deskL.intensity = cur.b[4];
    tint.lerp(tintTo, .05); key.color.copy(tint); shaftM.uniforms.c.value.copy(tint);
    const o = V(0, 14.5, -5), d = cur.t.clone().sub(o), L = d.length() + 1.5; shaft.position.copy(o); shaft.lookAt(cur.t); shaft.scale.set(1.25, 1.25, L); shaft2.position.copy(o); shaft2.lookAt(cur.t); shaft2.scale.set(.7, .7, L);
    shaftM.uniforms.k.value = cur.b[0] * .05; shaftM.uniforms.t.value = dustM.uniforms.t.value = still ? 5 : now / 1000;
    dustM.uniforms.o.value.set(0, 0, (cur.t.z - 5) / 2);
  }
  // 木槌:振り上げ → 静止 → 打撃 → 余韻
  function gavelStep(now) {
    if (strikeT < 0) return;
    const t = (now - strikeT) / 1000; let a;
    if (t < .42) a = -1.02 * ease(t / .42); else if (t < .56) a = -1.02 - (t - .42) * .5; else if (t < .66) { const q = (t - .56) / .1; a = -1.09 * (1 - q * q * q); } else if (t < .8) a = -.1 * Math.sin((t - .66) / .14 * Math.PI); else a = 0;
    gav.rotation.x = a; shadowDirty = 1;
    if (t >= .66 && !hitDone) { hitDone = true; shake = still ? 0 : .055; flash.intensity = 7; hit.material.opacity = 1; shock.material.opacity = .9; if (strikeCb) { strikeCb(); strikeCb = null; } }
    if (t > .66) { const q = (t - .66) / .55; shock.scale.setScalar(.2 + q * 1.8); shock.material.opacity = Math.max(0, .9 * (1 - q)); hit.material.opacity = Math.max(0, 1 - q * 1.6); hit.scale.setScalar(1.4 + q * 2); flash.intensity = Math.max(0, 7 * (1 - q * 1.7)); }
    shake *= .86; if (t > 1.5) { strikeT = -1; shake = 0; flash.intensity = 0; rest(); }
  }
  function strike(cb) { hitDone = false; strikeCb = cb; strikeT = performance.now() + (still ? 0 : 520); shot('gavel', 480); }

  let raf = 0, last = 0;
  function frame(now) {
    raf = 0; if (asleep || document.hidden) return;
    const busy = to || strikeT >= 0 || Math.abs(cur.oy - off[1]) > .002;
    if (busy || now - last > 32) {
      last = now; if (strikeT >= 0 && now >= strikeT) gavelStep(now); place(now);
      if (shadowDirty > 0) { R.shadowMap.needsUpdate = true; shadowDirty--; }
      // パネルの下に隠れる部分は描かない
      if (cover && !to) { R.setScissorTest(true); R.setScissor(0, H * (1 - cover) - H * .06, W, H * cover + H * .06); } else R.setScissorTest(false);
      R.render(S, cam);
    }
    if (still && !busy) return; raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && !asleep) raf = requestAnimationFrame(frame); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); asleep = true; canvas.style.opacity = 0; Court.ok = false; Court.strike = cb => setTimeout(cb, 250); });

  const MOOD = { iken: '#ffa680', gouken: '#c4d6f5', kaihi: '#e6e2da', other: '#ffd58a', none: '#ffe6bd' };
  Object.assign(window.Court, { ok: true, shot, strike, layout, mood(k) { tintTo.set(MOOD[k] || MOOD.none); wake(); }, sleep(v) { asleep = v; if (!v) wake(); }, info: R.info });
  layout('title');
  return true;
};
