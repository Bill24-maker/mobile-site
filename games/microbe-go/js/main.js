/* Microbe GO：Phaser 3.86.0 主程式（2026-12-04 五店五菌版）
 * 流程：點店家 → 回答一題（答錯可重答）→ 全螢幕收集特效 → 3D 圖鑑卡 → 收齊五隻出現結算。
 * 不用任何儲存，收集狀態只放在記憶體，重新整理就重置。
 */
(function () {
  var DATA = window.MICROBE_GO_DATA;
  var SND = window.MicrobeSound;
  var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var collected = {};
  var count = 0;
  var scene = null;
  var shopViews = {};
  var current = null;
  var tapBlockUntil = 0;
  function overlayOpen() {
    return !document.getElementById("quiz-overlay").hidden || !document.getElementById("card-overlay").hidden ||
           !document.getElementById("burst").hidden || !document.getElementById("finale").hidden;
  }

  function microbeOf(id) { for (var i = 0; i < DATA.microbes.length; i++) if (DATA.microbes[i].id === id) return DATA.microbes[i]; return null; }
  function $(id) { return document.getElementById(id); }
  var TXT = { fontFamily: "'Noto Sans TC', 'PingFang TC', sans-serif" };
  function txt(o) { var r = {}; for (var k in TXT) r[k] = TXT[k]; for (var k2 in o) r[k2] = o[k2]; return r; }

  /* ---------- 地圖 ---------- */
  function drawFace(g, x, y, r, color) {
    g.fillStyle(color, 1); g.fillCircle(x, y, r);
    g.fillStyle(0x111111, 1); g.fillCircle(x - r * 0.35, y - r * 0.15, r * 0.13); g.fillCircle(x + r * 0.35, y - r * 0.15, r * 0.13);
    g.fillStyle(0xff8fa3, 0.8); g.fillCircle(x - r * 0.55, y + r * 0.2, r * 0.14); g.fillCircle(x + r * 0.55, y + r * 0.2, r * 0.14);
    g.lineStyle(Math.max(2, r * 0.08), 0x111111, 1); g.beginPath(); g.arc(x, y + r * 0.12, r * 0.3, 0.15 * Math.PI, 0.85 * Math.PI); g.strokePath();
  }

  function create() {
    scene = this;
    var s = scene;
    s.add.rectangle(195, 310, 390, 620, 0xfdf6ec);
    // 草地塊與道路
    s.add.rectangle(195, 264, 26, 520, 0xe2ddd3);
    s.add.rectangle(195, 264, 390, 26, 0xe2ddd3);
    s.add.rectangle(195, 436, 390, 26, 0xe2ddd3);
    for (var i = 0; i < 12; i++) s.add.rectangle(195, 20 + i * 44, 4, 18, 0xffffff);
    // 樹與花
    [[22, 92], [368, 96], [22, 262], [368, 268], [30, 452], [360, 452], [60, 596], [330, 596]].forEach(function (p, k) {
      var tree = s.add.circle(p[0], p[1], 17, k % 2 ? 0x8cc76b : 0x74b85b);
      s.add.rectangle(p[0], p[1] + 20, 6, 14, 0x9b6a3c);
      if (!RM) s.tweens.add({ targets: tree, scale: 1.08, duration: 1400 + k * 90, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    });
    [[70, 600], [120, 612], [270, 610], [320, 600], [195, 600]].forEach(function (p, k) {
      s.add.circle(p[0], p[1], 6, [0xff8fb1, 0xffd43b, 0xff6b6b, 0x74c0fc, 0xb197fc][k]);
    });
    s.add.text(195, 26, "東海食科小鎮", txt({ fontSize: "20px", fontStyle: "900", color: "#e30613" })).setOrigin(0.5);

    DATA.shops.forEach(function (shop) { buildShop(s, shop); });
  }

  function buildShop(s, shop) {
    var c = s.add.container(shop.x, shop.y);
    var shadow = s.add.ellipse(0, 58, 140, 18, 0x000000, 0.12);
    var body = s.add.rectangle(0, 12, 138, 92, 0xffffff).setStrokeStyle(3, 0x111111);
    var awning = s.add.graphics();
    awning.fillStyle(shop.color, 1); awning.fillRect(-74, -52, 148, 26);
    for (var k = 0; k < 6; k++) { awning.fillStyle(0xffffff, 0.85); awning.fillRect(-74 + k * 26 + 13, -52, 13, 26); }
    awning.lineStyle(3, 0x111111, 1); awning.strokeRect(-74, -52, 148, 26);
    var name = s.add.text(0, -70, shop.name, txt({ fontSize: "15px", fontStyle: "900", color: "#111111", backgroundColor: "#ffffff", padding: { x: 6, y: 2 } })).setOrigin(0.5);
    var icon = s.add.text(-30, 20, shop.icon, { fontSize: "34px" }).setOrigin(0.5);
    var door = s.add.rectangle(34, 30, 34, 54, 0xf2f2f2).setStrokeStyle(2, 0x111111);
    var bubble = s.add.container(46, -20);
    var bub = s.add.circle(0, 0, 17, 0xe30613);
    var q = s.add.text(0, 0, "?", txt({ fontSize: "22px", fontStyle: "900", color: "#ffffff" })).setOrigin(0.5);
    bubble.add([bub, q]);
    var faceG = s.add.graphics(); faceG.setVisible(false);
    c.add([shadow, body, awning, door, icon, name, bubble, faceG]);
    var hit = s.add.zone(shop.x, shop.y - 8, 156, 146).setInteractive({ useHandCursor: true });
    if (!RM) {
      s.tweens.add({ targets: bubble, y: -28, duration: 520, yoyo: true, repeat: -1, ease: "Sine.easeInOut", delay: Math.random() * 400 });
      s.tweens.add({ targets: c, scaleY: 1.02, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut", delay: Math.random() * 600 });
    }
    hit.on("pointerdown", function () {
      if (overlayOpen() || Date.now() < tapBlockUntil) return;   /* taps that pass through an open card must not reopen it */
      SND.unlock();
      if (collected[shop.microbeId]) { SND.tap(); openCard(microbeOf(shop.microbeId), false); return; }
      SND.pop();
      s.tweens.add({ targets: c, scale: 1.12, duration: 110, yoyo: true });
      openQuiz(shop);
    });
    shopViews[shop.id] = { container: c, bubble: bubble, face: faceG };
  }

  function markCollected(shop, m) {
    var v = shopViews[shop.id];
    v.bubble.setVisible(false);
    v.face.clear(); drawFace(v.face, 46, -22, 20, m.color); v.face.setVisible(true);
    if (!RM) scene.tweens.add({ targets: v.face, y: -6, duration: 300, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  /* ---------- 問答 ---------- */
  function openQuiz(shop) {
    var m = microbeOf(shop.microbeId);
    current = { shop: shop, m: m };
    $("quiz-shop").textContent = shop.icon + " " + shop.name + "｜找到 " + m.food + " 裡的微生物";
    $("quiz-q").textContent = m.quiz.q;
    $("quiz-msg").textContent = "";
    var box = $("quiz-opts"); box.innerHTML = "";
    m.quiz.options.forEach(function (opt, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "quiz-opt"; b.textContent = opt;
      b.addEventListener("click", function () { answer(i, b); });
      box.appendChild(b);
    });
    $("quiz-overlay").hidden = false;
    document.body.style.overflow = "hidden";
  }
  function answer(i, btn) {
    var m = current.m;
    if (i === m.quiz.answer) {
      btn.classList.add("ok");
      SND.correct();
      $("quiz-msg").textContent = "答對了！";
      setTimeout(function () {
        $("quiz-overlay").hidden = true;
        collect(current.shop, m);
      }, RM ? 200 : 650);
    } else {
      btn.classList.add("no");
      btn.disabled = true;
      SND.wrong();
      $("quiz-msg").textContent = "差一點，再選一次！";
    }
  }
  $("quiz-leave").addEventListener("click", function () { tapBlockUntil = Date.now() + 400; $("quiz-overlay").hidden = true; document.body.style.overflow = ""; });

  /* ---------- 收集：全螢幕放大、星光花瓣爆開、縮回 ---------- */
  function collect(shop, m) {
    collected[m.id] = true; count++;
    updateProgress();
    markCollected(shop, m);
    SND.collect();
    var burst = $("burst"), blob = $("burst-blob");
    blob.style.background = "radial-gradient(circle at 35% 30%, #ffffff 0%, " + m.css + " 38%, " + m.accent + " 100%)";
    $("burst-text").textContent = m.name + " GET!";
    burst.hidden = false;
    if (!RM) {
      for (var i = 0; i < 26; i++) {
        var p = document.createElement("span");
        p.className = "petal";
        p.textContent = ["✨", "⭐", "🌸", "💖", "✦"][i % 5];
        var ang = (Math.PI * 2 * i) / 26, dist = 140 + Math.random() * 160;
        p.style.setProperty("--dx", Math.cos(ang) * dist + "px");
        p.style.setProperty("--dy", Math.sin(ang) * dist + "px");
        p.style.animationDelay = (0.55 + Math.random() * 0.2) + "s";
        burst.appendChild(p);
      }
    }
    setTimeout(function () {
      burst.hidden = true;
      var ps = burst.querySelectorAll(".petal"); for (var k = 0; k < ps.length; k++) ps[k].remove();
      openCard(m, true);
    }, RM ? 400 : 1900);
  }

  /* ---------- 圖鑑卡 ---------- */
  function openCard(m, fresh) {
    $("card-id").textContent = "NO. " + m.no + " / " + m.food;
    $("card-name").textContent = m.name;
    $("card-sci").textContent = m.sciName;
    $("card-zh").textContent = m.zhName;
    $("card-fact").textContent = m.fact;
    $("card-done").textContent = fresh ? "收進圖鑑" : "關閉";
    $("card-overlay").hidden = false;
    document.body.style.overflow = "hidden";
    var canvas = $("turntable");
    window.MicrobeTurntable.show(canvas, m).then(function (ok) {
      if (!ok) {
        var ctx = canvas.getContext("2d");
        if (ctx) { ctx.fillStyle = m.css; ctx.beginPath(); ctx.arc(110, 110, 70, 0, Math.PI * 2); ctx.fill(); }
      }
    });
  }
  function closeCard() {
    tapBlockUntil = Date.now() + 400;
    $("card-overlay").hidden = true;
    document.body.style.overflow = "";
    window.MicrobeTurntable.dispose();
    if (count >= DATA.microbes.length && $("finale").dataset.shown !== "1") showFinale();
  }

  /* ---------- 收齊結算 ---------- */
  function showFinale() {
    var f = $("finale"); f.dataset.shown = "1";
    var team = $("finale-team"); team.innerHTML = "";
    DATA.microbes.forEach(function (m, i) {
      var d = document.createElement("div"); d.className = "team-m";
      d.innerHTML = '<span class="team-blob" style="background:' + m.css + ';animation-delay:' + (i * 0.12) + 's"><i></i><i></i></span><b></b>';
      d.querySelector("b").textContent = m.name.split(" ")[0];
      team.appendChild(d);
    });
    f.hidden = false;
    document.body.style.overflow = "hidden";
    SND.finale();
  }
  $("again-btn").addEventListener("click", function () {
    collected = {}; count = 0; updateProgress();
    tapBlockUntil = Date.now() + 400;
    $("finale").hidden = true; $("finale").dataset.shown = "";
    document.body.style.overflow = "";
    DATA.shops.forEach(function (shop) {
      var v = shopViews[shop.id];
      v.face.clear(); v.face.setVisible(false); v.bubble.setVisible(true);
    });
  });

  function updateProgress() {
    $("progress-count").textContent = String(count);
    var dots = $("progress-dots").querySelectorAll("i");
    DATA.microbes.forEach(function (m, i) {
      dots[i].style.background = collected[m.id] ? m.css : "";
      dots[i].className = collected[m.id] ? "on" : "";
    });
  }

  $("card-close").addEventListener("click", closeCard);
  $("card-done").addEventListener("click", closeCard);
  $("card-overlay").addEventListener("click", function (e) { if (e.target === this) closeCard(); });
  $("snd-btn").addEventListener("click", function () {
    var v = !SND.isOn(); SND.setOn(v);
    this.textContent = v ? "🔊 音效開" : "🔇 音效關";
    this.setAttribute("aria-pressed", v ? "true" : "false");
  });
  document.addEventListener("pointerdown", function () { SND.unlock(); }, { passive: true, once: true });

  new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    width: 390,
    height: 620,
    backgroundColor: "#fdf6ec",
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: { create: create }
  });
})();
