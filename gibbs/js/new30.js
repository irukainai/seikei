// 追加した味方30体のデータ。data.js と attr.js が取りこむ
// bs: このステージ（0から）のボスを倒すともらえる N。ガチャには出ない　gr: 光り方の格（レア度は N でも、見た目の豪華さは SR・UR のまま）
export const P30 = {
  baso4: { mp: 9999, bp: 9999, note: '融点は約1580℃で、分解もともなう。水にも塩酸にもほとんど溶けない' }, co: { mp: -205, bp: -192 }, urea: { mp: 133, bp: 9999, note: '融けるころから分解が始まる' }, acetone: { mp: -95, bp: 56 },
  agnh3: { mp: -5, bp: 102, note: '水溶液の代表値。濃度で変わる' }, aloh4: { mp: -10, bp: 105, note: '強塩基の水溶液の代表値。濃度で変わる' }, znnh3: { mp: -5, bp: 102, note: '水溶液の代表値。濃度で変わる' }, ag2cro4: { mp: 9999, bp: 9999, note: '強熱すると分解する' }, penoac: { mp: -71, bp: 149 }, rubber: { mp: 9999, bp: 9999, note: '高分子なので、決まった融点はない。加熱すると軟らかくなる' }, vc: { mp: -154, bp: -13 },
  fecn: { mp: -5, bp: 102, note: '水溶液の代表値。濃度で変わる' }, pbi2: { mp: 402, bp: 954 }, starch: { mp: 9999, bp: 9999, note: '加熱すると融ける前に焦げる' }, nylon: { mp: 265, bp: 9999, note: '265℃は目安。さらに加熱すると分解する' }, fat: { mp: -5, bp: 9999, note: '植物油の目安。脂肪酸の種類で大きく変わる' }, aspirin: { mp: 135, bp: 9999, note: 'さらに加熱すると分解する' }, xe: { mp: -112, bp: -108 }, ga: { mp: 29.8, bp: 2400, note: '手のひらの温度で融ける' }, d2o: { mp: 3.8, bp: 101.4 },
  tnt: { mp: 80, bp: 9999, note: 'さらに加熱すると分解する' }, no2: { mp: -11, bp: 21, note: 'N₂O₄との平衡混合物の値' }, pb: { mp: 9999, bp: 9999, note: '加熱すると分解する' }, cat: { mp: 0, bp: 9999, note: '水溶液として扱う。約60℃から変性する' }, atp: { mp: 0, bp: 102, note: '水溶液として扱う' }, aramid: { mp: 9999, bp: 9999, note: '融けずに約500℃で分解する' }, chl: { mp: 150, bp: 9999, note: '目安の値。加熱すると分解する' }, cuso4: { mp: 9999, bp: 9999, note: '加熱すると水和水を順に失い、約150℃以上で白色の無水物になる' }, cnt: { mp: 9999, bp: 9999, note: '空気中では約600℃で燃える' }, ne: { mp: -249, bp: -246 },
  penoh: { mp: -78, bp: 138 }, sal: { mp: 159, bp: 9999 }, soap: { mp: 9999, bp: 9999, note: '加熱すると軟らかくなってから融ける' }, adp: { mp: 0, bp: 102, note: '水溶液として扱う' }, amp: { mp: 0, bp: 102, note: '水溶液として扱う' }, pvc: { mp: 9999, bp: 9999, note: '高分子なので、決まった融点はない。約80℃で軟らかくなる' },
};
export const U30 = {
  // ---- N ----
  baso4:   { rar: 'N', bs: 7, role: 'melee', tank: 1, cost: 45, cd: .9, hp: 380, atk: 7, int: 1.3, rng: 1.5, spd: 1.8, kb: 0, size: 1.65, tint: '#eef3ff', re: 'BaSO4', job: '壁役 量産', skill: '45kJで出せる重い固体の壁。水にも強い酸にも溶けない白色沈殿なので、酸の攻撃をほとんど受けつけない。' },
  co:      { rar: 'N', bs: 5, role: 'melee', cost: 85, cd: 3, hp: 170, atk: 50, int: 1.35, rng: 1.6, spd: 2.7, kb: 2, size: 1.3, tint: '#ffb39a', re: 'CO', job: '近距離 還元', skill: '気体の還元剤。高温で酸化鉄(III)や酸化銅(II)から酸素をうばい、金属にもどして味方にする。' },
  urea:    { rar: 'N', bs: 9, role: 'melee', cost: 110, cd: 3.5, hp: 310, atk: 52, int: 1.6, rng: 1.7, spd: 1.6, kb: 2, size: 1.75, tint: '#bfe6ff', re: 'Urea', job: '近距離 足止め', org: 1, skill: '水に溶けるときに熱をうばう。冷やされた敵は動きが遅くなる。ホルムアルデヒドに当てると尿素樹脂の壁になる。' },
  acetone: { rar: 'N', bs: 8, role: 'melee', cost: 95, cd: 3, hp: 200, atk: 53, int: 1.2, rng: 1.7, spd: 2.7, kb: 2, size: 1.8, tint: '#ffc9b0', re: 'Acetone', job: '近距離 高速', org: 1, skill: '足の速い液体。油をよく溶かし、敵の攻撃力を下げる。ヨウ素に当てると、塩基性でのヨードホルム反応が起きる。' },
  // ---- R ----
  agnh3:   { rar: 'R', role: 'shot', cost: 280, cd: 14, hp: 270, atk: 175, int: 4.35, rng: 8, spd: 1.2, kb: 2, size: 1.9, tint: '#dfe8ff', re: 'AgNH3', cross: 1, job: '中距離 銀鏡', skill: 'アルデヒドやギ酸に当てると銀鏡反応。銀の膜でおおわれた敵は、しばらく動けない。' },
  aloh4:   { rar: 'R', role: 'melee', cost: 240, cd: 12, hp: 950, atk: 95, int: 2.4, rng: 1.8, spd: 1.4, kb: 1, size: 1.8, tint: '#9fc0ff', re: 'AlOH4', job: '盾役 塩基', wallOut: 'aloh3', skill: '酸と反応して中和する盾。倒れると、水酸化アルミニウムの白いゲル状沈殿の壁に変わる。' },
  znnh3:   { rar: 'R', role: 'shot', burst: 2, cost: 260, cd: 12, hp: 320, atk: 90, int: 3.4, rng: 7.5, spd: 1.3, kb: 2, size: 1.9, tint: '#b9c8ff', re: 'ZnNH3', cross: 1, job: '2連射 塩基', skill: '無色の錯イオン。硫化水素に当てると、硫化物の沈殿ではめずらしい白色のZnSの壁になる。' },
  ag2cro4: { rar: 'R', role: 'melee', cost: 320, cd: 15, hp: 720, atk: 240, int: 3.15, rng: 1.9, spd: 1.3, kb: 2, size: 2.1, tint: '#ff5a3a', re: 'Ag2CrO4', job: '近距離 沈殿', skill: '足もとにCl⁻があると、より溶けにくいAgClの壁に変えながら爆ぜる。沈殿滴定（モール法）で使う、溶けやすさの差がモデル。' },
  penoac:  { rar: 'R', role: 'melee', cost: 210, cd: 7, hp: 340, atk: 90, int: 1.5, rng: 1.9, spd: 2.1, kb: 2, size: 2.35, tint: '#ffe36a', re: 'Ester', job: '倒れると2体に', org: 1, morph: ['acoh', 'penoh'], mk: 'hydro', skill: 'バナナの香りのエステル。倒れると加水分解し、酢酸と1-ペンタノールの2体になって戦いつづける。' },
  rubber:  { rar: 'R', role: 'melee', cost: 220, cd: 11, hp: 1100, atk: 65, int: 2.05, rng: 1.9, spd: 1.7, kb: 1, size: 2.4, tint: '#e8c07a', re: 'Rubber', job: '盾役 はね返し', org: 1, skill: '弾むように敵をはね返す。近くに硫黄S₈がいると加硫で橋かけができ、体力と攻撃力が大きく上がる。' },
  vc:      { rar: 'R', role: 'melee', cost: 150, cd: 4.5, hp: 230, atk: 75, int: 1.3, rng: 1.6, spd: 2.6, kb: 2, size: 1.7, tint: '#8dffa8', re: 'VC', job: '近距離 重合', org: 1, skill: '気体の単量体。3体集まると付加重合し、ポリ塩化ビニルになって固体の段へ落ちる。' },
  // ---- SR ----
  fecn:    { rar: 'SR', role: 'shot', cost: 430, cd: 23, hp: 440, atk: 400, int: 6.25, rng: 9.5, spd: 1.0, kb: 1, size: 2.1, tint: '#ffe27a', re: 'FeCN', cross: 1, area: 1.5, job: '長距離 沈殿', skill: 'Fe³⁺が残る場所に撃つと、濃青色の紺青が沈殿する。まわりの敵はまとめて動けなくなる。' },
  pbi2:    { rar: 'SR', role: 'shot', cost: 440, cd: 24, hp: 620, atk: 480, int: 7.2, rng: 8.5, spd: .9, kb: 1, size: 2.3, tint: '#ffd21f', re: 'PbI2', cross: 1, area: 2.6, job: '長距離 足止め', skill: '金色の結晶を雨のように降らせ、広い範囲の敵を遅くする。再結晶の実験「黄金の雨」がモデル。' },
  starch:  { rar: 'SR', role: 'melee', cost: 430, cd: 24, hp: 2300, atk: 180, int: 3, rng: 2.2, spd: 1.0, kb: 1, size: 2.9, tint: '#f3ecff', re: 'Starch', job: '盾役 倒れると2体に', org: 1, morph: ['glucose', 'glucose'], mk: 'amyl', mh: .42, skill: 'らせんの中にヨウ素を取りこんで、動きを止める。倒れると加水分解し、小さなグルコース2体になる。' },
  nylon:   { rar: 'SR', role: 'melee', cost: 410, cd: 22, hp: 1250, atk: 230, int: 2.65, rng: 3.4, spd: 1.4, kb: 2, size: 3.1, tint: '#cfe8ff', re: 'Nylon', job: '中距離 糸で止める', org: 1, area: 1.3, skill: '長い糸をのばして敵に巻きつけ、動きを止める。界面重合で糸を引き上げる実験がモデル。' },
  fat:     { rar: 'SR', role: 'melee', cost: 440, cd: 24, hp: 2500, atk: 270, int: 2.8, rng: 2.1, spd: 1.1, kb: 1, size: 2.9, tint: '#ffd98a', re: 'Fat', job: '盾役 倒れると2体に', org: 1, morph: ['glyc', 'soap'], mk: 'sapon', mh: 1, skill: '倒れるとけん化し、グリセリンとセッケンになる。セッケンは泡で敵の攻撃力を下げる。' },
  aspirin: { rar: 'SR', role: 'shot', cost: 400, cd: 22, hp: 820, atk: 390, int: 5.3, rng: 6.5, spd: 1.4, kb: 2, size: 2.4, tint: '#e9f0ff', re: 'Asp', cross: 1, org: 1, area: 1.0, morph: ['sal', 'acoh'], mk: 'aspi', job: '中距離 攻撃力ダウン', skill: '痛みをしずめるように、敵の攻撃力を下げる。倒れると加水分解し、サリチル酸と酢酸になる。' },
  xe:      { rar: 'SR', role: 'shot', cost: 430, cd: 24, hp: 800, atk: 465, int: 6.95, rng: 6.5, spd: 1.4, kb: 2, size: 1.6, tint: '#a9c4ff', re: 'Xe', cross: 1, area: 2.6, job: '閃光で止める', skill: 'キセノンランプの閃光で、まわりの敵の動きを止める。貴ガスなのにフッ素とは反応し、F₂に大ダメージ。' },
  ga:      { rar: 'N', gr: 'SR', bs: 11, role: 'melee', cost: 400, cd: 21, hp: 1900, atk: 370, int: 3.2, rng: 2.0, spd: 1.5, kb: 2, size: 2.2, tint: '#c9d8ff', re: 'Ga', dual: 1, job: '固体で盾 液体で速攻', skill: '約30℃で融ける金属。固体のときは受けるダメージが35%減り、融けると1.6倍の速さで攻める。' },
  d2o:     { rar: 'N', gr: 'SR', bs: 21, role: 'melee', cost: 400, cd: 22, hp: 2200, atk: 225, int: 2.8, rng: 1.9, spd: 1.3, kb: 1, size: 1.9, tint: '#6fd8ff', re: 'H2O', slowAura: 4.6, job: '盾役 まわりを減速', skill: '原子炉で中性子を遅くする減速材。まわりにいる敵を、ずっと遅くしつづける。' },
  // ---- UR ----
  tnt:     { rar: 'UR', role: 'bomb', cost: 680, cd: 46, hp: 1500, atk: 8100, int: 1, rng: 2.6, spd: 2.1, kb: 0, size: 2.6, tint: '#ffcf5a', re: 'TNT', cross: 1, org: 1, area: 8.5, fuse: 1.15, job: '大爆発', skill: '敵に近づくと1秒あまりで爆発し、3つの段すべてを、画面の3分の2の幅で吹き飛ばす。途中で倒されても、その場で爆発する。' },
  no2:     { rar: 'UR', role: 'shot', beam: 1, jet: 1, cost: 680, cd: 49, hp: 1800, atk: 810, int: 7.25, rng: 7, spd: 1.5, kb: 2, size: 1.9, tint: '#ff6a2a', re: 'NO2', cross: 1, job: '噴射炎 酸化', skill: 'ロケットの噴射炎で段を焼きはらい、敵を白熱させる。21℃未満に冷やすと平衡がN₂O₄側へ移って色がうすくなり、受けるダメージが30%減る。' },
  pb:      { rar: 'UR', role: 'shot', cost: 720, cd: 54, hp: 2600, atk: 1540, int: 9.65, rng: 8.5, spd: 1.0, kb: 1, size: 2.6, tint: '#2f5bff', re: 'PB', cross: 1, area: 2.8, delay: .95, job: '閉じこめて重い一撃', skill: 'まわりの敵を立体格子に閉じこめ、濃青の結晶で貫く。攻撃の間隔は長いが、一撃が大きい。' },
  cat:     { rar: 'UR', role: 'melee', cost: 720, cd: 54, hp: 3600, atk: 270, int: 1.15, rng: 2.6, spd: 1.6, kb: 2, size: 2.5, tint: '#7dffb0', re: 'Cat', area: 1.9, org: 1, enz: 1, job: '酵素 温度で変わる', skill: '37℃前後が最適温度で、攻撃力が1.5倍になる。60℃以上では変性して働けない。過酸化水素は一瞬で分解する。' },
  atp:     { rar: 'UR', role: 'melee', cost: 640, cd: 49, hp: 1500, atk: 395, int: 2.05, rng: 2.4, spd: 1.8, kb: 1, size: 2.9, tint: '#ffb23a', re: 'ATP', area: 1.4, org: 1, pay: 9, morph: ['adp'], mk: 'atp', mh: 1, job: 'kJを生む 3つの命', skill: '攻撃のたびに9kJを生む。倒れると30kJを出してADPに、さらにAMPになり、3回戦える。' },
  aramid:  { rar: 'UR', role: 'melee', cost: 760, cd: 57, hp: 7000, atk: 540, int: 4, rng: 2.6, spd: 1.0, kb: 1, size: 3.1, tint: '#ffd76a', re: 'Aramid', area: 1.6, def: .2, vest: 1, org: 1, job: '鉄壁 弾を防ぐ', skill: '防弾チョッキの繊維。受けるダメージが20%減り、飛んでくる攻撃はさらに半分になる。' },
  chl:     { rar: 'N', gr: 'UR', bs: 31, role: 'shot', beam: 1, cost: 700, cd: 51, hp: 1700, atk: 795, int: 8, rng: 13, spd: .9, kb: 1, size: 3.0, tint: '#4dff6a', re: 'Chl', cross: 1, org: 1, gain: 4.5, job: '貫通ビーム kJを生む', skill: '光を集め、葉の色の光線で段を貫く。戦場にいる間、毎秒4.5kJを生む。二酸化炭素に当てると光合成が起き、酸素が生まれる。' },
  cuso4:   { rar: 'N', gr: 'UR', bs: 41, role: 'shot', cost: 690, cd: 51, hp: 2600, atk: 920, int: 7.25, rng: 7.5, spd: 1.0, kb: 1, size: 2.6, tint: '#2f9bff', re: 'CuSO4', cross: 1, area: 2.4, leave: 'Cu', job: '青い結晶の刃', skill: '青い結晶の刃で切りさき、Cu²⁺を残す。150℃以上では水和水を失って白くなり、水をうばって攻撃力が1.5倍になる。' },
  cnt:     { rar: 'N', gr: 'UR', bs: 51, role: 'melee', cost: 800, cd: 57, hp: 4600, atk: 1055, int: 4, rng: 4.8, spd: 1.5, kb: 2, size: 3.3, tint: '#8fa6ff', re: 'C', pierce: 1, job: '長い槍 貫通', skill: '鋼鉄よりずっと強い、炭素の筒の槍。前にいる敵をまとめて突き通す。熱い炭素は酸化物から酸素をうばう。' },
  ne:      { rar: 'N', gr: 'UR', bs: 61, role: 'shot', beam: 1, cost: 740, cd: 54, hp: 1900, atk: 835, int: 7.5, rng: 15, spd: 1.4, kb: 2, size: 1.8, tint: '#ff5a2a', re: 'Ne', cross: 1, job: '貫通レーザー', skill: '赤いレーザーが、いちばん遠くまで段を貫く。味方のヘリウムがそばにいると、He-Neレーザーになって威力が1.6倍。' },
};
// 反応で生まれる姿。図鑑にはのるが、編成はできない
export const F30 = {
  pvc:   { rar: '合体', role: 'melee', cost: 0, cd: 0, hp: 3200, atk: 305, int: 2.65, rng: 3.2, spd: .9, kb: 1, size: 3.5, tint: '#a8ffc0', re: 'PVC', area: 2.0, org: 1, job: '合体 範囲', skill: '塩化ビニル3体の付加重合。燃えにくく、薬品にも強い。' },
  penoh: { rar: '変化', role: 'melee', cost: 0, cd: 0, hp: 260, atk: 75, int: 1.65, rng: 1.8, spd: 2.0, kb: 2, size: 2.0, tint: '#ffd0a0', re: 'PeOH', org: 1, job: '変化', skill: '酢酸ペンチルの加水分解でできるアルコール。' },
  sal:   { rar: '変化', role: 'melee', cost: 0, cd: 0, hp: 700, atk: 180, int: 1.95, rng: 1.9, spd: 1.6, kb: 2, size: 2.1, tint: '#d9b0ff', re: 'Sal', org: 1, job: '変化', skill: 'アセチルサリチル酸の加水分解でできる酸。' },
  soap:  { rar: '変化', role: 'melee', cost: 0, cd: 0, hp: 1000, atk: 120, int: 1.5, rng: 2.0, spd: 1.6, kb: 2, size: 2.5, tint: '#d8f0ff', re: 'Soap', org: 1, area: 1.4, job: '変化', skill: '油脂のけん化でできる。泡で敵の攻撃力を下げる。' },
  adp:   { rar: '変化', role: 'melee', cost: 0, cd: 0, hp: 1250, atk: 265, int: 1.8, rng: 2.3, spd: 1.8, kb: 1, size: 2.6, tint: '#ffc46a', re: 'ATP', area: 1.3, org: 1, pay: 5, morph: ['amp'], mk: 'adp', mh: 1, job: '変化', skill: 'ATPからリン酸が1つ外れた姿。倒れるとAMPになる。' },
  amp:   { rar: '変化', role: 'melee', cost: 0, cd: 0, hp: 1000, atk: 195, int: 1.8, rng: 2.1, spd: 1.8, kb: 1, size: 2.3, tint: '#ffd89a', re: 'AMP', org: 1, job: '変化', skill: 'リン酸が1つだけ残った姿。' },
};
export const W30 = {
  aloh3: { name: '水酸化アルミニウム', f: 'Al(OH)3', col: '#eef2fa', size: 2.0, hp: 1000 }, zns: { name: '硫化亜鉛', f: 'ZnS', col: '#f4f6ff', size: 1.9, hp: 1000 }, pbs: { name: '硫化鉛(II)', f: 'PbS', col: '#24222c', size: 1.9, hp: 1100 },
  cu2o: { name: '酸化銅(I)', f: 'Cu2O', col: '#d8401c', size: 1.9, hp: 1100 }, pruss: { name: '紺青', f: 'KFe[Fe(CN)6]', col: '#1a3cff', size: 2.0, hp: 1400 }, ures: { name: '尿素樹脂', f: '尿素樹脂', col: '#f2ecd8', size: 2.1, hp: 1200 },
};
// 相手ごとの反応。data.js の RX に足す
export const R30 = {
  co2: { AlOH4: { n: '水酸化アルミニウムの沈殿', k: 'precip', q: '[Al(OH)4]^- + CO2 -> Al(OH)3↓ + HCO3^-', w: 'aloh3' }, Chl: { n: '光合成（光エネルギー）', k: 'organic', cat: 'redox', q: '6CO2 + 6H2O -> C6H12O6 + 6O2', p: ['o2'], m: 2.6 } },
  hcooh: {
    AgNH3: { n: '銀鏡反応（塩基性・温める）', cat: 'redox', k: 'precip', q: 'HCOO^- + 2[Ag(NH3)2]^+ + 3OH^- -> CO3^2- + 2Ag↓ + 4NH3 + 2H2O', p: ['ag'], m: 2.4 },
    AlOH4: { n: '水酸化アルミニウムの沈殿', k: 'neutral', q: '[Al(OH)4]^- + HCOOH -> Al(OH)3↓ + HCOO^- + H2O', w: 'aloh3' },
    ZnNH3: { n: '錯イオンの分解', k: 'neutral', q: '[Zn(NH3)4]^2+ + 4HCOOH -> Zn^2+ + 4NH4^+ + 4HCOO^-' },
  },
  caco3: { Asp: { n: '弱酸の遊離', k: 'gas', q: 'CaCO3 + 2C6H4(OCOCH3)COOH -> [C6H4(OCOCH3)COO]2Ca + H2O + CO2↑', p: ['co2'] } },
  so2: { NO2: { n: '酸化還元', k: 'redox', q: 'SO2 + NO2 -> SO3 + NO' } },
  h2s: {
    AgNH3: { n: '硫化物の沈殿', k: 'precip', q: '2[Ag(NH3)2]^+ + H2S -> Ag2S↓ + 2NH4^+ + 2NH3', w: 'ag2s' },
    ZnNH3: { n: '硫化物の沈殿（白色）', k: 'precip', q: '[Zn(NH3)4]^2+ + H2S -> ZnS↓ + 2NH4^+ + 2NH3', w: 'zns', m: 2.2 },
    PbI2: { n: '硫化物の沈殿（黒色）', k: 'precip', q: 'PbI2 + H2S -> PbS↓ + 2HI', w: 'pbs' },
    CuSO4: { n: '硫化物の沈殿（黒色）', k: 'precip', q: 'CuSO4 + H2S -> CuS↓ + H2SO4', w: 'cus', m: 2 },
    NO2: { n: '酸化還元', k: 'redox', q: 'H2S + NO2 -> S↓ + NO + H2O', p: ['s8'] },
  },
  cl2: {
    CO: { n: '付加反応（光・活性炭）', k: 'organic', q: 'CO + Cl2 -> COCl2' }, VC: { n: '付加反応', k: 'organic', q: 'CH2=CHCl + Cl2 -> CH2ClCHCl2' }, Ga: { n: '酸化還元', k: 'redox', q: '2Ga + 3Cl2 -> 2GaCl3' },
    FeCN: { n: '酸化還元', k: 'redox', q: '2[Fe(CN)6]^4- + Cl2 -> 2[Fe(CN)6]^3- + 2Cl^-' }, PbI2: { n: 'ハロゲンの酸化力', k: 'redox', q: 'PbI2 + Cl2 -> PbCl2 + I2' },
  },
  hno3: {
    AlOH4: { n: '水酸化アルミニウムの沈殿', k: 'neutral', q: '[Al(OH)4]^- + HNO3 -> Al(OH)3↓ + NO3^- + H2O', w: 'aloh3' },
    ZnNH3: { n: '錯イオンの分解', k: 'neutral', q: '[Zn(NH3)4]^2+ + 4HNO3 -> Zn^2+ + 4NH4^+ + 4NO3^-' },
  },
  h2o2: { Cat: { n: 'カタラーゼによる分解', k: 'catal', q: '2H2O2 -> 2H2O + O2↑', p: ['o2'], m: 5 } },
  hcho: {
    AgNH3: { n: '銀鏡反応（塩基性・温める）', cat: 'redox', k: 'precip', q: 'HCHO + 2[Ag(NH3)2]^+ + 3OH^- -> HCOO^- + 4NH3 + 2Ag↓ + 2H2O', p: ['ag'], m: 2.8 },
    CuSO4: { n: 'フェーリング液の還元（塩基性・加熱）', cat: 'redox', k: 'precip', q: 'HCHO + 2Cu^2+ + 5OH^- -> HCOO^- + Cu2O↓ + 3H2O', w: 'cu2o', m: 2.2 },
    Urea: { n: '尿素樹脂の生成（付加縮合）', k: 'organic', q: '尿素 + ホルムアルデヒド → 尿素樹脂 + 水', w: 'ures', m: 2.4 },
  },
  fe2o3: { CO: { n: '鉄の製錬（溶鉱炉）', k: 'redox', q: 'Fe2O3 + 3CO -> 2Fe + 3CO2', p: ['fe', 'co2'], m: 2 } },
  cuo: { CO: { n: '一酸化炭素による還元（加熱）', k: 'redox', q: 'CuO + CO -> Cu + CO2', p: ['cu'], m: 1.8 } },
  i2: {
    Starch: { n: 'ヨウ素デンプン反応', k: 'complex', q: 'デンプン + I2 → 青紫色', m: 2.6, hold: 2.4 }, Acetone: { n: 'ヨードホルム反応（塩基性・加熱）', k: 'precip', q: 'CH3COCH3 + 3I2 + 4NaOH -> CHI3↓ + CH3COONa + 3NaI + 3H2O', w: 'chi3', m: 2.2 },
    Fat: { n: 'ヨウ素の付加（ヨウ素価）', k: 'organic', q: '−CH=CH− + I2 -> −CHI−CHI−' }, Ga: { n: '酸化還元（加熱）', k: 'redox', q: '2Ga + 3I2 -> 2GaI3' },
  },
  h2so4: {
    AlOH4: { n: '水酸化アルミニウムの沈殿', k: 'neutral', q: '2[Al(OH)4]^- + H2SO4 -> 2Al(OH)3↓ + SO4^2- + 2H2O', w: 'aloh3' },
    ZnNH3: { n: '錯イオンの分解', k: 'neutral', q: '[Zn(NH3)4]^2+ + 2H2SO4 -> Zn^2+ + 4NH4^+ + 2SO4^2-' },
  },
  f2: { Xe: { n: '貴ガスの化合物（光・加熱）', k: 'redox', q: 'Xe + F2 -> XeF2', m: 3.2 }, Ga: { n: '酸化還元', k: 'redox', q: '2Ga + 3F2 -> 2GaF3' } },
  fes: { CuSO4: { n: '硫化銅(II)の沈殿', k: 'precip', q: 'FeS + CuSO4 -> CuS↓ + FeSO4', w: 'cus' } },
  mh: { NO2: { n: 'メタンの燃焼', k: 'explode', q: 'CH4 + 4NO2 -> CO2 + 4NO + 2H2O', m: 2.2 } },
};
export const R230 = {
  hydro: { n: 'エステルの加水分解（酸触媒・加熱）', k: 'organic', q: 'CH3COOC5H11 + H2O <=> CH3COOH + C5H11OH' },
  amyl: { n: 'デンプンの加水分解（酸・酵素）', k: 'organic', q: '(C6H10O5)_n + nH2O -> nC6H12O6' },
  sapon: { n: 'けん化', k: 'organic', q: 'C3H5(OCOR)3 + 3NaOH -> C3H5(OH)3 + 3RCOONa' },
  aspi: { n: 'アセチルサリチル酸の加水分解（酸触媒）', k: 'organic', q: 'C6H4(OCOCH3)COOH + H2O -> C6H4(OH)COOH + CH3COOH' },
  atp: { n: 'ATPの加水分解', k: 'organic', q: 'ATP + H2O → ADP + リン酸（約30 kJ/mol 放出）' },
  adp: { n: 'ADPの加水分解', k: 'organic', q: 'ADP + H2O → AMP + リン酸' },
  aloh3: { n: '水酸化アルミニウムの沈殿', k: 'precip', q: '[Al(OH)4]^- + H^+ -> Al(OH)3↓ + H2O', w: 'aloh3' },
  pruss: { n: '紺青の沈殿（Fe³⁺の検出）', k: 'precip', q: 'K^+ + Fe^3+ + [Fe(CN)6]^4- -> KFe[Fe(CN)6]↓', w: 'pruss' },
  mohr: { n: 'クロム酸銀から塩化銀へ', k: 'precip', q: 'Ag2CrO4 + 2Cl^- -> 2AgCl↓ + CrO4^2-', w: 'agcl' },
  vulc: { n: '加硫', k: 'organic', q: '生ゴム + 硫黄 → 弾性ゴム（橋かけ構造）' },
  pvc: { n: '付加重合', k: 'organic', q: 'nCH2=CHCl -> [CH2CHCl]_n' },
  tnt: { n: 'TNTの分解', k: 'explode', q: '2C7H5N3O6 -> 3N2 + 5H2O + 7CO + 7C' },
  n2o4: { n: '二酸化窒素の平衡', k: 'catal', cat: 'gas', q: '2NO2 <=> N2O4' },
  dehydr: { n: '水和水を失う（加熱）', k: 'catal', cat: 'dissolve', q: 'CuSO4·5H2O -> CuSO4 + 5H2O' },
  denat: { n: 'タンパク質の変性', k: 'passive', cat: 'organic', q: '加熱 → 立体構造がこわれて失活' },
  hene: { n: 'He-Neレーザー', k: 'catal', cat: 'catal', q: '放電で励起したHeがNeへエネルギーをわたす → 赤い光（632.8 nm）' },
};
export const A30 = {
  baso4: ['neu'], co: ['red'], urea: ['org'], acetone: ['org'], agnh3: ['base', 'ox'], aloh4: ['base'], znnh3: ['base'], ag2cro4: ['ox'], penoac: ['org'], rubber: ['org'], vc: ['org'],
  fecn: ['red'], pbi2: ['red'], starch: ['org'], nylon: ['org'], fat: ['org'], aspirin: ['org', 'acid'], xe: ['neu'], ga: ['red'], d2o: ['neu'],
  tnt: ['org', 'ox'], no2: ['ox', 'acid'], pb: ['neu'], cat: ['org'], atp: ['org', 'acid'], aramid: ['org'], chl: ['org', 'red'], cuso4: ['ox', 'acid'], cnt: ['red'], ne: ['neu'],
  pvc: ['org'], penoh: ['org'], sal: ['org', 'acid'], soap: ['org', 'base'], adp: ['org', 'acid'], amp: ['org', 'acid'],
};
const ALL = ['acid', 'base', 'ox', 'red', 'org', 'neu'];
export const E30 = {
  baso4: { k: 'tough', vs: ['acid'], m: .4, w: '酸に溶けない' }, co: { k: 'super', vs: ['ox'], m: 1.3, w: '酸素をうばう' }, urea: { k: 'slow', vs: ['acid', 'red', 'org'], p: 0.5, t: 3, w: '吸熱' }, acetone: { k: 'weak', vs: ['org', 'neu'], p: 0.45, t: 3, w: '油を溶かす' },
  agnh3: { k: 'stop', vs: ['red', 'org'], p: 0.5, t: 1.7, w: '銀でおおう' }, aloh4: { k: 'tough', vs: ['acid'], m: .6, w: '両性' }, znnh3: { k: 'slow', vs: ['acid', 'red'], p: 0.45, t: 3, w: '配位結合' }, ag2cro4: { k: 'stop', vs: ['red', 'neu'], p: 0.45, t: 1.5, w: '沈殿' }, penoac: { k: 'slow', vs: ['org', 'ox'], p: 0.4, t: 2.5, w: '果実の香り' }, rubber: { k: 'kb', vs: ALL, p: 0.45, w: '弾性' }, vc: { k: 'slow', vs: ['ox'], p: 0.3, t: 2.5, w: '付加' },
  fecn: { k: 'stop', vs: ['ox', 'base'], p: 0.65, t: 1.8, w: '錯形成' }, pbi2: { k: 'slow', vs: ['acid', 'ox', 'red', 'org'], p: 0.9, t: 3.5, w: '黄金の雨' }, starch: { k: 'stop', vs: ['ox'], p: 0.5, t: 1.8, w: '包接' }, nylon: { k: 'stop', vs: ['acid', 'red', 'org', 'neu'], p: 0.5, t: 2, w: '巻きつく糸' }, fat: { k: 'slow', vs: ['acid', 'base', 'red'], p: 0.65, t: 3, w: '油膜' }, aspirin: { k: 'weak', vs: ['acid', 'ox', 'org', 'base'], p: 0.85, t: 4, w: '鎮痛' }, xe: { k: 'stop', vs: ALL, p: 0.75, t: 1.7, w: '閃光' }, ga: { k: 'slow', vs: ['neu', 'base'], p: 0.6, t: 3, w: 'しみこむ金属' }, d2o: { k: 'slow', vs: ['acid', 'base', 'ox', 'red'], p: 0.75, t: 2.5, w: '減速材' },
  no2: { k: 'heat', vs: ALL, p: 0.9, t: 3, w: '噴射炎' }, pb: { k: 'stop', vs: ALL, p: 0.65, t: 2, w: '立体格子' }, cat: { k: 'slow', vs: ['ox', 'acid'], p: .4, t: 3, w: '基質をとらえる' }, atp: { k: 'kb', vs: ['org', 'neu', 'acid'], p: 0.35, w: 'エネルギー放出' }, aramid: { k: 'tough', vs: ['acid', 'ox', 'neu'], m: .7, w: '切れない繊維' }, chl: { k: 'super', vs: ['acid'], m: 1.35, w: '光合成' }, cuso4: { k: 'slow', vs: ['red', 'org', 'base'], p: 0.8, t: 3, w: '結晶' }, cnt: { k: 'super', vs: ['ox', 'neu'], m: 1.3, w: '炭素の槍' }, ne: { k: 'weak', vs: ALL, p: 0.8, t: 3, w: '目がくらむ光' },
  soap: { k: 'weak', vs: ['acid', 'org', 'neu'], p: 0.65, t: 3, w: '泡' }, sal: { k: 'weak', vs: ['org', 'acid'], p: 0.4, t: 3, w: '防腐' }, adp: { k: 'kb', vs: ['org', 'neu', 'acid'], p: 0.3, w: 'エネルギー放出' }, pvc: { k: 'tough', vs: ['acid', 'base'], m: .5, w: '薬品に強い' },
};
