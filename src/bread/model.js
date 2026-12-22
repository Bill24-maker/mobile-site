// The dough model of the first version, formula for formula, plus one addition: over-proofing.
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function calc({ yeast: y, ftemp: ft, ftime: ff, sugar: sg, btemp: bt, btime: bf, steam, egg }) {
  const tf = ft < 18 ? 0.06 : ft > 42 ? 0 : ft < 24 ? 0.22 + (ft - 18) * 0.06 : ft <= 36 ? 0.58 + (ft - 24) * 0.032 : Math.max(0.02, 1 - (ft - 36) * 0.1);
  const sf = sg < 1 ? 0.52 : sg <= 6 ? 1 : sg <= 9 ? 1 - (sg - 6) * 0.1 : 0.22;
  const co2 = tf * sf * Math.min(1, y / 1.5) * Math.min(1, ff / 90), vol = 1 + co2 * 1.85; let cs = 0;
  if (bt >= 140) cs = Math.max(0, Math.min(1, (bt - 140) / 85) * Math.min(1, bf / 28) * 0.55 + Math.min(1, (bt - 158) / 65) * Math.min(1, bf / 22) * 0.45); // never below zero: the first version showed minus values near 140 °C
  const burnt = bt > 230 || bf > 42; if (burnt) cs = Math.min(1, cs + 0.38);
  // added 2026-12-22: too much yeast for too long, in the active range, breaks the walls between bubbles
  const over = tf > 0.5 && sg <= 9 ? clamp((ff - 95) / 20, 0, 1) * clamp((y - 1.9) / 0.6, 0, 1) : 0;
  return { co2, vol, cs, burnt, steam: !!steam, egg: !!egg, over };
}
export function alerts(v, bake) {
  const { ftemp: ft, sugar: sg, yeast: y, btemp: bt, btime: bf } = v, r = calc(v), burnt = bt > 230 || bf > 42, a = [];
  if (ft > 42) a.push(['bad', '酵母過熱死亡！>42°C 蛋白質變性，CO₂ 停止。']); if (ft < 18) a.push(['warn', '溫度過低！<18°C 代謝緩慢，無法發酵。']); if (sg > 9) a.push(['warn', '糖濃度過高！滲透壓抑制酵母活性。']); if (r.over > 0.3) a.push(['warn', '發酵過頭！氣泡撐破連成大洞，烤的時候頂部會塌。']);
  if (bake && burnt) a.push(['bad', '烤焦！梅納反應失控，產生苦味。']); if (bake && bt < 165 && !burnt) a.push(['warn', '烘焙不足！澱粉未完全糊化。']);
  if (!bake && ft >= 24 && ft <= 36 && y >= 0.8 && sg <= 8 && r.over <= 0.3) a.push(['good', '發酵條件完美！酵母活性最佳。']); if (bake && bt >= 175 && bt <= 220 && bf >= 20 && bf <= 38 && !burnt) a.push(['good', '烘焙完美！金黃色澤。']); return a;
}
export function note(v, bake) {
  const r = calc(v), ft = v.ftemp, bt = v.btemp;
  if (!bake) {
    if (ft > 42) return '酵母 >42°C 時酶蛋白熱變性，CO₂ 產生完全停止，麵筋網絡無法被撐開。';
    if (ft < 18) return '低溫使酵母代謝速率大幅下降（Q₁₀ 定律），CO₂ 產量趨近於零。';
    if (r.over > 0.3) return '發酵過頭：氣泡壁被撐到破裂，小氣孔連成大洞，內餡旁出現空隙，麵團失去支撐力，進烤箱後頂部塌陷。縮短時間或減少酵母就能改善。';
    if (r.co2 > 0.65) return '最佳解：C₆H₁₂O₆ → 2CO₂ + 2C₂H₅OH，CO₂ 被麵筋蛋白質網絡包覆形成氣泡，麵團膨脹至典型扁圓外形。';
    return '建議：溫度 26-34°C、酵母量 1-2%，可達最佳發酵效果。糖 >9% 將因高滲透壓抑制酵母活性。';
  }
  if (r.burnt) return '梅納反應失控，胺基酸大量碳化，丙烯醯胺（acrylamide）含量顯著上升，食品安全疑慮。';
  if (r.over > 0.3) return '發酵過頭的麵團進烤箱：氣泡壁已經破裂，撐不住烤箱裡的膨脹，頂部塌陷，剖面看得到大洞與空隙。回到「發酵」縮短時間或減少酵母再試一次。';
  if (r.co2 < 0.2) return '麵團沒有發起來：CO₂ 太少，麵筋沒有被撐開，烤好後體積小、組織緊密扎實。回到「發酵」把溫度調到 26-34°C 再試一次。';
  if (r.egg && bt >= 175) return '蛋液卵磷脂（lecithin）形成光滑乳化薄膜，蛋黃蛋白質與糖進行額外梅納反應，賦予紅豆麵包最具特色的金黃光澤感。';
  if (bt >= 175) return '梅納反應在 140°C 起始，生成吡嗪、呋喃等數百種香氣化合物，形成金黃色澤。建議開啟蛋液可提升光澤。';
  return '建議：烤箱溫度 175-210°C、時間 20-30 分鐘，開啟蛋液可獲得最佳金黃光澤效果。';
}
export function phase(p, r, bake) {
  if (!bake) return p < 0.22 ? '酵母活化，CO₂ 開始產生' : p < 0.52 ? '麵筋網絡膨脹，氣泡逐漸形成' : p < 0.82 ? '旺盛發酵，體積持續增大' : r.co2 < 0.2 ? '發酵不足' : r.over > 0.3 ? '發酵過頭了' : '發酵完成！';
  return p < 0.22 ? '進入烤箱，水分蒸發' : p < 0.48 ? '烤箱膨脹（oven spring），澱粉糊化' : p < 0.75 ? '梅納反應啟動，金黃色澤形成' : r.burnt ? '烤焦！' : r.cs < 0.22 ? '烘焙不足' : r.over > 0.3 ? '出爐了，但頂部塌陷' : r.co2 < 0.2 ? '出爐了，但麵團沒有發起來' : '出爐！' + (r.egg ? '蛋液光澤完美！' : '');
}
