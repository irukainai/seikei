import { MORE, lean } from './stages.js';
import { at } from './attr.js';
import { P30, U30, F30, W30, R30, R230 } from './new30.js';
// ゲームの全データ：味方・敵・反応・ステージ。SECTOR番号は 0=気体 1=液体 2=固体
// 式の書き方： "2MnO4^- + 5H2O2 -> ..."  数字は自動で下付き、^2+ は上付き、_n は下付き
export const fmt = s => s
  .replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/_([a-z])/g, '<sub>$1</sub>')
  .replace(/\^(\d*[+-])/g, (_, c) => '<sup>' + c.replace('-', '−') + '</sup>')
  .replace(/([A-Za-z)\]])(\d+)/g, '$1<sub>$2</sub>')
  .replace(/<=>/g, '⇄').replace(/&lt;=>/g, '⇄').replace(/->/g, '→');

export const SEC = [
  { id: 0, name: '気体', y: 3.3 }, { id: 1, name: '液体', y: 0 }, { id: 2, name: '固体', y: -3.4 },
];

// mp/bp は1気圧での値（℃）。sub があれば昇華。値がなければ温度レバーの範囲では状態が変わらない
export const PHASE = {
  h2o: { mp: 0, bp: 100 }, ch4: { mp: -183, bp: -161 }, hcl: { mp: -30, bp: 108, note: '水溶液の代表値。濃度で変わる' }, naoh: { mp: 318, bp: 1390 },
  br2: { mp: -7, bp: 59 }, etoh: { mp: -114, bp: 78 }, nh3: { mp: -78, bp: -33 }, acoh: { mp: 17, bp: 118 }, c2h4: { mp: -169, bp: -104 },
  al: { mp: 660, bp: 2500 }, agno3: { mp: -5, bp: 102, note: '水溶液の代表値。濃度で変わる' }, h2: { mp: -259, bp: -253 }, kmno4: { mp: 9999, bp: 9999, note: '約240℃で分解する' },
  benzene: { mp: 5.5, bp: 80 }, o3: { mp: -193, bp: -111 }, c60: { mp: 9999, bp: 9999, note: '真空中で加熱すると昇華する' }, pt: { mp: 1768, bp: 3800 },
  hf: { mp: -83, bp: 19.5 }, h3po4: { mp: 42, bp: 9999, note: '加熱すると脱水する' }, caoh2: { mp: 9999, bp: 9999, note: '強熱するとCaOになる' }, aniline: { mp: -6, bp: 184 }, k2cr2o7: { mp: 398, bp: 9999 },
  naclo: { mp: -5, bp: 102, note: '水溶液の代表値。濃度で変わる' }, oxalic: { mp: 9999, bp: 9999, note: '約190℃で分解・昇華する' }, na: { mp: 98, bp: 883 }, glucose: { mp: 146, bp: 9999, note: '146℃はα形の値。さらに加熱すると焦げる' }, c2h2: { sub: -84 }, acetanilide: { mp: 115, bp: 304 },
  dna: { mp: 0, bp: 9999, note: '水溶液として扱う。約90℃で2本鎖がほどける' }, regia: { mp: -42, bp: 108, note: '混合物の代表値' }, azo: { mp: 155, bp: 9999, note: '加熱しすぎると分解する' }, cunh3: { mp: -5, bp: 102, note: '水溶液の代表値。加熱するとNH₃が抜けていく' }, au: { mp: 1064, bp: 2857 },
  nacl: { mp: 801, bp: 1413 }, glyc: { mp: 18, bp: 290 }, he: { mp: -9999, bp: -269, note: '約−269℃で沸騰する。1気圧では冷やしても固体にならない' }, h3o: { mp: -5, bp: 102, note: '酸の水溶液として扱った代表値。濃度で変わる' }, graphite: { mp: 9999, bp: 9999, note: '1気圧では融けず、約3600℃で昇華する' },
  etoac: { mp: -84, bp: 77 }, pe: { mp: 120, bp: 9999 },
  co2: { sub: -78.5 }, hcooh: { mp: 8.4, bp: 101 }, caco3: { mp: 9999, bp: 9999, note: '強熱すると分解してCO₂を出す' }, so2: { mp: -75, bp: -10 },
  cl2: { mp: -101, bp: -34 }, h2s: { mp: -85, bp: -60 }, hno3: { mp: -42, bp: 83 }, h2o2: { mp: -0.4, bp: 150 },
  hcho: { mp: -92, bp: -19 }, fe2o3: { mp: 1560, bp: 9999 }, cuo: { mp: 1330, bp: 9999 }, i2: { sub: 114, note: '114℃は融点。昇華しやすいため、ゲームではここで気体に移る' },
  phenol: { mp: 41, bp: 182 }, f2: { mp: -220, bp: -188 }, h2so4: { mp: 10, bp: 338 }, diamond: { mp: 9999, bp: 9999, note: '酸素中で強熱すると燃える' },
  fes: { mp: 1194, bp: 9999 }, mh: { sub: -80, note: '1気圧では約−80℃より高温で、メタンと氷（0℃以上では水）に分解する' }, hg: { mp: -39, bp: 357 },
  s8: { mp: 113, bp: 445 }, o2: { mp: -219, bp: -183 }, n2: { mp: -210, bp: -196 }, cu: { mp: 1085, bp: 2570 },
  fe: { mp: 1538, bp: 2860 }, ag: { mp: 962, bp: 2160 }, ...P30,
};
export function phaseAt(id, T) {
  const p = PHASE[id]; if (!p) return 2;
  if (p.sub != null) return T < p.sub ? 2 : 0;
  return T < p.mp ? 2 : T < p.bp ? 1 : 0;
}

