// Combat numbers of game E. Carried over one by one from the v0.3 build; do not rebalance here
// without updating README.md, because the home page and the class material quote these rules.
export const GATE_X = 100, END_X = 204, ICE_SEG = 4;

const base = {
  ecoli: { name: '大腸桿菌', hp: 55, speed: 2.3, dmg: 6, range: 1.15, cd: 1, radius: 0.55, height: 1, weak: { fire: 1.5 }, tip: '<b>大腸桿菌</b>：常被當作糞便污染的指標菌，多數無害，但部分菌株（例如 O157:H7）會致病。充分加熱可以殺滅，所以火系攻擊對它特別有效。' },
  salmonella: { name: '沙門氏菌', hp: 75, speed: 1.7, dmg: 10, range: 1.2, cd: 2.2, radius: 0.5, height: 1, weak: { fire: 1.5 }, tip: '<b>沙門氏菌</b>：常和生蛋、禽肉有關，是常見的食物中毒病原菌。它會跳過來撲人，加熱煮熟能殺滅它。' },
  mold: { name: '黴菌孢子', hp: 48, speed: 1.6, dmg: 8, range: 6, cd: 2.6, radius: 0.6, height: 1.2, flying: true, weak: { thunder: 1.3 }, tip: '<b>黴菌孢子</b>：會在空中飄、從遠處噴孢子。加熱能殺死黴菌，但已經產生的黴菌毒素（例如黃麴毒素）很耐熱，發霉的食物要整個丟掉。' },
  fat: { name: '脂肪球團', hp: 85, speed: 1.5, dmg: 8, range: 1.2, cd: 1.3, radius: 0.7, height: 1.2, weak: { thunder: 1.2 }, tip: '<b>脂肪球團</b>：冰淇淋裡的脂肪球過度聚集，口感會變粗、像奶油。打散後會分裂成小團，製程上靠均質把脂肪球打小打散。' },
  blobling: { name: '小脂肪球', hp: 26, speed: 2.4, dmg: 4, range: 0.9, cd: 1, radius: 0.35, height: 0.6, weak: { thunder: 1.2 } },
  listeria: { name: '李斯特菌', hp: 32, speed: 3.4, dmg: 4, range: 1, cd: 0.8, radius: 0.4, height: 0.8, weak: { fire: 1.6, ice: 0.4 }, tip: '<b>李斯特菌</b>：在冷藏溫度下仍能慢慢生長，冷凍也殺不死它，只是讓它停止生長。冰系攻擊對它效果很差，要用火（加熱）。' },
  crystal: { name: '冰晶怪', hp: 160, speed: 1, dmg: 14, range: 1.6, cd: 2.2, radius: 0.8, height: 1.8, weak: { fire: 1.7, ice: 0.3 }, tip: '<b>冰晶怪</b>：冷凍太慢或溫度忽高忽低，冰淇淋裡的冰晶會越長越大（再結晶），吃起來沙沙粗粗的。它怕火，不怕冰。' },
  shard: { name: '碎冰晶', hp: 22, speed: 2.6, dmg: 5, range: 0.9, cd: 1, radius: 0.35, height: 0.6, weak: { fire: 1.7, ice: 0.3 } },
  surgical: { name: '油脂聚集', hp: 950, speed: 1.2, dmg: 20, range: 2.6, cd: 3, radius: 1.3, height: 3, boss: true, robot: true, weak: { thunder: 1.2 }, tip: '<b>油脂聚集</b>：失控的手術機器人，代表冰淇淋脂肪過度聚集的缺陷。看到地上紅圈就快閃開。' },
  arm: { name: '冷鏈異常', hp: 1050, speed: 1, dmg: 22, range: 3.2, cd: 3, radius: 1.3, height: 3.3, boss: true, robot: true, weak: { fire: 1.2 }, tip: '<b>冷鏈異常</b>：冷凍食品應維持在零下十八度以下，冷鏈一中斷，品質下降、微生物也有機會增長。它會叫李斯特菌當幫手。' },
  fourarm: { name: '粗大冰晶', hp: 1300, speed: 0.9, dmg: 24, range: 3.5, cd: 2.8, radius: 1.6, height: 4.4, boss: true, robot: true, weak: { fire: 1.4, ice: 0.3 }, tip: '<b>粗大冰晶</b>：冰原最深處的頭目，代表失控長大的冰晶。用火燒它，血量剩一半時會暴走。' },
};
export const ENEMIES = {};
for (const [kind, d] of Object.entries(base)) ENEMIES[kind] = { ...d, kind, hp: Math.round(d.hp * 1.25 * (d.boss ? 1.3 : 1)), dmg: Math.round(d.dmg * 1.35) };

