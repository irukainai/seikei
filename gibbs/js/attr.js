import { DBF, dbIcon } from './dbf.js';
import { A30, E30 } from './new30.js';
// 属性：酸・塩基・酸化剤・還元剤・有機・中性。相性、特効・妨害、アイコンの形をここにまとめる
// 属性は、その物質が代表的に示す性質。F₂に酸化される水やNaOH、自己酸化還元の相手になるNaOHのように、自分が還元剤とはいえないものには付けない
// マークは2組の対：酸は＋（H⁺）と塩基は−（OH⁻）、酸化剤はe⁻が入る矢印と還元剤はe⁻が出る矢印
export const AT = {
  acid: { n: '酸', c: '#ff3f5e', d: 'M12 1A11 11 0 1 0 12 23A11 11 0 1 0 12 1ZM9.9 5H14.1V9.9H19V14.1H14.1V19H9.9V14.1H5V9.9H9.9Z' },
  base: { n: '塩基', c: '#4a8dff', d: 'M12 1A11 11 0 1 0 12 23A11 11 0 1 0 12 1ZM5 9.9H19V14.1H5Z' },
  ox: { n: '酸化剤', c: '#ff8a1e', d: 'M12.6 1.4A10.6 10.6 0 1 1 12.6 22.6V18.6A6.6 6.6 0 1 0 12.6 5.4ZM.6 9.9H7.6V5.6L15.6 12L7.6 18.4V14.1H.6Z' },
  red: { n: '還元剤', c: '#ffe84a', d: 'M11.4 1.4A10.6 10.6 0 1 0 11.4 22.6V18.6A6.6 6.6 0 1 1 11.4 5.4ZM8.4 9.9H15.4V5.6L23.4 12L15.4 18.4V14.1H8.4Z' },
  org: { n: '有機', c: '#4fe481', d: 'M12 1.2L21.4 6.6V17.4L12 22.8L2.6 17.4V6.6ZM12 7.2L7.8 9.6V14.4L12 16.8L16.2 14.4V9.6Z' },
  neu: { n: '中性', c: '#c6d2e8', d: 'M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2ZM12 7.6A4.4 4.4 0 1 1 12 16.4A4.4 4.4 0 1 1 12 7.6Z' },
};
export const ATK = Object.keys(AT);
// 行＝攻撃側、列＝受ける側。書いていない組は1倍
export const AFF = {
  acid: { base: 1.5, acid: .7 }, base: { acid: 1.5, base: .7 },
  ox: { red: 1.5, org: 1.25, ox: .7 }, red: { ox: 1.5, red: .7 },
  org: { org: 1.25 }, neu: {},
};
export const ATTR = {
  h2o: ['neu'], ch4: ['org'], hcl: ['acid'], naoh: ['base'], br2: ['ox'], etoh: ['org'], nh3: ['base', 'red'], acoh: ['org', 'acid'], c2h4: ['org'], al: ['red'], agno3: ['ox'], h2: ['red'],
  kmno4: ['ox'], benzene: ['org'], o3: ['ox'], c60: ['neu'], pt: ['neu'], etoac: ['org'], pe: ['org'], acetanilide: ['org'],
  hf: ['acid'], h3po4: ['acid'], caoh2: ['base'], aniline: ['org', 'base'], k2cr2o7: ['ox'], naclo: ['ox'], oxalic: ['red', 'acid'], na: ['red'], glucose: ['org', 'red'], c2h2: ['org'],
  nacl: ['neu'], glyc: ['org'], he: ['neu'], h3o: ['acid'], graphite: ['red'],
  dna: ['org', 'acid'], regia: ['acid', 'ox'], azo: ['org', 'acid'], cunh3: ['base'], au: ['neu'],
  co2: ['acid'], hcooh: ['acid', 'red'], caco3: ['neu'], so2: ['acid', 'red'], h2s: ['acid', 'red'], cl2: ['ox'], hno3: ['acid', 'ox'], h2o2: ['ox', 'red'], hcho: ['org', 'red'],
  fe2o3: ['base', 'ox'], cuo: ['base', 'ox'], i2: ['ox'], phenol: ['org', 'acid'], fes: ['red', 'base'], mh: ['org'], hg: ['neu'], h2so4: ['acid'], f2: ['ox'], diamond: ['neu'],
  o2: ['ox'], n2: ['neu'], s8: ['neu'], cu: ['red'], fe: ['red'], ag: ['neu'], agcl: ['neu'], nh4cl: ['neu'], ...A30,
};
export const at = id => ATTR[id] || ATTR.agcl;
export function aff(a, b) { let best = 0; for (const x of a) { let m = 1; for (const y of b) m *= AFF[x][y] || 1; if (m > best) best = m; } return best; }