// role: melee 近距離 / shot 遠距離 / bomb 突撃 / aura 支援
// cross: 別SECTORも狙える　size: 画面上の大きさ　tint: 光の色
export const UNITS = {
  h2o:     { rar: 'N', role: 'melee', cost: 50, cd: 2, hp: 300, atk: 13, int: 1.2, rng: 1.6, spd: 1.7, kb: 2, size: 1.45, tint: '#7fd4ff', re: 'H2O', job: '壁役', skill: '安くて硬い前衛。100℃以上で気体SECTORへ上がり、水蒸気になって戦う。' },
  // 量産できる壁。tank: 出撃数を別に数える（16体まで）
  nacl:    { rar: 'N', role: 'melee', tank: 1, cost: 30, cd: .7, hp: 210, atk: 7, int: 1.3, rng: 1.5, spd: 2.3, kb: 0, size: 1.45, tint: '#dfe9ff', re: 'NaCl', job: '壁役 量産', skill: '30kJで次々に出せる固体の壁。倒されると決まった面で割れ、半分の大きさの2つになってもう一度だけ耐える。' },
  n2:      { rar: 'N', role: 'melee', tank: 1, cost: 30, cd: .7, hp: 260, atk: 6, int: 1.3, rng: 1.5, spd: 2.5, kb: 0, size: 1.35, tint: '#8fb0ff', re: 'N2', job: '壁役 量産', skill: '30kJで次々に出せる気体の壁。反応しにくく頑丈。150℃以上でH₂とそろうとNH₃が2体できる（実際は約500℃・高圧・鉄触媒）。' },
  glyc:    { rar: 'N', bs: 2, role: 'melee', tank: 1, cost: 30, cd: .7, hp: 250, atk: 6, int: 1.2, rng: 1.5, spd: 2.1, kb: 0, size: 1.6, tint: '#ffb98a', re: 'Gly', job: '壁役 量産', org: 1, skill: '30kJで次々に出せる液体の壁。とろりと絡んで敵の足を遅くする。18℃未満では固体SECTORへ降りる。' },
  // 速攻。fast: 走りの演出　siege: 敵拠点への倍率
  he:      { rar: 'N', role: 'melee', fast: 1, siege: 2, cost: 90, cd: 2.4, hp: 95, atk: 9, int: .5, rng: 1.5, spd: 5.4, kb: 2, size: 1.05, tint: '#ffb48a', re: 'He', job: '速攻', skill: '空気よりずっと軽い気体。敵拠点へ約5秒で着き、拠点には2倍のダメージ。温度を上げるほど速くなる。' },
  ch4:     { rar: 'N', role: 'melee', cost: 75, cd: 3, hp: 170, atk: 41, int: 1.35, rng: 1.6, spd: 2.3, kb: 2, size: 1.6, tint: '#9fd0ff', re: 'CH4', job: '近距離', org: 1, skill: '気体SECTORの主力。塩素には置換反応で大ダメージ。' },
  hcl:     { rar: 'N', role: 'shot', cost: 200, cd: 8, hp: 150, atk: 120, int: 4.15, rng: 9.5, spd: 1.2, kb: 1, size: 1.6, tint: '#ff6b5e', re: 'H', cross: 1, job: '長距離 酸', skill: 'H⁺を全SECTORへ撃つ。当たった敵に塩基を重ねると中和爆発。着弾点にはCl⁻が残る。' },
  naoh:    { rar: 'N', role: 'shot', cost: 200, cd: 8, hp: 190, atk: 120, int: 4.3, rng: 9.5, spd: 1.0, kb: 1, size: 1.7, tint: '#5f8dff', re: 'OH', cross: 1, job: '長距離 塩基', skill: 'OH⁻を全SECTORへ撃つ。酸性の敵には一撃で中和爆発を起こす。' },
  br2:     { rar: 'N', role: 'melee', cost: 120, cd: 4, hp: 260, atk: 55, int: 1.6, rng: 1.9, spd: 2.0, kb: 3, size: 1.75, tint: '#ee5a30', re: 'Br', job: '近距離 酸化', skill: '液体SECTORの主力。還元剤の敵から電子をうばい、放電が連鎖する。融けたフェノール（41℃〜）は白い沈殿の壁に変える。59℃以上で気体SECTORへ。' },
  etoh:    { rar: 'R', role: 'melee', cost: 120, cd: 4, hp: 270, atk: 65, int: 1.5, rng: 1.8, spd: 2.0, kb: 3, size: 1.9, tint: '#ffb07a', re: 'EtOH', job: '近距離', org: 1, skill: '液体SECTORで戦う有機の分子。酢酸と並ぶとエステル化して酢酸エチルになる。' },
  h3o:     { rar: 'R', role: 'melee', fast: 1, siege: 2, hop: 1, cost: 150, cd: 4.5, hp: 210, atk: 32, int: 0.8, rng: 1.6, spd: 4.6, kb: 2, size: 1.35, tint: '#ff7a6a', re: 'H', job: '速攻 酸', skill: '水分子から水分子へH⁺を次々に受けわたし、跳ぶように進む。体当たりで中和や気体の発生を起こす。拠点には2倍のダメージ。' },
  graphite:{ rar: 'R', role: 'melee', fast: 1, siege: 2, cost: 180, cd: 6, hp: 380, atk: 48, int: .9, rng: 1.7, spd: 4.2, kb: 2, size: 2.15, tint: '#9fb0d8', re: 'C', job: '速攻 還元', skill: '層どうしがすべりやすく、地面を滑走する。熱い炭素は酸化銅(II)や酸化鉄(III)から酸素をうばう。拠点には2倍のダメージ。' },
  nh3:     { rar: 'R', role: 'shot', cost: 230, cd: 11, hp: 220, atk: 95, int: 3.25, rng: 6.5, spd: 1.6, kb: 2, size: 1.55, tint: '#6f9bff', re: 'NH3', cross: 1, job: '中距離 塩基・還元', skill: '気体の塩基で、還元剤にもなる。Cu²⁺の上に撃つと深青色の錯イオンが爆ぜる。' },
  acoh:    { rar: 'R', role: 'melee', cost: 260, cd: 13, hp: 520, atk: 190, int: 2.95, rng: 1.9, spd: 1.5, kb: 2, size: 1.95, tint: '#ffd08a', re: 'AcOH', job: '近距離 弱酸', org: 1, skill: '17℃未満で凍って固体SECTORへ降りる。炭酸カルシウムを殴ると発泡させる。' },
  c2h4:    { rar: 'R', role: 'melee', cost: 140, cd: 4.5, hp: 220, atk: 70, int: 1.2, rng: 1.6, spd: 2.7, kb: 2, size: 1.7, tint: '#b8a0ff', re: 'C2H4', job: '近距離 高速', org: 1, skill: '3体集まると付加重合し、ポリエチレンになって固体SECTORへ落ちる。' },
  al:      { rar: 'R', role: 'melee', cost: 300, cd: 14, hp: 640, atk: 225, int: 3.15, rng: 1.8, spd: 1.2, kb: 2, size: 1.9, tint: '#dfe6ff', re: 'Al', job: '近距離 還元', skill: '酸化鉄(III)や酸化銅(II)を殴って点火し、テルミット反応で溶かす。延焼も与える。' },
  agno3:   { rar: 'R', role: 'shot', cost: 330, cd: 16, hp: 220, atk: 165, int: 4.95, rng: 8.5, spd: 1.1, kb: 1, size: 1.95, tint: '#e8edf5', re: 'Ag', cross: 1, job: '長距離 沈殿', skill: 'Ag⁺を撃つ。Cl⁻が残る場所でAgClの壁になる。アンモニア性にした液ではアルデヒドに銀鏡反応。' },
  h2:      { rar: 'R', role: 'bomb', cost: 180, cd: 8.5, hp: 110, atk: 330, int: 1, rng: 1.4, spd: 3.6, kb: 0, size: 1.25, tint: '#ffd9a0', re: 'H2', cross: 1, area: 2.4, job: '突撃 還元', skill: 'どのSECTORにも飛びこみ爆発する。CuO・Fe₂O₃・塩素・フッ素に特効。近くにO₂があると爆鳴気。' },
  kmno4:   { rar: 'SR', role: 'shot', cost: 450, cd: 23, hp: 400, atk: 780, int: 7.7, rng: 11, spd: 0.9, kb: 1, size: 2.1, tint: '#d04bff', re: 'MnO4', cross: 1, area: 2.0, job: '長距離 酸化', skill: '赤紫のMnO₄⁻弾。還元性の敵から電子を奪い、放電が周囲へ連鎖する。' },
  benzene: { rar: 'SR', role: 'melee', cost: 400, cd: 22, hp: 2600, atk: 195, int: 3, rng: 1.9, spd: 1.0, kb: 1, size: 2.25, tint: '#ff9bd2', re: 'C6H6', job: '盾役', org: 1, def: 0.35, skill: '共鳴安定化で受けるダメージを35%減らす。5.5℃未満で凍り、固体SECTORの盾になる。' },
  o3:      { rar: 'SR', role: 'shot', cost: 380, cd: 21, hp: 360, atk: 415, int: 5.05, rng: 7, spd: 1.5, kb: 2, size: 1.7, tint: '#7ff0ff', re: 'O3', cross: 1, area: 2.0, job: '中距離 酸化', skill: '強い酸化力の範囲弾。白熱したダイヤモンドを燃やせる。' },
  c60:     { rar: 'UR', role: 'melee', cost: 850, cd: 59, hp: 5500, atk: 400, int: 1.7, rng: 2.3, spd: 1.6, kb: 2, size: 2.75, tint: '#c79bff', re: 'C60', job: '重戦車', org: 1, area: 1.6, push: 1.2, skill: '60個の炭素でできた球体。転がりながら敵をまとめて弾き飛ばす。' },
  pt:      { rar: 'UR', role: 'aura', cost: 350, cd: 40, hp: 2000, atk: 0, int: 1.2, rng: 5.5, spd: 1.1, kb: 1, size: 2.0, tint: '#ffe9b0', re: 'Pt', aura: 8, job: '触媒', skill: '自分は変化せず、周囲の味方の攻撃速度を1.4倍にする。過酸化水素を分解し続ける。' },
  hf:      { rar: 'R', role: 'shot', cost: 220, cd: 10, hp: 260, atk: 105, int: 3.6, rng: 6.5, spd: 1.6, kb: 2, size: 1.4, tint: '#ff7f8c', re: 'HF', cross: 1, job: '中距離 弱酸', skill: 'ガラスも溶かす弱酸。19.5℃未満で液体SECTORへ降りる。' },
  caoh2:   { rar: 'R', role: 'shot', cost: 250, cd: 12, hp: 360, atk: 180, int: 4.75, rng: 8.5, spd: 1.0, kb: 1, size: 1.9, tint: '#7fa6ff', re: 'CaOH', cross: 1, area: 1.0, job: '長距離 塩基', skill: 'CO₂に撃つと石灰水が白く濁り、CaCO₃の壁ができる。' },
  naclo:   { rar: 'R', role: 'shot', cost: 240, cd: 11, hp: 240, atk: 135, int: 3.6, rng: 7, spd: 1.3, kb: 2, size: 1.8, tint: '#d98bff', re: 'ClO', cross: 1, job: '中距離 酸化', skill: '漂白剤。まぜるな危険：味方のHClに触れると有毒な塩素が出て、味方も傷つく。' },
  oxalic:  { rar: 'R', role: 'shot', cost: 250, cd: 12, hp: 300, atk: 150, int: 4.2, rng: 7.5, spd: 1.1, kb: 2, size: 1.9, tint: '#ffd86a', re: 'OXA', cross: 1, job: '中距離 還元', skill: '酸でもある還元剤。酸化剤に電子を渡してCO₂になる。' },
  c2h2:    { rar: 'R', role: 'melee', cost: 230, cd: 7, hp: 300, atk: 95, int: 1.5, rng: 3.6, spd: 2.0, kb: 2, size: 1.8, tint: '#8dffb0', re: 'C2H2', cross: 1, area: 1.2, job: '火炎放射', org: 1, skill: '炎は隣のSECTORまで届く。3体集まるとベンゼンになる。' },
  h3po4:   { rar: 'SR', role: 'shot', cost: 430, cd: 23, hp: 480, atk: 170, int: 6.1, rng: 9, spd: 0.9, kb: 1, size: 2.0, tint: '#ff6f7d', re: 'H3PO4', cross: 1, burst: 3, job: '3連射 酸', skill: '3価の酸。H⁺を3つ続けて撃つ。42℃で融ける。' },
  aniline: { rar: 'SR', role: 'melee', cost: 380, cd: 21, hp: 1500, atk: 335, int: 3, rng: 2.0, spd: 1.4, kb: 2, size: 2.25, tint: '#79c8ff', re: 'PhNH2', job: '近距離 弱塩基', org: 1, skill: '酸と反応して塩をつくる。酢酸と並ぶとアセトアニリドになる。' },
  k2cr2o7: { rar: 'SR', role: 'shot', cost: 440, cd: 23, hp: 420, atk: 545, int: 6.5, rng: 9.5, spd: 0.9, kb: 1, size: 2.2, tint: '#ff9a3a', re: 'Cr2O7', cross: 1, area: 1.4, job: '長距離 酸化', skill: '橙赤色のCr₂O₇²⁻弾。還元性の敵を酸化してCr³⁺に変わる。' },
  na:      { rar: 'SR', role: 'melee', cost: 390, cd: 22, hp: 1100, atk: 475, int: 3, rng: 1.8, spd: 1.8, kb: 2, size: 2.0, tint: '#ffe27a', re: 'Na', job: '近距離 強還元', skill: '水とは常温でも激しく反応する。98℃で融けて液体SECTORへ流れこむと爆発する。' },
  glucose: { rar: 'SR', role: 'melee', cost: 410, cd: 24, hp: 2100, atk: 205, int: 2.8, rng: 2.0, spd: 1.1, kb: 1, size: 2.45, tint: '#a8ff8a', re: 'Glc', job: '盾役', org: 1, skill: '倒されると酵母のアルコール発酵が起き、エタノール2体とCO₂になる。O₂がそばにあるとkJを生む。' },
  dna:     { rar: 'UR', role: 'melee', cost: 800, cd: 59, hp: 4400, atk: 890, int: 4, rng: 3.0, spd: 1.3, kb: 2, size: 3.3, tint: '#5fd0ff', re: 'DNA', area: 2.0, org: 1, job: '増える主力', skill: '92℃以上で2本鎖がほどけ、65℃以下へ戻すと2体に増える。4体まで。PCRがモデルで、実際の複製にはプライマーとDNAポリメラーゼも使う。' },
  regia:   { rar: 'UR', role: 'shot', cost: 620, cd: 46, hp: 700, atk: 890, int: 7.5, rng: 10, spd: 0.9, kb: 1, size: 2.4, tint: '#ffab2e', re: 'Regia', cross: 1, area: 2.2, job: '長距離 酸と酸化', skill: '濃塩酸と濃硝酸を3：1で混ぜた液。味方の金や白金に触れると溶かして傷つけるが、まわりの敵を大爆発に巻きこむ。' },
  azo:     { rar: 'UR', role: 'shot', beam: 1, cost: 640, cd: 49, hp: 950, atk: 770, int: 8, rng: 13, spd: 0.9, kb: 1, size: 2.8, tint: '#ff6a2a', re: 'Azo', cross: 1, org: 1, job: '貫通ビーム', skill: '橙色の光線が、狙った段の敵をまとめて貫く。' },
  cunh3:   { rar: 'UR', role: 'shot', burst: 4, cost: 600, cd: 43, hp: 1500, atk: 230, int: 5.5, rng: 8, spd: 1.2, kb: 2, size: 2.3, tint: '#3a55ff', re: 'CuNH3', cross: 1, area: 1.2, job: '4連射 錯イオン', skill: '4つの配位子を順に放つ。酸に当たると錯イオンがこわれ、Cu²⁺がその場に残る。' },
  au:      { rar: 'UR', role: 'melee', cost: 700, cd: 54, hp: 7200, atk: 460, int: 4, rng: 2.0, spd: 0.9, kb: 1, size: 2.6, tint: '#ffc83a', re: 'Au', def: 0.25, rich: 1.5, job: '鉄壁 kJ増加', skill: '受けるダメージを25%減らす。近くで敵を倒すと、もらえるkJが1.5倍になる。' },
  ...U30,
};
export const FUSED = {
  acetanilide: { rar: '合体', role: 'melee', cost: 0, cd: 0, hp: 3000, atk: 425, int: 2.45, rng: 2.4, spd: 1.2, kb: 1, size: 2.9, tint: '#8fffc0', re: 'AcNH', area: 1.8, org: 1, job: '合体 範囲', skill: 'アニリンと酢酸のアミド。固体になって固体SECTORで戦う。' },
  etoac: { rar: '合体', role: 'melee', cost: 0, cd: 0, hp: 1300, atk: 310, int: 2.1, rng: 2.6, spd: 1.9, kb: 2, size: 2.5, tint: '#ff9ec7', re: 'EtOAc', area: 2.0, slow: 0.45, org: 1, job: '合体 範囲', skill: 'エタノールと酢酸のエステル。果実の香りで周囲の敵を鈍らせる。' },
  pe:      { rar: '合体', role: 'melee', cost: 0, cd: 0, hp: 3600, atk: 265, int: 2.85, rng: 3.6, spd: 0.8, kb: 1, size: 3.8, tint: '#c9d4ff', re: 'PE', area: 2.4, org: 1, job: '合体 巨大', skill: 'エチレン3体の付加重合。長い鎖でなぎ払う。' },
  ...F30,
};
export const ORDER = Object.keys(UNITS);

