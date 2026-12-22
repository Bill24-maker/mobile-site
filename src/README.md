# 動畫與遊戲原始碼

網站是純靜態檔，部署不需要建置。只有修改這個資料夾時才要重新打包。

```bash
cd src
npm install
npm run build     # 輸出到 assets/js/ 與 games/*/assets/
npm test          # 食科英雄規則、空穴氣泡模型、輸送帶計分、麵包公式，共 21 項
```

| 資料夾 | 內容 | 輸出 |
| --- | --- | --- |
| `shared/` | 共用材質、寫實冰材質、網格工具、環境光 | 併入 `assets/js/shared-*.js` |
| `home/` | 首頁食品工廠 3D | `assets/js/line3d.js` |
| `intro/` | 首頁進場特效：無人機衝破玻璃。`morph.js` 讓三張無人機照片連續轉換，`glass.js` 產生玻璃裂片，`main.js` 是走廊、飛行路線與繪圖 | `assets/js/intro.js` |
| `bread/` | 遊戲 A 麵包科學模擬器。`model.js` 是發酵與烘焙公式，`view.js` 把照片依參數合成 | `assets/js/bread.js` |
| `sonic/` | 遊戲 B 超聲波殺菌。`bubble.js` 是 Keller–Miksis 氣泡方程式 | `assets/js/sonic.js` |
| `line/` | 遊戲 C 輸送帶品管。`logic.js` 是計分規則，`scene.js` 是不鏽鋼產線與機械手臂 | `games/mode-c/assets/line.js` |
| `microbe/` | 遊戲 D Microbe GO。`data.js` 是題目與圖鑑文字，`town.js` 是地圖，`show.js` 是登場與圖鑑 | `games/microbe-go/assets/microbe.js` |
| `heroes/` | 遊戲 E 食科英雄。`logic.js` 是規則，`data.js` 是數值 | `games/heroes/assets/heroes.js` |

`shared-*.js` 的檔名會隨內容改變，請把新檔一起提交，舊檔由打包程式自動清掉。

## 其他工具

| 指令 | 用途 |
| --- | --- |
| `python scripts/check_site.py` | 檢查區塊編號、選單編號、遊戲 A 到 E、站內連結與新分頁規則 |
| `python scripts/check_desktop_links.py` | 官網連結防迴旋檢查 |
| `python scripts/build_fonts.py 字型資料夾` | 標題新增中文字後重新產生字型子集 |
| `node home/tools/bake-ao.mjs` | 修改首頁機台後重算環境遮蔽 |
| `node heroes/tools/make-hero.mjs` | 重新產生主角網格 |

## 授權

遊戲 A 的麵包照片、遊戲 C 的甜筒、遊戲 D 的地圖與角色，由系上以 AI 生圖工具依提示詞製作，圖中沒有文字，去背與分層後使用。

three.js（MIT）、esbuild（MIT，僅開發用）、meshoptimizer（MIT，僅開發用）、Noto Sans TC 與 Archivo（SIL OFL 1.1）。
