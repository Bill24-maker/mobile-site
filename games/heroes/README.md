# 遊戲 E：食科英雄 冷凍庫突破戰（橫向動作）

THU FOODVERSE 招生遊戲之一，2D 橫向卷軸動作遊戲（v0.3，2026-12-04 Lee 確認 OK）。
主角一路打穿蛋捲冰淇淋工廠，衝破急速冷凍庫大門，在冰原擊倒最終頭目「粗大冰晶」。
全長 8 區、6 種一般敵人、3 隻機器人頭目，打中敵人累積全攻擊能量，滿了放全攻擊字圖大招。

## 怎麼跑

上線後網址：`https://bill24-maker.github.io/mobile-site/games/heroes/`
本機測試：在 repo 根目錄執行 `python3 -m http.server`，開 `http://localhost:8000/games/heroes/`。建議手機橫放。

## 檔案

這個資料夾是建置後的成品（Vite + TypeScript + Babylon.js 8），直接放在 GitHub Pages 就能玩，不需要再建置。
原始碼在 `FOODVERSE_game1_v0.3_source.zip`（另一個對話交付），要改遊戲時改原始碼再重新建置，用 `vite build` 的輸出覆蓋本資料夾。

| 路徑 | 說明 |
| --- | --- |
| `index.html` | 遊戲頁面（2026-12-04 加上「回手機版首頁」連結） |
| `assets/` | 程式碼與樣式（Babylon.js 分模組打包） |
| `img/` | 背景、特效、全攻擊字圖（WebP 圖檔） |
| `models/` | 主角與機器人 3D 模型（glTF JSON） |

## 素材授權

主角 King 取自 Quaternius Ultimate Modular Characters（CC0）；機器人敵人 NVIDIA SimReady（CC BY 4.0），經減面與合併網格；背景、特效與全攻擊字圖為原創生成圖。

## 待辦

- 冰原地面、前景冰柱框與冷凍庫大門仍為程式繪製的暫代圖（等 E2、E4、E5 圖）。
- 全攻擊字圖 D11、D12 尚未生成。
- D01「十」、D02「瞬」、D06「冷」、D10「乳」字形待確認是否重生。
- 手機實機順暢度待測。
