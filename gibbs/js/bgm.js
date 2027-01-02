// BGM：場面ごとの曲を、つなぎ目なくくり返す。ファイルは［0.25秒の前置き］＋本体＋［0.6秒の続き］なので、本体だけをくり返す
// 場面が変わると、前の曲を小さくしながら次の曲を重ねる。戦闘の曲とホームの曲は、前に止めた所から続ける
import { sfx } from './sfx.js';
// 曲の一覧。g 種類、d ひとこと、L 本体の長さ（秒）、s おまかせのときに使う場面
export const KINDS = [['org', 'オルガンと合唱'], ['cla', 'クラシックの名曲'], ['orc', 'オーケストラ'], ['syn', '近未来のシンセ'], ['pno', 'ピアノと弦']];
export const SCENES = [['home', 'ホーム'], ['battle', '戦闘'], ['boss', 'ボス'], ['gacha', '合成']];
export const TRACKS = {
  home: { g: 'org', n: '静かな聖堂', d: '荘厳、ゆっくり', L: 96 * 60 / 66, s: 'home' },
  battle: { g: 'org', n: '重い行進', d: '荘厳、重い', L: 128 * 60 / 90, s: 'battle' },
  boss: { g: 'org', n: '怒りの日', d: '荘厳、激しい', L: 128 * 60 / 108, s: 'boss' },
  gacha: { g: 'org', n: '光の降る礼拝堂', d: '荘厳、明るい', L: 64 * 60 / 76, s: 'gacha' },
  tocc: { g: 'cla', n: 'トッカータとフーガ', d: 'バッハ', L: 107.723741, s: 'boss' },
  dies: { g: 'cla', n: 'レクイエム', d: 'モーツァルト', L: 107.621882, s: 'boss battle' },
  moon1: { g: 'cla', n: '月光 第1楽章', d: 'ベートーヴェン', L: 144.412472, s: 'home' },
  moon3: { g: 'cla', n: '月光 第3楽章', d: 'ベートーヴェン', L: 94.708912, s: 'battle boss' },
  sym7: { g: 'cla', n: '交響曲第7番', d: 'ベートーヴェン', L: 107.804966, s: 'battle home' },
  prel: { g: 'cla', n: 'プレリュード ハ長調', d: 'バッハ', L: 117.500454, s: 'home gacha' },
  march: { g: 'orc', n: '鋼の進軍', d: '勇ましい', L: 76.190476, s: 'battle' },
  rain: { g: 'pno', n: '雨の実験ノート', d: '雨音、静か', L: 75.789478, s: 'home' },
};
const LEAD = .25, VERS = 1; let sel = {}, rnd = {}; let M = null, want = '', now = '', node = null, vol = .46, on = true, duck = 1, pv = '', bad = {}, pos = {}, scene = '', fromBoss = false; const buf = new Map(), load = {};
const fetch1 = k => load[k] = load[k] || fetch(`bgm/${k}.m4a?v=${VERS}`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
// 古い Safari は、decodeAudioData が Promise を返さない
const decode = (C, a) => new Promise((ok, ng) => { const p = C.decodeAudioData(a, ok, ng); if (p && p.then) p.then(ok, ng); });
async function get(k) { const C = sfx.ctx; if (buf.has(k)) return buf.get(k); const a = await fetch1(k); delete load[k]; if (buf.has(k)) return buf.get(k); const b = await decode(C, a); buf.set(k, b); return b; }
// 場面に割り当てた曲。「おまかせ」は、場面に合う曲からくじで選ぶ（同じ曲は続けない）
const draw = sc => { const L = Object.keys(TRACKS).filter(k => TRACKS[k].s.includes(sc) && k !== rnd[sc]); return rnd[sc] = L[Math.floor(Math.random() * L.length)]; };
const trk = sc => { const k = sel[sc]; return k === 'rnd' ? rnd[sc] || draw(sc) : TRACKS[k] ? k : sc; };
// ほどいた曲は1曲で約30〜50MBあるので、いま使う曲と、すぐ使う曲だけを残す
const trim = k => { const keep = !pv && (scene === 'battle' || scene === 'boss') ? [k, trk('battle'), trk('boss')] : [k]; for (const q of [...buf.keys()]) if (!keep.includes(q)) buf.delete(q); };
const ramp = (p, v, t) => { const s = sfx.ctx.currentTime; p.cancelScheduledValues(s); p.setValueAtTime(p.value, s); p.linearRampToValueAtTime(v, s + t); };
const level = (t = .25) => { if (M) ramp(M.gain, on || pv ? vol * duck : 0, t); };
function stop(t) { if (!node) return; const q = node, C = sfx.ctx, L = TRACKS[q.k].L; node = null; pos[q.k] = (q.at + (C.currentTime - q.t0)) % L; ramp(q.g.gain, 0, t); try { q.s.stop(C.currentTime + t + .05); } catch (e) { } setTimeout(() => { try { q.g.disconnect(); } catch (e) { } }, t * 1000 + 300); }
async function start(k, tin, tout) {
  now = k; if (!k) { stop(tout); return; } const C = sfx.ctx; let b; try { b = await get(k); } catch (e) { bad[k] = performance.now() + 6000; if (now === k) now = ''; return; } if (now !== k) return; stop(tout); trim(k);
  const s = C.createBufferSource(), g = C.createGain(), L = TRACKS[k].L, at = (scene === 'home' || scene === 'battle') && !pv ? pos[k] || 0 : 0, t0 = C.currentTime + .03; s.buffer = b; s.loop = true; s.loopStart = LEAD; s.loopEnd = LEAD + L; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, t0 + tin); s.connect(g); g.connect(M); s.start(t0, LEAD + at); node = { k, s, g, t0, at };
  if (scene === 'battle' && !pv) get(trk('boss')).catch(() => { }); // ボスが出た瞬間に替えられるよう、先にほどいておく
}
export const bgm = {
  TRACKS, KINDS, SCENES, get state() { return { scene, sel, rnd, want, now, playing: node && node.k, vol, on, duck, pv, bufs: [...buf.keys()], gain: M ? M.gain.value : null, pos: node ? (node.at + sfx.ctx.currentTime - node.t0) % TRACKS[node.k].L : null }; },
  set(v, o) { vol = Math.pow(v / 100, 1.5); on = !!o; level(.15); if (!on && !pv) { stop(.2); now = ''; buf.clear(); } },
  // 場面ごとの曲を決める。roll は、おまかせのくじを引きなおす（戦闘の曲は、いつも頭から始める）
  pick(o) { sel = o; }, of: sc => trk(sc), roll(...L) { for (const q of L) { if (sel[q] === 'rnd') draw(q); if (q === 'battle') pos[trk(q)] = 0; } },
  warm(q) { const k = trk(q); if (on) fetch1(k).catch(() => { delete load[k]; }); },
  preview(k) { pv = k; },
  // 毎コマ呼ばれる。k: いまの場面（'' は無音）、d: 小さくする割合
  tick(k, d = 1) {
    scene = k; if (k) k = trk(k); const C = sfx.ctx; if (!C || C.state !== 'running') return; if (!M) { M = C.createGain(); M.gain.value = 0; M.connect(C.destination); level(.1); } if (pv) { k = pv; d = 1; } else if (!on) k = ''; if (d !== duck) { duck = d; level(d < 1 ? .5 : 1.2); }
    want = k; if (k === now || bad[k] > performance.now()) return; const b = scene === 'boss' && !pv; start(k, b ? .06 : pv ? .25 : now ? 1.6 : 1.2, !k ? 1.4 : pv ? .3 : b ? .5 : fromBoss ? 2.4 : 1.6); fromBoss = b;
  },
};
