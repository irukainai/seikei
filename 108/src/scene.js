/* 除夜の鐘。108個の乳（鐘のいぼ）が、覚えた語の数だけ灯る。 */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Points, InstancedMesh, BufferGeometry, BufferAttribute,
  InstancedBufferGeometry, InstancedBufferAttribute, PlaneGeometry, CylinderGeometry, BoxGeometry, TorusGeometry, LatheGeometry, SphereGeometry,
  MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, Color, Vector2, Vector3, Matrix4, Quaternion, Object3D, Fog,
  DirectionalLight, PointLight, HemisphereLight, PMREMGenerator, TextureLoader, SRGBColorSpace, RepeatWrapping, ClampToEdgeWrapping,
  AdditiveBlending, ACESFilmicToneMapping, PCFShadowMap, BackSide, DoubleSide, LinearMipmapLinearFilter, DynamicDrawUsage, FramebufferTexture, LinearFilter,
} from 'three';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const BELL_Y = 1.6, HOOK_Y = 3.95, CAM_Y = 1.0, CAM_Z = 7.5;

/* 鐘の外形：高さ y での半径 */
const PROFILE = [[.700, 0], [.708, .03], [.704, .08], [.690, .125], [.668, .16], [.655, .30], [.640, .60], [.622, .95], [.603, 1.30], [.582, 1.60], [.566, 1.74], [.545, 1.80], [.505, 1.862], [.43, 1.915], [.32, 1.955], [.18, 1.985], [0, 2.0]];
const cat = (p0, p1, p2, p3, t) => .5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
const profileAt = s => { const n = PROFILE.length - 1, i = Math.min(n - 1, Math.floor(s)), t = s - i, g = k => PROFILE[clamp(k, 0, n)]; return [Math.max(0, cat(g(i - 1)[0], g(i)[0], g(i + 1)[0], g(i + 2)[0], t)), cat(g(i - 1)[1], g(i)[1], g(i + 1)[1], g(i + 2)[1], t)]; };
const radiusAt = y => { let a = 0, b = PROFILE.length - 1; for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (profileAt(m)[1] < y) a = m; else b = m; } return profileAt(a)[0]; };
const CORDS = [.150, .385, .565, .755, 1.335, 1.735];

function bellGeometry() {
  const ys = [];
  for (let s = 0; s <= PROFILE.length - 1 + 1e-6; s += .25) ys.push(s);
  const rows = ys.map(s => { const [r, y] = profileAt(Math.min(s, PROFILE.length - 1.0001)); return { r, y }; });
  for (const c of CORDS) for (const d of [-.034, -.026, -.018, -.013, -.007, 0, .007, .013, .018, .026, .034]) rows.push({ r: radiusAt(c + d), y: c + d, cord: Math.max(Math.sqrt(clamp(1 - (d / .013) ** 2)) * .016, Math.abs(Math.abs(d) - .026) < .004 ? .008 : 0) });
  rows.sort((a, b) => a.y - b.y);
  const R = rows.length, C = 112, pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i < R; i++) {
    const { r, y, cord = 0 } = rows[i], e = .004;
    const dr = y > 1.97 ? -8 : (radiusAt(Math.min(1.995, y + e)) - radiusAt(Math.max(0, y - e))) / (2 * e), l = Math.hypot(1, dr);
    for (let j = 0; j <= C; j++) {
      const u = j / C, th = (u - .125) * TAU, s = Math.sin(th), c = Math.cos(th), rr = r + cord;
      pos.push(s * rr, y, c * rr); nor.push(s / l, -dr / l, c / l); uv.push(u, y / 2);
    }
  }
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < C; j++) { const a = i * (C + 1) + j, b = a + C + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); return g;
}

/* 番号 n (1..108) の乳の位置。鐘の1面に27個、漢文と同じく右上から下へ、右から左へ。 */
export function studPlace(n) {
  const k = n - 1, q = Math.floor(k / 27), m = k % 27, col = Math.floor(m / 3), row = m % 3;
  return { q, th: q * Math.PI / 2 + (4 - col) * .125, y: [1.632, 1.535, 1.438][row] };
}