export const ENEMIES = {
  co2:   { hp: 150, atk: 14, int: 1.3, rng: 1.6, spd: 1.5, kb: 2, size: 1.7, kj: 22, tint: '#8aa0b8', type: '酸性酸化物', acid: 1 },
  hcooh: { hp: 190, atk: 24, int: 1.3, rng: 1.6, spd: 1.4, kb: 2, size: 1.8, kj: 28, tint: '#ff8a6a', type: '弱酸・還元性', acid: 1 },
  caco3: { hp: 420, atk: 34, int: 1.8, rng: 1.7, spd: 0.9, kb: 1, size: 2.1, kj: 45, tint: '#cfe8d8', type: '塩（弱酸の塩）', hard: 1, basic: 1 },
  so2:   { hp: 380, atk: 40, int: 1.4, rng: 1.8, spd: 1.4, kb: 2, size: 1.7, kj: 42, tint: '#ffe08a', type: '酸性酸化物・還元性', acid: 1 },
  h2s:   { hp: 260, atk: 34, int: 0.9, rng: 1.5, spd: 2.5, kb: 3, size: 1.5, kj: 35, tint: '#e8d84a', type: '弱酸・還元性', acid: 1 },
  cl2:   { hp: 460, atk: 62, int: 2.2, rng: 5.0, spd: 1.1, kb: 2, size: 1.75, kj: 60, tint: '#9dff5a', type: '酸化剤', shot: 'Cl', area: 1.2 },
  hno3:  { hp: 620, atk: 88, int: 2.4, rng: 5.5, spd: 1.0, kb: 2, size: 1.9, kj: 75, tint: '#ff7b3a', type: '強酸・酸化剤', acid: 1, shot: 'H' },
  h2o2:  { hp: 700, atk: 62, int: 1.2, rng: 1.7, spd: 1.6, kb: 2, size: 1.7, kj: 60, tint: '#9fe8ff', type: '酸化剤・還元剤' },
  hcho:  { hp: 420, atk: 56, int: 0.9, rng: 1.6, spd: 2.2, kb: 3, size: 1.7, kj: 52, tint: '#ffc0a0', type: '還元性アルデヒド', org: 1 },
  fe2o3: { hp: 2100, atk: 130, int: 2.2, rng: 1.9, spd: 0.7, kb: 1, size: 2.3, kj: 130, tint: '#ff5a2a', type: '塩基性酸化物', hard: 1, basic: 1 },
  cuo:   { hp: 1300, atk: 100, int: 1.8, rng: 1.8, spd: 0.9, kb: 1, size: 2.0, kj: 100, tint: '#5ab0a0', type: '塩基性酸化物', hard: 1, basic: 1 },
  i2:    { hp: 1000, atk: 110, int: 1.6, rng: 1.8, spd: 1.1, kb: 2, size: 2.2, kj: 90, tint: '#b04bff', type: '昇華性・酸化剤' },
  phenol:{ hp: 1600, atk: 140, int: 1.7, rng: 2.3, spd: 0.9, kb: 2, size: 2.3, kj: 120, tint: '#ff8ab8', type: '弱酸・芳香族', acid: 1, org: 1, area: 1.6 },
  h2so4: { hp: 11000, atk: 230, int: 2.6, rng: 4.0, spd: 0.55, kb: 3, size: 3.2, kj: 900, tint: '#ffcf4a', type: '不揮発性の酸・脱水作用', acid: 1, boss: 1, area: 2.6, dehyd: 1 },
  f2:    { hp: 12500, atk: 300, int: 2.2, rng: 7.5, spd: 0.6, kb: 3, size: 2.8, kj: 1200, tint: '#e8ff7a', type: '最強の酸化剤', boss: 1, shot: 'F', area: 1.8 },
  diamond:{ hp: 33000, atk: 520, int: 2.8, rng: 3.0, spd: 0.42, kb: 2, size: 3.7, kj: 2000, tint: '#d8f4ff', type: '共有結合の結晶', boss: 1, area: 2.6, hard: 2, org: 0 },
  fes:   { hp: 1700, atk: 120, int: 1.9, rng: 1.8, spd: 0.8, kb: 1, size: 2.1, kj: 115, tint: '#c8a860', type: '金属の硫化物', hard: 1 },
  mh:    { hp: 42000, atk: 420, int: 2.6, rng: 3.2, spd: 0.45, kb: 3, size: 3.8, kj: 2400, tint: '#9fe4ff', type: '燃える氷', boss: 1, area: 2.8, hard: 1, org: 1 },
  hg:    { hp: 52000, atk: 480, int: 2.3, rng: 3.4, spd: 0.5, kb: 3, size: 3.4, kj: 3000, tint: '#dfe6f0', type: '常温で液体の金属', boss: 1, area: 2.6, drops: 3 },
};

