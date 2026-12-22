# 遊戲 C：輸送帶品管

THU FOODVERSE 招生遊戲 C，智慧食品工廠輸送帶品管。
60 秒、雙車道輸送帶越跑越快，點瑕疵品進回收桶，良品放行。
2026-12-22 由 Claude 把產線重做成立體的不鏽鋼工廠，計分、速度、瑕疵比例與稱號規則沿用前一版。

## 怎麼跑

上線後網址：`https://bill24-maker.github.io/mobile-site/games/mode-c/`
本機測試：`python3 -m http.server` 後開 `http://localhost:8000/games/mode-c/`。

## 檔案

| 檔案 | 說明 |
| --- | --- |
| `index.html`、`line.css` | 頁面文字與版面，共用樣式在 `assets/css/game.css` |
| `assets/line.js` | 由 `src/line/` 打包，請改原始碼再執行 `cd src && node build.mjs` |
| `assets/cones.webp`、`cones-h.webp` | 23 支去背甜筒的合併圖，以及打光用的高低圖 |
| `assets/*.jpg` | 前一版的照片共 37 張，其中 26 張真實照片移到頁面第 04 段對照 |
| `photos/manifest.csv` | 59 張真實驗證照片的授權清單，含來源連結、作者、授權與 SHA-256 |

產線上的甜筒由系上依提示詞清單以 AI 生圖工具製作，良品 6、融化 6、破裂 2、變形 3、裝太少 3、裝太多 3。
原圖 C3 的第一支（香草）缺口太小，和良品難以分辨，為了公平沒有放進題庫。
機台、手臂、輸送帶、水氣、火花與光影都由程式即時產生，繪圖引擎 three.js r188（MIT），與首頁共用同一支檔案。

## 畫面

1. 直拿時兩條輸送帶上下分層，橫拿時前後排列，旋轉手機會立即重新取景。
2. 手臂依關節角度計算動作，夾取、提起、丟進回收桶，計數器同步跳號。
3. 效能不足時依序降低解析度、關閉地板倒影。系統設定減少動態效果時，鏡頭晃動與閃光會減弱。

## 照片清單（`assets/`，共 37 張）

前一版遊戲使用的照片，分六類。名稱以 `gen_` 開頭的 11 張已不再使用，檔案先保留：

- 融化（8 張，真實照片）：`melting_h03`、`melting_h04`、`melting_h05`、`melting_h08`、`melting_h09`、`melting_h10`、`melting_h13`、`melting_h17`
- 破裂（6 張）：真實照片 `broken_01`、`broken_02`、`broken_04`（仍使用），生成圖（已停用） `gen_broken_1`、`gen_broken_2`、`gen_broken_3`
- 變形（2 張，生成圖）：`gen_deformed_1`、`gen_deformed_2`
- 裝太少（3 張，生成圖）：`gen_under_1`、`gen_under_2`、`gen_under_3`
- 裝太多（3 張，生成圖）：`gen_over_1`、`gen_over_2`、`gen_over_3`
- 良品（15 張，真實照片）：`normal_03`、`normal_05`、`normal_06`、`normal_07`、`normal_12`、`normal_15`、`softserve_05`、`softserve_07`、`softserve_08`、`sundae_01`、`sundae_03`、`sundae_05`、`scoops_01`、`scoops_04`、`scoops_07`

## 照片載入方式

真實照片收在第 04 段的折疊區，打開才會下載，不影響遊戲載入。

## 授權與來源

真實照片為 CC 授權，僅可商用、可修改，作者與授權條款見 `photos/manifest.csv` 與遊戲頁尾。
AI 生成圖只用在遊戲關卡，不放進真實照片驗證集。
程式碼依本 repo 授權。

## 規則

- 60 秒計時，瑕疵進回收桶 +100（連擊加成）、良品放行 +20、誤點良品 −30、瑕疵漏出貨 −50 並斷連擊。
- 免註冊、免儲存，重新整理就重置。
- 音效為 Web Audio 合成，無音檔下載，右上角可開關。