export const SEGMENTS = [
  { x0: 0, x1: 26, label: '第一區 原料倉儲', waves: [[['ecoli', 3]], [['ecoli', 3], ['salmonella', 1]], [['ecoli', 2], ['salmonella', 2]]] },
  { x0: 26, x1: 52, label: '第二區 混合與殺菌', waves: [[['salmonella', 2], ['ecoli', 2]], [['mold', 2], ['ecoli', 2]], [['salmonella', 2], ['mold', 1], ['ecoli', 2]]] },
  { x0: 52, x1: 78, label: '第三區 均質與老化', waves: [[['fat', 2], ['mold', 1]], [['fat', 1], ['salmonella', 2], ['ecoli', 2]], [['fat', 2], ['mold', 2]]] },
  { x0: 78, x1: 96, label: '第四區 頭目 油脂聚集', waves: [[['surgical', 1], ['fat', 1]], [['ecoli', 3], ['salmonella', 1]], [['salmonella', 2], ['mold', 1]]], boss: 'surgical' },
  { x0: 102, x1: 128, label: '第五區 冰原入口', waves: [[['listeria', 5]], [['listeria', 4], ['mold', 1]], [['listeria', 6]]] },
  { x0: 128, x1: 154, label: '第六區 冰晶荒原', waves: [[['crystal', 2], ['listeria', 3]], [['crystal', 1], ['mold', 2], ['listeria', 2]], [['crystal', 2], ['listeria', 4]]] },
  { x0: 154, x1: 180, label: '第七區 冷鏈斷點', waves: [[['arm', 1], ['listeria', 3]], [['crystal', 2], ['listeria', 3]], [['mold', 2], ['listeria', 3]]], boss: 'arm' },
  { x0: 180, x1: END_X, label: '第八區 最終頭目 粗大冰晶', waves: [[['fourarm', 1], ['shard', 2]], [['crystal', 1], ['listeria', 3]], [['shard', 3], ['mold', 1]]], boss: 'fourarm' },
];

export const HERO = { hp: 220, speed: 5.4 };
// dur and hitAt equal the old clip lengths, so the rhythm of the fight is unchanged
const clip = (len, rate, k) => len / rate * k;
export const COMBO = [
  { anim: 'slash1', dmg: 15, kb: 2, heavy: false, dur: clip(0.8333, 1.85, 0.82) },
  { anim: 'slash2', dmg: 15, kb: 2, heavy: false, dur: clip(0.8333, 1.85, 0.82) },
  { anim: 'slash3', dmg: 27, kb: 7, heavy: true, dur: clip(0.9333, 1.85, 0.82) },
];
export const SKILLS = {
  fire: { cd: 4, anim: 'fire', dur: clip(0.8333, 1.4, 0.85) },
  ice: { cd: 6, anim: 'ice', dur: clip(0.9333, 1.4, 0.85) },
  thunder: { cd: 5, anim: 'thunder', dur: clip(1.0333, 1.4, 0.85) },
};
export const ULT_DUR = clip(1.0333, 0.9, 1);

export const ULTS = [
  { id: 'D01', text: '零下十八度急凍擊', kind: 'ice_glass' },
  { id: 'D02', text: '高溫瞬間殺菌', kind: 'fire' },
  { id: 'D03', text: '超音波震碎細菌', kind: 'sonic_quake' },
  { id: 'D04', text: '大腸桿菌全滅', kind: 'fire' },
  { id: 'D05', text: '食安防線全開', kind: 'mix' },
  { id: 'D06', text: '冷鏈全程守護', kind: 'ice_glass' },
  { id: 'D07', text: '高壓均質粉碎', kind: 'sonic_quake' },
  { id: 'D08', text: '沙門氏菌退散', kind: 'lightning' },
  { id: 'D09', text: 'HACCP全面出擊', kind: 'mix' },
  { id: 'D10', text: '乳化重組爆擊', kind: 'fire' },
];
export const ULT_SHAKE = { ice_glass: [6, 0.35], fire: [12, 0.5], sonic_quake: [14, 0.7], lightning: [8, 0.3], mix: [12, 0.6] };
export const END_TIPS = '<p><b>零下十八度</b>：冷凍食品一般建議保存在零下十八度以下，冷鏈每一段都不能中斷。</p><p><b>HACCP</b>：危害分析重要管制點，是食品工廠找出並管控危害的系統方法。</p>';