// 反応で倒すと生まれて味方につく物質
export const PRODUCTS = {
  h2o: { size: 1.2 }, co2: { size: 1.45 }, o2: { size: 1.3 }, n2: { size: 1.3 }, s8: { size: 1.7 }, cu: { size: 1.6 }, fe: { size: 1.7 }, ag: { size: 1.6 },
};
// 沈殿の壁
export const WALLS = {
  agcl: { name: '塩化銀', f: 'AgCl', col: '#f2f5ff', size: 2.1, hp: 900, mol: 'agcl' },
  nh4cl: { name: '塩化アンモニウム', f: 'NH4Cl', col: '#eef6ff', size: 2.0, hp: 700, mol: 'nh4cl' },
  ag2s: { name: '硫化銀', f: 'Ag2S', col: '#3a3648', size: 1.9, hp: 900 },
  cuoh2: { name: '水酸化銅(II)', f: 'Cu(OH)2', col: '#3f9bff', size: 2.0, hp: 1100 },
  feoh3: { name: '水酸化鉄(III)', f: 'FeO(OH)', col: '#c4501c', size: 2.0, hp: 1200 },
  caco3w: { name: '炭酸カルシウム', f: 'CaCO3', col: '#f4f8ff', size: 2.1, hp: 1100, mol: 'caco3' },
  casalt: { name: 'カルシウム塩', f: 'CaSO4', col: '#e9eefc', size: 1.9, hp: 950 },
  cus: { name: '硫化銅(II)', f: 'CuS', col: '#1c1a26', size: 1.9, hp: 1100 },
  tbp: { name: '2,4,6-トリブロモフェノール', f: 'C6H2Br3OH', col: '#f6f3ee', size: 1.9, hp: 1000 },
  chi3: { name: 'ヨードホルム', f: 'CHI3', col: '#ffe03a', size: 1.9, hp: 1000 },
  ...W30,
};

