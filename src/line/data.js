// Game C：the cones in the atlas and every number of the rules. Rules and scores are those of the first version.
// kind, flavour, shift inside the cell, left, right and top edge in pixels (cell 256 x 512, tip 38 px above the bottom)
export const CONES = [
  ['good', 'w', 0, 42, 216, 6],
  ['good', 'g', 0, 42, 216, 7],
  ['good', 'p', 0, 42, 216, 6],
  ['good', 'b', 0, 42, 216, 8],
  ['good', 'w', 0, 15, 241, 30],
  ['good', 'p', 0, 15, 242, 29],
  ['melt', 'w', 0, 41, 216, 19],
  ['melt', 'g', 0, 41, 216, 18],
  ['melt', 'p', 0, 42, 217, 18],
  ['melt', 'b', 0, 41, 216, 21],
  ['melt', 'w', 0, 13, 243, 45],
  ['melt', 'p', 0, 13, 244, 44],
  ['broken', 'g', 0, 35, 224, 11],
  ['broken', 'p', 0, 29, 231, 24],
  ['deform', 'b', 31, 5, 248, 28],
  ['deform', 'w', 9, 4, 253, 30],
  ['deform', 'p', 0, 37, 215, 13],
  ['under', 'w', 0, 13, 243, 55],
  ['under', 'g', 0, 13, 243, 55],
  ['under', 'p', 0, 13, 243, 55],
  ['over', 'w', 0, 52, 204, 11],
  ['over', 'm', 0, 48, 207, 14],
  ['over', 'b', 0, 27, 231, 12],
].map(([kind, fl, ox, l, r, top], i) => ({ i, kind, fl, ox, l, r, top }));
export const PX = 234; // atlas pixels per unit
export const TASTE = { w: '#f8efdc', g: '#9db45a', p: '#f0a2ae', b: '#85503e', m: '#b98d6c' };
export const LABEL = { melt: '融化', broken: '破裂', deform: '變形', under: '裝太少', over: '裝太多' };
export const RULE = { time: 60, defect: 0.42, share: [['melt', 0.30], ['broken', 0.52], ['deform', 0.68], ['under', 0.84], ['over', 1]], hit: 100, step: 10, cap: 10, ship: 20, wrong: 30, miss: 50 };
export const RANKS = [
  ['完美品管員', '瑕疵幾乎一支不漏，良品也一支沒誤傷。這種眼睛，AI 模型都要先跟你學看圖。'],
  ['品管小達人', '攔截率很高，輸送帶在你手上很安全。再挑戰一次，看能不能拚到完美品管員。'],
  ['品管實習生', '已經抓到訣竅了。融化看塌不塌，破裂看完整不完整，變形看歪不歪，裝太少和裝太多看份量對不對。速度放慢一點先求準。'],
  ['品管新手', '第一次上輸送帶手忙腳亂很正常。先回上面複習融化和破裂的長相，再來一次會好很多。'],
];
export const TUT = [['看到瑕疵就點', '融化、破裂、變形、太少、太多'], ['手臂幫你夾走', '連續點中有連擊加分'], ['好的不要點', '點錯 −30，漏掉 −50']];
