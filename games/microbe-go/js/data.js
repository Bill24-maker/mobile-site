/* Microbe GO：微生物與店家資料（2026-12-04 擴充為五店五菌）
 * 學名與食品對應依 THU FOODVERSE 企劃書；寫法注意事項：
 * - 優格發酵通常還需要嗜熱鏈球菌（Streptococcus thermophilus）協同。
 * - 醬油是多種微生物接力完成，不是單一菌種。
 * - 不是所有台式泡菜都經過發酵，有些是直接用醋醃漬。
 * - 不是所有水果醋飲都是發酵製品。
 * 正式發布前請食品微生物專業教師再檢查一次文字。
 */
window.MICROBE_GO_DATA = {
  microbes: [
    {
      id: "bubu", no: "01", name: "包包 BUBU",
      sciName: "Saccharomyces cerevisiae", zhName: "麵包酵母菌（釀酒酵母）",
      food: "麵包", shop: "bakery", color: 0xf2c14e, css: "#f2c14e", accent: "#e8a93c",
      shape: "yeast", anim: "bounce", emoji: "🍞",
      fact: "麵包酵母菌在麵團裡吃掉糖，產生二氧化碳，麵包就是被這些氣泡撐大的。沒有它，麵包發不起來。",
      quiz: { q: "麵團放一段時間後為什麼會膨脹？", options: ["酵母菌吃糖產生二氧化碳", "麵粉吸水自己變大", "烤箱把空氣吹進麵團"], answer: 0 }
    },
    {
      id: "yoyo", no: "02", name: "優優 YOYO",
      sciName: "Lactobacillus delbrueckii subsp. bulgaricus", zhName: "保加利亞乳桿菌",
      food: "優酪乳", shop: "store", color: 0xf7f2e8, css: "#f7f2e8", accent: "#ff8fb1",
      shape: "rod", anim: "spin", emoji: "🥛",
      fact: "保加利亞乳桿菌把牛奶裡的乳糖變成乳酸，牛奶就變得酸酸稠稠。做優酪乳時，它通常和嗜熱鏈球菌一起合作。",
      quiz: { q: "優酪乳的酸味主要從哪裡來？", options: ["牛奶放太久壞掉了", "乳酸菌把乳糖變成乳酸", "工廠另外加了檸檬汁"], answer: 1 }
    },
    {
      id: "koji", no: "03", name: "麴寶 KOJI",
      sciName: "Aspergillus oryzae", zhName: "米麴菌",
      food: "醬油", shop: "eatery", color: 0x9cc56b, css: "#9cc56b", accent: "#6e9a3c",
      shape: "mold", anim: "wiggle", emoji: "🍶",
      fact: "米麴菌會分泌許多酵素，把黃豆和小麥的蛋白質、澱粉分解成胺基酸和糖，醬油的鮮味就這樣出來。醬油釀造是好幾種微生物接力完成的。",
      quiz: { q: "米麴菌在醬油釀造裡最重要的工作是？", options: ["把醬油染成深褐色", "殺光原料裡所有的細菌", "分泌酵素分解蛋白質和澱粉"], answer: 2 }
    },
    {
      id: "picky", no: "04", name: "菜菜 PICKY",
      sciName: "Lactiplantibacillus plantarum", zhName: "植物乳桿菌",
      food: "發酵泡菜", shop: "nightmarket", color: 0xb8e986, css: "#b8e986", accent: "#e74c3c",
      shape: "pair", anim: "sway", emoji: "🥬",
      fact: "植物乳桿菌進行乳酸發酵，讓泡菜慢慢變酸，酸性環境也能抑制雜菌。不過不是所有台式泡菜都經過發酵，有些是直接用醋醃的。",
      quiz: { q: "發酵泡菜吃起來酸酸的，主要是因為？", options: ["乳酸菌進行乳酸發酵", "高麗菜本來就是酸的", "醃的時候放了很多鹽"], answer: 0 }
    },
    {
      id: "vivi", no: "05", name: "醋寶 VIVI",
      sciName: "Acetobacter spp.", zhName: "醋酸菌",
      food: "水果醋", shop: "fruit", color: 0xffa94d, css: "#ffa94d", accent: "#ff6b6b",
      shape: "rod", anim: "spinjump", emoji: "🍎",
      fact: "醋酸菌在有氧氣的環境下，把乙醇（酒精）氧化成醋酸，水果酒就變成水果醋。不過市面上的水果醋飲不一定都是發酵製品。",
      quiz: { q: "醋酸菌釀醋時，把什麼變成醋酸？", options: ["蛋白質", "乙醇（酒精），而且需要氧氣", "鹽巴和水"], answer: 1 }
    }
  ],
  shops: [
    { id: "bakery", name: "麵包店", microbeId: "bubu", x: 102, y: 178, color: 0xe30613, icon: "🍞" },
    { id: "store", name: "便利商店", microbeId: "yoyo", x: 288, y: 178, color: 0x2b8a3e, icon: "🥛" },
    { id: "eatery", name: "台式小吃店", microbeId: "koji", x: 102, y: 350, color: 0x8b4513, icon: "🍶" },
    { id: "nightmarket", name: "夜市小吃攤", microbeId: "picky", x: 288, y: 350, color: 0xd6336c, icon: "🥬" },
    { id: "fruit", name: "水果飲料店", microbeId: "vivi", x: 195, y: 520, color: 0xf08c00, icon: "🍎" }
  ]
};
