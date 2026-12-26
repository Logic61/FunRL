/* Detachable-Body RL — Interactive Viewer Controller */
(function () {
  const DATA = window.DETACH_DATA;
  const wrap = document.getElementById("canvas-wrap");

  const DESCS = {
    rocket_jump: "悬崖高 2.25m，完整身体最多跳 1.85m 绝对上不去。RL 学会在起跳后凌空抛弃重型双腿与中段躯干，靠二级火箭反冲把小脑袋送上崖顶！",
    limb_throw: "深渊对面 3.55m 处有红色铜锣开关，手臂仅长 1.1m 绝对够不着。RL 学会甩圆胳膊在最佳仰角断开肘部磁吸，把拳套前臂当链球砸向开关！",
    dual_plates: "A、B 两个压力机关相距 2.1m，必须同时压住才能通关。RL 学会把重型后背模块卸在 A 机关上，轻装单躯干蹦去踩 B 机关！",
  };

  const CAMERAS = {
    rocket_jump: { pos: [1.1, 2.1, 6.2], target: [1.0, 1.25, 0] },
    limb_throw:  { pos: [1.9, 1.8, 5.6], target: [1.85, 0.85, 0] },
    dual_plates: { pos: [1.7, 1.7, 5.4], target: [1.65, 0.45, 0] },
  };

  // Three.js setup
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  wrap.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef2f7);
  scene.fog = new THREE.Fog(0xeef2f7, 14, 30);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 60);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.85));
  const sun = new THREE.DirectionalLight(0xfffbeb, 0.95);
  sun.position.set(4, 9, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -6; sun.shadow.camera.right = 6;
  sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6;
  sun.shadow.bias = -0.0015;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  // Z-up MuJoCo world container
  const mjWorld = new THREE.Group();
  mjWorld.rotation.x = -Math.PI / 2;
  scene.add(mjWorld);

  // Spark particle pool (in mjWorld coordinates)
  const sparks = [];
  function spawnBurst(pos, colorHex = 0x22d3ee) {
    const geo = new THREE.SphereGeometry(0.035, 8, 8);
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 }));
      m.position.set(pos[0], pos[1], pos[2]);
      const th = Math.random() * Math.PI * 2;
      const ph = (Math.random() - 0.3) * Math.PI;
      const spd = 1.2 + Math.random() * 2.4;
      mjWorld.add(m);
      sparks.push({
        mesh: m,
        vx: Math.cos(th) * Math.cos(ph) * spd,
        vy: Math.sin(th) * Math.cos(ph) * spd,
        vz: Math.sin(ph) * spd + 1.0,
        life: 0.55,
      });
    }
  }

  function clearSparks() {
    while (sparks.length) mjWorld.remove(sparks.pop().mesh);
  }

  // Orbit camera drag
  let camTheta = 0, camPhi = 0.18, camDist = 5.2, camTarget = new THREE.Vector3(1, 0.9, 0);
  let dragging = false, lastX = 0, lastY = 0;
  renderer.domElement.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
  window.addEventListener("pointerup", () => { dragging = false; });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    camTheta -= (e.clientX - lastX) * 0.006;
    camPhi = Math.max(-0.2, Math.min(1.15, camPhi + (e.clientY - lastY) * 0.005));
    lastX = e.clientX; lastY = e.clientY;
  });
  renderer.domElement.addEventListener("wheel", (e) => {
    camDist = Math.max(2.5, Math.min(11, camDist + e.deltaY * 0.004));
  }, { passive: true });

  function updateCamera() {
    camera.position.set(
      camTarget.x + camDist * Math.sin(camTheta) * Math.cos(camPhi),
      camTarget.y + camDist * Math.sin(camPhi),
      camTarget.z + camDist * Math.cos(camTheta) * Math.cos(camPhi)
    );
    camera.lookAt(camTarget);
  }

  // State
  const names = Object.keys(DATA.challenges);
  let curChallenge = names[0];
  let curMode = "detach";
  let curSceneObj = null;
  let playing = true;
  let speed = 1.0;
  let frameFloat = 0;
  let firedEvents = new Set();
  let toastTimer = null;

  const tabsEl = document.getElementById("challenge-tabs");
  const descEl = document.getElementById("challenge-desc");
  const statsEl = document.getElementById("stats-row");
  const verdictEl = document.getElementById("verdict-pill");
  const scrubber = document.getElementById("scrubber");
  const timeLabel = document.getElementById("time-label");
  const btnPlay = document.getElementById("btn-play");
  const toastEl = document.getElementById("event-toast");

  function showToast(text, isHit = false) {
    toastEl.textContent = text;
    toastEl.className = "toast show" + (isHit ? " hit" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.className = "toast"; }, 1200);
  }

  function buildTabs() {
    tabsEl.innerHTML = "";
    names.forEach((n) => {
      const btn = document.createElement("button");
      btn.className = "tab-btn" + (n === curChallenge ? " active" : "");
      btn.textContent = DATA.challenges[n].title;
      btn.onclick = () => loadChallenge(n, curMode);
      tabsEl.appendChild(btn);
    });
  }

  function loadChallenge(name, mode) {
    curChallenge = name;
    curMode = mode;
    window.location.hash = name;
    buildTabs();

    document.querySelectorAll(".mode-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.mode === mode);
    });

    while (mjWorld.children.length) mjWorld.remove(mjWorld.children[0]);
    clearSparks();
    curSceneObj = window.DetachScene.buildChallengeScene(name, mjWorld);

    const cam = CAMERAS[name];
    camTarget.set(cam.target[0], cam.target[1], cam.target[2]);
    camDist = cam.pos[2];
    camTheta = 0.08;
    camPhi = 0.16;

    const ch = DATA.challenges[name];
    const md = ch.modes[mode];
    descEl.textContent = DESCS[name] || "";

    const chips = [];
    if (name === "rocket_jump") {
      chips.push(`最高点 <b>${md.stats.max_z}m</b> (悬崖 2.25m)`);
      chips.push(`分离次数 <b>${md.detached.filter(Boolean).length}/2</b>`);
    } else if (name === "limb_throw") {
      chips.push(`最近距铜锣 <b>${md.stats.min_dist}m</b>`);
      chips.push(`铜锣摆幅 <b>${md.stats.max_gong_deg}°</b>`);
    } else if (name === "dual_plates") {
      chips.push(`后背落点 <b>${md.stats.pack_x}m</b> (A:1.05m)`);
      chips.push(`前躯落点 <b>${md.stats.front_x}m</b> (B:3.15m)`);
      chips.push(`双压保持 <b>${md.stats.both_hold_s}s</b>`);
    }
    statsEl.innerHTML = chips.map((c) => `<span class="stat-chip">${c}</span>`).join("");

    verdictEl.className = "verdict " + (md.success ? "ok" : "fail");
    verdictEl.textContent = md.success
      ? "✓ DT/4 物理验证通关 · 真实动量守恒"
      : (mode === "intact" ? "✗ 禁止自拆：物理极限无法通关" : "✗ 未通关");

    frameFloat = 0;
    firedEvents.clear();
    scrubber.max = Math.max(0, md.frames.length - 1);
    scrubber.value = 0;
    applyFrame(0);
  }

  function applyFrame(idx) {
    const md = DATA.challenges[curChallenge].modes[curMode];
    if (!md || !md.frames.length) return;
    const f = md.frames[Math.max(0, Math.min(idx, md.frames.length - 1))];
    const flags = f[0];
    const bnames = md.body_names;

    for (let i = 0; i < bnames.length; i++) {
      const mesh = curSceneObj.bodies[bnames[i]];
      const p = f[i + 1];
      if (!mesh || !p) continue;
      mesh.position.set(p[0], p[1], p[2]);
      // MuJoCo quat is [w, x, y, z]; Three.js is (x, y, z, w)
      mesh.quaternion.set(p[4], p[5], p[6], p[3]);
    }

    const sp = curSceneObj.specials;
    if (curChallenge === "rocket_jump") {
      if (sp.ring1) sp.ring1.visible = !!flags[0];
      if (sp.ring2) sp.ring2.visible = !!flags[1];
    } else if (curChallenge === "limb_throw") {
      if (sp.ring1) sp.ring1.visible = !!flags[0];
      if (sp.gongMat) {
        sp.gongMat.color.setHex(flags[1] ? 0x22c55e : 0xef4444);
        sp.gongMat.emissive.setHex(flags[1] ? 0x15803d : 0x991b1b);
      }
    } else if (curChallenge === "dual_plates") {
      if (sp.ring1) sp.ring1.visible = !!flags[0];
      if (sp.plateAMat) {
        sp.plateAMat.color.setHex(flags[1] ? 0x22c55e : 0xf97316);
        sp.plateAMat.emissive.setHex(flags[1] ? 0x15803d : 0xc2410c);
      }
      if (sp.plateBMat) {
        sp.plateBMat.color.setHex(flags[2] ? 0x22c55e : 0xf97316);
        sp.plateBMat.emissive.setHex(flags[2] ? 0x15803d : 0xc2410c);
      }
    }

    const t = idx / DATA.fps;
    const total = (md.frames.length - 1) / DATA.fps;
    timeLabel.textContent = `${t.toFixed(2)} / ${total.toFixed(2)}s`;
    scrubber.value = idx;

    // Trigger burst effects on events
    md.events.forEach((ev, ei) => {
      if (!firedEvents.has(ei) && t >= ev.t) {
        firedEvents.add(ei);
        if (ev.type === "detach") {
          spawnBurst(ev.pos, 0x22d3ee);
          const lbl = ev.id === "weld_s1_s2" ? "⚡ 一级火箭分离！" :
                      ev.id === "weld_s2_s3" ? "⚡ 二级火箭分离！" :
                      ev.id === "weld_elbow" ? "⚡ 肘部断开 · 甩飞拳套！" :
                      "⚡ 卸下后背压住 A 机关！";
          showToast(lbl, false);
        } else if (ev.type === "gong_hit") {
          spawnBurst(ev.pos, 0x22c55e);
          showToast("🎯 命中铜锣开关！", true);
        }
      }
    });
  }

  // Controls
  document.querySelectorAll(".mode-btn").forEach((b) => {
    b.onclick = () => loadChallenge(curChallenge, b.dataset.mode);
  });
  btnPlay.onclick = () => { playing = !playing; btnPlay.textContent = playing ? "⏸" : "▶"; };
  document.getElementById("btn-replay").onclick = () => { frameFloat = 0; firedEvents.clear(); clearSparks(); playing = true; btnPlay.textContent = "⏸"; };
  scrubber.oninput = () => { frameFloat = Number(scrubber.value); firedEvents.clear(); applyFrame(Math.floor(frameFloat)); };
  document.querySelectorAll(".spd-btn").forEach((b) => {
    b.onclick = () => {
      speed = Number(b.dataset.spd);
      document.querySelectorAll(".spd-btn").forEach((x) => x.classList.toggle("active", x === b));
    };
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const initHash = window.location.hash.replace("#", "");
  loadChallenge(names.includes(initHash) ? initHash : names[0], "detach");
  window.addEventListener("hashchange", () => {
    const h = window.location.hash.replace("#", "");
    if (names.includes(h) && h !== curChallenge) loadChallenge(h, curMode);
  });

  let lastTs = performance.now();
  function tick(ts) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    const md = DATA.challenges[curChallenge].modes[curMode];
    if (playing && md && md.frames.length > 1) {
      frameFloat += dt * DATA.fps * speed;
      if (frameFloat >= md.frames.length - 1) {
        frameFloat = 0;
        firedEvents.clear();
        clearSparks();
      }
      applyFrame(Math.floor(frameFloat));
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        mjWorld.remove(s.mesh);
        sparks.splice(i, 1);
      } else {
        s.vz -= 9.8 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        s.mesh.material.opacity = s.life / 0.55;
      }
    }

    updateCamera();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);
})();
