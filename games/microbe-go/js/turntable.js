/* Microbe GO：3D 小轉盤（Three.js 0.187.0）
 * 只有在收集卡片打開時才載入 Three.js，平常不佔首屏載入。
 * 五隻微生物各有造型與動作：
 *   BUBU 酵母（圓球加出芽）彈跳；YOYO 桿菌轉圈；KOJI 黴菌（孢子球加菌絲柄）全身扭動；
 *   PICKY 成對短桿菌左右搖擺；VIVI 桿菌旋轉跳躍。
 * 0.187.0 套件沒有 three.module.min.js，請引用 three.module.js（2026-12-04 確認）。
 */
window.MicrobeTurntable = (function () {
  var renderer = null, rafId = null;

  function dispose() {
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    if (renderer) { renderer.dispose(); renderer = null; }
  }

  function face(T, group, z, y, spread) {
    var eyeMat = new T.MeshBasicMaterial({ color: 0x111111 });
    var eyeGeo = new T.SphereGeometry(0.09, 16, 12);
    [-1, 1].forEach(function (s) {
      var e = new T.Mesh(eyeGeo, eyeMat); e.position.set(s * spread, y, z); group.add(e);
      var hl = new T.Mesh(new T.SphereGeometry(0.03, 8, 8), new T.MeshBasicMaterial({ color: 0xffffff }));
      hl.position.set(s * spread + 0.03, y + 0.03, z + 0.07); group.add(hl);
    });
    var blush = new T.MeshBasicMaterial({ color: 0xff8fa3, transparent: true, opacity: 0.6 });
    [-1, 1].forEach(function (s) {
      var b = new T.Mesh(new T.CircleGeometry(0.1, 20), blush); b.position.set(s * (spread + 0.18), y - 0.16, z - 0.02); group.add(b);
    });
  }
  function mat(T, c) { return new T.MeshStandardMaterial({ color: c, roughness: 0.5 }); }
  function rod(T, c, len) {
    var g = T.CapsuleGeometry ? new T.CapsuleGeometry(0.55, len, 8, 24) : new T.CylinderGeometry(0.55, 0.55, len + 1.1, 24);
    return new T.Mesh(g, mat(T, c));
  }

  function build(T, m) {
    var group = new T.Group();
    if (m.shape === "yeast") {
      group.add(new T.Mesh(new T.SphereGeometry(1, 48, 32), mat(T, m.color)));
      var bud = new T.Mesh(new T.SphereGeometry(0.45, 32, 24), mat(T, 0xe8a93c)); bud.position.set(0.55, 0.75, 0.45); group.add(bud);
      face(T, group, 0.93, 0.2, 0.35);
    } else if (m.shape === "mold") {
      var head = new T.Mesh(new T.SphereGeometry(0.85, 40, 28), mat(T, m.color)); head.position.y = 0.35; group.add(head);
      for (var i = 0; i < 26; i++) {
        var sp = new T.Mesh(new T.SphereGeometry(0.16, 12, 10), mat(T, 0xc7e39a));
        var a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI * 0.55;
        sp.position.set(Math.sin(b) * Math.cos(a) * 0.9, 0.35 + Math.cos(b) * 0.9, Math.sin(b) * Math.sin(a) * 0.9);
        group.add(sp);
      }
      var stalk = new T.Mesh(new T.CylinderGeometry(0.18, 0.24, 1.1, 16), mat(T, 0x6e9a3c)); stalk.position.y = -0.75; group.add(stalk);
      face(T, group, 0.8, 0.35, 0.3);
    } else if (m.shape === "pair") {
      var a1 = rod(T, m.color, 0.9); a1.rotation.z = Math.PI / 2; a1.position.set(-0.75, 0, 0); group.add(a1);
      var a2 = rod(T, m.color, 0.9); a2.rotation.z = Math.PI / 2; a2.position.set(0.75, 0, 0); group.add(a2);
      face(T, group, 0.52, 0.12, 0.26);
    } else {
      var r = rod(T, m.color, 1.3); group.add(r);
      face(T, group, 0.52, 0.35, 0.22);
      var tail = new T.Mesh(new T.TorusGeometry(0.35, 0.05, 8, 24, Math.PI * 1.4), mat(T, 0xff8fb1)); tail.position.set(0, -1.35, 0); group.add(tail);
    }
    return group;
  }

  function animateFor(m, g, t) {
    switch (m.anim) {
      case "bounce": g.position.y = Math.abs(Math.sin(t * 4)) * 0.45 - 0.15; g.scale.set(1 + 0.05 * Math.sin(t * 8), 1 - 0.05 * Math.sin(t * 8), 1); g.rotation.y = t * 0.6; break;
      case "spin": g.rotation.y = t * 3; g.rotation.z = 0.25 * Math.sin(t * 2); break;
      case "wiggle": g.rotation.z = 0.28 * Math.sin(t * 18); g.rotation.y = 0.4 * Math.sin(t * 3); break;
      case "sway": g.rotation.z = 0.4 * Math.sin(t * 4); g.position.x = 0.35 * Math.sin(t * 4); g.rotation.y = 0.3 * Math.sin(t * 2); break;
      default: g.rotation.y = t * 4; g.position.y = Math.max(0, Math.sin(t * 3)) * 0.6 - 0.1; break;
    }
  }

  function show(canvas, microbe) {
    if (!canvas) return Promise.resolve(false);
    dispose();
    var load = window.__threePromise;
    if (!load) {
      load = import("https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js");
      window.__threePromise = load;
    }
    return load.then(function (T) {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      var w = canvas.clientWidth || 220, h = canvas.clientHeight || 220;
      renderer.setSize(w, h, false);
      var scene = new T.Scene();
      var camera = new T.PerspectiveCamera(40, w / h, 0.1, 100);
      camera.position.set(0, 0.4, 4.6); camera.lookAt(0, 0, 0);
      scene.add(new T.AmbientLight(0xffffff, 1.15));
      var dir = new T.DirectionalLight(0xffffff, 1.6); dir.position.set(2, 3, 4); scene.add(dir);
      var g = build(T, microbe);
      scene.add(g);
      var t0 = performance.now();
      var loop = function () {
        rafId = requestAnimationFrame(loop);
        animateFor(microbe, g, (performance.now() - t0) / 1000);
        renderer.render(scene, camera);
      };
      loop();
      return true;
    }).catch(function () { return false; });
  }

  return { show: show, dispose: dispose };
})();
