# Microbe GO 食科萌菌探索（遊戲 D）

## 這是什麼

THU FOODVERSE 招生遊戲之三。散步地圖上有五家店，點一家店回答一題小問題，答對就收集一隻食品微生物，先全螢幕登場，再收進圖鑑卡的 3D 小轉盤。收齊五隻得到「東海食品科學萌菌研究員」結算畫面。

本版以 Muse 製作、Lee 於 2026-12-02 確認的頁面版為主體（單一 `index.html`），2026-12-04 由 Claude 加上背景音樂、環境音、底部導覽連結與防迴旋保護。

| 店家 | 微生物 | 學名 | 食品 | 轉盤動作 |
| --- | --- | --- | --- | --- |
| 麵包店 | 包包 BUBU | *Saccharomyces cerevisiae* | 麵包 | 跳舞轉盤 |
| 便利商店 | 優優 YOYO | *Lactobacillus delbrueckii* subsp. *bulgaricus* | 優酪乳 | 旋轉轉盤 |
| 台式小吃店 | 麴寶 KOJI | *Aspergillus oryzae* | 醬油 | 扭扭轉盤 |
| 夜市小吃攤 | 菜菜 PICKY | *Lactiplantibacillus plantarum* | 發酵泡菜 | 跳跳轉盤 |
| 水果飲料店 | 醋寶 VIVI | *Acetobacter* spp. | 水果醋 | 漂浮轉盤 |

## 網址

`https://bill24-maker.github.io/mobile-site/games/microbe-go/`

## 檔案

只有一個 `index.html`，視覺用 CSS、內嵌 SVG、Phaser canvas 與 Three.js WebGL 繪製，沒有圖片檔與音檔。

| 外部函式庫 | 版本 | 用途 |
| --- | --- | --- |
| Phaser | 3.86.0（jsDelivr） | 地圖裝飾背景，已關閉 Phaser 自帶音訊 |
| three.js | 0.160.0（cdnjs） | 圖鑑卡 3D 小轉盤，載入失敗時改用 2D 備援 |
| Google Fonts | Baloo 2、Noto Sans TC | 標題與內文字型，載入失敗時退回系統字型 |

## 音效

1. 八種互動音效（Muse 版）：按鈕、點店家、答對、答錯、萌菌跳出、全屏登場、收進圖鑑、五隻收齊。
2. 背景配樂與環境音（Claude 加入）：音樂盒小曲，加上小鎮微風與不定時鳥叫。收集越多配樂越熱鬧，1 隻加低音，3 隻加沙鈴，5 隻全收齊加快節奏。全屏登場與結算時配樂自動壓低，切到別的分頁時自動暫停。
3. 全頁只建立一個 AudioContext，右上角「音效開／關」同時控制音效與配樂。

## 導覽與防迴旋

1. 底部分頁：首頁回手機版首頁，探索科系與未來職涯連到首頁對應區塊，正式官網開新分頁並帶 `?desktop=true`。
2. 頁尾有 DESKTOP-LINK-GUARD，任何連到 foodsci.thu.edu.tw 的連結都會補上 `desktop=true`，本頁不做任何自動轉址。
3. 推送時由 `scripts/check_desktop_links.py` 自動檢查。

## 提醒

角色學名與食品對應依企劃書設定，正式對外宣傳前，建議再請食品微生物專長的老師看一次。
