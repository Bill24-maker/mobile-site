# Microbe GO 食科萌菌收集（遊戲 D）

## 這是什麼

THU FOODVERSE 招生遊戲之三。東海食科小鎮有五家店，點進店家回答一題，答對就收集一隻食品微生物，收齊五隻得到「東海食品科學萌菌研究員」結算畫面。2026-12-04 由原型第一版（一店一菌）擴充為五店五菌。

| 店家 | 微生物 | 學名 | 食品 |
| --- | --- | --- | --- |
| 麵包店 | 包包 BUBU | *Saccharomyces cerevisiae* | 麵包 |
| 便利商店 | 優優 YOYO | *Lactobacillus delbrueckii* subsp. *bulgaricus* | 優酪乳 |
| 台式小吃店 | 麴寶 KOJI | *Aspergillus oryzae* | 醬油 |
| 夜市小吃攤 | 菜菜 PICKY | *Lactiplantibacillus plantarum* | 發酵泡菜 |
| 水果飲料店 | 醋寶 VIVI | *Acetobacter* spp. | 水果醋 |

## 怎麼跑

上線後網址：`https://bill24-maker.github.io/mobile-site/games/microbe-go/`
本機測試：在 repo 根目錄執行 `python3 -m http.server` 後開 `http://localhost:8000/games/microbe-go/`（Three.js 需經 HTTP 動態載入）。

## 檔案

| 檔案 | 說明 |
| --- | --- |
| `index.html` | 頁面、問答、收集特效、圖鑑卡、結算畫面、底部導覽 |
| `css/style.css` | 樣式，主色照設計文件：#FFFFFF、#E30613、#111111、#F2F2F2，遊戲內加粉彩點綴 |
| `js/data.js` | 五隻微生物、五家店、每店一題問答 |
| `js/sound.js` | Web Audio 即時合成音效：小鎮環境音、音樂盒配樂、點店、答對、答錯、收集號角、結算 |
| `js/turntable.js` | Three.js 0.187.0 3D 轉盤，五隻各有造型與動作，只在開卡片時載入 |
| `js/main.js` | Phaser 3.86.0 主程式：地圖、店家、流程 |

## 版本來源（固定版本號）

- Phaser 3.86.0：`https://cdn.jsdelivr.net/npm/phaser@3.86.0/dist/phaser.min.js`
- Three.js 0.187.0：`https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js`（0.187.0 套件內沒有 three.module.min.js）

## 規則

- 免註冊、免儲存，收集狀態只放在記憶體，重新整理就重置。
- 答錯可以重答，沒有時間壓力。
- 地圖、店家、微生物目前都是程式繪製，正式美術圖確認後放在 `assets/`。
- 微生物說明為一般知識說明，非引用文獻；正式發布前請食品微生物專業教師再檢查一次。