// 反応：RX[相手][試薬]。 k=演出の種類 m=ダメージ倍率 p=生成物(味方化) w=沈殿の壁 ion=残るイオン
export const RX = {
  co2: {
    OH: { n: '中和', k: 'neutral', q: 'CO2 + 2NaOH -> Na2CO3 + H2O', p: ['h2o'] },
    NH3: { n: '中和', k: 'neutral', q: 'CO2 + 2NH3 + H2O -> (NH4)2CO3' },
    CaOH: { n: '石灰水の白濁', k: 'precip', q: 'CO2 + Ca(OH)2 -> CaCO3↓ + H2O', w: 'caco3w' },
  },
  hcooh: {
    OH: { n: '中和', k: 'neutral', q: 'HCOOH + NaOH -> HCOONa + H2O', p: ['h2o'] },
    NH3: { n: '中和', k: 'neutral', q: 'HCOOH + NH3 -> HCOONH4' },
    MnO4: { n: '酸化還元', k: 'redox', q: '5HCOOH + 2MnO4^- + 6H^+ -> 5CO2 + 2Mn^2+ + 8H2O', p: ['co2'] },
    O3: { n: '酸化還元', k: 'redox', q: 'HCOOH + O3 -> CO2 + H2O + O2', p: ['co2'] },
    CaOH: { n: '中和', k: 'neutral', q: '2HCOOH + Ca(OH)2 -> (HCOO)2Ca + 2H2O', p: ['h2o'] },
    PhNH2: { n: '中和（塩の生成）', k: 'neutral', q: 'C6H5NH2 + HCOOH -> C6H5NH3^+ + HCOO^-' },
    Cr2O7: { n: '酸化還元', k: 'redox', q: 'Cr2O7^2- + 3HCOOH + 8H^+ -> 2Cr^3+ + 3CO2 + 7H2O', p: ['co2'] },
    Br: { n: '酸化還元', k: 'redox', q: 'HCOOH + Br2 -> CO2 + 2HBr', p: ['co2'] },
    ClO: { n: '酸化還元', k: 'redox', q: 'HCOOH + NaClO -> CO2 + NaCl + H2O', p: ['co2'] },
    Na: { n: '水素の発生', k: 'gas', cat: 'redox', q: '2HCOOH + 2Na -> 2HCOONa + H2↑', p: ['h2'] },
    Regia: { n: '酸化還元', k: 'redox', q: 'HCOOH + 2HNO3 -> CO2 + 2NO2↑ + 2H2O', p: ['co2'] },
    CuNH3: { n: '錯イオンの分解', k: 'neutral', q: '[Cu(NH3)4]^2+ + 4HCOOH -> Cu^2+ + 4NH4^+ + 4HCOO^-', ion: 'Cu' },
  },
  caco3: {
    H: { n: '弱酸の遊離', k: 'gas', q: 'CaCO3 + 2HCl -> CaCl2 + H2O + CO2↑', p: ['co2'], ion: 'Cl' },
    HF: { n: '弱酸の遊離', k: 'gas', q: 'CaCO3 + 2HF -> CaF2↓ + H2O + CO2↑', p: ['co2'] },
    H3PO4: { n: '弱酸の遊離', k: 'gas', q: '3CaCO3 + 2H3PO4 -> Ca3(PO4)2 + 3H2O + 3CO2↑', p: ['co2'] },
    OXA: { n: '弱酸の遊離', k: 'gas', q: 'CaCO3 + (COOH)2 -> CaC2O4↓ + H2O + CO2↑', p: ['co2'], w: 'casalt' },
    Regia: { n: '弱酸の遊離', k: 'gas', q: 'CaCO3 + 2H^+ -> Ca^2+ + H2O + CO2↑', p: ['co2'], ion: 'Cl' },
    AcOH: { n: '弱酸の遊離', k: 'gas', q: 'CaCO3 + 2CH3COOH -> (CH3COO)2Ca + H2O + CO2↑', p: ['co2'] },
  },
  so2: {
    OH: { n: '中和', k: 'neutral', q: 'SO2 + 2NaOH -> Na2SO3 + H2O', p: ['h2o'] },
    NH3: { n: '中和', k: 'neutral', q: 'SO2 + 2NH3 + H2O -> (NH4)2SO3' },
    MnO4: { n: '酸化還元', k: 'redox', q: '5SO2 + 2MnO4^- + 2H2O -> 5SO4^2- + 2Mn^2+ + 4H^+' },
    O3: { n: '酸化還元', k: 'redox', q: 'SO2 + O3 -> SO3 + O2', p: ['o2'] },
    CaOH: { n: '中和と沈殿', k: 'precip', q: 'SO2 + Ca(OH)2 -> CaSO3↓ + H2O', w: 'casalt' },
    Cr2O7: { n: '酸化還元', k: 'redox', q: 'Cr2O7^2- + 3SO2 + 2H^+ -> 2Cr^3+ + 3SO4^2- + H2O' },
    Br: { n: '酸化還元', k: 'redox', q: 'SO2 + Br2 + 2H2O -> H2SO4 + 2HBr' },
    ClO: { n: '酸化還元', k: 'redox', q: 'SO2 + NaClO + H2O -> NaCl + H2SO4' },
    Regia: { n: '酸化還元', k: 'redox', q: 'SO2 + 2HNO3 -> H2SO4 + 2NO2↑' },
    Cl: { n: '酸化還元', k: 'redox', q: 'SO2 + Cl2 + 2H2O -> H2SO4 + 2HCl' },
  },
  h2s: {
    OH: { n: '中和', k: 'neutral', q: 'H2S + 2NaOH -> Na2S + 2H2O', p: ['h2o'] },
    NH3: { n: '中和', k: 'neutral', q: 'H2S + 2NH3 -> (NH4)2S' },
    Ag: { n: '硫化物の沈殿', k: 'precip', q: '2Ag^+ + H2S -> Ag2S↓ + 2H^+', w: 'ag2s' },
    MnO4: { n: '酸化還元', k: 'redox', q: '5H2S + 2MnO4^- + 6H^+ -> 5S↓ + 2Mn^2+ + 8H2O', p: ['s8'] },
    O3: { n: '酸化還元', k: 'redox', q: 'H2S + O3 -> S↓ + H2O + O2', p: ['s8'] },
    CaOH: { n: '中和', k: 'neutral', q: 'H2S + Ca(OH)2 -> CaS + 2H2O', p: ['h2o'] },
    Cr2O7: { n: '酸化還元', k: 'redox', q: 'Cr2O7^2- + 3H2S + 8H^+ -> 2Cr^3+ + 3S↓ + 7H2O', p: ['s8'] },
    Br: { n: '酸化還元', k: 'redox', q: 'H2S + Br2 -> S↓ + 2HBr', p: ['s8'] },
    ClO: { n: '酸化還元', k: 'redox', q: 'H2S + NaClO -> S↓ + NaCl + H2O', p: ['s8'] },
    Regia: { n: '酸化還元', k: 'redox', q: 'H2S + 2HNO3 -> S↓ + 2NO2↑ + 2H2O', p: ['s8'] },
    CuNH3: { n: '硫化物の沈殿', k: 'precip', q: '[Cu(NH3)4]^2+ + H2S -> CuS↓ + 2NH4^+ + 2NH3', w: 'cus' },
    Cl: { n: '酸化還元', k: 'redox', q: 'H2S + Cl2 -> S↓ + 2HCl', p: ['s8'] },
  },
  cl2: {
    OH: { n: '塩素の自己酸化還元', k: 'redox', q: 'Cl2 + 2NaOH -> NaCl + NaClO + H2O', ion: 'Cl' },
    NH3: { n: '白煙の生成', cat: 'redox', k: 'precip', q: '3Cl2 + 8NH3 -> N2 + 6NH4Cl', w: 'nh4cl' },
    H2: { n: '爆発的な化合', k: 'explode', q: 'H2 + Cl2 -> 2HCl', m: 2 },
    CH4: { n: '置換反応（光）', k: 'organic', q: 'CH4 + Cl2 -> CH3Cl + HCl' },
    C2H4: { n: '付加反応', k: 'organic', q: 'CH2=CH2 + Cl2 -> CH2ClCH2Cl' },
    Al: { n: '酸化還元', k: 'redox', q: '2Al + 3Cl2 -> 2AlCl3' },
    CaOH: { n: 'さらし粉の生成', k: 'redox', q: 'Cl2 + Ca(OH)2 -> CaCl(ClO)·H2O' },
    OXA: { n: '酸化還元', k: 'redox', q: '(COOH)2 + Cl2 -> 2CO2 + 2HCl', p: ['co2'] },
    Na: { n: '酸化還元', k: 'redox', q: '2Na + Cl2 -> 2NaCl' },
    C2H2: { n: '付加反応', k: 'organic', q: 'C2H2 + Cl2 -> CHCl=CHCl' },
    C6H6: { n: '塩素化（鉄触媒）', k: 'organic', q: 'C6H6 + Cl2 -> C6H5Cl + HCl' },
  },
  hno3: {
    C: { n: '熱濃硝酸による酸化', k: 'redox', q: 'C + 4HNO3 -> CO2↑ + 4NO2↑ + 2H2O', p: ['co2'] },
    OH: { n: '中和', k: 'neutral', q: 'HNO3 + NaOH -> NaNO3 + H2O', p: ['h2o'] },
    NH3: { n: '中和', k: 'neutral', q: 'HNO3 + NH3 -> NH4NO3' },
    CaOH: { n: '中和', k: 'neutral', q: '2HNO3 + Ca(OH)2 -> Ca(NO3)2 + 2H2O', p: ['h2o'] },
    PhNH2: { n: '中和（塩の生成）', k: 'neutral', q: 'C6H5NH2 + HNO3 -> C6H5NH3^+ + NO3^-' },
    OXA: { n: '酸化還元', k: 'redox', q: '(COOH)2 + 2HNO3 -> 2CO2 + 2NO2 + 2H2O', p: ['co2'] },
    C6H6: { n: 'ニトロ化（混酸）', k: 'organic', q: 'C6H6 + HNO3 -> C6H5NO2 + H2O', m: 3 },
    CuNH3: { n: '錯イオンの分解', k: 'neutral', q: '[Cu(NH3)4]^2+ + 4HNO3 -> Cu^2+ + 4NH4^+ + 4NO3^-', ion: 'Cu' },
    Al: { n: '不動態', k: 'passive', q: '濃HNO3 で Al 表面に緻密な酸化被膜ができる', m: 0.3 },
  },
  h2o2: {
    MnO4: { n: '酸化還元', k: 'redox', q: '5H2O2 + 2MnO4^- + 6H^+ -> 5O2↑ + 2Mn^2+ + 8H2O', p: ['o2'] },
    O3: { n: '酸化還元', k: 'redox', q: 'H2O2 + O3 -> H2O + 2O2', p: ['o2'] },
    Cr2O7: { n: '酸化還元', k: 'redox', q: 'Cr2O7^2- + 3H2O2 + 8H^+ -> 2Cr^3+ + 3O2↑ + 7H2O', p: ['o2'] },
    Br: { n: '酸化還元', k: 'redox', q: 'H2O2 + Br2 -> O2↑ + 2HBr', p: ['o2'] },
    ClO: { n: '酸化還元', k: 'redox', q: 'H2O2 + NaClO -> NaCl + H2O + O2↑', p: ['o2'] },
    Cl: { n: '酸化還元', k: 'redox', q: 'H2O2 + Cl2 -> O2 + 2HCl', p: ['o2'] },
    Pt: { n: '触媒による分解', k: 'catal', q: '2H2O2 -> 2H2O + O2↑', p: ['o2'] },
  },
  hcho: {
    Ag: { n: '銀鏡反応', cat: 'redox', k: 'precip', q: 'HCHO + 2[Ag(NH3)2]^+ + 3OH^- -> HCOO^- + 4NH3 + 2Ag↓ + 2H2O', p: ['ag'], m: 2.6 },
    MnO4: { n: '酸化還元', k: 'redox', q: '5HCHO + 4MnO4^- + 12H^+ -> 5CO2 + 4Mn^2+ + 11H2O', p: ['co2'] },
    O3: { n: '酸化還元', k: 'redox', q: 'HCHO + O3 -> HCOOH + O2', p: ['o2'] },
    Cr2O7: { n: '酸化還元', k: 'redox', q: 'Cr2O7^2- + 3HCHO + 8H^+ -> 2Cr^3+ + 3HCOOH + 4H2O' },
    Regia: { n: '酸化還元', k: 'redox', q: 'HCHO + 4HNO3 -> CO2 + 4NO2↑ + 3H2O', p: ['co2'] },
    Br: { n: '酸化還元', k: 'redox', q: 'HCHO + Br2 + H2O -> HCOOH + 2HBr' },
    ClO: { n: '酸化還元', k: 'redox', q: 'HCHO + NaClO -> HCOOH + NaCl' },
  },
  fe2o3: {
    C: { n: '炭素による還元（高温）', k: 'redox', q: '2Fe2O3 + 3C -> 4Fe + 3CO2↑', p: ['fe', 'co2'] },
    Al: { n: 'テルミット反応', k: 'thermite', q: 'Fe2O3 + 2Al -> 2Fe + Al2O3', m: 2.3, p: ['fe'] },
    H: { n: '塩基性酸化物と酸', k: 'dissolve', q: 'Fe2O3 + 6HCl -> 2FeCl3 + 3H2O', ion: 'Fe' },
    Regia: { n: '塩基性酸化物と酸', k: 'dissolve', q: 'Fe2O3 + 6H^+ -> 2Fe^3+ + 3H2O', ion: 'Fe' },
    HF: { n: '塩基性酸化物と酸', k: 'dissolve', q: 'Fe2O3 + 6HF -> 2FeF3 + 3H2O' },
    H3PO4: { n: '塩基性酸化物と酸', k: 'dissolve', q: 'Fe2O3 + 2H3PO4 -> 2FePO4 + 3H2O' },
    OXA: { n: '塩基性酸化物と酸', k: 'dissolve', q: 'Fe2O3 + 3(COOH)2 -> Fe2(C2O4)3 + 3H2O', ion: 'Fe' },
    H2: { n: '水素による還元', k: 'explode', cat: 'redox', q: 'Fe2O3 + 3H2 -> 2Fe + 3H2O', p: ['fe'] },
  },
  cuo: {
    C: { n: '炭素による還元（加熱）', k: 'redox', q: '2CuO + C -> 2Cu + CO2↑', p: ['cu', 'co2'] },
    H: { n: '塩基性酸化物と酸', k: 'dissolve', q: 'CuO + 2HCl -> CuCl2 + H2O', ion: 'Cu' },
    Regia: { n: '塩基性酸化物と酸', k: 'dissolve', q: 'CuO + 2H^+ -> Cu^2+ + H2O', ion: 'Cu' },
    HF: { n: '塩基性酸化物と酸', k: 'dissolve', q: 'CuO + 2HF -> CuF2 + H2O' },
    H3PO4: { n: '塩基性酸化物と酸', k: 'dissolve', q: '3CuO + 2H3PO4 -> Cu3(PO4)2 + 3H2O' },
    OXA: { n: '塩基性酸化物と酸', k: 'dissolve', q: 'CuO + (COOH)2 -> CuC2O4 + H2O' },
    Glc: { n: '酸化銅(II)による酸化（加熱）', k: 'redox', q: 'C6H12O6 + 12CuO -> 12Cu + 6CO2 + 6H2O', p: ['cu'] },
    H2: { n: '水素による還元', k: 'explode', cat: 'redox', q: 'CuO + H2 -> Cu + H2O', p: ['cu'] },
    Al: { n: 'テルミット反応', k: 'thermite', q: '3CuO + 2Al -> 3Cu + Al2O3', m: 2.2, p: ['cu'] },
    NH3: { n: 'アンモニアによる還元', k: 'redox', q: '3CuO + 2NH3 -> 3Cu + N2 + 3H2O', p: ['n2'] },
  },
  i2: {
    OH: { n: 'ヨウ素の自己酸化還元', k: 'redox', q: 'I2 + 2NaOH -> NaI + NaIO + H2O' },
    Na: { n: '酸化還元', k: 'redox', q: '2Na + I2 -> 2NaI' },
    Regia: { n: '酸化還元', k: 'redox', q: 'I2 + 10HNO3 -> 2HIO3 + 10NO2↑ + 4H2O' },
    Al: { n: '酸化還元', k: 'redox', q: '2Al + 3I2 -> 2AlI3', m: 1.8 },
  },
  phenol: {
    Br: { n: '臭素化（フェノールの検出）', k: 'precip', q: 'C6H5OH + 3Br2 -> C6H2Br3OH↓ + 3HBr', w: 'tbp', m: 2.6 },
    OH: { n: '中和', k: 'neutral', q: 'C6H5OH + NaOH -> C6H5ONa + H2O', p: ['h2o'] },
    CaOH: { n: '中和', k: 'neutral', q: '2C6H5OH + Ca(OH)2 -> (C6H5O)2Ca + 2H2O', p: ['h2o'] },
    Na: { n: '水素の発生', k: 'gas', cat: 'redox', q: '2C6H5OH + 2Na -> 2C6H5ONa + H2↑', p: ['h2'] },
  },
  h2so4: {
    C: { n: '熱濃硫酸による酸化', k: 'redox', q: 'C + 2H2SO4 -> CO2↑ + 2SO2↑ + 2H2O', p: ['co2'] },
    NaCl: { n: '塩化水素の発生（加熱）', k: 'gas', q: 'NaCl + H2SO4 -> NaHSO4 + HCl↑', m: 6 },
    OH: { n: '中和', k: 'neutral', q: 'H2SO4 + 2NaOH -> Na2SO4 + 2H2O' },
    NH3: { n: '中和', k: 'neutral', q: 'H2SO4 + 2NH3 -> (NH4)2SO4' },
    CaOH: { n: '中和と沈殿', k: 'neutral', q: 'H2SO4 + Ca(OH)2 -> CaSO4↓ + 2H2O', w: 'casalt' },
    PhNH2: { n: '中和（塩の生成）', k: 'neutral', q: '2C6H5NH2 + H2SO4 -> (C6H5NH3)2SO4' },
    C6H6: { n: 'スルホン化', k: 'organic', q: 'C6H6 + H2SO4 -> C6H5SO3H + H2O', m: 2.6 },
    CuNH3: { n: '錯イオンの分解', k: 'neutral', q: '[Cu(NH3)4]^2+ + 2H2SO4 -> Cu^2+ + 4NH4^+ + 2SO4^2-', ion: 'Cu' },
    H2O: { n: '溶解熱', k: 'explode', q: 'H2SO4 + H2O -> H3O^+ + HSO4^-', m: 3 },
  },
  f2: {
    H2: { n: '爆発的な化合', k: 'explode', q: 'H2 + F2 -> 2HF', m: 2 },
    H2O: { n: '水の酸化', k: 'redox', q: '2F2 + 2H2O -> 4HF + O2↑', m: 5, p: ['o2'] },
    OH: { n: '酸化還元', k: 'redox', q: '2F2 + 2NaOH -> OF2 + 2NaF + H2O' },
    CaOH: { n: '酸化還元', k: 'redox', q: '2F2 + Ca(OH)2 -> OF2 + CaF2↓ + H2O' },
    Na: { n: '酸化還元', k: 'redox', q: '2Na + F2 -> 2NaF' },
    CH4: { n: '爆発的な置換', k: 'explode', q: 'CH4 + 4F2 -> CF4 + 4HF', m: 2 },
  },
  fes: {
    H: { n: '弱酸の遊離', k: 'gas', q: 'FeS + 2HCl -> FeCl2 + H2S↑', p: ['h2s'] },
    Ag: { n: '硫化銀の沈殿', k: 'precip', q: 'FeS + 2AgNO3 -> Ag2S↓ + Fe(NO3)2', w: 'ag2s' },
  },
  mh: {
    C2H2: { n: 'メタンの燃焼', k: 'explode', q: 'CH4 + 2O2 -> CO2 + 2H2O', m: 2.4 },
    H2: { n: 'メタンの燃焼', k: 'explode', q: 'CH4 + 2O2 -> CO2 + 2H2O', m: 1.8 },
  },
  hg: {
    Regia: { n: '水銀の溶解（王水）', k: 'complex', q: '3Hg + 2HNO3 + 6HCl -> 3HgCl2 + 2NO↑ + 4H2O', m: 2.2 },
    Au: { n: '金アマルガムの生成', k: 'complex', q: '水銀 + 金 → アマルガム（水銀の合金）', m: 2.4 },
    Na: { n: 'ナトリウムアマルガムの生成', k: 'explode', q: '水銀 + ナトリウム → アマルガム（発熱）', m: 2 },
    Br: { n: '酸化還元', k: 'redox', q: 'Hg + Br2 -> HgBr2', m: 1.6 },
    O3: { n: '水銀の酸化', k: 'redox', q: 'Hg + O3 -> HgO + O2', m: 1.6 },
  },
  diamond: {},
};
for (const t in R30) Object.assign(RX[t], R30[t]);
// 条件つき・場の反応
export const RX2 = {
  neutral: { n: '中和', k: 'neutral', q: 'H^+ + OH^- -> H2O' },
  neutralA: { n: '中和（塩の生成）', k: 'neutral', q: 'C6H5NH2 + H^+ -> C6H5NH3^+' },
  neutralN: { n: '中和', k: 'neutral', q: 'H^+ + NH3 -> NH4^+' },
  agcl: { n: '塩化銀の沈殿', k: 'precip', q: 'Ag^+ + Cl^- -> AgCl↓', w: 'agcl' },
  cuoh2: { n: '水酸化銅(II)の沈殿', k: 'precip', q: 'Cu^2+ + 2OH^- -> Cu(OH)2↓', w: 'cuoh2' },
  feoh3: { n: '水酸化鉄(III)の沈殿', k: 'precip', q: 'Fe^3+ + 3OH^- -> FeO(OH)↓ + H2O', w: 'feoh3' },
  cunh3: { n: '錯イオンの生成', k: 'complex', q: 'Cu^2+ + 4NH3 -> [Cu(NH3)4]^2+' },
  fephenol: { n: '塩化鉄(III)の呈色', k: 'complex', q: 'フェノール類 + Fe^3+ → 紫色' },
  ester: { n: 'エステル化（濃硫酸）', k: 'organic', q: 'CH3COOH + C2H5OH <=> CH3COOC2H5 + H2O' },
  poly: { n: '付加重合', k: 'organic', q: 'nCH2=CH2 -> [CH2CH2]_n' },
  hydra: { n: '水の付加（酸触媒）', k: 'organic', q: 'CH2=CH2 + H2O -> C2H5OH' },
  dehyd: { n: '分子内脱水（濃硫酸 約170℃）', k: 'organic', q: 'C2H5OH -> CH2=CH2 + H2O' },
  iodoform: { n: 'ヨードホルム反応', k: 'precip', q: 'C2H5OH + 4I2 + 6NaOH -> CHI3↓ + HCOONa + 5NaI + 5H2O', w: 'chi3' },
  nawater: { n: 'ナトリウムと水', k: 'explode', cat: 'redox', q: '2Na + 2H2O -> 2NaOH + H2↑' },
  ferment: { n: 'アルコール発酵（酵母）', k: 'gas', cat: 'organic', q: 'C6H12O6 -> 2C2H5OH + 2CO2↑' },
  carbon: { n: '濃硫酸による脱水', k: 'organic', q: 'C6H12O6 -> 6C + 6H2O' },
  resp: { n: '好気呼吸', k: 'catal', cat: 'redox', q: 'C6H12O6 + 6O2 -> 6CO2 + 6H2O' },
  trimer: { n: 'アセチレンの3分子重合（赤熱した鉄）', k: 'organic', q: '3C2H2 -> C6H6' },
  amide: { n: 'アミド化（加熱）', k: 'organic', q: 'C6H5NH2 + CH3COOH -> C6H5NHCOCH3 + H2O' },
  chlorine: { n: 'まぜるな危険 有毒な塩素が発生', k: 'gas', cat: 'redox', q: 'NaClO + 2HCl -> NaCl + H2O + Cl2↑' },
  aurum: { n: '金の溶解（王水）', k: 'complex', q: 'Au + HNO3 + 4HCl -> H[AuCl4] + NO↑ + 2H2O' },
  platin: { n: '白金の溶解（王水）', k: 'complex', q: '3Pt + 4HNO3 + 18HCl -> 3H2[PtCl6] + 4NO↑ + 8H2O' },
  melt: { n: 'DNAの変性', k: 'organic', q: '二重らせん（2本鎖） → 1本鎖 2本' },
  pcr: { n: 'DNAの複製（PCR）', k: 'organic', q: '1本鎖 2本 + ヌクレオチド → 二重らせん 2組（DNAポリメラーゼ）' },
  diazo: { n: 'ジアゾ化（5℃以下）', k: 'organic', q: 'C6H5NH2 + 2HCl + NaNO2 -> C6H5N2Cl + NaCl + 2H2O' },
  coupling: { n: 'ジアゾカップリング（氷冷）', k: 'organic', q: 'C6H5N2Cl + C6H5ONa -> C6H5N=NC6H4OH + NaCl' },
  haber: { n: 'ハーバー・ボッシュ法（高温・高圧、鉄触媒）', k: 'gas', cat: 'catal', q: 'N2 + 3H2 <=> 2NH3' },
  hydrate: { n: 'メタンハイドレートの分解', k: 'gas', q: 'CH4・5.75H2O → CH4↑ + 5.75H2O' },
  hgs: { n: '硫化水銀(II)の生成', k: 'precip', cat: 'redox', q: 'Hg + S -> HgS' },
  knall: { n: '爆鳴気', k: 'explode', q: '2H2 + O2 -> 2H2O' },
  burnO3: { n: '炭素の燃焼', k: 'thermite', q: '3C + 2O3 -> 3CO2↑' },
  burnO2: { n: '炭素の燃焼', k: 'thermite', q: 'C + O2 -> CO2↑' },
  thermite: { n: 'テルミット反応', k: 'thermite', q: 'Fe2O3 + 2Al -> 2Fe + Al2O3' },
  daniell: { n: 'ダニエル電池', k: 'redox', q: 'Zn + Cu^2+ -> Zn^2+ + Cu' },
  ...R230,
};
export const KMUL = { neutral: 1.6, redox: 1.5, gas: 2.2, dissolve: 1.6, precip: 1.5, thermite: 2.3, explode: 1.8, organic: 2.2, catal: 1, passive: 0.3, complex: 2 };
// 中和と酸化還元は、反応のダメージが3倍（銀鏡反応など、別の見た目でも酸化還元にあたるものを含む）
export const rxBoost = rx => ['neutral', 'redox'].includes(rx.cat || rx.k) ? 3 : 1, rxMul = rx => (rx.m || KMUL[rx.k] || 2) * rxBoost(rx);
export const KNAME = { neutral: '中和', redox: '酸化還元', gas: '気体発生', dissolve: '溶解', precip: '沈殿', thermite: 'テルミット', explode: '爆発', organic: '有機反応', catal: '触媒', passive: '不動態', complex: '錯イオン・呈色' };

