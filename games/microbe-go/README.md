# Microbe GO 原型第一版

## 這是什麼

THU FOODVERSE 招生遊戲之三，Microbe GO 微生物收集，第一版原型。
只做一隻微生物、一家店：包包 BUBU（麵包酵母菌，*Saccharomyces cerevisiae*）加麵包店。
點一下地圖上的麵包店就能收集，卡片上有一個用 Three.js 慢慢轉的 3D BUBU。

## 怎麼跑

上線後網址：`https://bill24-maker.github.io/mobile-site/games/microbe-go/`
本機測試：`python3 -m http.server` 後開 `http://localhost:8000/games/microbe-go/`。
直接用檔案總管點開 index.html 也能跑，但 Three.js 的轉盤需要經過 HTTP 才能動態載入，
所以本機測試請用上面的指令，不要直接開檔案。

## 檔案

| 檔案 | 說明 |
| --- | --- |
| `index.html` | 遊戲頁面本體，含底部導覽列 |
| `css/style.css` | 頁面樣式，色彩照設計文件：#FFFFFF、#E30613、#111111、#F2F2F2 |
| `js/data.js` | 微生物與店家資料，第一版只有 BUBU 與麵包店 |
| `js/main.js` | Phaser 3.86.0 主程式，地圖與互動 |
| `js/turntable.js` | Three.js 0.187.0 小轉盤，只在開卡片時載入 |
| `assets/` | 目前沒有圖片檔，美術都是程式畫的佔位圖 |

## 版本來源（都已固定版本號）

- Phaser 3.86.0：`https://cdn.jsdelivr.net/npm/phaser@3.86.0/dist/phaser.min.js`
- Three.js 0.187.0：`https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js`

## 規則

- 免註冊、免儲存，收集狀態只放在記憶體，重新整理就重置。
- 佔位圖：地圖、店家、BUBU 都是程式畫的，正式美術圖等確認後再換。
- 3D 只有卡片上的小轉盤，平常不載入 Three.js。

## 首頁要另外改的地方（不在這一版裡面）

首頁 `index.html` 需要加一個 `#games` 區塊與導覽連結，建議放在 `#demos` 區塊之後：

```html
<section class="sect" id="games">
  <h2>玩科學</h2>
  <a href="games/microbe-go/">Microbe GO 微生物收集</a>
</section>
```

底部導覽列的「玩科學」目前先連到 `#demos`，等 `#games` 區塊加上去之後再改連 `#games`。

## 下一步

1. 這個原型確認後，加其餘四隻微生物與四家店（學名與注意事項寫在 `js/data.js` 的註解裡）。
2. 換正式美術圖（BUBU、地圖、其餘角色）。
3. 首頁加上 `#games` 區塊。
4. 遊戲一與遊戲二依同一架構接著做。

## 授權與來源

程式碼依本 repo 授權。微生物學名與食品對應寫法依 THU FOODVERSE 企劃書，
BUBU 的說明文字為原型撰寫的科普文字，非引用文獻。
