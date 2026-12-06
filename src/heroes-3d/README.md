# Heroes3D 預覽版

## 狀態
- 專案：Heroes3D 預覽關卡；正式遊戲目錄 `games/heroes` 未異動。
- 原始碼路徑：`src/heroes-3d`
- 預覽輸出：`games/heroes-preview`
- 分支：`feature/heroes-webgpu`；draft PR 在 Lee 驗收前不可合併。
- Pages 預覽網址（部署後）：`https://bill24-maker.github.io/mobile-site/games/heroes-preview/`

## 技術
- TypeScript + Vite + Three.js 0.187.0。
- 渲染：WebGPU 優先，WebGL 回退；Playwright headless renderer 使用 WebGL，WebGPU device success 尚未驗證。
- PWA：manifest 與 service worker scope `./`；cache 名 `heroes-3d-preview-v1`。
- 音訊：Web Audio 合成器；`M` 靜音。
- 畫質分階與幀數統計結算。

## 操作
- 移動：WASD 或方向鍵；視角：滑鼠拖曳。
- 鍵盤動作/系統鍵：`J`、`1`、`2`、`3`、`Space`、`R`、`P`、`M`、`Q`。
- 行動版：虛擬搖桿與按鈕，觸控目標至少 52px，且考量 safe-area。

## 玩法
- 單一英雄第三人稱。
- 一般 240s，Boss 150s；短版 90s，Boss 45s；含波次。
- Boss：粗大冰晶。
- 技能：火、冰、電、終極技、衝刺、三段攻擊。
- 可破壞物：虛構冰柱/木箱。
- 場景：工廠/冷凍庫程序化幾何。

## 驗證
- `npm install`：48 packages。
- typecheck、lint、unit 30、build 16 modules、verify paths 通過。
- Bundle：8 檔案，1,549,764 bytes（約 1.48MB）；initial 1,548,444 bytes。
- Playwright desktop 1280x720 與 mobile 844x390：2 情境通過，包含 start/HUD/keyboard/pause/joystick-or-attack/debug win/result/restart/no console errors。
- Headless FPS 不代表真機；Android/iPhone 實機待測。

## 備註
- 更多開發說明：`docs/DEVELOPMENT_SUMMARY_zh-TW.md`
- 資產授權：`docs/ASSET_AND_LICENSE_REPORT_zh-TW.md`
- 未解決事項：`docs/UNRESOLVED_ISSUES_zh-TW.md`