export function allReactions() {
  const out = [];
  for (const t in RX) for (const r in RX[t]) out.push({ key: t + '+' + r, t, r, ...RX[t][r] });
  for (const k in RX2) out.push({ key: '*' + k, ...RX2[k] });
  return out;
}

export const SPECIALS = {
  thermite: { n: 'テルミット反応', s: '固体', col: '#ff7a2a', d: '溶けた鉄の波が固体SECTORを焼き払う。ダイヤモンドは白熱する。', q: 'Fe2O3 + 2Al -> 2Fe + Al2O3', open: 0 },
  knall: { n: '水素爆鳴気', s: '気体', col: '#ffd07a', d: '気体SECTORで大爆発。降った水が液体SECTORの味方を回復する。', q: '2H2 + O2 -> 2H2O', open: 0 },
  daniell: { n: 'ダニエル電池', s: '全域', col: '#7ad0ff', d: '3つのSECTORを貫く電撃。すべての敵をしびれさせる。', q: 'Zn + Cu^2+ -> Zn^2+ + Cu', open: 2 },
  ln2: { n: '液体窒素', s: '全域', col: '#cfeaff', d: '気温を−100℃まで急冷し、敵を4秒凍結。多くの気体は下へ落ちる。', q: 'N2(液) → N2(気)', open: 4 },
};

