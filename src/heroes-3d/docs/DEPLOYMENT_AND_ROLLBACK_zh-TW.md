# 部署與回滾（zh-TW）

## 目錄與分支
- 原始碼：`src/heroes-3d`
- 預覽輸出：`games/heroes-preview`
- 正式遊戲：`games/heroes` 未異動
- 分支：`feature/heroes-webgpu`
- PR 為 draft；Lee 驗收前不可合併。

## 建置
From `src/heroes-3d`：

```powershell
npm ci
npm run typecheck
npm test
$env:HEROES_OUT_DIR='../../games/heroes-preview'; npm run build
```

Linux/macOS 等 shell 對應環境變數：
```bash
HEROES_OUT_DIR=../../games/heroes-preview npm run build
```

## 預覽網址
- Pages 部署後：`https://bill24-maker.github.io/mobile-site/games/heroes-preview/`

## 回滾
- 關閉 PR 並刪除分支，或 revert commit。
- 預覽路徑與正式遊戲隔離；`games/heroes` 不受影響。
- Preview service worker scope 僅 `./`，cache 名 `heroes-3d-preview-v1`，不會影響正式遊戲。

## VS Code 初學者步驟（Windows PowerShell）
1. 安裝 Node.js/npm。
2. 開啟 VS Code 終端機。
3. `cd` 到 `src/heroes-3d`（路徑以實際 clone 位置為準）。
4. 執行 `npm ci`（依 lock file 安裝）。
5. 執行 `npm run typecheck`。
6. 執行 `npm test`。
7. 執行 `$env:HEROES_OUT_DIR='../../games/heroes-preview'; npm run build`。
8. 預期結果：typecheck/lint/test/build 通過，預覽檔案輸出至 `games/heroes-preview`。

## 常見錯誤
- Port 已占用：確認本機 dev server port 並更換或關閉占用程序。
- `npm ci` 失敗：確認 lock file 與 package.json 一致；必要時檢查 Node/npm 版本。
- Playwright 瀏覽器缺少：執行 `npx playwright install chromium`。
