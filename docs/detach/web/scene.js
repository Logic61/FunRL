/* Detachable-Body RL — Three.js 3D Scene Builder (Z-up MuJoCo -> Y-up Three.js via mjWorld) */
(function () {
  function mat(color, rough = 0.45, metal = 0.12, extra = {}) {
    return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra));
  }

  function addEyes(parent, xOffset, zOffset, scale = 1.0) {
    const white = mat(0xffffff, 0.2, 0.0);
    const pupil = mat(0x0f172a, 0.1, 0.1);
    [-0.045, 0.045].forEach((y) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032 * scale, 14, 12), white);
      eye.position.set(xOffset, y * scale, zOffset);
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.017 * scale, 12, 10), pupil);
      p.position.set(xOffset + 0.024 * scale, y * scale, zOffset);
      parent.add(eye, p);
    });
  }

  function makeBox(sx, sy, sz, material, px = 0, py = 0, pz = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx * 2, sy * 2, sz * 2), material);
    m.position.set(px, py, pz);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function makeCylZ(r, h, material, px = 0, py = 0, pz = 0) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h * 2, 24), material);
    m.rotation.x = Math.PI / 2;
    m.position.set(px, py, pz);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function makeMagRing(r, h, axis = "z") {
    const ringMat = mat(0x22d3ee, 0.2, 0.3, { emissive: 0x06b6d4, emissiveIntensity: 0.7 });
    const g = new THREE.CylinderGeometry(r, r, h * 2, 24);
    const m = new THREE.Mesh(g, ringMat);
    if (axis === "z") m.rotation.x = Math.PI / 2;
    if (axis === "x") m.rotation.z = Math.PI / 2;
    m.castShadow = true;
    return m;
  }

  function buildCheckerFloor(mjWorld, yZ = 0) {
    const canvas = document.createElement("canvas");
    canvas.width = 256; canvas.height = 256;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#e2e8f0"; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(0, 0, 128, 128); ctx.fillRect(128, 128, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 10);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 14),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.02 })
    );
    floor.position.set(1.5, 0, yZ);
    floor.receiveShadow = true;
    mjWorld.add(floor);
  }

  function buildChallengeScene(name, mjWorld) {
    const bodies = {};
    const specials = {};

    if (name === "rocket_jump") {
      buildCheckerFloor(mjWorld, 0);
      // Cliff block: pos (2.05, 0, 1.125), size (1.0, 1.4, 1.125) -> top z=2.25m
      const cliff = makeBox(1.0, 1.4, 1.125, mat(0x475569, 0.75, 0.08), 2.05, 0, 1.125);
      mjWorld.add(cliff);
      // Height stripe at z=2.25m
      const stripe = makeBox(0.02, 1.41, 0.04, mat(0xfacc15, 0.3, 0.1), 1.05, 0, 2.21);
      mjWorld.add(stripe);
      // Goal pad
      const pad = makeCylZ(0.42, 0.014, mat(0x22c55e, 0.3, 0.1, { emissive: 0x16a34a, emissiveIntensity: 0.35 }), 1.95, 0, 2.26);
      mjWorld.add(pad);

      // Bodies
      const s1 = new THREE.Group();
      s1.add(makeBox(0.18, 0.18, 0.14, mat(0xef4444, 0.38, 0.15)));
      mjWorld.add(s1); bodies.stage1 = s1;

      const foot = new THREE.Group();
      foot.add(makeBox(0.12, 0.05, 0.05, mat(0x334155, 0.5, 0.3), 0, -0.11, -0.05));
      foot.add(makeBox(0.12, 0.05, 0.05, mat(0x334155, 0.5, 0.3), 0, 0.11, -0.05));
      mjWorld.add(foot); bodies.s1_foot = foot;

      const sock1 = new THREE.Group();
      const r1 = makeMagRing(0.115, 0.026, "z");
      sock1.add(r1); mjWorld.add(sock1); bodies.sock1 = sock1; specials.ring1 = r1;

      const s2 = new THREE.Group();
      s2.add(makeBox(0.15, 0.15, 0.12, mat(0xf59e0b, 0.35, 0.15)));
      mjWorld.add(s2); bodies.stage2 = s2;

      const sock2 = new THREE.Group();
      const r2 = makeMagRing(0.098, 0.024, "z");
      sock2.add(r2); mjWorld.add(sock2); bodies.sock2 = sock2; specials.ring2 = r2;

      const s3 = new THREE.Group();
      s3.add(makeBox(0.115, 0.115, 0.115, mat(0x38bdf8, 0.28, 0.15)));
      addEyes(s3, 0.11, 0.02, 1.0);
      mjWorld.add(s3); bodies.stage3 = s3;
    }

    if (name === "limb_throw") {
      // Water plane
      const water = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 14),
        mat(0x0284c7, 0.18, 0.15, { transparent: true, opacity: 0.85 })
      );
      water.position.set(2.0, 0, -0.75);
      water.receiveShadow = true;
      mjWorld.add(water);

      mjWorld.add(makeBox(0.90, 1.2, 0.35, mat(0x64748b, 0.8, 0.05), 0, 0, -0.35));
      mjWorld.add(makeBox(0.90, 1.2, 0.35, mat(0x64748b, 0.8, 0.05), 4.05, 0, -0.35));
      // Robot base + gong post
      mjWorld.add(makeBox(0.28, 0.24, 0.05, mat(0x334155, 0.5, 0.3), 0, 0, 0.05));
      mjWorld.add(makeCylZ(0.06, 0.65, mat(0x334155, 0.5, 0.3), 3.67, 0, 0.65));

      const torso = new THREE.Group();
      torso.add(makeBox(0.16, 0.18, 0.28, mat(0x38bdf8, 0.35, 0.15)));
      const head = makeBox(0.12, 0.12, 0.11, mat(0xfacc15, 0.3, 0.1), 0, 0, 0.38);
      torso.add(head);
      addEyes(torso, 0.12, 0.40, 0.95);
      mjWorld.add(torso); bodies.torso = torso;

      const uarm = new THREE.Group();
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.42, 16), mat(0xf97316, 0.35, 0.15));
      rod.rotation.z = Math.PI / 2; rod.position.set(0.21, 0, 0); rod.castShadow = true;
      uarm.add(rod); mjWorld.add(uarm); bodies.upper_arm = uarm;

      const esock = new THREE.Group();
      const r1 = makeMagRing(0.072, 0.026, "x");
      esock.add(r1); mjWorld.add(esock); bodies.elbow_sock = esock; specials.ring1 = r1;

      const farm = new THREE.Group();
      const frod = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.38, 16), mat(0xfb923c, 0.35, 0.15));
      frod.rotation.z = Math.PI / 2; frod.position.set(-0.03, 0, 0); frod.castShadow = true;
      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 16), mat(0xe11d48, 0.25, 0.15));
      glove.position.set(0.22, 0, 0); glove.castShadow = true;
      farm.add(frod, glove); mjWorld.add(farm); bodies.forearm = farm;

      const gong = new THREE.Group();
      const gongMat = mat(0xef4444, 0.25, 0.25, { emissive: 0x991b1b, emissiveIntensity: 0.3 });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 32), gongMat);
      disc.rotation.z = Math.PI / 2; disc.castShadow = true;
      const bull = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.10, 24), mat(0xfef08a, 0.3, 0.1));
      bull.rotation.z = Math.PI / 2;
      gong.add(disc, bull); mjWorld.add(gong); bodies.gong_plate = gong; specials.gongMat = gongMat;
    }

    if (name === "dual_plates") {
      buildCheckerFloor(mjWorld, 0);
      const plateAMat = mat(0xf97316, 0.3, 0.1, { emissive: 0xc2410c, emissiveIntensity: 0.3 });
      const plateBMat = mat(0xf97316, 0.3, 0.1, { emissive: 0xc2410c, emissiveIntensity: 0.3 });
      mjWorld.add(makeBox(0.32, 0.45, 0.012, plateAMat, 1.05, 0, 0.012));
      mjWorld.add(makeBox(0.32, 0.45, 0.012, plateBMat, 3.15, 0, 0.012));
      specials.plateAMat = plateAMat;
      specials.plateBMat = plateBMat;

      const front = new THREE.Group();
      front.add(makeBox(0.16, 0.16, 0.11, mat(0x38bdf8, 0.3, 0.15)));
      addEyes(front, 0.155, 0.02, 1.05);
      const r1 = makeMagRing(0.088, 0.022, "x");
      r1.position.set(-0.18, 0, 0);
      front.add(r1); specials.ring1 = r1;
      mjWorld.add(front); bodies.front_body = front;

      const fleg = new THREE.Group();
      fleg.add(makeBox(0.045, 0.14, 0.09, mat(0x334155, 0.45, 0.25), 0, 0, -0.09));
      mjWorld.add(fleg); bodies.front_leg = fleg;

      const ffoot = new THREE.Group();
      ffoot.add(makeBox(0.09, 0.15, 0.025, mat(0xfacc15, 0.35, 0.15), 0.05, 0, 0));
      mjWorld.add(ffoot); bodies.front_foot = ffoot;

      const mleg = new THREE.Group();
      mleg.add(makeBox(0.045, 0.13, 0.09, mat(0x334155, 0.45, 0.25), 0, 0, -0.09));
      mjWorld.add(mleg); bodies.mid_leg = mleg;

      const pack = new THREE.Group();
      pack.add(makeBox(0.16, 0.17, 0.14, mat(0xf43f5e, 0.35, 0.15)));
      pack.add(makeBox(0.06, 0.12, 0.05, mat(0xfde047, 0.3, 0.2), 0, 0, 0.15));
      mjWorld.add(pack); bodies.rear_pack = pack;
    }

    return { bodies, specials };
  }

  window.DetachScene = { buildChallengeScene };
})();
