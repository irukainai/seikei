// BGM：場面ごとの曲を、つなぎ目なくくり返す。ファイルは［0.25秒の前置き］＋本体＋［0.6秒の続き］なので、本体だけをくり返す
// 場面が変わると、前の曲を小さくしながら次の曲を重ねる。戦闘の曲とホームの曲は、前に止めた所から続ける
import { sfx } from './sfx.js';
export const TRACKS = { home: { n: 'ホーム', d: '静かな聖堂', L: 96 * 60 / 66 }, battle: { n: '戦闘', d: '重い行進', L: 128 * 60 / 90 }, boss: { n: 'ボス', d: '怒りの日', L: 128 * 60 / 108 }, gacha: { n: '合成', d: '光の降る礼拝堂', L: 64 * 60 / 76 } };
const LEAD = .25, VERS = 1; let M = null, want = '', now = '', node = null, vol = .46, on = true, duck = 1, pv = '', bad = {}, pos = {}; const buf = new Map(), load = {};
const fetch1 = k => load[k] = load[k] || fetch(`bgm/${k}.m4a?v=${VERS}`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
// 古い Safari は、decodeAudioData が Promise を返さない
const decode = (C, a) => new Promise((ok, ng) => { const p = C.decodeAudioData(a, ok, ng); if (p && p.then) p.then(ok, ng); });
async function get(k) { const C = sfx.ctx; if (buf.has(k)) return buf.get(k); const a = await fetch1(k); delete load[k]; if (buf.has(k)) return buf.get(k); const b = await decode(C, a); buf.set(k, b); return b; }
// ほどいた曲は1曲で約30MBあるので、いま使う曲と、すぐ使う曲だけを残す
const trim = k => { const keep = k === 'battle' || k === 'boss' ? ['battle', 'boss'] : [k]; for (const q of [...buf.keys()]) if (!keep.includes(q)) buf.delete(q); };
const ramp = (p, v, t) => { const s = sfx.ctx.currentTime; p.cancelScheduledValues(s); p.setValueAtTime(p.value, s); p.linearRampToValueAtTime(v, s + t); };
const level = (t = .25) => { if (M) ramp(M.gain, on || pv ? vol * duck : 0, t); };
function stop(t) { if (!node) return; const q = node, C = sfx.ctx, L = TRACKS[q.k].L; node = null; if (q.k === 'home' || q.k === 'battle') pos[q.k] = (q.at + (C.currentTime - q.t0)) % L; ramp(q.g.gain, 0, t); try { q.s.stop(C.currentTime + t + .05); } catch (e) { } setTimeout(() => { try { q.g.disconnect(); } catch (e) { } }, t * 1000 + 300); }
async function start(k, tin, tout) {
  now = k; if (!k) { stop(tout); return; } const C = sfx.ctx; let b; try { b = await get(k); } catch (e) { bad[k] = performance.now() + 6000; if (now === k) now = ''; return; } if (now !== k) return; stop(tout); trim(k);
  const s = C.createBufferSource(), g = C.createGain(), L = TRACKS[k].L, at = (k === 'home' || k === 'battle') && !pv ? pos[k] || 0 : 0, t0 = C.currentTime + .03; s.buffer = b; s.loop = true; s.loopStart = LEAD; s.loopEnd = LEAD + L; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, t0 + tin); s.connect(g); g.connect(M); s.start(t0, LEAD + at); node = { k, s, g, t0, at };
  if (k === 'battle') get('boss').catch(() => { }); // ボスが出た瞬間に替えられるよう、先にほどいておく
}
export const bgm = {
  TRACKS, get state() { return { want, now, playing: node && node.k, vol, on, duck, pv, bufs: [...buf.keys()], gain: M ? M.gain.value : null, pos: node ? (node.at + sfx.ctx.currentTime - node.t0) % TRACKS[node.k].L : null }; },
  set(v, o) { vol = Math.pow(v / 100, 1.5); on = !!o; level(.15); if (!on && !pv) { stop(.2); now = ''; buf.clear(); } },
  warm(k) { if (on) fetch1(k).catch(() => { delete load[k]; }); },
  preview(k) { pv = k; },
  // 毎コマ呼ばれる。k: 鳴らしたい曲（'' は無音）、d: 小さくする割合
  tick(k, d = 1) {
    const C = sfx.ctx; if (!C || C.state !== 'running') return; if (!M) { M = C.createGain(); M.gain.value = 0; M.connect(C.destination); level(.1); } if (pv) { k = pv; d = 1; } else if (!on) k = ''; if (d !== duck) { duck = d; level(d < 1 ? .5 : 1.2); }
    want = k; if (k === now || bad[k] > performance.now()) return; const boss = k === 'boss' || now === 'boss'; start(k, k === 'boss' ? .06 : now ? 1.6 : 1.2, !k ? 1.4 : k === 'boss' ? .5 : boss ? 2.4 : 1.6);
  },
};
