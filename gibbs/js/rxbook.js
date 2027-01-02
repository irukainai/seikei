// 図鑑の「反応」：ある分子が関わる反応を、相手・起こし方・効果つきで、もれなく並べる
// 起こし方は battle.js の条件と同じにする（条件を変えたら、ここも直す）
import { UNITS, FUSED, ENEMIES, RX, RX2, WALLS, rxMul } from './data.js';
import { power } from './attr.js';

const RE = {}; for (const L of [UNITS, FUSED]) for (const i in L) if (L[i].re) (RE[L[i].re] = RE[L[i].re] || []).push(i);
const ACID = ['H', 'HF', 'H3PO4', 'OXA', 'AcOH', 'Regia'], OHS = ['OH', 'CaOH', 'CuNH3', 'AlOH4', 'ZnNH3', 'AgNH3'];
const ion = k => { const o = []; for (const t in RX) for (const r in RX[t]) if (RX[t][r].ion === k && RE[r]) o.push(t); return [...new Set(o)]; }, FE = ion('Fe'), CU = ion('Cu'), CL = ion('Cl');
// 反応の鍵 → a: 関わる味方　e: 関わる敵　to: できるもの　how: 起こし方　pow: 威力（撃った攻撃の何倍か）
const B2 = {
  agcl: { a: ['agno3', 'hcl', 'nacl', 'regia'], e: CL, how: 'Cl⁻が残った場所に、硝酸銀のAg⁺を撃つ。Cl⁻は、塩酸や王水の着弾点、砕けた食塩、炭酸カルシウムと塩素の反応のあとに残る' },
  cuoh2: { a: ['naoh', 'caoh2', 'cuso4'], e: CU, how: 'Cu²⁺が残った場所に、OH⁻を撃つ。Cu²⁺は、硫酸銅(II)の着弾点、酸化銅(II)を酸で溶かしたあと、酸の敵にテトラアンミン銅(II)イオンを撃ったあとに残る' },
  feoh3: { a: ['naoh', 'nh3', 'caoh2'], e: FE, how: '酸化鉄(III)を酸で溶かし、残ったFe³⁺に塩基を撃つ' },
  cunh3: { a: ['nh3', 'cuso4'], e: CU, pow: 3, how: 'Cu²⁺が残った場所に、アンモニアを撃つ。まわりの敵が4秒遅くなる' },
  pruss: { a: ['fecn'], e: FE, pow: 2, how: '残ったFe³⁺に、ヘキサシアニド鉄(II)酸カリウムを撃つ。まわりの敵が2.4秒止まる' },
  fephenol: { a: [], e: ['phenol', 'fe2o3'], both: 1, how: '酸化鉄(III)を酸で溶かして残ったFe³⁺に、フェノールが触れる。フェノールは体力の30%を失い、3秒止まる' },
  iodoform: { a: ['etoh', 'naoh'], e: ['i2'], pow: 1, how: 'エタノールが近くにいるとき、ヨウ素にNaOHを撃つ' },
  nawater: { a: ['na', 'h2o'], e: [], pow: 1.8, how: '98℃以上で融けたナトリウムが、液体の段に移って水に触れる' },
  ferment: { a: ['glucose'], to: ['etoh', 'etoh', 'co2'], e: [], how: 'グルコースが倒れると、エタノール2体と二酸化炭素に変わる' },
  carbon: { a: ['glucose'], e: ['h2so4'], how: 'グルコースが、濃硫酸の攻撃で倒れると炭になる（エタノールは生まれない）' },
  dehyd: { a: ['etoh'], to: ['c2h4'], e: ['h2so4'], how: 'エタノールが、濃硫酸の攻撃で倒れるとエチレンに変わる' },
  resp: { a: ['glucose'], w: ['o2'], e: [], how: '近くの酸素を使って、kJを160つくり、体力を30%回復する' },
  ester: { a: ['etoh', 'acoh'], to: ['etoac', 'h2o'], e: [], how: 'エタノールと酢酸が、同じ段で近づく' },
  amide: { a: ['aniline', 'acoh'], to: ['acetanilide'], e: [], how: 'アニリンと酢酸が、同じ段で近づく' },
  poly: { a: ['c2h4'], to: ['pe'], e: [], how: 'エチレンが3体、同じ段で近づく' },
  pvc: { a: ['vc'], to: ['pvc'], e: [], how: '塩化ビニルが3体、同じ段で近づく' },
  trimer: { a: ['c2h2'], to: ['benzene'], e: [], how: 'アセチレンが3体、同じ段で近づく' },
  hydra: { a: ['c2h4', 'h2o'], to: ['etoh'], e: [], how: '100℃以上で水蒸気になった水に、エチレンが近づく' },
  haber: { a: ['n2', 'h2'], to: ['nh3', 'nh3'], e: [], how: '150℃以上で、窒素と水素が近づく' },
  chlorine: { a: ['naclo', 'hcl'], e: [], how: '次亜塩素酸ナトリウムと塩酸が近づくと起きる事故。まわりの敵も味方も傷つく。現実では絶対に混ぜない' },
  aurum: { a: ['regia', 'au'], e: [], pow: 1.1, how: '王水が金に近づく。金は傷つくが、まわりの敵に大きなダメージ' },
  platin: { a: ['regia', 'pt'], e: [], pow: 1.1, how: '王水が白金に近づく。白金は傷つくが、まわりの敵に大きなダメージ' },
  melt: { a: ['dna'], e: [], how: '92℃以上に温めると、2本にほどける' },
  pcr: { a: ['dna'], to: ['dna', 'dna'], e: [], how: 'ほどけたあと65℃以下に冷ますと、2体に増える' },
  diazo: { a: ['aniline', 'hcl'], e: ['phenol'], to: ['azo'], how: '7℃以下で、アニリンと塩酸がそろっているときにフェノールを倒す' },
  coupling: { a: ['aniline', 'hcl'], e: ['phenol'], to: ['azo'], how: 'ジアゾ化に続けて起き、アゾ染料が仲間になる' },
  hydrate: { a: [], e: ['mh'], how: '−80℃より温かいと、自分で分解して体力が減りつづける。温めるほど速い' },
  hgs: { a: [], w: ['s8'], e: ['hg'], how: '水銀の近くに硫黄があると、くっついて体力が減る。硫黄は、硫化水素を酸化して倒すと生まれる' },
  knall: { a: ['h2'], w: ['o2'], e: [], pow: 2.6, how: '近くに酸素があるとき、水素が爆発する。必殺技「水素爆鳴気」でも起きる' },
  burnO3: { a: ['o3'], e: ['diamond'], how: 'テルミットや爆鳴気で白熱したダイヤモンドに、オゾンを撃つ' },
  burnO2: { a: [], w: ['o2'], e: ['diamond'], how: '白熱したダイヤモンドの近くに、酸素がある' },
  thermite: { a: [], e: [], sp: 'thermite', how: '必殺技「テルミット反応」' },
  daniell: { a: [], e: [], sp: 'daniell', how: '必殺技「ダニエル電池」' },
  hydro: { a: ['penoac'], to: ['acoh', 'penoh'], e: [], how: '酢酸ペンチルが倒れると、2つに分かれて戦いつづける' },
  amyl: { a: ['starch'], to: ['glucose', 'glucose'], e: [], how: 'デンプンが倒れると、グルコースに変わる' },
  sapon: { a: ['fat'], to: ['glyc', 'soap'], e: [], how: '油脂が倒れると、グリセリンとセッケンに変わる' },
  aspi: { a: ['aspirin'], to: ['sal', 'acoh'], e: [], how: 'アセチルサリチル酸が倒れると、サリチル酸と酢酸に変わる' },
  atp: { a: ['atp'], to: ['adp'], e: [], how: 'ATPが倒れると、kJを30出してADPになる' },
  adp: { a: ['adp'], to: ['amp'], e: [], how: 'ADPが倒れると、kJを30出してAMPになる' },
  aloh3: { a: ['aloh4'], e: [], how: 'テトラヒドロキシドアルミン酸イオンが倒れると、沈殿の壁が残る' },
  mohr: { a: ['ag2cro4', 'hcl', 'nacl'], e: [], pow: 2, how: 'クロム酸銀の足もとにCl⁻があると、塩化銀の壁ができる' },
  vulc: { a: ['rubber'], w: ['s8'], e: [], how: '生ゴムの近くに硫黄があると、攻撃力が2.6倍、体力が1.9倍になる' },
  tnt: { a: ['tnt'], to: ['n2', 'h2o'], e: [], how: 'TNTが敵に近づくか、倒されると爆発する（倒されたときは威力6割）' },
  n2o4: { a: ['no2'], e: [], how: '21℃より冷やすと、四酸化二窒素になる' },
  dehydr: { a: ['cuso4'], e: [], how: '150℃以上に温めると、白い無水物になる' },
  denat: { a: ['cat'], e: [], how: '60℃以上でカタラーゼが失活する。50℃より冷やすと戻る' },
  hene: { a: ['ne', 'he'], e: [], how: 'ヘリウムが近くにいるとき、ネオンの光が強くなる' },
};
const ION = { Cu: 'Cu²⁺', Fe: 'Fe³⁺', Cl: 'Cl⁻' };
const KFX = { neutral: 'まわりの敵にも爆発が広がる', redox: '電子が近くの敵4体に連鎖する', explode: 'まわりの敵も爆発に巻きこむ', thermite: 'まわりの敵を白熱させる', gas: 'まわりの敵にも気体のダメージ', passive: '表面が守られて、ほとんど効かない' };
// 起きたあとの効果を文にする
function after(rx, nm) {
  const o = []; if (KFX[rx.k]) o.push(KFX[rx.k]); if (rx.hold) o.push(`${rx.hold}秒止める`); if (rx.w) o.push(`${WALLS[rx.w].name}の壁ができる`); if (rx.ion) o.push(`${ION[rx.ion] || rx.ion}が残る`); if (rx.p) o.push(`とどめを刺すと${[...new Set(rx.p)].map(nm).join('と')}が味方になる`); return o.join('。');
}
// id の分子が関わる反応。who: 関わる分子　to: できる分子　g: 0 当てると起きる / 1 組み合わせ・条件 / 2 id が生まれる
export function bookOf(id, side, nm) {
  const out = [], add = o => out.push(o);
  if (side === 'e') {
    for (const r in RX[id] || {}) { const rx = RX[id][r], L = RE[r]; if (!L) continue; add({ key: id + '+' + r, rx, who: L, mul: Math.max(...L.map(a => rxMul(rx) * (rx.k === 'passive' ? 1 : Math.max(1, power(a, id))))), fx: after(rx, nm) }); }
    out.sort((a, b) => b.mul - a.mul);
    for (const k in B2) { const b = B2[k]; if (b.e.includes(id)) add({ key: '*' + k, rx: RX2[k], g: 1, who: [...b.a, ...(b.w || []), ...(b.both ? b.e.filter(x => x !== id) : [])], to: b.to, how: b.how, mul: k === 'iodoform' || k === 'burnO3' ? rxMul(RX2[k]) : b.pow }); }
    // 酸と塩基を続けて当てる中和は、じかに反応しない酸と塩基の組で起きる
    const no = L => L.filter(r => !(RX[id] || {})[r] && RE[r]).flatMap(r => RE[r].filter(i => UNITS[i])), A = no(ACID); if (A.length) for (const [k, L] of [['neutral', OHS], ['neutralN', ['NH3']], ['neutralA', ['PhNH2']]]) { const Q = no(L); if (Q.length) add({ key: '*' + k, rx: RX2[k], g: 1, who: [A[0], ...Q.slice(0, 5)], mul: 6, how: '酸を当てた敵に、5秒以内に塩基を当てる（順番は逆でもよい）' }); }
  } else {
    const re = (UNITS[id] || FUSED[id] || {}).re, L = [];
    if (re) for (const t in RX) { const rx = RX[t][re]; if (rx) L.push({ key: t + '+' + re, rx, who: [t], foe: 1, mul: rxMul(rx) * (rx.k === 'passive' ? 1 : Math.max(1, power(id, t))), fx: after(rx, nm) }); } L.sort((a, b) => b.mul - a.mul).forEach(add);
    for (const k in B2) { const b = B2[k]; const made = !b.a.includes(id) && !(b.w || []).includes(id) && (b.to || []).includes(id); if (made || b.a.includes(id) || (b.w || []).includes(id)) add({ key: '*' + k, rx: RX2[k], g: made ? 2 : 1, who: [...new Set([...b.a, ...(b.w || [])])].filter(x => x !== id).concat(b.e), to: b.to, how: b.how, mul: k === 'iodoform' || k === 'burnO3' ? rxMul(RX2[k]) : b.pow }); }
    const ac = ACID.includes(re); if (UNITS[id] && (ac || OHS.includes(re) || re === 'NH3' || re === 'PhNH2')) for (const [k, L2] of ac ? [['neutral', ['naoh', 'caoh2']], ['neutralN', ['nh3']], ['neutralA', ['aniline']]] : [[re === 'NH3' ? 'neutralN' : re === 'PhNH2' ? 'neutralA' : 'neutral', ['hcl', 'acoh']]]) add({ key: '*' + k, rx: RX2[k], g: 1, who: L2, mul: 6, how: 'どの敵にも使える。酸と塩基を5秒以内に続けて当てる（じかに反応しない敵のとき）' });
  }
  // この分子が生まれる反応（とどめを刺したときの生成物と、沈殿の壁）
  const wall = Object.keys(WALLS).filter(w => WALLS[w].mol === id); for (const t in RX) for (const r in RX[t]) { const rx = RX[t][r]; if (RE[r] && ((rx.p || []).includes(id) || wall.includes(rx.w))) add({ key: t + '+' + r, rx, g: 2, who: [t, ...RE[r]], fx: wall.includes(rx.w) ? '沈殿の壁になる' : 'とどめを刺すと生まれ、15秒のあいだ味方になる' }); }
  if (wall.length) for (const k in RX2) if (wall.includes(RX2[k].w) && !out.some(o => o.key === '*' + k)) add({ key: '*' + k, rx: RX2[k], g: 2, who: B2[k] ? [...B2[k].a, ...B2[k].e] : [], how: B2[k] && B2[k].how });
  return out.sort((a, b) => (a.g || 0) - (b.g || 0));
}
export const howOf = k => B2[k] && B2[k].how;
export const B2KEYS = Object.keys(B2);
// 反応1つに関わる分子
export const membersOf = x => x.key[0] === '*' ? (b => b ? [...new Set([...b.a, ...(b.w || []), ...b.e])] : [])(B2[x.key.slice(1)]) : [x.t, ...(RE[x.r] || [])];