export async function createScene(canvas, base, opt = {}) {
  const still = opt.still;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.capture });
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  const scene = new Scene(), camera = new PerspectiveCamera(40, 1, .1, 200);
  const load = (n, srgb) => new TextureLoader().loadAsync(base + n + '.webp').then(t => { if (srgb) t.colorSpace = SRGBColorSpace; t.anisotropy = Math.min(2, renderer.capabilities.getMaxAnisotropy()); return t; });
  const [tc, tn, to, tNight, tDawn, tMorn, tTree, tWood] = await Promise.all([load('c', 1), load('n'), load('orm'), load('night', 1), load('dawn', 1), load('morning', 1), load('trees'), load('wood', 1)]);
  [tc, tn, to].forEach(t => { t.wrapS = RepeatWrapping; });
  tWood.wrapS = tWood.wrapT = RepeatWrapping;

  const v3 = new Vector3(), fixed = []; // fixed：動かないもの。1枚の絵にして使い回す
  const uTime = { value: 0 }, uDawn = { value: 0 }, uPulse = { value: 99 }, uWind = { value: 0 }, uPx = { value: 1 };

  /* ---------- 空と富士（焼き込んだ3枚を時刻で混ぜる） ---------- */
  {
    const D = 90, K = 2, XM = 1.15, N = 96, g = new BufferGeometry(), p = [], uv = [], ix = [];
    for (let i = 0; i <= N; i++) { const s = i / N * 2 - 1, x = Math.sinh(K * s) / Math.sinh(K) * XM; for (const [Y, v] of [[-.10, 0], [.62, 1], [1.4, 1]]) { p.push(x * D, CAM_Y + Y * D, 0); uv.push(i / N, v); } }
    for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k, b = a + 3; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix);
    const m = new ShaderMaterial({
      depthWrite: false, side: DoubleSide, uniforms: { a: { value: tNight }, b: { value: tDawn }, c: { value: tMorn }, uDawn, uTime },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D a,b,c;uniform float uDawn,uTime;varying vec2 vUv;
        void main(){float k1=smoothstep(.10,.80,uDawn),k2=smoothstep(.86,1.,uDawn);
        vec3 col=mix(texture2D(a,vUv).rgb,texture2D(b,vUv).rgb,k1);col=mix(col,texture2D(c,vUv).rgb,k2);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
        }`,
    });
    const sky = new Mesh(g, m); sky.position.z = CAM_Z - D; sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky); fixed.push(sky);
    // 星
    const r = seeded(5), n = 520, sp = new Float32Array(n * 3), sr = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const x = (r() * 2 - 1) * (r() < .5 ? .3 : 1.1), y = .13 + r() * .7; sp.set([x * 88, CAM_Y + y * 88, CAM_Z - 88], i * 3); sr.set([.6 + Math.pow(r(), 6) * 2.4, r() * TAU], i * 2); }
    const sg = new BufferGeometry(); sg.setAttribute('position', new BufferAttribute(sp, 3)); sg.setAttribute('r', new BufferAttribute(sr, 2));
    const stars = new Points(sg, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uTime, uDawn, uPx },
      vertexShader: 'attribute vec2 r;uniform float uTime,uDawn,uPx;varying float vA;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=(1.6+r.x*1.5)*uPx;vA=(.30+.28*r.x)*(.72+.28*sin(uTime*(.7+r.x)+r.y))*(1.-smoothstep(.05,.5,uDawn));}',
      fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.85,.92,1.)*vA*exp(-d*d*4.),1.);}',
    })); stars.renderOrder = -9; stars.frustumCulled = false; scene.add(stars); fixed.push(stars);
  }

  /* ---------- 時刻ごとの色 ---------- */
  const KEY = (n, d, m) => ({ n: new Color(n), d: new Color(d), m: new Color(m) });
  const PAL = {
    fog: KEY('#4a6a99', '#d98f88', '#f6dcb4'), key: KEY('#a9c4ff', '#ffa27a', '#ffd79a'), sky: KEY('#33538c', '#9a78a8', '#b9cfea'), gnd: KEY('#28406b', '#a87586', '#f1d9bd'),
    treeD: KEY('#0a1830', '#2e2748', '#50566f'), treeS: KEY('#7f9ccb', '#d99a9d', '#ffe6c4'), snow: KEY('#465f86', '#927a98', '#b3a294'), stone: KEY('#2b3342', '#453d50', '#5d5752'),
  };
  const pal = (k, out = new Color()) => { const d = uDawn.value, a = smooth(.10, .80, d), b = smooth(.86, 1, d); return out.copy(PAL[k].n).lerp(PAL[k].d, a).lerp(PAL[k].m, b); };
  scene.fog = new Fog(0x4a6a99, 10, 70);
  const moon = new DirectionalLight(0xffffff, 2.4); moon.position.set(-3.6, 5.2, -1.6); scene.add(moon);
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 26 }); moon.shadow.bias = -.0008; moon.shadow.normalBias = .03; moon.shadow.radius = 3;
  const hemi = new HemisphereLight(0x33538c, 0x28406b, 1); scene.add(hemi);
  const lampL = new PointLight(0xffa04e, 20, 12, 1.8); lampL.position.set(2.5, 1.5, 3.4); scene.add(lampL);
  const lampFill = new PointLight(0xffb26a, 5, 9, 1.8); lampFill.position.set(-2.4, 1.0, 3.2); scene.add(lampFill);
  const goldL = new PointLight(0xffc25e, 0, 5, 1.7); goldL.position.set(0, 3.25, 1.6); scene.add(goldL);

  /* ---------- 映り込み ---------- */
  const pm = new PMREMGenerator(renderer), envScene = new Scene();
  const envM = new ShaderMaterial({
    side: BackSide, uniforms: { top: { value: new Color() }, hor: { value: new Color() }, bot: { value: new Color() }, kd: { value: new Vector3(-.5, .7, -.3).normalize() }, kc: { value: new Color() }, warm: { value: 1 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 top,hor,bot,kd,kc;uniform float warm;varying vec3 d;void main(){vec3 n=normalize(d);
      vec3 c=n.y>0.?mix(hor,top,smoothstep(0.,.7,n.y)):mix(hor,bot,smoothstep(0.,-.35,n.y));
      c+=kc*(smoothstep(.93,1.,dot(n,kd))*7.+pow(max(dot(n,kd),0.),5.)*.5);
      vec3 w=normalize(vec3(.72,.02,.70));c+=vec3(1.,.50,.18)*(smoothstep(.90,1.,dot(n,w))*7.*warm);
      vec3 w2=normalize(vec3(-.62,-.02,.80));c+=vec3(1.,.55,.22)*(smoothstep(.94,1.,dot(n,w2))*3.*warm);
      gl_FragColor=vec4(c,1.);}`,
  });
  envScene.add(new Mesh(new SphereGeometry(10, 32, 24), envM));
  const groundM = new MeshStandardMaterial({ roughness: .86, metalness: 0, envMapIntensity: .5 }), stone = new MeshStandardMaterial({ roughness: .95, metalness: 0, envMapIntensity: .5 }), snowM = new MeshStandardMaterial({ roughness: .85, envMapIntensity: .5 });
  let envAt = -9, envRT = null;
  const relight = () => {
    const d = uDawn.value, m = smooth(.86, 1, d);
    pal('fog', scene.fog.color); pal('key', moon.color); pal('sky', hemi.color); pal('gnd', hemi.groundColor);
    moon.intensity = 2.5 + d * .5 + m * 1.3; hemi.intensity = .95 + d * .35 - m * .35; scene.environmentIntensity = 1 - m * .30;
    v3.set(-3.4 + d * 2.0 + m * 1.1, 5.0 - d * 1.2 + m * .5, -3.4 - m * .3).normalize().multiplyScalar(13); moon.position.copy(v3);
    pal('snow', groundM.color); pal('snow', snowM.color).multiplyScalar(1.15); pal('stone', stone.color); pal('treeD', treeU.dk.value); pal('treeS', treeU.sn.value); treeU.fg.value.copy(scene.fog.color);
    renderer.toneMappingExposure = 1.12 + m * .05;
    if (Math.abs(d - envAt) > .03) {
      envAt = d; pal('sky', envM.uniforms.top.value).multiplyScalar(.7 + m); pal('fog', envM.uniforms.hor.value).multiplyScalar(.9 + d * .5); pal('gnd', envM.uniforms.bot.value).multiplyScalar(.8 + d * .3); pal('key', envM.uniforms.kc.value).multiplyScalar(1 + d); envM.uniforms.warm.value = 1 - m * .75;
      const rt = pm.fromScene(envScene, .02); scene.environment = rt.texture; if (envRT) envRT.dispose(); envRT = rt;
    }
  };

  /* ---------- 雪の地面 ---------- */

  const N2 = (() => { const r = seeded(9), g = Array.from({ length: 4096 }, r), at = (x, y) => g[((x & 63) + (y & 63) * 64)]; return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; })();
  const groundY = (x, z) => { const path = Math.exp(-((x - Math.sin(z * .5) * .15) ** 2) / .35) * .07 * smooth(-7, 2, z); return (N2(x * .5 + 20, z * .5 + 20) - .5) * .30 + (N2(x * 1.7 + 5, z * 1.7) - .5) * .09 + (N2(x * 6, z * 6) - .5) * .018 - path - Math.pow(clamp((-z - 6) / 12, 0, 2), 1.6) * 4.2 + smooth(2.2, 7, Math.abs(x)) * .55; };
  {
    const g = new PlaneGeometry(44, 26, 170, 130); g.rotateX(-Math.PI / 2); g.translate(0, 0, -5.5);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    const m = groundM;
    m.onBeforeCompile = s => {
      s.uniforms.uPulse = uPulse; s.uniforms.uTime = uTime;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW;uniform float uPulse,uTime;
        float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 q=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5);return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y);}
        float sh(vec2 p){float w=vn(p*.7);return vn(p*vec2(1.6,4.6)+w*2.4)*.055+vn(p*vec2(5.,11.)+w*3.)*.016+vn(p*42.)*.0035;}
        float h21(vec2 p){p=fract(p*vec2(233.34,851.73));p+=dot(p,p+23.45);return fract(p.x*p.y);}`)
        .replace('#include <normal_fragment_maps>', `{vec2 p=vW.xz;float e=.012,h=sh(p);vec3 gn=vec3(sh(p+vec2(e,0.))-h,0.,sh(p+vec2(0.,e))-h)/e;normal=normalize(normal-(viewMatrix*vec4(gn,0.)).xyz*.55*smoothstep(16.,4.,length(vW-cameraPosition)));}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {float r=length(vW.xz);float w=0.;for(int i=0;i<3;i++){float q=uPulse-float(i)*.16;float R=q*3.4;w+=exp(-pow((r-R)/.13,2.))*exp(-q*1.9)*step(0.,q)*(1.-float(i)*.25);}
        totalEmissiveRadiance+=vec3(1.,.78,.45)*w*.55;
        vec2 c=floor(vW.xz*85.);float s=h21(c);float tw=step(.9965,s)*pow(.5+.5*sin(uTime*1.6+s*4000.+cameraPosition.x*60.),6.);
        totalEmissiveRadiance+=vec3(.8,.9,1.)*tw*.7*smoothstep(12.,3.,length(vW-cameraPosition));}`);
    };
    const gr = new Mesh(g, m); gr.receiveShadow = true; scene.add(gr); fixed.push(gr);
  }

  /* ---------- 杉木立 ---------- */
  const treeU = { map: { value: tTree }, dk: { value: new Color() }, sn: { value: new Color() }, fg: { value: new Color() } };
  {
    const r = seeded(21), T = [];
    for (let i = 0; i < 120; i++) {
      const z = -5 - Math.pow(r(), .8) * 26, dist = CAM_Z - z, side = r() < .5 ? -1 : 1, edge = .125 + .012 * r() + (z > -9 ? .03 : 0), X = edge + Math.pow(r(), 1.5) * .75;
      const h = (4.4 + r() * 3.4) * (z > -9 ? .8 : 1), x = side * X * dist, gy = z > -18 ? groundY(clamp(x, -21, 21), z) : -4.5;
      T.push([x, Math.max(gy, -4.8) - .15, z, h, Math.floor(r() * 4) * (r() < .5 ? 1 : 1), r() < .5 ? -1 : 1, .85 + r() * .3]);
    }
    T.sort((a, b) => a[2] - b[2]);
    const q = new PlaneGeometry(.5, 1); q.translate(0, .5, 0);
    const g = new InstancedBufferGeometry(); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; g.instanceCount = T.length;
    g.setAttribute('a', new InstancedBufferAttribute(new Float32Array(T.flatMap(t => t.slice(0, 4))), 4)); g.setAttribute('b', new InstancedBufferAttribute(new Float32Array(T.flatMap(t => t.slice(4))), 3));
    const m = new ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...treeU, uTime },
      vertexShader: 'attribute vec4 a;attribute vec3 b;varying vec2 vUv;varying float vD,vH,vB;uniform float uTime;void main(){vec3 p=vec3(position.x*b.y*a.w,position.y*a.w,0.)+a.xyz;p.x+=sin(uTime*.6+a.x)*.012*position.y*position.y*a.w;vUv=vec2((uv.x+b.x)*.25,uv.y);vH=position.y;vB=b.z;vec4 v=viewMatrix*vec4(p,1.);vD=-v.z;gl_Position=projectionMatrix*v;}',
      fragmentShader: `uniform sampler2D map;uniform vec3 dk,sn,fg;varying vec2 vUv;varying float vD,vH,vB;void main(){vec4 t=texture2D(map,vUv);if(t.a<.02)discard;
        vec3 c=mix(dk*(.6+t.r*1.6),sn*(.55+.6*t.r),t.g)*vB;float f=smoothstep(12.,46.,vD)*.80;f=max(f,(1.-smoothstep(.0,.42,vH))*smoothstep(11.,22.,vD)*.95);
        gl_FragColor=vec4(mix(c,fg*.92,f),t.a);
        #include <colorspace_fragment>
        }`,
    });
    const tr = new Mesh(g, m); tr.frustumCulled = false; tr.renderOrder = 1; scene.add(tr); fixed.push(tr);
  }

  /* ---------- 鐘楼の木組み ---------- */
  const wood = new MeshStandardMaterial({ map: tWood, bumpMap: tWood, bumpScale: 1.4, roughness: .82, metalness: 0, color: 0xb59a80, envMapIntensity: .5 });
  const beam = (w, h, d, x, y, z) => { const g = new BoxGeometry(w, h, d), u = g.attributes.uv, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < u.count; i++) { const L = w > d ? p.getX(i) : p.getZ(i), S = Math.abs(n.getY(i)) > .5 ? (w > d ? p.getZ(i) : p.getX(i)) : p.getY(i); u.setXY(i, L * .35 + x * .3, S * .9 + z * .21); } const m = new Mesh(g, wood); m.position.set(x, y, z); scene.add(m); fixed.push(m); return m; };
  beam(9, .40, .46, 0, HOOK_Y + .30, 0); beam(.30, .26, 5.4, -2.45, HOOK_Y + .02, 0); beam(.30, .26, 5.4, 2.45, HOOK_Y + .02, 0);
  for (const x of [-2.45, 2.45]) for (const z of [-1.95, 1.95]) { const g = new CylinderGeometry(.155, .175, 5, 28, 1); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * 1.8, u.getX(i) * 2); const m = new Mesh(g, wood); m.position.set(x, 2.2, z); scene.add(m); if (z < 0) fixed.push(m); }
  const iron = new MeshStandardMaterial({ color: 0x2b2a2c, roughness: .55, metalness: .85 });
  const add = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m; };
  add(scene, new CylinderGeometry(.034, .034, .22, 14), iron, 0, HOOK_Y + .04, 0);
  add(scene, new TorusGeometry(.075, .024, 12, 28), iron, 0, HOOK_Y - .10, 0, 0, Math.PI / 2);

  /* ---------- 梵鐘 ---------- */
  const swing = new Group(); swing.position.y = HOOK_Y - .06; scene.add(swing);
  const bell = new Group(); bell.position.y = BELL_Y - (HOOK_Y - .06); swing.add(bell);
  const bronze = new MeshStandardMaterial({ map: tc, normalMap: tn, normalScale: new Vector2(1.05, 1.05), roughnessMap: to, metalnessMap: to, aoMap: to, roughness: 1, metalness: 1, envMapIntensity: 1.45 });
  bronze.aoMap.channel = 0; bell.add(new Mesh(bellGeometry(), bronze));
  const plain = new MeshStandardMaterial({ color: 0x4a4536, roughness: .62, metalness: .7, envMapIntensity: 1.0 });
  const inside = new MeshStandardMaterial({ color: 0x3a3126, roughness: .8, metalness: .5, envMapIntensity: .5, side: DoubleSide });
  bell.add(new Mesh(new LatheGeometry([[.700, 0], [.692, -.006], [.625, -.006], [.612, .004], [.598, .08], [.575, .5], [.545, 1.2], [.50, 1.65], [.3, 1.8], [0, 1.84]].map(p => new Vector2(...p)), 96), inside));
  // 竜頭
  add(bell, new CylinderGeometry(.15, .20, .05, 40), plain, 0, 2.0, 0); add(bell, new TorusGeometry(.125, .042, 16, 40, Math.PI * 1.15), plain, 0, 2.085, 0, 0, 0, -Math.PI * .075);
  for (const s of [-1, 1]) { add(bell, new SphereGeometry(.062, 20, 14), plain, s * .135, 2.075, 0).scale.set(1.25, .95, .9); add(bell, new SphereGeometry(.030, 14, 10), plain, s * .205, 2.055, 0); add(bell, new CylinderGeometry(.006, .018, .085, 10), plain, s * .10, 2.15, .028, .3, 0, s * -.7); }
  add(bell, new SphereGeometry(.05, 18, 14), plain, 0, 2.225, 0).scale.set(.9, 1.15, .9);

  // 108の乳
  const studG = new LatheGeometry([[.031, -.004], [.031, .005], [.024, .009], [.021, .012], [.0235, .020], [.0225, .029], [.017, .037], [.008, .042], [0, .043]].map(p => new Vector2(...p)), 20);
  const lit = new Float32Array(108), goal = new Float32Array(108), flash = new Float32Array(108);
  const aLit = new InstancedBufferAttribute(lit, 1); aLit.setUsage(DynamicDrawUsage); const aFl = new InstancedBufferAttribute(flash, 1); aFl.setUsage(DynamicDrawUsage);
  studG.setAttribute('aLit', aLit); studG.setAttribute('aFl', aFl);
  const studM = new MeshStandardMaterial({ color: 0x4d4a34, roughness: .55, metalness: .75, envMapIntensity: .9 });
  studM.onBeforeCompile = s => {
    s.uniforms.uTime = uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLit,aFl;varying float vL,vF,vK;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=aLit;vF=aFl;vP=position;vK=fract(sin(float(gl_InstanceID)*12.9)*43758.5);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL,vF,vK;varying vec3 vP;uniform float uTime;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {float core=smoothstep(.0,.040,vP.y);float br=.88+.12*sin(uTime*1.7+vK*40.);
      vec3 ember=vec3(.95,.20,.035)*smoothstep(.0,.7,vL)*.95;vec3 gold=vec3(1.,.50,.10)*1.25;
      totalEmissiveRadiance+=mix(ember,gold,smoothstep(.72,1.,vL))*(.25+.95*core)*br*step(.01,vL)+vec3(1.,.85,.55)*vF*3.;}`);
  };
  const studs = new InstancedMesh(studG, studM, 108), glowP = new Float32Array(108 * 3);
  { const o = new Object3D(), up = new Vector3(0, 1, 0), n = new Vector3(); for (let i = 0; i < 108; i++) { const { th, y } = studPlace(i + 1), r = radiusAt(y); n.set(Math.sin(th), .06, Math.cos(th)).normalize(); o.position.set(Math.sin(th) * r, y, Math.cos(th) * r); o.quaternion.setFromUnitVectors(up, n); o.updateMatrix(); studs.setMatrixAt(i, o.matrix); glowP.set([Math.sin(th) * (r + .055), y, Math.cos(th) * (r + .055)], i * 3); } }
  bell.add(studs);
  const gg = new BufferGeometry(); gg.setAttribute('position', new BufferAttribute(glowP, 3));
  const gLit = new BufferAttribute(lit, 1), gFl = new BufferAttribute(flash, 1); gLit.setUsage(DynamicDrawUsage); gFl.setUsage(DynamicDrawUsage); gg.setAttribute('aLit', gLit); gg.setAttribute('aFl', gFl);
  const glows = new Points(gg, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uPx, uTime, uDawn },
    vertexShader: 'attribute float aLit,aFl;uniform float uPx,uTime,uDawn;varying float vA;varying vec3 vC;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;float on=smoothstep(.72,1.,aLit);vec3 n=normalize(mat3(modelViewMatrix)*vec3(position.x,0.,position.z));float f=smoothstep(.0,.55,n.z);vA=(smoothstep(.1,.7,aLit)*.10+on*.19+aFl*1.2)*f*(1.-.25*smoothstep(.86,1.,uDawn));vC=mix(vec3(1.,.28,.06),vec3(1.,.62,.2),on);gl_PointSize=uPx*projectionMatrix[1][1]*(on*.05+.20+aFl*.75)*400./-v.z;}',
    fragmentShader: 'varying float vA;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float g=exp(-d*d*5.)*.8+exp(-d*d*28.)*.7;gl_FragColor=vec4(vC*vA*g*smoothstep(1.,.7,d),1.);}',
  })); glows.renderOrder = 6; bell.add(glows);

  /* ---------- 撞木 ---------- */
  const DIR = new Vector3(-Math.SQRT1_2, 0, Math.SQRT1_2), LOG = 2.4, logY = BELL_Y + .66;
  const log = new Group(); scene.add(log); log.rotation.y = Math.atan2(DIR.x, DIR.z);
  { const g = new CylinderGeometry(.095, .088, LOG, 32, 1); g.rotateX(Math.PI / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * .9, u.getX(i) * .9); const w2 = wood.clone(); w2.color.set(0xd2b48c); add(log, g, w2, 0, 0, LOG / 2);
    const rope = new MeshStandardMaterial({ color: 0xcdbb95, roughness: .95 }); for (const z of [.86, LOG - .5]) { for (let k = -2; k <= 2; k++) add(log, new TorusGeometry(.099, .013, 8, 30), rope, 0, 0, z + k * .024); add(log, new CylinderGeometry(.012, .012, 2.1, 8), rope, 0, 1.13, z); }
    for (const z of [.05, .11]) add(log, new TorusGeometry(.096, .007, 8, 30), iron, 0, 0, z); }
  const lampS = new PointLight(0xff9a48, 6, 5, 1.6); lampS.position.set(1.02, 1.1, 1.0); scene.add(lampS);
  let gap = .62, gapV = 0, strikeT = -1;

  /* ---------- 石灯籠 ---------- */
  const lantern = new Group(); lantern.position.set(1.02, 0, .55); scene.add(lantern); fixed.push(lantern);
  const lathe = (pts, seg = 6) => { const g = new LatheGeometry(pts.map(p => new Vector2(...p)), seg).toNonIndexed(); g.computeVertexNormals(); return g; };
  add(lantern, lathe([[0, .20], [.25, .20], [.25, .10], [.29, 0], [.30, -.15]]), stone); add(lantern, lathe([[.098, .88], [.088, .72], [.092, .56], [.112, .54], [.112, .49], [.092, .47], [.10, .20]], 28), stone);
  add(lantern, lathe([[0, 1.00], [.225, 1.00], [.225, .955], [.12, .875], [0, .87]]), stone);
  const fireU = { uTime, k: { value: 1 } };
  const fire = add(lantern, lathe([[.128, 1.255], [.128, 1.0]]), new ShaderMaterial({ side: DoubleSide, uniforms: fireU, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime,k;varying vec3 p;void main(){float y=(p.y-1.)/.255;float f=.9+.1*sin(uTime*7.+sin(uTime*3.1)*2.);float g=exp(-pow((y-.36)/.38,2.));vec3 c=mix(vec3(.92,.30,.05),vec3(1.,.80,.42),g*f);gl_FragColor=vec4(c*(.55+.75*g*f)*k,1.);\n#include <colorspace_fragment>\n}' }));
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; add(lantern, new BoxGeometry(.034, .26, .034), stone, Math.sin(a) * .128, 1.127, Math.cos(a) * .128, 0, a); }
  for (const y of [1.012, 1.243]) add(lantern, lathe([[.135, y + .014], [.135, y - .014]]), stone);
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU, r = .128 * Math.cos(Math.PI / 6); add(lantern, new BoxGeometry(.010, .24, .010), stone, Math.sin(a) * r, 1.127, Math.cos(a) * r, 0, a); add(lantern, new BoxGeometry(.13, .010, .010), stone, Math.sin(a) * r, 1.127, Math.cos(a) * r, 0, a); }
  add(lantern, lathe([[.05, 1.47], [.13, 1.40], [.24, 1.325], [.315, 1.305], [.315, 1.265], [.12, 1.255]]), stone);
  add(lantern, lathe([[0, 1.525], [.05, 1.515], [.11, 1.475], [.20, 1.405], [.295, 1.365], [.332, 1.335], [.326, 1.300], [.30, 1.298]], 26), snowM);
  add(lantern, lathe([[0, 1.655], [.024, 1.62], [.050, 1.575], [.046, 1.53], [.03, 1.50]], 18), stone); add(lantern, new SphereGeometry(.05, 18, 10, 0, TAU, 0, 1.5), snowM, 0, 1.600, 0).scale.set(1, .85, 1);
  add(lantern, lathe([[0, 1.022], [.16, 1.020], [.222, 1.012], [.236, .998]], 26), snowM); add(lantern, lathe([[0, .27], [.10, .265], [.20, .245], [.262, .205], [.27, .17]], 26), snowM);
  const halo = add(lantern, new PlaneGeometry(2.6, 2.6), new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: fireU, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime,k;varying vec2 u;void main(){float d=length(u);gl_FragColor=vec4(vec3(1.,.50,.18)*k*(exp(-d*5.5)*.42+exp(-d*2.4)*.07)*smoothstep(1.,.5,d)*(.95+.05*sin(uTime*7.)),1.);}' }), 0, 1.12, .34); halo.renderOrder = 5;

  /* ---------- 音の波 ---------- */
  const wave = new Mesh(new PlaneGeometry(9, 9), new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uPulse, uDawn }, vertexShader: 'varying vec2 u;void main(){u=(uv-.5)*9.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uPulse,uDawn;varying vec2 u;void main(){float r=length(u*vec2(1.,.92)),a=0.;for(int i=0;i<4;i++){float q=uPulse-float(i)*.13;float R=.55+q*2.7;a+=exp(-pow((r-R)/(.018+q*.035),2.))*exp(-q*2.1)*step(0.,q)*(1.-float(i)*.2);a+=exp(-pow(max(R-r,0.)/.5,2.))*step(r,R)*exp(-q*3.4)*step(0.,q)*.07;}
      gl_FragColor=vec4(mix(vec3(1.,.80,.50),vec3(1.,.93,.75),uDawn)*a*.62,1.);}`,
  })); wave.position.set(0, BELL_Y + .95, -.05); wave.renderOrder = 3; scene.add(wave);

  /* ---------- 降る雪 ---------- */
  const FL = innerWidth < 700 ? 1200 : 2200; let flakes;
  {
    const r = seeded(77), p = new Float32Array(FL * 3), a = new Float32Array(FL * 4);
    for (let i = 0; i < FL; i++) { const z = 6.4 - Math.pow(r(), .62) * 20, w = 1.4 + (CAM_Z - z) * .55; p.set([(r() * 2 - 1) * w, r() * 8, z], i * 3); a.set([.35 + r() * .5, r() * TAU, .011 + Math.pow(r(), 2.4) * .024, r()], i * 4); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('a', new BufferAttribute(a, 4));
    flakes = new Points(g, new ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uTime, uPulse, uWind, uPx, uDawn },
      vertexShader: `attribute vec4 a;uniform float uTime,uPulse,uWind,uPx,uDawn;varying float vA,vS;
        void main(){vec3 p=position;float t=uTime*a.x;p.y=mod(p.y-t*.62,8.)-.6;p.x+=sin(t*.9+a.y)*.22+sin(t*2.3+a.y*3.)*.05+uWind*(.6+a.w);p.z+=cos(t*.8+a.y*2.)*.15;
        float w=1.4+(${CAM_Z.toFixed(1)}-position.z)*.55;p.x=mod(p.x+w,2.*w)-w;
        vec3 c=vec3(0.,2.55,0.);vec3 d=p-c;float L=length(d);float R=uPulse*3.6;float k=exp(-pow((L-R)/(.45+uPulse*.3),2.))*exp(-uPulse*1.1)*step(uPulse,6.);p+=normalize(d)*k*.75;p.y+=k*.22;
        vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float s=a.z*(1.+k*.8)*1500.*uPx/-v.z;gl_PointSize=min(s,70.*uPx);
        float near=smoothstep(3.2,.8,-v.z);vS=near;vA=(.92-.72*near)*smoothstep(-.6,.2,p.y)*smoothstep(.25,.9,-v.z)*(1.-.45*smoothstep(.8,1.,uDawn))+k*.35;}`,
      fragmentShader: 'varying float vA,vS;uniform float uDawn;void main(){float d=length(gl_PointCoord-.5)*2.;float a=mix(exp(-d*d*3.2),smoothstep(1.,.35,d)*.8,vS)*smoothstep(1.,.8,d);gl_FragColor=vec4(mix(vec3(.86,.92,1.),vec3(1.,.97,.90),uDawn),a*vA);\n#include <colorspace_fragment>\n}',
    })); flakes.frustumCulled = false; flakes.renderOrder = 4; scene.add(flakes);
  }

  /* ---------- 舞い上がる火の粉と、鐘から落ちる粉雪 ---------- */
  const SP = 260, sPos = new Float32Array(SP * 3), sCol = new Float32Array(SP * 4), sVel = new Float32Array(SP * 3), sLife = new Float32Array(SP), sMax = new Float32Array(SP).fill(1), sKind = new Uint8Array(SP); let sCur = 0;
  const sg = new BufferGeometry(); sg.setAttribute('position', new BufferAttribute(sPos, 3).setUsage(DynamicDrawUsage)); sg.setAttribute('col', new BufferAttribute(sCol, 4).setUsage(DynamicDrawUsage));
  const sparks = new Points(sg, new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uPx }, vertexShader: 'attribute vec4 col;uniform float uPx;varying vec4 c;void main(){c=col;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=26.*uPx/-v.z*(.6+col.a);}', fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c.rgb*c.a*(exp(-d*d*5.)+.6*exp(-d*d*30.)),1.);}' }));
  sparks.frustumCulled = false; sparks.renderOrder = 7; scene.add(sparks);
  const spawn = (x, y, z, vx, vy, vz, life, kind) => { const i = sCur = (sCur + 1) % SP; sPos.set([x, y, z], i * 3); sVel.set([vx, vy, vz], i * 3); sLife[i] = sMax[i] = life; sKind[i] = kind; };

  /* ---------- 構図 ---------- */
  const POSE = { title: { f: .60, fov: 39, y: 0 }, quiz: { f: .47, fov: 52, y: 0 }, end: { f: .66, fov: 37, y: 0 } };
  const cam = { f: .60, fov: 39, x: 0, y: 0 }; let pose = 'title', W = 1, H = 1, lift = 0, liftNow = 0;
  let yaw = 0, yawGoal = 0, spin = true, swayT = 99, dawnGoal = 0, windV = 0, windGoal = 0, px = 0, py = 0, igniteQ = [];

  const dprMax = Math.min(opt.dpr || window.devicePixelRatio || 1, 2.25); let dpr = dprMax;
  const resize = (w, h) => { W = w; H = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); uPx.value = dpr * h / 850; dirty = true; };
  /* ---------- 動かない景色は1枚に描きとめ、毎コマは鐘・撞木・雪だけを描く ---------- */
  let dirty = true; const COVER = { f: .47, fov: 53.5 };
  const lens = (f, fov) => { camera.fov = fov; camera.aspect = W / H; camera.position.set(0, CAM_Y, CAM_Z); camera.lookAt(0, CAM_Y, 0); camera.setViewOffset(W, H, 0, (.5 - f) * H, W, H); camera.updateProjectionMatrix(); };
  const cache = [{ tex: null, f: 0, fov: 0 }, { tex: null, f: 0, fov: 0 }]; // 0=どの構図も覆う広い絵 1=今の構図ぴったりの絵
  const backU = { map: { value: null }, k: { value: new Vector3(1, 0, 0) } };
  const back = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: backU, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D map;uniform vec3 k;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(map,vec2((u.x-.5)*k.x+.5,u.y*k.x+k.y)).rgb,1.);}' }));
  back.frustumCulled = false; back.renderOrder = -100; scene.add(back);
  fixed.forEach(o => o.traverse(m => m.layers.set(1))); scene.traverse(o => { if (o.isLight) o.layers.enableAll(); });
  const shoot = (c, f, fov) => {
    const w = renderer.domElement.width, h = renderer.domElement.height;
    if (!c.tex || c.tex.image.width !== w || c.tex.image.height !== h) { c.tex?.dispose(); c.tex = new FramebufferTexture(w, h); c.tex.minFilter = c.tex.magFilter = LinearFilter; }
    lens(f, fov); camera.layers.set(1); renderer.render(scene, camera); renderer.copyFramebufferToTexture(c.tex); camera.layers.set(0); c.f = f; c.fov = fov;
  };
  const paint = () => {
    const f = cam.f, fov = cam.fov, P = POSE[pose], rest = f === P.f && fov === P.fov;
    if (dirty) { dirty = false; cache[1].f = -1; back.visible = false; lens(f, fov); camera.layers.enableAll(); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); shoot(cache[0], COVER.f, COVER.fov); back.visible = true; }
    if (rest && (cache[1].f !== f || cache[1].fov !== fov)) shoot(cache[1], f, fov);
    const c = cache[1].f === f && cache[1].fov === fov ? cache[1] : cache[0], T = x => Math.tan(x * Math.PI / 360), k = T(fov) / T(c.fov);
    backU.map.value = c.tex; backU.k.value.set(k, (1 - c.f) - (1 - f) * k, 0); lens(f, fov); renderer.render(scene, camera);
  };
  const sparkAt = (i, n) => { v3.fromArray(glowP, i * 3); bell.localToWorld(v3); for (let k = 0; k < n; k++) { const a = Math.random() * TAU, s = .25 + Math.random() * .7; spawn(v3.x, v3.y, v3.z, Math.cos(a) * s, Math.sin(a) * s + .25, .25 + Math.random() * .5, .9 + Math.random() * 1.3, 0); } };

  function step(dt) {
    const t = uTime.value += dt; uPulse.value += dt; swayT += dt;
    if (uDawn.value !== dawnGoal) { uDawn.value = dawnGoal; relight(); dirty = true; }
    // 撞木
    if (strikeT >= 0) { strikeT += dt; if (strikeT < .13) gap = .62 + .22 * smooth(0, .13, strikeT); else { gap = .84 - 11 * (strikeT - .13) ** 2 * 5.2; if (gap <= .02) { gap = .02; gapV = 2.6; strikeT = -1; hit(); } } }
    else { gapV += ((.62 - gap) * 14 - gapV * 2.6) * dt; gap += gapV * dt; if (gap < .03) { gap = .03; gapV = Math.abs(gapV) * .3; } }
    const rr = .665 + gap; log.position.set(DIR.x * rr, logY + (gap - .3) ** 2 * .12, DIR.z * rr);
    // 揺れ
    const A = .040 * Math.exp(-swayT * .85) * Math.sin(swayT * 4.6), B = .0025 * Math.exp(-swayT * 3.5) * Math.sin(swayT * 70);
    swing.rotation.z = -(A + B) * .7071; swing.rotation.x = -(A + B) * .7071;
    if (spin && !still) yawGoal -= dt * .10;
    yaw = damp(yaw, yawGoal, 3.2, dt); bell.rotation.y = yaw;
    wave.visible = uPulse.value < 4;
    // 乳の灯り
    let ch = false, near = 0; const nowQ = [];
    for (const q of igniteQ) { q.t -= dt; if (q.t > 0) nowQ.push(q); else { goal[q.i] = 1; flash[q.i] = 1; sparkAt(q.i, 34); } } igniteQ = nowQ;
    for (let i = 0; i < 108; i++) { if (Math.abs(lit[i] - goal[i]) > .002) { lit[i] = damp(lit[i], goal[i], 5, dt); ch = true; } if (flash[i] > .002) { flash[i] *= Math.exp(-dt * 2.6); ch = true; } if (lit[i] > .8) near += Math.max(0, Math.cos(studPlace(i + 1).th + yaw)); }
    if (ch) { aLit.needsUpdate = aFl.needsUpdate = gLit.needsUpdate = gFl.needsUpdate = true; }
    goldL.intensity = damp(goldL.intensity, near / 27 * 5.5, 3, dt);
    const m = smooth(.86, 1, uDawn.value), fl = .93 + .07 * Math.sin(t * 7 + Math.sin(t * 3.1) * 2); fireU.k.value = 1 - m * .55; lampS.intensity = 5.5 * fl * (1 - m * .8); lampL.intensity = 44 * fl * (1 - m * .6) + Math.exp(-uPulse.value * 3) * 10; lampFill.intensity = 9 * (1 - m * .3) * (.96 + .04 * Math.sin(t * 5.3));
    // 粒
    for (let i = 0; i < SP; i++) { if (sLife[i] <= 0) { sCol[i * 4 + 3] = 0; continue; } sLife[i] -= dt; const j = i * 3, k = Math.max(0, sLife[i] / sMax[i]), dr = Math.exp(-dt * (sKind[i] ? .9 : 1.7)); sVel[j] *= dr; sVel[j + 1] = sVel[j + 1] * dr + dt * (sKind[i] ? -1.5 : .55); sVel[j + 2] *= dr; for (let c = 0; c < 3; c++) sPos[j + c] += sVel[j + c] * dt; const a = sKind[i] ? k * .55 : Math.min(1, k * 1.6) * (.7 + .3 * Math.sin(t * 20 + i)); sCol.set(sKind[i] ? [.75, .86, 1, a] : [1, .56, .18, a], i * 4); }
    sg.attributes.position.needsUpdate = sg.attributes.col.needsUpdate = true;
    windV = damp(windV, windGoal, 2.2, dt); windGoal *= Math.exp(-dt * 1.4); uWind.value += (windV + .10 + .08 * Math.sin(t * .13)) * dt;
    // 視点
    const P = POSE[pose], k = still ? 60 : 3.4; cam.f = damp(cam.f, P.f, k, dt); cam.fov = damp(cam.fov, P.fov, k, dt); liftNow = damp(liftNow, lift, 9, dt);
    if (Math.abs(cam.f - P.f) < .0006 && Math.abs(cam.fov - P.fov) < .04) { cam.f = P.f; cam.fov = P.fov; }
    lens(cam.f, cam.fov);
  }
  const hit = () => { uPulse.value = 0; swayT = 0; for (let k = 0; k < 46; k++) { const a = Math.random() * TAU, r = .15 + Math.random() * .42; spawn(Math.sin(a) * r, BELL_Y + 2.0 - r * .25, Math.cos(a) * r + .1, Math.sin(a) * .45, .3 + Math.random() * .4, Math.cos(a) * .45, .9 + Math.random() * 1.0, 1); } };

  scene.traverse(o => { if (o.isMesh && (o.material === wood || o.material === stone || o.material === bronze || o.material === plain || o.material === snowM)) { o.castShadow = true; o.receiveShadow = o.material !== snowM && o.material !== bronze && o.material !== plain; } }); log.traverse(o => { if (o.isMesh) o.castShadow = true; });
  relight();
  /* ---------- 進行。重い端末では画質を自動で下げる ---------- */
  let last = 0, raf = 0, slow = 0, seen = 0, run = true;
  const frame = now => {
    raf = requestAnimationFrame(frame); const d = (now - last) / 1000; last = now; if (!run) return;
    // 重いときだけ、少しずつ解像度を下げる（粗く見えない所で止める）
    if (d < .2 && ++seen > 90) { slow = d > .024 ? slow + 1 : Math.max(0, slow - .5); if (slow > 40) { slow = 0; seen = 30; if (dpr > 1.3) { dpr = Math.max(1.3, dpr - .25); resize(W, H); } else flakes.geometry.setDrawRange(0, 600); } }
    step(Math.min(Math.max(d, 0), .05)); paint();
  };
  const api = {
    resize, async start() { lens(cam.f, cam.fov); camera.layers.enableAll(); try { await renderer.compileAsync(scene, camera); } catch { } last = performance.now(); raf = requestAnimationFrame(frame); }, stop() { cancelAnimationFrame(raf); },
    render(dt = 0, n = 1) { for (let i = 0; i < n; i++) step(dt); paint(); },
    pause(v) { run = !v; }, setPose(p) { pose = p; }, setLift(v) { lift = v; },
    pointer(x, y) { px = x; py = y; },
    face(q) { spin = q == null; if (q == null) return; const want = -q * Math.PI / 2, k = Math.round((yawGoal - want) / TAU); yawGoal = want + k * TAU; if (yawGoal - yaw > Math.PI) yawGoal -= TAU; if (yaw - yawGoal > Math.PI) yawGoal += TAU; },
    setStuds(v, now) { for (let i = 0; i < 108; i++) { goal[i] = v[i]; if (now) lit[i] = v[i]; } aLit.needsUpdate = gLit.needsUpdate = true; },
    setStud(n, v) { goal[n - 1] = v; },
    ignite(n) { api.face(studPlace(n).q); igniteQ.push({ i: n - 1, t: still ? .1 : .75 }); },
    setDawn(d, now) { dawnGoal = clamp(d); if (now) { uDawn.value = dawnGoal; envAt = -9; relight(); dirty = true; } },
    strike() { if (still) { hit(); return; } if (strikeT < 0) strikeT = 0; }, gust(k = 1) { windGoal = -2.6 * k; },
    get camera() { return camera; }, get scene() { return scene; },
  };
  return api;
}