// x: 状態図の上の位置（0-100） sp: 出現表 [id, 最初の秒, 間隔, 最大数, 強さ]
const BASE = [
  { n: '炭酸の朝霧', m: 0, base: 3900, x: 12, y: 78, foe: ['co2', 'hcooh'], hint: '酸性の敵には、NaOHのOH⁻を撃つと中和爆発が起きる。', mol: 300, gem: 3,
    sp: [['co2', 4, 9, 12, 1], ['hcooh', 14, 11, 10, 1], ['co2', 45, 12, 99, 1.4], ['hcooh', 60, 14, 99, 1.4]] },
  { n: '鍾乳洞の門番', m: 2, k: 'l', base: 8400, x: 25, y: 60, foe: ['caco3', 'co2', 'hcooh'], hint: '石灰石は硬いが酸に弱い。溶かせばCO₂が味方になって昇る。', mol: 420, gem: 3,
    sp: [['caco3', 5, 13, 99, 1.6], ['co2', 9, 10, 99, 2.25], ['hcooh', 22, 12, 99, 2.4], ['caco3', 50, 22, 99, 2.55]] },
  { n: '濃硫酸の湖', m: 1, base: 4200, x: 40, y: 70, foe: ['h2so4', 'so2', 'hcooh'], boss: 'h2so4', hint: '濃硫酸に水がぶつかると溶解熱で吹き飛ぶ。10℃未満なら凍って固体SECTORへ沈む。', mol: 700, gem: 5,
    sp: [['hcooh', 4, 9, 99, 3.5], ['so2', 10, 14, 99, 2.2], ['caco3', 26, 24, 99, 3.1], ['h2so4', 52, 0, 1, 1]] },
  { n: '火山ガス地帯', m: 0, k: 'f', base: 9500, x: 55, y: 50, foe: ['h2s', 'so2', 'cl2'], hint: '還元性の気体には酸化剤。硫化水素を酸化すると硫黄が降ってくる。', mol: 800, gem: 3,
    sp: [['h2s', 5, 9, 99, 1.7], ['so2', 14, 12, 99, 2], ['hcooh', 20, 13, 99, 3], ['caco3', 32, 18, 99, 3.2], ['cl2', 40, 20, 99, 1.4], ['cl2', 1, 3, 2, 1.8, 0.5], ['h2s', 2, 1.5, 5, 2, 0.5]] },
  { n: '赤錆の採掘場', m: 2, k: 'b', base: 14500, x: 34, y: 34, foe: ['fe2o3', 'cuo', 'hno3'], hint: '酸化鉄(III)にはアルミニウム。酸化銅(II)を酸で溶かし、残ったCu²⁺にNH₃を撃とう。', mol: 1000, gem: 3,
    sp: [['cuo', 6, 19, 99, 1.45], ['hno3', 12, 15, 99, 1.8], ['fe2o3', 24, 25, 99, 1.45], ['h2s', 30, 10, 99, 2.9], ['fe2o3', 1, 5, 3, 1.9, 0.5], ['hno3', 3, 3, 3, 1.7, 0.5]] },
  { n: 'フッ素警報', m: 0, base: 15000, x: 78, y: 38, foe: ['f2', 'cl2', 'h2o2'], boss: 'f2', hint: 'フッ素は水さえ酸化する。100℃以上にすれば、水が水蒸気になって届く。', mol: 1500, gem: 6,
    sp: [['cl2', 4, 14, 99, 1.4], ['h2o2', 10, 13, 99, 1.3], ['cuo', 18, 22, 99, 1.35], ['hcooh', 24, 12, 99, 3.3], ['cl2', 30, 15, 99, 1.45], ['f2', 48, 0, 1, 1]] },
  { n: '芳香の廃工場', m: 0, k: 's', base: 24000, x: 66, y: 74, foe: ['hcho', 'phenol', 'i2', 'h2o2'], hint: 'ホルムアルデヒドは銀鏡反応で落とせる。ヨウ素は加熱すると昇華して逃げる。', mol: 1800, gem: 4,
    sp: [['hcho', 6, 11, 99, 1.45], ['h2o2', 16, 14, 99, 1.7], ['phenol', 24, 21, 99, 1.35], ['hcho', 30, 12, 99, 1.8], ['i2', 40, 18, 99, 1.7], ['hno3', 52, 18, 99, 2], ['phenol', 1, 4, 3, 1.7, 0.7], ['hcho', 2, 1.6, 6, 2, 0.7], ['cuo', 1, 5, 3, 2.2, 0.4], ['h2o2', 2, 2, 5, 2.2, 0.4]] },
  { n: '炭素の玉座', m: 1, base: 20000, x: 88, y: 16, foe: ['diamond', 'hno3', 'h2o2', 'cl2', 'i2'], boss: 'diamond', hint: 'ダイヤモンドはほとんどの攻撃を弾く。テルミットか爆鳴気で白熱させ、酸化剤で燃やせ。', mol: 3000, gem: 10,
    sp: [['hno3', 10, 15, 99, 2.3], ['i2', 16, 16, 99, 2.1], ['h2o2', 18, 15, 99, 2.7], ['cl2', 24, 14, 99, 2.7], ['fe2o3', 36, 30, 99, 1.85], ['diamond', 55, 0, 1, 1]] },
  { n: '金星の雲海', m: 0, T0: 170, base: 26000, x: 90, y: 84, foe: ['h2so4', 'so2', 'co2', 'i2'], boss: 'h2so4', hint: '水も塩化水素も気体の段へ上がる。冷やせば液体に戻せるが、気温から離れた分だけkJが減る。', mol: 2200, gem: 6,
    sp: [['co2', 4, 8, 99, 6], ['so2', 9, 11, 99, 4.8], ['cuo', 14, 20, 99, 2.7], ['i2', 18, 15, 99, 2.8], ['cl2', 26, 14, 99, 3.3], ['phenol', 32, 22, 99, 2], ['h2so4', 48, 0, 1, 3.6], ['so2', 1, 1.6, 7, 5, 0.6], ['cuo', 2, 4, 4, 3.3, 0.4]] },
  { n: '氷衛星のクレバス', m: 2, T0: -90, base: 27000, x: 32, y: 20, foe: ['mh', 'co2', 'so2', 'hcho'], boss: 'mh', hint: 'CO₂もSO₂も凍って固体の段にいる。メタンハイドレートは、温めるほど速く分解する。出てくるメタンは、アセチレンの炎や水素の爆発で燃える。', mol: 2600, gem: 7,
    sp: [['co2', 4, 8, 99, 6.6], ['hcho', 9, 11, 99, 3.5], ['so2', 15, 11, 99, 5], ['cl2', 24, 15, 99, 3.5], ['h2s', 32, 10, 99, 5.4], ['fe2o3', 42, 28, 99, 2.3], ['mh', 52, 0, 1, 1.5], ['hcho', 1, 1.4, 8, 3.8, 0.6], ['so2', 2, 2, 6, 5.4, 0.4]] },
  { n: '深海の熱水孔', m: 1, T0: 60, base: 42000, x: 88, y: 20, foe: ['h2o2', 'hcooh', 'phenol', 'h2s', 'fes'], hint: '硫化鉄(II)は塩酸に溶けて硫化水素を出す。硫化水素が味方につけば、気体の段を任せられる。', mol: 3000, gem: 5,
    sp: [['h2s', 5, 10, 99, 4.2], ['h2o2', 9, 14, 99, 2.7], ['fes', 14, 17, 99, 1.9], ['hcooh', 18, 12, 99, 6.5], ['phenol', 40, 24, 99, 1.8], ['h2o2', 1, 2.4, 5, 3, 0.6], ['h2s', 1, 1.6, 6, 5, 0.6], ['fes', 2, 4, 4, 2.4, 0.35], ['hno3', 1, 3, 4, 2.9, 0.35]] },
  { n: '水銀の宮殿', m: 1, T0: 25, base: 36000, x: 55, y: 62, foe: ['hg', 'hno3', 'h2o2', 'fes', 'cl2'], boss: 'hg', hint: '水銀は傷つくたびに小さな粒へ分かれる。−39℃未満に冷やすと固体になり、攻撃を受け流せなくなる。硫黄と出会うと硫化水銀(II)に変わる。', mol: 4000, gem: 12,
    sp: [['h2s', 5, 11, 99, 4.6], ['hno3', 10, 16, 99, 2.6], ['h2o2', 18, 15, 99, 2.9], ['fes', 22, 20, 99, 2.2], ['cl2', 30, 16, 99, 3], ['i2', 36, 19, 99, 2.5], ['hg', 58, 0, 1, 1.3], ['hno3', 1, 2.2, 6, 3.3, 0.5], ['h2s', 1, 1.5, 7, 6.2, 0.5]] },
];
export const STAGES = [...BASE, ...MORE].map((s, i) => lean(s, i, ENEMIES, phaseAt, at));

export const RATES = [['UR', 6], ['SR', 26], ['R', 68]];
export const lvMul = (lv, plus) => 1 + 0.16 * (lv - 1) + 0.06 * (plus || 0);
// mol の表記。NF.m は有効数字の桁数で、0 ならふつうの数字。設定で替える
export const NF = { m: 0 };
export function mf(n) { if (!NF.m) return n.toLocaleString('en-US'); if (!n) return '0'; let e = Math.floor(Math.log10(n) + 1e-9), a = (n / 10 ** e).toFixed(NF.m - 1); if (+a >= 10) { e++; a = (n / 10 ** e).toFixed(NF.m - 1); } return `${a}×10<sup>${e}</sup>`; }
export const lvCost = lv => Math.round(30 * Math.pow(lv, 1.42) / 5) * 5;
export const LVMAX = 40;
