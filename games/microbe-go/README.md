# Microbe GO 食科萌菌探索（遊戲 D）

## 這是什麼

THU FOODVERSE 招生遊戲 D。散步地圖上有五家店，點一家店回答一題小問題，答對就收集一隻食品微生物，先全螢幕登場，再收進圖鑑卡的 3D 小轉盤。收齊五隻得到「東海食品科學萌菌研究員」結算畫面。

版本沿革：2026-12-02 Muse 製作頁面版，2026-12-04 加上背景音樂、環境音與防迴旋保護，2026-12-22 由 Claude 重做畫面。題目、答案、圖鑑文字與流程沿用前一版，沒有更動。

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

| 路徑 | 內容 |
| --- | --- |
| `index.html`、`microbe.css` | 頁面文字與版面，共用樣式在 `assets/css/game.css` |
| `assets/microbe.js` | 由 `src/microbe/` 打包，請改原始碼再執行 `cd src && node build.mjs` |
| `assets/map.webp`、`map-data.webp` | 小鎮地圖，以及深度、搖曳、燈光三個圖層 |
| `assets/{角色}-{idle,jump,think}.webp` | 五個角色各三個姿勢，已去背 |
| `assets/small.webp`、`height.webp`、`food.webp`、`finale.webp` | 地圖用小圖、角色厚度、食材小圖、結算場景 |

地圖與角色圖由系上依提示詞清單以 AI 生圖工具製作，圖中沒有文字。去背、分層、骨架、水花、煙火與光影都由程式即時產生。繪圖引擎 three.js r188（MIT），與首頁共用同一支檔案，不再使用 Phaser 與外部 CDN。

## 畫面

1. 地圖：平面圖依深度立起來，拖曳時有視差。樹會搖、水會閃、燈籠會亮，收集越多天色越晚，收齊後放煙火。
2. 角色：會呼吸、眨眼、擺頭、揮手，頭髮與披風會慢半拍跟上。收集後在地圖上散步。
3. 登場：剪影聚光，爆開後噴出該食物的液體與食材，慢動作跳起再落地。點一下可以提早收下。
4. 圖鑑：五種轉盤動作各不相同，只在畫面看得到時才運算。
5. 降級：影格率過低時自動降低解析度。系統設定減少動態效果時，閃光與鏡頭晃動會減弱。不支援 WebGL 時改用靜態地圖與按鈕，仍可答題與閱讀圖鑑。

## 音效

1. 互動音效：按鈕、點店家、答對、答錯、萌菌跳出、全屏登場、收進圖鑑、五隻收齊，新增聚光、爆開、落地與煙火聲。
2. 背景配樂與環境音（Claude 加入）：音樂盒小曲，加上小鎮微風與不定時鳥叫。收集越多配樂越熱鬧，1 隻加低音，3 隻加沙鈴，5 隻全收齊加快節奏。全屏登場與結算時配樂自動壓低，切到別的分頁時自動暫停。
3. 全頁只建立一個 AudioContext，右上角「音效開／關」同時控制音效與配樂。

## 導覽與防迴旋

1. 頁尾連結：首頁回手機版首頁，探索科系與未來職涯連到首頁對應區塊，正式官網開新分頁並帶 `?desktop=true`。
2. 頁尾有 DESKTOP-LINK-GUARD，任何連到 foodsci.thu.edu.tw 的連結都會補上 `desktop=true`，本頁不做任何自動轉址。
3. 推送時由 `scripts/check_desktop_links.py` 自動檢查。

## 提醒

角色學名與食品對應依企劃書設定，正式對外宣傳前，建議再請食品微生物專長的老師看一次。
