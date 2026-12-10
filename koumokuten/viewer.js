import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('c');
const stage = canvas.parentElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 60);
camera.position.set(0.9, 0.55, 4.2);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.92, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 0.6;
controls.maxDistance = 7;
controls.maxPolarAngle = Math.PI * 0.53;
controls.autoRotate = !reduce;
controls.autoRotateSpeed = 0.55;

const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;

// ---------- 塑像マテリアル ----------
const U = { uReveal: { value: reduce ? 3 : -0.1 }, uBump: { value: 0.35 } };
const NOISE = `
float hh(vec3 p){p=fract(p*0.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x);vec3 f=fract(x);f=f*f*(3.0-2.0*f);
return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.55+vn(p*2.1)*.3+vn(p*4.3)*.15;}`;
const clay = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0.0, envMapIntensity: 0.55 });
clay.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;uniform float uReveal;uniform float uBump;${NOISE}`)
    .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vP.y>uReveal) discard;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 q=vP*260.0; float e=.35; float n0=fb(q);
        vec3 g=vec3(fb(q+vec3(e,0,0))-n0,fb(q+vec3(0,e,0))-n0,fb(q+vec3(0,0,e))-n0)/e;
        vec3 gv=(viewMatrix*vec4(g,0.)).xyz; normal=normalize(normal-uBump*0.12*(gv-dot(gv,normal)*normal)); }`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + (fb(vP*90.0)-.5)*.35, .35, 1.);`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float seam = smoothstep(.035, 0., uReveal - vP.y);
      totalEmissiveRadiance += vec3(1.0,.62,.22) * seam * 2.2;`);
};

let figure = null;
const figGroup = new THREE.Group();
scene.add(figGroup);

