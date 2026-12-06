# 開發摘要（zh-TW）

## 專案
- Heroes3D 預覽；正式 `games/heroes` 未異動。
- 主要程式：DeepSeek；協調整合修正：coordinator。

## 技術
- TypeScript + Vite + Three.js 0.187.0。
- WebGPU 優先，WebGL 回退；Playwright headless renderer 使用 WebGL，WebGPU device success 未驗證。
- PWA manifest/sw scope `./`，cache 名 `heroes-3d-preview-v1`。
- Web Audio 合成器；`M` 靜音。
- 畫質分階與幀數統計結算。

## 玩法
- 單一英雄第三人稱。
- 操作：WASD/方向鍵、滑鼠拖曳；`J/1/2/3/Space/R/P/M/Q`；行動版搖桿/按鈕至少 52px，safe-area。
- 一般 240s，Boss 150s；短版 90s，Boss 45s；波次。
- Boss 粗大冰晶。
- 火、冰、電、終極技、衝刺、三段攻擊。
- 可破壞虛構冰柱/木箱；工廠/冷凍庫程序化幾何。

## 物理
- `src/game/physics.ts`：`PhysicsAdapter` 介面。
- `SimplePhysicsAdapter`：固定步長 circle/bounds。
- `FragmentPool` 已整合用於碎片體。
- 主英雄/敵人/裝備碰撞仍使用輕量 AABB/circle。
- 未使用 Rapier；未使用 three-avbd。

## 測試與建置
- `npm install`：48 packages。
- typecheck 通過；lint 通過；單元測試 30 通過。
- build 通過：16 modules；verify paths 通過。
- Bundle：8 檔案，1,549,764 bytes；initial 1,548,444 bytes（約 1.48MB）。
- Playwright desktop 1280x720、mobile 844x390：2 情境通過（start/HUD/keyboard/pause/joystick-or-attack/debug win/result/restart/no console errors）。
- 截圖輸出於 repo 外；headless FPS 不代表真機；Android/iPhone 真機待測。

## 相關文件
- 資產/授權：`ASSET_AND_LICENSE_REPORT_zh-TW.md`
- 部署/回滾：`DEPLOYMENT_AND_ROLLBACK_zh-TW.md`
- 未解決事項：`UNRESOLVED_ISSUES_zh-TW.md`