// k: stop 止める / slow 遅くする / weak 攻撃力を下げる / kb ふっとばす / super 超ダメージ / tough 打たれ強い / heat 白熱させる
// vs: 相手の属性　p: 確率　t: 秒　m: 倍率
export const EFF = {
  h2o: { k: 'weak', vs: ['acid', 'base'], p: .35, t: 3, w: 'うすめる' },
  nacl: { k: 'tough', vs: ['neu', 'base'], m: .65, w: 'イオン結合' },
  n2: { k: 'tough', vs: ['ox', 'red'], m: .6, w: '三重結合' },
  glyc: { k: 'slow', vs: ['acid', 'ox', 'org'], p: .4, t: 2.5, w: '粘りけ' },
  he: { k: 'tough', vs: ['acid', 'ox', 'red'], m: .6, w: '反応しない貴ガス' },
  h3o: { k: 'super', vs: ['base'], m: 1.3, w: 'H⁺の受けわたし' },
  graphite: { k: 'super', vs: ['ox'], m: 1.3, w: '炭素の還元力' },
  ch4: { k: 'super', vs: ['ox'], m: 1.5, w: '燃焼' },
  hcl: { k: 'slow', vs: ['base'], p: 0.55, t: 3, w: '溶解' },
  naoh: { k: 'slow', vs: ['acid'], p: 0.45, t: 2.5, w: 'ぬめり' },
  br2: { k: 'slow', vs: ['red', 'org'], p: 0.4, t: 2.5, w: '重い赤褐色の蒸気' },
  etoh: { k: 'slow', vs: ['org'], p: 0.45, t: 2.5, w: '溶媒' },
  nh3: { k: 'weak', vs: ['acid'], p: 0.6, t: 3, w: '中和' },
  acoh: { k: 'kb', vs: ['neu'], p: 0.5, w: '炭酸塩を発泡' },
  c2h4: { k: 'slow', vs: ['ox'], p: 0.3, t: 2.5, w: '付加' },
  al: { k: 'tough', vs: ['ox'], m: .5, w: '酸化被膜' },
  agno3: { k: 'stop', vs: ['red'], p: 0.5, t: 1.6, w: '析出' },
  h2: { k: 'super', vs: ['ox'], m: 1.4, w: '還元' },
  kmno4: { k: 'stop', vs: ['red'], p: 0.65, t: 1.6, w: '電子を奪う' },
  benzene: { k: 'tough', vs: ['acid', 'base'], m: .6, w: '安定な環' },
  o3: { k: 'super', vs: ['org'], m: 1.4, w: '開裂' },
  c60: { k: 'kb', vs: ['neu', 'ox'], p: .3, w: '衝突' },
  hf: { k: 'super', vs: ['base'], m: 1.3, w: '酸化物を溶かす' },
  h3po4: { k: 'stop', vs: ['base'], p: 0.3, t: 1.5, w: '3段階の電離' },
  caoh2: { k: 'kb', vs: ['acid'], p: 0.35, w: '沈殿' },
  aniline: { k: 'weak', vs: ['acid'], p: 0.75, t: 3.5, w: '塩をつくる' },
  k2cr2o7: { k: 'slow', vs: ['red', 'org'], p: 0.75, t: 3, w: '酸化' },
  naclo: { k: 'weak', vs: ['org', 'red'], p: 0.6, t: 3, w: '漂白' },
  oxalic: { k: 'stop', vs: ['ox'], p: 0.5, t: 1.5, w: '電子を渡す' },
  na: { k: 'super', vs: ['acid', 'ox'], m: 1.3, w: '激しい還元' },
  glucose: { k: 'tough', vs: ['red', 'neu'], m: .7, w: 'エネルギー貯蔵' },
  c2h2: { k: 'heat', vs: ['neu', 'base'], p: 0.6, t: 3, w: '酸素アセチレン炎' },
  dna: { k: 'slow', vs: ['org', 'ox'], p: 0.8, t: 3, w: '水素結合' },
  regia: { k: 'super', vs: ['base', 'neu'], m: 1.3, w: '溶解と酸化' },
  azo: { k: 'weak', vs: ['org', 'red'], p: 0.8, t: 3, w: '着色' },
  cunh3: { k: 'stop', vs: ['acid'], p: 0.3, t: 1.6, w: '配位結合' },
  au: { k: 'tough', vs: ['acid', 'base', 'ox'], m: .55, w: '最小のイオン化傾向' },
  etoac: { k: 'slow', vs: ['org', 'red'], p: 0.7, t: 3, w: '香り' },
  pe: { k: 'tough', vs: ['acid', 'base'], m: .5, w: '薬品に強い' },
  acetanilide: { k: 'weak', vs: ['org', 'acid'], p: 0.7, t: 3, w: '鎮静' },
  ...E30,
};
const L = v => v.length > 5 ? 'すべての敵' : v.map(a => AT[a].n).join('と') + 'の敵';
export function effText(id) {
  const e = EFF[id]; if (!e) return ''; const p = e.p ? Math.round(e.p * 100) + '%で' : '', t = e.t ? e.t + '秒' : '';
  return (DBF[e.k] ? dbIcon(e.k) : '') + e.w + '：' + ({ stop: `${L(e.vs)}を${p}${t}止める`, slow: `${L(e.vs)}を${p}${t}遅くする`, weak: `${L(e.vs)}の攻撃力を${p}${t}半減`, kb: `${L(e.vs)}を${p}ふっとばす`, super: `${L(e.vs)}に${e.m}倍の超ダメージ`, tough: `${L(e.vs)}から受けるダメージを${Math.round((1 - e.m) * 100)}%軽減`, heat: `${L(e.vs)}を${p}${t}白熱させる` })[e.k];
}
// 相性×特効だけの倍率（演出なし。弱点の表示用）
export function power(src, dst) { let m = aff(at(src), at(dst)); const e = EFF[src], d = EFF[dst]; if (e && e.k === 'super' && at(dst).some(a => e.vs.includes(a))) m *= e.m; if (d && d.k === 'tough' && at(src).some(a => d.vs.includes(a))) m *= d.m; return m; }
// 出現する敵に対して平均して有利な属性
export function goodVs(foes, boss) { const r = ATK.map(a => { let s = 0, w = 0; for (const f of foes) { const k = f === boss ? 2 : 1; s += aff([a], at(f)) * k; w += k; } return [a, s / w]; }).filter(x => x[1] > 1.08).sort((a, b) => b[1] - a[1]); return r.slice(0, 3).map(x => x[0]); }
export const ico = (a, s = 14) => `<svg class="ai" width="${s}" height="${s}" viewBox="0 0 24 24" aria-label="${AT[a].n}"><path d="${AT[a].d}" fill="${AT[a].c}" fill-rule="evenodd" stroke="#0b0318" stroke-width="2" paint-order="stroke" stroke-linejoin="round"/></svg>`;
export const badges = (id, s) => at(id).map(a => `<span class="ab" style="--a:${AT[a].c}">${ico(a, s || 13)}${AT[a].n}</span>`).join('');
