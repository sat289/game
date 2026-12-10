window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.TVs = (function() {
  const TV_POSITIONS = [
    { x: 520, y: 185, label: "PF-1" },
    { x: 760, y: 185, label: "PF-2" },
    { x: 430, y: 138, label: "DEP"  },
    { x: 960, y: 138, label: "ARR"  }
  ];

  const screens = [];
  let lastDrawSec = -1;

  function makeLedCanvas(label, code, statusText) {
    const cv = document.createElement("canvas");
    cv.width = 256; cv.height = 96;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#042f2e";
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = "#14b8a6";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.fillStyle = "#4ade80";
    ctx.font = "bold 28px monospace";
    ctx.fillText(label + " " + code, 16, 42);
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 22px monospace";
    ctx.fillText(statusText, 16, 76);
    return cv;
  }

  function init3D(scene) {
    const S = window.RailTycoon.Sites;
    const g = new THREE.Group();
    scene.add(g);

    const caseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 });
    TV_POSITIONS.forEach((tv, idx) => {
      const p = S.to3D(tv.x, tv.y, 0);
      const grp = new THREE.Group();
      grp.position.set(p.x, 2.35, p.z);

      const casing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.25, 0.25), caseMat);
      casing.castShadow = true;
      grp.add(casing);

      const cv = makeLedCanvas(tv.label, "20833", "ON TIME");
      const tex = new THREE.CanvasTexture(cv);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(3.1, 1.02),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      screen.position.z = 0.14;
      grp.add(screen);

      g.add(grp);
      screens.push({ grp, idx, tv, cv, tex });
    });
  }

  function update3D(state, timeSec) {
    const step = Math.floor(timeSec * 1.5);
    if (step === lastDrawSec) return;
    lastDrawSec = step;
    const code = window.RailTycoon.Trains ? window.RailTycoon.Trains.getActiveDisplayCode(state) : "20833";
    const statusText = step % 2 === 0 ? "ON TIME" : "BOARDING";

    screens.forEach(s => {
      s.grp.visible = state.rooms.waiting.unlocked && !(s.idx === 1 && state.rooms.waiting.level < 2);
      const ctx = s.cv.getContext("2d");
      ctx.fillStyle = "#042f2e";
      ctx.fillRect(0, 0, 256, 96);
      ctx.strokeStyle = "#14b8a6";
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, 248, 88);
      ctx.fillStyle = step % 2 === 0 ? "#4ade80" : "#38bdf8";
      ctx.font = "bold 28px monospace";
      ctx.fillText(s.tv.label + " " + code, 16, 42);
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 22px monospace";
      ctx.fillText(statusText, 16, 76);
      s.tex.needsUpdate = true;
    });
  }

  return { init3D, update3D };
})();
