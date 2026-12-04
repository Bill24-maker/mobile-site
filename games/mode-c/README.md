# 遊戲二 Mode C：輸送帶品管

THU FOODVERSE 招生遊戲之二，Mode C 智慧食品工廠輸送帶品管。
60 秒、雙車道輸送帶越跑越快，點瑕疵品進回收桶，良品放行。
瑕疵品用融化與破裂的真實照片加 AI 生成的缺陷圖，良品用正常、霜淇淋、聖代、冰淇淋球照片。

## 怎麼跑

上線後網址：`https://bill24-maker.github.io/mobile-site/games/mode-c/`
本機測試：`python3 -m http.server` 後開 `http://localhost:8000/games/mode-c/`。

## 檔案

| 檔案 | 說明 |
| --- | --- |
| `index.html` | 遊戲頁面本體，單一檔案，含 Web Audio 合成音效 |
| `assets/` | 遊戲照片共 37 張，檔名見下方清單 |
| `photos/manifest.csv` | 59 張真實驗證照片的授權清單，含來源連結、作者、授權與 SHA-256 |

## 照片清單（`assets/`，共 37 張）

遊戲執行時從 `assets/<檔名>.jpg` 載入照片，分六類：

- 融化（8 張，真實照片）：`melting_h03`、`melting_h04`、`melting_h05`、`melting_h08`、`melting_h09`、`melting_h10`、`melting_h13`、`melting_h17`
- 破裂（6 張）：真實照片 `broken_01`、`broken_02`、`broken_04`，生成圖 `gen_broken_1`、`gen_broken_2`、`gen_broken_3`
- 變形（2 張，生成圖）：`gen_deformed_1`、`gen_deformed_2`
- 裝太少（3 張，生成圖）：`gen_under_1`、`gen_under_2`、`gen_under_3`
- 裝太多（3 張，生成圖）：`gen_over_1`、`gen_over_2`、`gen_over_3`
- 良品（15 張，真實照片）：`normal_03`、`normal_05`、`normal_06`、`normal_07`、`normal_12`、`normal_15`、`softserve_05`、`softserve_07`、`softserve_08`、`sundae_01`、`sundae_03`、`sundae_05`、`scoops_01`、`scoops_04`、`scoops_07`

## 注意：照片檔不在這個 PR 裡

這個 PR 只有 `index.html`、`photos/manifest.csv` 與本說明。
`assets/` 的 37 張 JPG 沒有一起上傳，原因是 Muse 用的 GitHub API 上傳一次只能傳文字內容，
二進位圖片檔傳上去會損毀（已實測驗證），不是漏傳。
請維護者用網頁上傳或本機 git push 把 `assets/` 的 37 張照片補進 `games/mode-c/assets/`，
照片缺了遊戲會跑，但輸送帶上不會顯示圖片。

## 授權與來源

真實照片為 CC 授權，僅可商用、可修改，作者與授權條款見 `photos/manifest.csv` 與遊戲頁尾。
生成缺陷圖為 AI 生成，只用在遊戲關卡，不放進真實照片驗證集。
程式碼依本 repo 授權。

## 規則

- 60 秒計時，瑕疵進回收桶 +100（連擊加成）、良品放行 +20、誤點良品 −30、瑕疵漏出貨 −50 並斷連擊。
- 免註冊、免儲存，重新整理就重置。
- 音效為 Web Audio 合成，無音檔下載，右上角可開關。
