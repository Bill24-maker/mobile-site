/* Microbe GO 原型第一版：Phaser 3.86.0 主程式
 * 2D 為主，地圖、店家、微生物都是 Phaser 畫的佔位圖。
 * 不用任何儲存，收集狀態只放在記憶體，重新整理就重置。
 */
(function () {
  var DATA = window.MICROBE_GO_DATA;
  var collected = {};
  var collectedCount = 0;

  var config = {
    type: Phaser.AUTO,
    parent: "game",
    width: 390,
    height: 620,
    backgroundColor: "#f2f2f2",
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: { preload: preload, create: create }
  };

  function preload() {}

  function drawBubu(graphics, x, y, scale) {
    scale = scale || 1;
    graphics.fillStyle(0xf2c14e, 1);
    graphics.fillCircle(x, y, 34 * scale);
    graphics.fillStyle(0xe8a93c, 1);
    graphics.fillCircle(x + 20 * scale, y - 24 * scale, 15 * scale);
    graphics.fillStyle(0x111111, 1);
    graphics.fillCircle(x - 12 * scale, y - 6 * scale, 4 * scale);
    graphics.fillCircle(x + 12 * scale, y - 6 * scale, 4 * scale);
    graphics.lineStyle(2 * scale, 0x111111, 1);
    graphics.beginPath();
    graphics.arc(x, y + 6 * scale, 12 * scale, 0.15 * Math.PI, 0.85 * Math.PI);
    graphics.strokePath();
  }

  function create() {
    var scene = this;
    // 地面與道路
    scene.add.rectangle(195, 310, 390, 620, 0xf2f2f2);
    scene.add.rectangle(195, 470, 390, 90, 0xd9d9d9);
    scene.add.rectangle(195, 470, 390, 4, 0xffffff);
    // 樹
    scene.add.circle(60, 120, 26, 0x7fb069);
    scene.add.rectangle(60, 150, 8, 24, 0x8a5a2b);
    scene.add.circle(340, 110, 22, 0x7fb069);
    scene.add.rectangle(340, 136, 8, 22, 0x8a5a2b);
    // 麵包店
    var shop = DATA.shops[0];
    var shopBox = scene.add.rectangle(shop.x, shop.y, 220, 170, 0xffffff);
    shopBox.setStrokeStyle(3, 0x111111);
    scene.add.rectangle(shop.x, shop.y - 85, 220, 34, 0xe30613);
    scene.add.text(shop.x, shop.y - 85, "麵包店", {
      fontFamily: "'Noto Sans TC', sans-serif",
      fontSize: "22px",
      fontStyle: "900",
      color: "#ffffff"
    }).setOrigin(0.5);
    scene.add.rectangle(shop.x, shop.y + 18, 120, 64, 0xf2f2f2);
    scene.add.rectangle(shop.x, shop.y + 18, 120, 64).setStrokeStyle(2, 0x111111);
    scene.add.text(shop.x, shop.y + 18, "BREAD", {
      fontFamily: "'Inter', sans-serif",
      fontSize: "18px",
      fontStyle: "700",
      color: "#111111"
    }).setOrigin(0.5);
    scene.add.text(shop.x, shop.y + 118, "點一下，進店看看", {
      fontFamily: "'Noto Sans TC', sans-serif",
      fontSize: "16px",
      color: "#111111"
    }).setOrigin(0.5);
    // 店裡的 BUBU 剪影（未收集前以問號表示）
    var hint = scene.add.text(shop.x, shop.y - 38, "?", {
      fontFamily: "'Inter', sans-serif",
      fontSize: "40px",
      fontStyle: "900",
      color: "#e30613"
    }).setOrigin(0.5);
    // 點擊區
    var zone = scene.add.zone(shop.x, shop.y, 220, 170).setInteractive({ useHandCursor: true });
    zone.on("pointerdown", function () {
      if (collected.bubu) return;
      collected.bubu = true;
      collectedCount = 1;
      updateProgress();
      hint.setVisible(false);
      var g = scene.add.graphics();
      drawBubu(g, shop.x, shop.y - 38, 0.9);
      scene.tweens.add({
        targets: shopBox,
        scaleX: 1.03,
        scaleY: 1.03,
        duration: 120,
        yoyo: true
      });
      openCard();
    });
    scene.add.text(195, 560, "第一版只有一家店", {
      fontFamily: "'Noto Sans TC', sans-serif",
      fontSize: "15px",
      color: "#666666"
    }).setOrigin(0.5);
    scene.add.text(195, 584, "其餘四家店等這一版確認後再加", {
      fontFamily: "'Noto Sans TC', sans-serif",
      fontSize: "15px",
      color: "#666666"
    }).setOrigin(0.5);
  }

  function updateProgress() {
    document.getElementById("progress-count").textContent = String(collectedCount);
    document.getElementById("progress-hint").textContent =
      collectedCount > 0 ? "已經收集到包包 BUBU" : "還沒收集到任何微生物";
  }

  function openCard() {
    var overlay = document.getElementById("card-overlay");
    overlay.hidden = false;
    document.body.style.overflow = "hidden";
    var canvas = document.getElementById("turntable");
    window.MicrobeTurntable.show(canvas).then(function (ok) {
      if (!ok) {
        var ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#f2c14e";
          ctx.beginPath();
          ctx.arc(110, 110, 70, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#111111";
          ctx.font = "16px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("3D 顯示不支援，改用平面圖", 110, 200);
        }
      }
    });
  }

  function closeCard() {
    document.getElementById("card-overlay").hidden = true;
    document.body.style.overflow = "";
    window.MicrobeTurntable.dispose();
    if (collectedCount >= 1) {
      var toast = document.getElementById("toast");
      toast.hidden = false;
      setTimeout(function () { toast.hidden = true; }, 3500);
    }
  }

  document.getElementById("card-close").addEventListener("click", closeCard);
  document.getElementById("card-done").addEventListener("click", closeCard);
  document.getElementById("card-overlay").addEventListener("click", function (e) {
    if (e.target === this) closeCard();
  });

  new Phaser.Game(config);
})();
