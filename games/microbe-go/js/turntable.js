/* Microbe GO：3D 小轉盤（Three.js 0.187.0）
 * 只有在收集卡片打開時才載入 Three.js，平常不佔首屏載入。
 * 模型是程式畫的佔位品：一個主球體加一個出芽小球，代表酵母菌出芽。
 * 正式版換成美術模型時，只要改 buildBubu() 裡面的幾何形狀。
 */
window.MicrobeTurntable = (function () {
  var renderer = null;
  var rafId = null;
  var three = null;

  function dispose() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (renderer) {
      renderer.dispose();
      renderer = null;
    }
    three = null;
  }

  function buildBubu(T) {
    var group = new T.Group();
    var bodyMat = new T.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.55 });
    var body = new T.Mesh(new T.SphereGeometry(1, 48, 32), bodyMat);
    group.add(body);
    var bud = new T.Mesh(
      new T.SphereGeometry(0.45, 32, 24),
      new T.MeshStandardMaterial({ color: 0xe8a93c, roughness: 0.55 })
    );
    bud.position.set(0.55, 0.75, 0.45);
    group.add(bud);
    var eyeMat = new T.MeshBasicMaterial({ color: 0x111111 });
    var eyeGeo = new T.SphereGeometry(0.09, 16, 12);
    var eyeL = new T.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.35, 0.25, 0.92);
    var eyeR = new T.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.35, 0.25, 0.92);
    group.add(eyeL);
    group.add(eyeR);
    return group;
  }

  function show(canvas) {
    if (!canvas) return Promise.resolve(false);
    if (renderer) return Promise.resolve(true);
    var load = window.__threePromise;
    if (!load) {
      load = import("https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js");
      window.__threePromise = load;
    }
    return load.then(function (T) {
      three = T;
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      var w = canvas.clientWidth || 220;
      var h = canvas.clientHeight || 220;
      renderer.setSize(w, h, false);
      var scene = new T.Scene();
      var camera = new T.PerspectiveCamera(40, w / h, 0.1, 100);
      camera.position.set(0, 0.4, 4.2);
      camera.lookAt(0, 0, 0);
      scene.add(new T.AmbientLight(0xffffff, 1.1));
      var dir = new T.DirectionalLight(0xffffff, 1.6);
      dir.position.set(2, 3, 4);
      scene.add(dir);
      var bubu = buildBubu(T);
      scene.add(bubu);
      var animate = function () {
        rafId = requestAnimationFrame(animate);
        bubu.rotation.y += 0.012;
        renderer.render(scene, camera);
      };
      animate();
      return true;
    }).catch(function () {
      return false;
    });
  }

  return { show: show, dispose: dispose };
})();