// ---------- モデル読み込み ----------
const loadBar = document.getElementById('loadBar'), loadTxt = document.getElementById('loadTxt'), loadEl = document.getElementById('load');
async function loadModel() {
  let res = await fetch('model.bin.gz').catch(() => null), b64 = false;
  if (!res || !res.ok) { res = await fetch('model.b64.txt'); b64 = true; }
  if (!res.ok) throw new Error('model ' + res.status);
  const total = +res.headers.get('content-length') || 0;
  const reader = res.body.getReader(); const chunks = []; let got = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    chunks.push(value); got += value.length;
    loadBar.style.width = total ? (got / total * 100).toFixed(0) + '%' : Math.min(95, got / 4e4) + '%';
    loadTxt.textContent = ' ' + (got / 1e6).toFixed(1) + ' MB';
  }
  let blob = new Blob(chunks);
  if (b64) { const s = atob((await blob.text()).trim()); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); blob = new Blob([u]); }
  const head = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  if (head[0] === 0x1f && head[1] === 0x8b) blob = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).blob();
  return blob.arrayBuffer();
}
function buildGeometry(buf) {
  const dv = new DataView(buf);
  const nv = dv.getUint32(0, true), ni = dv.getUint32(4, true);
  const mn = [0, 1, 2].map((a) => dv.getFloat32(8 + 4 * a, true)), mx = [0, 1, 2].map((a) => dv.getFloat32(20 + 4 * a, true));
  let o = 32;
  const qn = nv * 3 + ((nv * 3) % 2);
  const qp = new Uint16Array(buf, o, nv * 3); o += qn * 2;
  const nr = new Int8Array(buf, o, nv * 4); o += nv * 4;
  const cl = new Uint8Array(buf, o, nv * 4); o += nv * 4;
  const id = new Int32Array(buf.slice(o, o + ni * 4));
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
  const lin = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; lin[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  for (let v = 0; v < nv; v++) for (let a = 0; a < 3; a++) {
    pos[3 * v + a] = mn[a] + (qp[3 * v + a] / 65535) * (mx[a] - mn[a]);
    nrm[3 * v + a] = nr[4 * v + a] / 127;
    col[3 * v + a] = lin[cl[4 * v + a]];
  }
  const idx = new Uint32Array(ni); let p = 0; for (let i = 0; i < ni; i++) { p += id[i]; idx[i] = p; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}

// ---------- 舞台 ----------
const sets = {};
function grad(stops, w = 512, h = 512, radial = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const g = radial ? x.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.5, w * 0.75) : x.createLinearGradient(0, 0, 0, h);
  stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function woodTex() {
  const w = 1024, h = 1024, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = '#d8b88c'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const y = Math.random() * h, a = 0.03 + Math.random() * 0.07;
    x.strokeStyle = `rgba(${150 + Math.random() * 40 | 0},${105 + Math.random() * 30 | 0},${60 + Math.random() * 20 | 0},${a})`;
    x.lineWidth = 0.6 + Math.random() * 2.2; x.beginPath();
    for (let X = 0; X <= w; X += 32) x.lineTo(X, y + Math.sin(X * 0.004 + i) * 6 + Math.sin(X * 0.019 + i * 3) * 1.5);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.anisotropy = 8; return t;
}
function lockersBg() {
  const w = 1600, h = 900, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e9e3df'); g.addColorStop(1, '#cfc6bd'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.filter = 'blur(10px)';
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) {
    x.fillStyle = '#efe2df'; x.fillRect(40 + i * 128, 60 + j * 210, 118, 200);
    x.fillStyle = '#9da19b'; x.fillRect(40 + i * 128 + 18, 60 + j * 210 + 80, 16, 44);
  }
  x.fillStyle = '#c99a5c'; x.fillRect(1050, 500, 520, 60); x.fillStyle = '#8b6a43'; x.fillRect(1100, 560, 420, 120);
  x.filter = 'none';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function stoneTex() {
  const s = 256, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d');
  const d = x.createImageData(s, s);
  for (let i = 0; i < s * s; i++) { const v = 38 + Math.random() * 22; d.data[4 * i] = v; d.data[4 * i + 1] = v * 0.96; d.data[4 * i + 2] = v * 0.9; d.data[4 * i + 3] = 255; }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}
const floorMat = (opts) => new THREE.MeshStandardMaterial(opts);

function makeHall() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.16, 1.0, 4, 0.025), floorMat({ map: stoneTex(), color: 0x6d655a, roughness: 0.6 }));
  base.position.y = -0.08; base.receiveShadow = true; base.castShadow = true; g.add(base);
  const lip = new THREE.Mesh(new RoundedBoxGeometry(1.38, 0.05, 1.12, 3, 0.015), floorMat({ color: 0x2a221b, roughness: 0.5 }));
  lip.position.y = -0.185; lip.receiveShadow = true; g.add(lip);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64), floorMat({ color: 0xffffff, map: grad([[0, '#2a221a'], [0.35, '#16120e'], [0.7, '#070707']], 512, 512, true), roughness: 0.4, metalness: 0.0 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.21; floor.receiveShadow = true; g.add(floor);
  // 光の筋
  const coneGeo = new THREE.ConeGeometry(1.15, 4.2, 48, 1, true); coneGeo.translate(0, -2.1, 0);
  const coneMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vU;varying vec3 vN;varying vec3 vV;void main(){vU=uv;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying vec2 vU;varying vec3 vN;varying vec3 vV;uniform float t;void main(){float f=pow(abs(dot(vN,vV)),2.2);float a=f*smoothstep(0.,.5,vU.y)*smoothstep(1.,.75,vU.y)*.07*(0.9+0.1*sin(t*.7));gl_FragColor=vec4(vec3(1.,.78,.5)*a,a);}',
  });
  const cone = new THREE.Mesh(coneGeo, coneMat); cone.position.set(-0.9, 4.3, 1.4); cone.lookAt(0, 0.6, 0); cone.rotateX(-Math.PI / 2);
  g.add(cone);
  // 塵
  const N = 700, pg = new THREE.BufferGeometry(), pp = new Float32Array(N * 3), ps = new Float32Array(N);
  for (let i = 0; i < N; i++) { pp[3 * i] = (Math.random() - 0.5) * 2.6; pp[3 * i + 1] = Math.random() * 2.6; pp[3 * i + 2] = (Math.random() - 0.5) * 2.2; ps[i] = Math.random(); }
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('seed', new THREE.BufferAttribute(ps, 1));
  const pm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, pr: { value: renderer.getPixelRatio() } },
    vertexShader: 'attribute float seed;uniform float t;uniform float pr;varying float vA;void main(){vec3 p=position;p.y=mod(p.y+t*(.02+.03*seed),2.6);p.x+=sin(t*.3+seed*20.)*.05;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=pr*(1.5+2.5*seed)*(3./-mv.z);vec3 L=normalize(vec3(-.9,4.3,1.4));float inCone=smoothstep(.55,.95,dot(normalize(p-vec3(0.,.6,0.)),L));vA=(.25+.75*inCone)*(.4+.6*sin(t*.8+seed*30.)*.5+.3);}',
    fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d)*vA*.55;gl_FragColor=vec4(vec3(1.,.85,.6)*a,a);}',
  });
  const dust = new THREE.Points(pg, pm); g.add(dust);
  const key = new THREE.SpotLight(0xffd7a0, 48, 12, 0.36, 0.55, 1.6); key.position.set(-0.9, 4.3, 1.4); key.target.position.set(0, 0.8, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01; key.shadow.radius = 4;
  const rim = new THREE.DirectionalLight(0x8fb4ff, 2.8); rim.position.set(1.6, 2.2, -2.4);
  const fill = new THREE.HemisphereLight(0x3a3f4f, 0x140f0a, 0.35);
  const bounce = new THREE.PointLight(0xc78a4a, 0.6, 3); bounce.position.set(0.2, 0.15, 0.9);
  g.add(key, key.target, rim, fill, bounce);
  return { g, bg: grad([[0, '#2a2420'], [0.45, '#121012'], [1, '#050507']]), env: 0.25, exp: 1.05, fog: new THREE.Fog(0x0a0909, 6, 14), tick: (t) => { coneMat.uniforms.t.value = t; pm.uniforms.t.value = t; }, baseY: 0 };
}
function makeDesk() {
  const g = new THREE.Group();
  const deskMat = new THREE.MeshPhysicalMaterial({ map: woodTex(), roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const desk = new THREE.Mesh(new THREE.BoxGeometry(5, 0.06, 3.2), deskMat); desk.position.y = -0.03; desk.receiveShadow = true; g.add(desk);
  const sun = new THREE.DirectionalLight(0xfff3e4, 3.2); sun.position.set(2.2, 4.5, 1.6); sun.target.position.set(0, 0.6, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -1.3; sc.right = 1.3; sc.top = 2; sc.bottom = -1; sc.near = 1; sc.far = 10; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01; sun.shadow.radius = 5;
  const sky = new THREE.HemisphereLight(0xe8eef8, 0x9b7c58, 1.3);
  const win = new THREE.DirectionalLight(0xcfe0ff, 0.9); win.position.set(-3, 1.5, -1);
  g.add(sun, sun.target, sky, win);
  return { g, bg: lockersBg(), env: 0.6, exp: 1.0, fog: null, tick: () => {}, baseY: 0 };
}
function makeMuseum() {
  const g = new THREE.Group();
  const cyc = new THREE.Mesh(new THREE.PlaneGeometry(12, 12, 1, 40), floorMat({ color: 0xe9e6e0, roughness: 0.95, side: THREE.DoubleSide }));
  const pa = cyc.geometry.attributes.position; // 曲面に曲げる
  for (let i = 0; i < pa.count; i++) { const v = pa.getY(i) + 6; const r = 2.2; let y, z; if (v < 6) { y = 0; z = 6 - v; } else { const a = Math.min((v - 6) / r, Math.PI / 2); y = r - r * Math.cos(a) + Math.max(0, v - 6 - r * Math.PI / 2); z = -r * Math.sin(a); } pa.setXYZ(i, pa.getX(i), y - 0.21, z - 1.6); }
  cyc.geometry.computeVertexNormals(); cyc.receiveShadow = true; g.add(cyc);
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.21, 0.9, 3, 0.01), floorMat({ color: 0xf6f4f0, roughness: 0.8 }));
  plinth.position.y = -0.105; plinth.receiveShadow = true; plinth.castShadow = true; g.add(plinth);
  const key = new THREE.SpotLight(0xffffff, 40, 14, 0.5, 0.9, 1.4); key.position.set(1.8, 4, 2.6); key.target.position.set(0, 0.8, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01; key.shadow.radius = 8;
  const fill = new THREE.HemisphereLight(0xffffff, 0xd8d2c8, 0.9);
  const back = new THREE.DirectionalLight(0xffffff, 1.2); back.position.set(-2, 3, -3);
  g.add(key, key.target, fill, back);
  return { g, bg: grad([[0, '#f2f0eb'], [1, '#d9d5cc']]), env: 0.7, exp: 0.95, fog: null, tick: () => {}, baseY: 0 };
}
sets.hall = makeHall(); sets.desk = makeDesk(); sets.museum = makeMuseum();
let cur = null;
function useSet(name) {
  if (cur) scene.remove(cur.g);
  cur = sets[name]; scene.add(cur.g); stage.dataset.light = name;
  scene.background = cur.bg; scene.fog = cur.fog; scene.environmentIntensity = cur.env; renderer.toneMappingExposure = cur.exp;
  document.querySelectorAll('[data-light]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.light === name));
}
useSet('hall');
const fade = document.getElementById('fade');
document.querySelectorAll('[data-light]').forEach((b) => b.addEventListener('click', () => {
  if (reduce) return useSet(b.dataset.light);
  fade.style.opacity = 1; setTimeout(() => { useSet(b.dataset.light); fade.style.opacity = 0; }, 350);
}));

// ---------- 視点 ----------
const views = {
  front: { p: [0, 1.05, 3.6], t: [0, 0.92, 0] },
  side: { p: [3.4, 1.05, 0.6], t: [0, 0.92, 0] },
  back: { p: [-0.6, 1.25, -3.4], t: [0, 0.92, 0] },
  face: { p: [0.25, 1.62, 0.85], t: [0, 1.58, 0] },
  demon: { p: [0.9, 0.42, 1.2], t: [0, 0.14, 0.05] },
};
let tween = null;
function goView(v, dur = 1.4) {
  const from = { p: camera.position.clone(), t: controls.target.clone() };
  tween = { from, to: { p: new THREE.Vector3(...v.p), t: new THREE.Vector3(...v.t) }, t0: performance.now(), dur: reduce ? 0.001 : dur };
}
document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { setRot(false); goView(views[b.dataset.view]); }));
const rotBtn = document.getElementById('rot');
function setRot(on) { controls.autoRotate = on; rotBtn.setAttribute('aria-pressed', on); }
setRot(!reduce);
rotBtn.addEventListener('click', () => setRot(!controls.autoRotate));
controls.addEventListener('start', () => { tween = null; });

// ---------- 解説ホットスポット ----------
const HS = [
  { id: 'face', label: '表情', p: [0.075, 1.56, 0.05], n: [0.7, 0, 0.7], t: '怒りを内に秘めた顔', b: '眉をひそめ、口を固く結んで遠くをにらむ。怒りを外に表す持国天・増長天に対し、広目天・多聞天は静かな怒りの表情で造られる。', e: '入試：天平彫刻は写実的で人間味のある表現が特色。' },
  { id: 'brush', label: '筆', p: [-0.29, 0.66, 0.12], n: [-0.6, 0, 0.8], t: '右手の筆', b: '戒壇堂の広目天は右手に筆、左手に巻物を持つ。世界を見通し、書き記す姿とされる。', e: '写真問題では持物で四天王を見分けることがある。' },
  { id: 'scroll', label: '巻物', p: [0.37, 0.995, 0.18], n: [0.8, 0, 0.6], t: '左手の巻物', b: '筆と対になる持物。武器を持つことの多い四天王のなかで、文房具を持つのが戒壇堂広目天の特徴。', e: '' },
  { id: 'armor', label: '甲冑', p: [0.07, 1.26, 0.12], n: [0.2, 0, 1], t: '唐風の甲冑', b: '胸の円い胸甲、腰の帯、裾の広がった草摺。唐の武将の甲冑をもとにした姿で、天平文化が唐の影響を強く受けたことを示す。', e: '' },
  { id: 'lion', label: '獅子の飾り', p: [0.31, 1.27, -0.01], n: [1, 0, 0], t: '肩の獅子', b: 'このモデルでは上腕の外側に獅子の顔の飾り（獅噛）を付けた。四天王像の甲冑によく見られる意匠。', e: '' },
  { id: 'knot', label: '髻', p: [0, 1.82, 0], n: [0, 1, 0.3], t: '髻（もとどり）', b: '髪を頭上で高く結い上げたもの。額には鉢巻状の帯を巻く。', e: '' },
  { id: 'demon', label: '邪鬼', p: [0.21, 0.15, 0.13], n: [0.6, 0.3, 0.8], t: '踏みつけられる邪鬼', b: '四天王は仏法に逆らう邪鬼を足下に踏み、四方を守る。邪鬼の苦しげな顔にも作者の工夫が見える。', e: '' },
  { id: 'clay', label: '塑像', p: [0.19, 0.72, 0.13], n: [0.5, 0, 0.9], t: '粘土でできた像', b: '木の心木に藁などを巻き、粘土を盛り上げて造る技法。もとは彩色されていたが、現在は色がほとんど落ちている。', e: '入試：塑像＝粘土、乾漆像＝漆と麻布。阿修羅像は乾漆像。' },
];
const layer = document.getElementById('hsLayer');
layer.innerHTML = HS.map((h) => `<button class="hs off" data-id="${h.id}" aria-pressed="false">${h.label}</button>`).join('');
const hsEls = [...layer.children];
const cap = document.getElementById('cap');
let tagsOn = true;
function openCap(h) {
  document.getElementById('capT').textContent = h.t; document.getElementById('capB').textContent = h.b;
  const ex = document.getElementById('capE'); ex.textContent = h.e; ex.hidden = !h.e;
  cap.classList.add('on'); hsEls.forEach((el) => el.setAttribute('aria-pressed', el.dataset.id === h.id));
}
function closeCap() { cap.classList.remove('on'); hsEls.forEach((el) => el.setAttribute('aria-pressed', false)); }
layer.addEventListener('click', (e) => { const b = e.target.closest('.hs'); if (!b) return; const h = HS.find((x) => x.id === b.dataset.id); if (b.getAttribute('aria-pressed') === 'true') closeCap(); else openCap(h); });
document.getElementById('capX').addEventListener('click', closeCap);
const tagBtn = document.getElementById('tags');
tagBtn.addEventListener('click', () => { tagsOn = !tagsOn; tagBtn.setAttribute('aria-pressed', tagsOn); if (!tagsOn) closeCap(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCap(); });
const tmp = new THREE.Vector3(), tmpN = new THREE.Vector3(), camDir = new THREE.Vector3();
function placeTags() {
  const w = stage.clientWidth, h = stage.clientHeight;
  hsEls.forEach((el, i) => {
    const s = HS[i]; tmp.set(...s.p); tmpN.set(...s.n).normalize();
    camDir.copy(camera.position).sub(tmp).normalize();
    const vis = tagsOn && figure && U.uReveal.value > 2 && tmpN.dot(camDir) > 0.15;
    tmp.project(camera);
    el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px,${(-tmp.y * 0.5 + 0.5) * h}px) translate(-11px,-50%)`;
    el.classList.toggle('off', !vis || tmp.z > 1);
  });
}

// ---------- STL（直接開いたときのみ） ----------
const stlBtn = document.getElementById('stl');
let framed = true; try { framed = window.self !== window.top; } catch { framed = true; }
stlBtn.hidden = framed;
stlBtn.addEventListener('click', () => {
  if (!figure) return;
  const g = figure.geometry, p = g.attributes.position.array, ix = g.index.array, nt = ix.length / 3;
  const buf = new ArrayBuffer(84 + nt * 50), dv = new DataView(buf); dv.setUint32(80, nt, true);
  let o = 84; const S = 100; // 1単位 = 100mm
  for (let t = 0; t < nt; t++) {
    o += 12;
    for (let k = 0; k < 3; k++) { const v = ix[3 * t + k]; dv.setFloat32(o, p[3 * v] * S, true); dv.setFloat32(o + 4, -p[3 * v + 2] * S, true); dv.setFloat32(o + 8, p[3 * v + 1] * S, true); o += 12; }
    o += 2;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf])); a.download = 'koumokuten.stl'; a.click();
});

// ---------- ループ ----------
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.setViewOffset(w, h, w < 700 ? 0 : -w * 0.04, h * (w < 700 ? 0.06 : 0.03), w, h);
  camera.zoom = Math.min(1, (w / h) / 0.85);
  camera.updateProjectionMatrix();
}
const ro = new ResizeObserver(resize); ro.observe(stage); resize();
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
let revealStart = 0;
const clock = new THREE.Clock();
function frame() {
  const t = clock.getElapsedTime();
  if (tween) {
    const k = Math.min(1, (performance.now() - tween.t0) / 1000 / tween.dur), e = ease(k);
    camera.position.lerpVectors(tween.from.p, tween.to.p, e); controls.target.lerpVectors(tween.from.t, tween.to.t, e);
    if (k >= 1) tween = null;
  }
  if (figure && U.uReveal.value < 3) { const k = (performance.now() - revealStart) / 3200; U.uReveal.value = k >= 1 ? 3 : -0.05 + ease(k) * 1.95; }
  cur.tick(t);
  controls.update();
  renderer.render(scene, camera);
  placeTags();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

loadModel().then((buf) => {
  const geo = buildGeometry(buf);
  figure = new THREE.Mesh(geo, clay); figure.castShadow = true; figure.receiveShadow = true;
  figGroup.add(figure);
  loadEl.remove();
  revealStart = performance.now();
  if (!reduce) { camera.position.set(1.6, 0.35, 3.1); goView({ p: [0.55, 1.1, 3.5], t: [0, 0.92, 0] }, 3.6); }
}).catch((e) => { loadTxt.textContent = ' 読み込めませんでした（' + e.message + '）'; console.error(e); });
