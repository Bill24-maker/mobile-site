/* Microbe GO 原型第一版：資料
 * 完整版依企劃書有五隻微生物、五家店，第一版只做一隻一店。
 * 學名與對應食品寫法已經對過企劃書，其餘四隻的寫法備註在下方，
 * 等擴充時直接照著加，不要憑印象寫。
 */
window.MICROBE_GO_DATA = {
  microbes: [
    {
      id: "bubu",
      no: "01",
      name: "包包 BUBU",
      sciName: "Saccharomyces cerevisiae",
      food: "麵包",
      shop: "bakery",
      shopName: "麵包店",
      fact: "麵包酵母菌在麵團裡吃掉糖，產生二氧化碳，麵包就是被這些氣泡撐大的。沒有它，麵包發不起來。",
      color: 0xf2c14e
    }
  ],
  shops: [
    {
      id: "bakery",
      name: "麵包店",
      microbeId: "bubu",
      x: 195,
      y: 300
    }
  ]
};

/* 完整版五隻（第一版先不啟用，只留作擴充依據）：
 * 02 優優 YOYO，Lactobacillus delbrueckii subsp. bulgaricus，優格。
 *    備註：優格發酵還需要 Streptococcus thermophilus 協同，寫卡片時要提。
 * 03 麴寶 KOJI，Aspergillus oryzae，醬油。
 *    備註：醬油是多種微生物接力，不是單一菌種完成。
 * 04 菜菜 PICKY，Lactiplantibacillus plantarum，發酵泡菜。
 *    備註：不是所有台灣泡菜都經過發酵，卡片上不要寫成全部都是。
 * 05 醋寶 VIVI，Acetobacter spp.，果醋。
 */
