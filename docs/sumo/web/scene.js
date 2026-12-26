/* 3D Floating Sumo Dohyo Arena over a sunlit lagoon, with 5 appliance rigs,
   collision hit-sparks, water splash rings, and a winner's golden crown! */
window.SumoStage = (() => {
  const T = THREE;

  function makeTexture(w, h, paint) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    paint(c.getContext('2d'), w, h);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function addMesh(p, g, m, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    p.add(mesh);
    return mesh;
  }

  function addCapsuleBetween(p, a, b, radius, mat) {
    const va = new T.Vector3(...a), vb = new T.Vector3(...b);
    const dir = new T.Vector3().subVectors(vb, va);
    const len = dir.length();
    const cyl = new T.Mesh(new T.CylinderGeometry(radius, radius, len, 12), mat);
    cyl.position.copy(va).add(vb).multiplyScalar(0.5);
    cyl.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    cyl.castShadow = true; cyl.receiveShadow = true;
    p.add(cyl);
    return cyl;
  }

  function makeShadow(r) {
    const s = new T.Mesh(
      new T.CircleGeometry(r, 24),
      new T.MeshBasicMaterial({ color: 0x3b2c1d, transparent: true, opacity: 0.24 })
    );
    s.position.z = 0.006;
    return s;
  }

  /* ==================== FIGHTER RIGS (1:1 MuJoCo Z-up) ==================== */
  function buildFridgeRig(skin) {
    const isCream = skin === 'cream';
    const bodyHex = isCream ? 0xf6df9b : 0x93dcc8;
    const accentHex = isCream ? '#c83e37' : '#ff6b6b';
    const tagText = isCream ? 'SUMO-B' : 'FROST-X';

    const root = new T.Group();
    const enamel = new T.MeshStandardMaterial({ color: bodyHex, roughness: 0.28, metalness: 0.08 });
    const innerMat = new T.MeshStandardMaterial({ color: 0xecf7f5, roughness: 0.65 });
    const chrome = new T.MeshStandardMaterial({ color: 0xe6edf2, roughness: 0.16, metalness: 0.88 });
    const rubber = new T.MeshStandardMaterial({ color: 0x263138, roughness: 0.88 });
    const glass = new T.MeshStandardMaterial({ color: 0xc9f2f0, roughness: 0.15, transparent: true, opacity: 0.52 });
    const shelfLight = new T.MeshBasicMaterial({ color: 0xfff4c2 });

    addMesh(root, new T.BoxGeometry(0.10, 0.72, 1.20), enamel, -0.21, 0, 0);
    addMesh(root, new T.BoxGeometry(0.52, 0.055, 1.20), enamel, 0, 0.332, 0);
    addMesh(root, new T.BoxGeometry(0.52, 0.055, 1.20), enamel, 0, -0.332, 0);
    addMesh(root, new T.BoxGeometry(0.52, 0.72, 0.055), enamel, 0, 0, 0.572);
    addMesh(root, new T.BoxGeometry(0.52, 0.72, 0.065), enamel, 0, 0, -0.568);
    addMesh(root, new T.BoxGeometry(0.46, 0.64, 0.045), enamel, 0.02, 0, -0.175);
    addMesh(root, new T.BoxGeometry(0.02, 0.62, 1.08), innerMat, -0.15, 0, 0);
    addMesh(root, new T.BoxGeometry(0.06, 0.44, 0.02), shelfLight, 0.08, 0, 0.535);
    addMesh(root, new T.BoxGeometry(0.38, 0.60, 0.015), glass, 0.04, 0, 0.25);
    addMesh(root, new T.BoxGeometry(0.38, 0.60, 0.015), glass, 0.04, 0, 0.02);

    // Sumo mawashi belt wrapped around the lower fridge waist!!
    const beltMat = new T.MeshStandardMaterial({ color: isCream ? 0x2b4c7e : 0xc83e37, roughness: 0.72 });
    addMesh(root, new T.BoxGeometry(0.54, 0.74, 0.13), beltMat, 0, 0, -0.34);

    // Food props inside
    const milkTex = makeTexture(128, 128, (ctx) => {
      ctx.translate(0, 128); ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#3b82f6'; ctx.fillRect(0, 44, 128, 36);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('MILK', 64, 71);
    });
    addMesh(root, new T.BoxGeometry(0.10, 0.10, 0.20),
      new T.MeshStandardMaterial({ map: milkTex, roughness: 0.5 }), 0.06, 0.18, 0.36);
    const melonTex = makeTexture(128, 64, (ctx) => {
      ctx.fillStyle = '#3ca34b'; ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#1d5e28'; for (let i = 0; i < 8; i++) ctx.fillRect(i * 16, 0, 6, 64);
    });
    addMesh(root, new T.SphereGeometry(0.095, 14, 10),
      new T.MeshStandardMaterial({ map: melonTex, roughness: 0.45 }), 0.05, -0.12, 0.12);
    addMesh(root, new T.BoxGeometry(0.32, 0.52, 0.22),
      new T.MeshStandardMaterial({ color: 0x90e0ef, roughness: 0.2, transparent: true, opacity: 0.78 }), 0.04, 0, -0.38);

    for (const sx of [0.20, -0.20]) {
      for (const sy of [0.30, -0.30]) addMesh(root, new T.SphereGeometry(0.036, 10, 8), rubber, sx, sy, -0.605);
    }

    const doorTexL = makeTexture(512, 256, (ctx) => {
      ctx.translate(0, 256); ctx.rotate(-Math.PI / 2);
      const w = 256, h = 512;
      ctx.fillStyle = '#' + new T.Color(bodyHex).getHexString(); ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.fillRect(18, 0, 22, h);
      ctx.fillStyle = '#24343b'; ctx.fillRect(58, 72, 140, 38);
      ctx.fillStyle = '#fff9ec'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(tagText, 128, 99);
      ctx.save(); ctx.translate(152, 235); ctx.rotate(-0.08);
      ctx.fillStyle = '#ffe566'; ctx.fillRect(-48, -48, 96, 96);
      ctx.fillStyle = accentHex; ctx.beginPath(); ctx.arc(0, -36, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2b2d42'; ctx.font = 'bold 28px sans-serif'; ctx.fillText('必胜!', 0, 14);
      ctx.restore();
    });
    const doorMatL = [new T.MeshStandardMaterial({ map: doorTexL, roughness: 0.28, metalness: 0.08 }), innerMat, enamel, enamel, enamel, enamel];
    const doorMatR = [enamel, innerMat, enamel, enamel, enamel, enamel];

    const doorLPivot = new T.Group(); doorLPivot.position.set(0.265, 0.355, 0.21); root.add(doorLPivot);
    addMesh(doorLPivot, new T.BoxGeometry(0.056, 0.344, 0.76), doorMatL, 0.028, -0.172, 0);
    addMesh(doorLPivot, new T.BoxGeometry(0.012, 0.31, 0.72), innerMat, -0.002, -0.172, 0);
    addMesh(doorLPivot, new T.BoxGeometry(0.055, 0.27, 0.055), glass, -0.028, -0.172, -0.14);
    addMesh(doorLPivot, new T.BoxGeometry(0.028, 0.024, 0.36), chrome, 0.072, -0.305, -0.02);

    const doorRPivot = new T.Group(); doorRPivot.position.set(0.265, -0.355, 0.21); root.add(doorRPivot);
    addMesh(doorRPivot, new T.BoxGeometry(0.056, 0.344, 0.76), doorMatR, 0.028, 0.172, 0);
    addMesh(doorRPivot, new T.BoxGeometry(0.012, 0.31, 0.72), innerMat, -0.002, 0.172, 0);
    addMesh(doorRPivot, new T.BoxGeometry(0.055, 0.27, 0.055), glass, -0.028, 0.172, -0.14);
    addMesh(doorRPivot, new T.BoxGeometry(0.012, 0.14, 0.22),
      new T.MeshStandardMaterial({ color: 0x263238, roughness: 0.35, metalness: 0.4 }), 0.058, 0.18, 0.06);
    addMesh(doorRPivot, new T.BoxGeometry(0.028, 0.024, 0.36), chrome, 0.072, 0.305, -0.02);

    const freezerPivot = new T.Group(); freezerPivot.position.set(0.265, 0, -0.575); root.add(freezerPivot);
    addMesh(freezerPivot, new T.BoxGeometry(0.060, 0.69, 0.39), doorMatR, 0.030, 0, 0.195);
    addMesh(freezerPivot, new T.BoxGeometry(0.012, 0.64, 0.34), innerMat, -0.002, 0, 0.195);
    addMesh(freezerPivot, new T.BoxGeometry(0.026, 0.46, 0.024), chrome, 0.076, 0, 0.325);

    const shadow = makeShadow(0.50);
    return {
      root, shadow, crownH: 0.85,
      update(q, ringR) {
        root.position.set(q[0], q[1], q[2]);
        root.quaternion.set(q[4], q[5], q[6], q[3]);
        doorLPivot.rotation.z = q[7];
        doorRPivot.rotation.z = -q[8];
        freezerPivot.rotation.y = q[9];
        const onRing = Math.hypot(q[0], q[1]) <= ringR + 0.15 && q[2] > -0.2;
        shadow.visible = onRing;
        if (onRing) {
          shadow.position.set(q[0], q[1], 0.006);
          const lift = Math.max(0, q[2] - 0.64);
          shadow.material.opacity = 0.24 / (1 + lift * 2.2);
        }
      }
    };
  }

  function buildLoungerRig(skin) {
    const isCoral = skin === 'coral';
    const root = new T.Group();
    const stripeTex = makeTexture(256, 256, (ctx, w, h) => {
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? (isCoral ? '#e05a47' : '#2b7de9') : '#fffdf7';
        ctx.fillRect(0, i * (h / 8), w, h / 8);
      }
    });
    const fabric = new T.MeshStandardMaterial({ map: stripeTex, roughness: 0.78 });
    const frame = new T.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.30, metalness: 0.45 });
    const pillowMat = new T.MeshStandardMaterial({ color: isCoral ? 0xffd166 : 0xff7b54, roughness: 0.82 });

    addMesh(root, new T.BoxGeometry(0.56, 0.50, 0.044), fabric, 0, 0, 0);
    addCapsuleBetween(root, [-0.28, 0.26, 0], [0.28, 0.26, 0], 0.020, frame);
    addCapsuleBetween(root, [-0.28, -0.26, 0], [0.28, -0.26, 0], 0.020, frame);
    addCapsuleBetween(root, [0.22, 0.24, -0.02], [0.25, 0.24, -0.315], 0.020, frame);
    addCapsuleBetween(root, [0.22, -0.24, -0.02], [0.25, -0.24, -0.315], 0.020, frame);
    addCapsuleBetween(root, [0.25, -0.24, -0.315], [0.25, 0.24, -0.315], 0.020, frame);

    const backPivot = new T.Group(); backPivot.position.set(-0.28, 0, 0); root.add(backPivot);
    addMesh(backPivot, new T.BoxGeometry(0.62, 0.50, 0.042), fabric, -0.31, 0, 0);
    addCapsuleBetween(backPivot, [0, 0.26, 0], [-0.62, 0.26, 0], 0.019, frame);
    addCapsuleBetween(backPivot, [0, -0.26, 0], [-0.62, -0.26, 0], 0.019, frame);
    addCapsuleBetween(backPivot, [-0.62, -0.26, 0], [-0.62, 0.26, 0], 0.019, frame);
    addCapsuleBetween(backPivot, [-0.56, -0.20, 0.048], [-0.56, 0.20, 0.048], 0.044, pillowMat);

    const footPivot = new T.Group(); footPivot.position.set(0.28, 0, 0); root.add(footPivot);
    addMesh(footPivot, new T.BoxGeometry(0.54, 0.48, 0.038), fabric, 0.27, 0, 0);
    addCapsuleBetween(footPivot, [0, 0.25, 0], [0.54, 0.25, 0], 0.018, frame);
    addCapsuleBetween(footPivot, [0, -0.25, 0], [0.54, -0.25, 0], 0.018, frame);
    addCapsuleBetween(footPivot, [0.54, -0.25, 0], [0.54, 0.25, 0], 0.018, frame);

    const rlegPivot = new T.Group(); rlegPivot.position.set(-0.22, 0, -0.02); root.add(rlegPivot);
    addCapsuleBetween(rlegPivot, [0, 0.24, 0], [-0.04, 0.24, -0.295], 0.020, frame);
    addCapsuleBetween(rlegPivot, [0, -0.24, 0], [-0.04, -0.24, -0.295], 0.020, frame);
    addCapsuleBetween(rlegPivot, [-0.04, -0.24, -0.295], [-0.04, 0.24, -0.295], 0.020, frame);

    const shadow = makeShadow(0.52);
    return {
      root, shadow, crownH: 0.55,
      update(q, ringR) {
        root.position.set(q[0], q[1], q[2]);
        root.quaternion.set(q[4], q[5], q[6], q[3]);
        backPivot.rotation.y = q[7];
        footPivot.rotation.y = q[8];
        rlegPivot.rotation.y = q[9];
        const onRing = Math.hypot(q[0], q[1]) <= ringR + 0.15 && q[2] > -0.2;
        shadow.visible = onRing;
        if (onRing) { shadow.position.set(q[0], q[1], 0.006); shadow.material.opacity = 0.22 / (1 + Math.max(0, q[2] - 0.34) * 2.0); }
      }
    };
  }

  function buildCabinetRig() {
    const root = new T.Group();
    const oakTex = makeTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#c89b6b'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(130,82,42,0.16)';
      for (let i = 0; i < 36; i++) ctx.fillRect(0, i * 7 + (i % 3), w, 2);
    });
    const oak = new T.MeshStandardMaterial({ map: oakTex, roughness: 0.62 });
    const darkInside = new T.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.85 });
    const drawerFace = new T.MeshStandardMaterial({ color: 0xf7efe4, roughness: 0.42 });
    const birch = new T.MeshStandardMaterial({ color: 0xe3c39d, roughness: 0.68 });
    const brass = new T.MeshStandardMaterial({ color: 0xe8b944, roughness: 0.22, metalness: 0.85 });

    addMesh(root, new T.BoxGeometry(0.06, 0.68, 0.86), oak, -0.21, 0, 0.03);
    addMesh(root, new T.BoxGeometry(0.48, 0.045, 0.86), oak, 0, 0.318, 0.03);
    addMesh(root, new T.BoxGeometry(0.48, 0.045, 0.86), oak, 0, -0.318, 0.03);
    addMesh(root, new T.BoxGeometry(0.50, 0.70, 0.045), oak, 0, 0, 0.445);
    addMesh(root, new T.BoxGeometry(0.48, 0.68, 0.045), oak, 0, 0, -0.385);
    addMesh(root, new T.BoxGeometry(0.40, 0.58, 0.78), darkInside, -0.02, 0, 0.03);
    for (const sx of [0.19, -0.19]) {
      for (const sy of [0.28, -0.28]) {
        const leg = addMesh(root, new T.CylinderGeometry(0.030, 0.022, 0.14, 10), oak, sx, sy, -0.45);
        leg.rotation.x = Math.PI / 2;
      }
    }
    function makeDrawer(zPos, fn) {
      const g = new T.Group(); g.position.set(0.04, 0, zPos); root.add(g);
      addMesh(g, new T.BoxGeometry(0.035, 0.60, 0.225), drawerFace, 0.205, 0, 0);
      for (const ky of [-0.14, 0.14]) addMesh(g, new T.SphereGeometry(0.024, 10, 8), brass, 0.24, ky, 0);
      addMesh(g, new T.BoxGeometry(0.40, 0.56, 0.02), birch, -0.01, 0, -0.095);
      addMesh(g, new T.BoxGeometry(0.40, 0.02, 0.18), birch, -0.01, 0.27, -0.01);
      addMesh(g, new T.BoxGeometry(0.40, 0.02, 0.18), birch, -0.01, -0.27, -0.01);
      addMesh(g, new T.BoxGeometry(0.02, 0.56, 0.18), birch, -0.20, 0, -0.01);
      fn(g);
      return g;
    }
    const dTop = makeDrawer(0.31, g => {
      addMesh(g, new T.BoxGeometry(0.24, 0.22, 0.09), new T.MeshStandardMaterial({ color: 0xef6f6c, roughness: 0.85 }), 0.03, 0.12, -0.03);
      addMesh(g, new T.BoxGeometry(0.22, 0.20, 0.08), new T.MeshStandardMaterial({ color: 0x3d5a80, roughness: 0.85 }), 0.02, -0.13, -0.03);
    });
    const dMid = makeDrawer(0.04, g => {
      const duckY = new T.MeshStandardMaterial({ color: 0xffd60a, roughness: 0.35 });
      addMesh(g, new T.SphereGeometry(0.055, 10, 8), duckY, 0.05, -0.10, -0.02);
      addMesh(g, new T.SphereGeometry(0.038, 10, 8), duckY, 0.08, -0.10, 0.04);
      addMesh(g, new T.BoxGeometry(0.22, 0.16, 0.05), new T.MeshStandardMaterial({ color: 0x2a9d8f, roughness: 0.6 }), 0.03, 0.13, -0.04);
    });
    const dBot = makeDrawer(-0.23, g => {
      addMesh(g, new T.BoxGeometry(0.30, 0.46, 0.10), new T.MeshStandardMaterial({ color: 0x8ecae6, roughness: 0.9 }), 0.01, 0, -0.02);
    });

    const shadow = makeShadow(0.46);
    return {
      root, shadow, crownH: 0.68,
      update(q, ringR) {
        root.position.set(q[0], q[1], q[2]);
        root.quaternion.set(q[4], q[5], q[6], q[3]);
        dTop.position.x = 0.04 + q[7];
        dMid.position.x = 0.04 + q[8];
        dBot.position.x = 0.04 + q[9];
        const onRing = Math.hypot(q[0], q[1]) <= ringR + 0.15 && q[2] > -0.2;
        shadow.visible = onRing;
        if (onRing) { shadow.position.set(q[0], q[1], 0.006); shadow.material.opacity = 0.22 / (1 + Math.max(0, q[2] - 0.54) * 2.0); }
      }
    };
  }

  function buildLampRig() {
    const root = new T.Group();
    const coral = new T.MeshStandardMaterial({ color: 0xe65340, roughness: 0.28, metalness: 0.18 });
    const brass = new T.MeshStandardMaterial({ color: 0xeab64d, roughness: 0.22, metalness: 0.85 });
    const steel = new T.MeshStandardMaterial({ color: 0xdce4ea, roughness: 0.22, metalness: 0.75 });
    const bulbMat = new T.MeshBasicMaterial({ color: 0xfff3a1 });
    const beamMat = new T.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide });

    const base = addMesh(root, new T.CylinderGeometry(0.175, 0.190, 0.062, 24), coral, 0, 0, 0);
    base.rotation.x = Math.PI / 2;
    const stem = addMesh(root, new T.CylinderGeometry(0.034, 0.040, 0.070, 14), brass, 0, 0, 0.055);
    stem.rotation.x = Math.PI / 2;
    addMesh(root, new T.BoxGeometry(0.032, 0.022, 0.018), new T.MeshStandardMaterial({ color: 0xfff8ec }), 0.10, 0, 0.036);

    const arm1Pivot = new T.Group(); arm1Pivot.position.set(0, 0, 0.085); root.add(arm1Pivot);
    addMesh(arm1Pivot, new T.SphereGeometry(0.032, 10, 8), brass);
    addCapsuleBetween(arm1Pivot, [0.016, 0.018, 0], [0.016, 0.018, 0.42], 0.012, steel);
    addCapsuleBetween(arm1Pivot, [-0.016, -0.018, 0], [-0.016, -0.018, 0.42], 0.012, steel);
    addCapsuleBetween(arm1Pivot, [0.016, -0.018, 0], [0.016, -0.018, 0.42], 0.012, steel);
    addCapsuleBetween(arm1Pivot, [-0.016, 0.018, 0], [-0.016, 0.018, 0.42], 0.012, steel);

    const arm2Pivot = new T.Group(); arm2Pivot.position.set(0, 0, 0.42); arm1Pivot.add(arm2Pivot);
    addMesh(arm2Pivot, new T.SphereGeometry(0.030, 10, 8), brass);
    addCapsuleBetween(arm2Pivot, [0, 0.015, 0], [0, 0.015, 0.40], 0.013, coral);
    addCapsuleBetween(arm2Pivot, [0, -0.015, 0], [0, -0.015, 0.40], 0.013, coral);

    const headPivot = new T.Group(); headPivot.position.set(0, 0, 0.40); arm2Pivot.add(headPivot);
    addMesh(headPivot, new T.SphereGeometry(0.026, 10, 8), brass);
    const shadeGroup = new T.Group();
    shadeGroup.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(0.16, 0, -0.05).normalize());
    headPivot.add(shadeGroup);
    addMesh(shadeGroup, new T.CylinderGeometry(0.042, 0.052, 0.08, 16), brass, 0, 0.01, 0);
    addMesh(shadeGroup, new T.CylinderGeometry(0.048, 0.138, 0.19, 22, 1, true),
      new T.MeshStandardMaterial({ color: 0xe65340, roughness: 0.25, metalness: 0.15, side: T.DoubleSide }), 0, -0.11, 0);
    const bulb = new T.Mesh(new T.SphereGeometry(0.052, 12, 10), bulbMat); bulb.position.set(0, -0.14, 0); shadeGroup.add(bulb);
    const beam = new T.Mesh(new T.ConeGeometry(0.28, 0.52, 16, 1, true), beamMat); beam.position.set(0, -0.44, 0); shadeGroup.add(beam);

    const shadow = makeShadow(0.26);
    return {
      root, shadow, crownH: 0.85,
      update(q, ringR) {
        root.position.set(q[0], q[1], q[2]);
        root.quaternion.set(q[4], q[5], q[6], q[3]);
        arm1Pivot.rotation.y = q[7];
        arm2Pivot.rotation.y = q[8];
        headPivot.rotation.y = q[9];
        const onRing = Math.hypot(q[0], q[1]) <= ringR + 0.15 && q[2] > -0.2;
        shadow.visible = onRing;
        if (onRing) { shadow.position.set(q[0], q[1], 0.006); shadow.material.opacity = 0.24 / (1 + Math.max(0, q[2] - 0.04) * 2.5); }
      }
    };
  }

  function buildLadderRig() {
    const root = new T.Group();
    const yellowRail = new T.MeshStandardMaterial({ color: 0xf4b942, roughness: 0.38, metalness: 0.15 });
    const alum = new T.MeshStandardMaterial({ color: 0xd4dde5, roughness: 0.25, metalness: 0.78 });
    const topCapMat = new T.MeshStandardMaterial({ color: 0xd6453a, roughness: 0.42 });
    const rubber = new T.MeshStandardMaterial({ color: 0x222831, roughness: 0.92 });
    const blueCap = new T.MeshStandardMaterial({ color: 0x3a86ff, roughness: 0.5 });

    addMesh(root, new T.BoxGeometry(0.15, 0.50, 0.042), topCapMat, 0, 0, 0.02);
    addCapsuleBetween(root, [0.03, 0.21, 0], [0.26, 0.24, -1.01], 0.027, yellowRail);
    addCapsuleBetween(root, [0.03, -0.21, 0], [0.26, -0.24, -1.01], 0.027, yellowRail);
    addMesh(root, new T.BoxGeometry(0.11, 0.42, 0.028), alum, 0.09, 0, -0.26);
    addMesh(root, new T.BoxGeometry(0.11, 0.44, 0.028), alum, 0.15, 0, -0.52);
    addMesh(root, new T.BoxGeometry(0.11, 0.46, 0.028), alum, 0.21, 0, -0.78);
    addMesh(root, new T.SphereGeometry(0.034, 10, 8), rubber, 0.26, 0.24, -1.015);
    addMesh(root, new T.SphereGeometry(0.034, 10, 8), rubber, 0.26, -0.24, -1.015);

    const backPivot = new T.Group(); backPivot.position.set(-0.03, 0, 0); root.add(backPivot);
    addCapsuleBetween(backPivot, [0, 0.20, 0], [0, 0.23, -1.01], 0.022, alum);
    addCapsuleBetween(backPivot, [0, -0.20, 0], [0, -0.23, -1.01], 0.022, alum);
    addCapsuleBetween(backPivot, [0, -0.21, -0.34], [0, 0.21, -0.34], 0.015, alum);
    addCapsuleBetween(backPivot, [0, -0.22, -0.66], [0, 0.22, -0.66], 0.015, alum);
    addMesh(backPivot, new T.SphereGeometry(0.030, 10, 8), blueCap, 0, 0.23, -1.015);
    addMesh(backPivot, new T.SphereGeometry(0.030, 10, 8), blueCap, 0, -0.23, -1.015);

    const shadow = makeShadow(0.42);
    return {
      root, shadow, crownH: 0.45,
      update(q, ringR) {
        root.position.set(q[0], q[1], q[2]);
        root.quaternion.set(q[4], q[5], q[6], q[3]);
        backPivot.rotation.y = q[7];
        const onRing = Math.hypot(q[0], q[1]) <= ringR + 0.15 && q[2] > -0.2;
        shadow.visible = onRing;
        if (onRing) { shadow.position.set(q[0], q[1], 0.006); shadow.material.opacity = 0.22 / (1 + Math.max(0, q[2] - 1.04) * 2.0); }
      }
    };
  }

  function buildFighterRig(f) {
    if (f.kind === 'fridge') return buildFridgeRig(f.skin);
    if (f.kind === 'lounger') return buildLoungerRig(f.skin);
    if (f.kind === 'cabinet') return buildCabinetRig();
    if (f.kind === 'lamp') return buildLampRig();
    if (f.kind === 'ladder') return buildLadderRig();
    return buildFridgeRig('mint');
  }

  /* ==================== FLOATING SUMO DOHYO STAGE ==================== */
  function create(container) {
    const scene = new T.Scene();
    scene.background = new T.Color(0xdbeff6);
    scene.fog = new T.Fog(0xdbeff6, 18, 56);

    const camera = new T.PerspectiveCamera(40, 1, 0.05, 160);
    const renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    scene.add(new T.HemisphereLight(0xfff9ee, 0x7cb8cc, 1.35));
    const sun = new T.DirectionalLight(0xfff5e0, 1.6);
    sun.position.set(7, 13, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536);
    sun.shadow.bias = -0.0015;
    sun.shadow.normalBias = 0.035;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 42;
    sun.shadow.camera.left = -7; sun.shadow.camera.right = 7;
    sun.shadow.camera.top = 7; sun.shadow.camera.bottom = -7;
    scene.add(sun);
    const rim = new T.DirectionalLight(0x9be2ff, 0.5);
    rim.position.set(-7, 5, -8);
    scene.add(rim);

    // Sunlit turquoise water lagoon below the floating Sumo ring (y = -1.65 in Three.js)
    const waterTex = makeTexture(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#47b2c7'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 42; i++) {
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc((i * 113) % w, (i * 179) % h, 18 + (i % 5) * 10, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
    waterTex.wrapS = waterTex.wrapT = T.RepeatWrapping;
    waterTex.repeat.set(14, 14);
    const waterMat = new T.MeshStandardMaterial({
      map: waterTex, color: 0x5bc0d4, roughness: 0.65, metalness: 0.04, transparent: true, opacity: 0.92
    });
    const water = new T.Mesh(new T.PlaneGeometry(140, 140), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = -1.65;
    water.receiveShadow = true;
    scene.add(water);

    // Distant floating pastel island silhouettes + clouds
    const deco = new T.Group();
    scene.add(deco);
    const hillMat = new T.MeshBasicMaterial({ color: 0x93ccb8 });
    const cloudMat = new T.MeshBasicMaterial({ color: 0xfffef8 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = 24 + (i % 3) * 5;
      const island = new T.Mesh(new T.SphereGeometry(4.2, 16, 10), hillMat);
      island.position.set(Math.cos(a) * r, -2.0, Math.sin(a) * r);
      island.scale.set(1.5, 0.55 + (i % 3) * 0.18, 1.2);
      deco.add(island);
      if (i % 2 === 0) {
        const c = new T.Mesh(new T.SphereGeometry(1.1, 10, 8), cloudMat);
        c.position.set(Math.cos(a + 0.2) * 20, 6.2 + (i % 3) * 0.9, Math.sin(a + 0.2) * 20);
        c.scale.set(1.8, 0.65, 0.9);
        deco.add(c);
      }
    }

    // Dynamic Dohyo group (rebuilt per match radius!)
    const dohyoGroup = new T.Group();
    scene.add(dohyoGroup);

    // Exact MuJoCo Z-up world container
    const mjWorld = new T.Group();
    mjWorld.rotation.x = -Math.PI / 2;
    scene.add(mjWorld);

    // Floating golden winner crown (in Three.js Y-up space)
    const crown = new T.Group();
    const goldMat = new T.MeshStandardMaterial({ color: 0xffc83d, emissive: 0x7a4c00, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.85 });
    const band = new T.Mesh(new T.CylinderGeometry(0.19, 0.16, 0.09, 16), goldMat);
    crown.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new T.Mesh(new T.ConeGeometry(0.055, 0.14, 8), goldMat);
      spike.position.set(Math.cos(a) * 0.16, 0.10, Math.sin(a) * 0.16);
      crown.add(spike);
    }
    crown.visible = false;
    scene.add(crown);

    // Particle pool (collision hit-sparks + water splash rings!)
    const fx = [];
    function spawnSpark(mx, my, mz) {
      // MuJoCo (x,y,z) -> Three (x, z, -y)
      const g = new T.Group();
      g.position.set(mx, mz, -my);
      const core = new T.Mesh(
        new T.IcosahedronGeometry(0.14, 0),
        new T.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.95 })
      );
      g.add(core);
      const ring = new T.Mesh(
        new T.RingGeometry(0.16, 0.28, 16),
        new T.MeshBasicMaterial({ color: 0xff595e, transparent: true, opacity: 0.88, side: T.DoubleSide })
      );
      ring.lookAt(camera.position);
      g.add(ring);
      scene.add(g);
      fx.push({ kind: 'spark', obj: g, age: 0, maxAge: 0.38 });
    }
    function spawnSplash(mx, my) {
      for (let k = 0; k < 2; k++) {
        const ring = new T.Mesh(
          new T.RingGeometry(0.22 + k * 0.16, 0.38 + k * 0.18, 28),
          new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: T.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(mx, -1.62 + k * 0.01, -my);
        scene.add(ring);
        fx.push({ kind: 'splash', obj: ring, age: 0, maxAge: 0.85 + k * 0.2 });
      }
    }

    function clearFx() {
      for (const item of fx) scene.remove(item.obj);
      fx.length = 0;
    }

    let activeRigs = [];
    let currentRingR = 2.4;

    function buildDohyo(ringR) {
      while (dohyoGroup.children.length) dohyoGroup.remove(dohyoGroup.children[0]);
      currentRingR = ringR;

      // Traditional sand-clay Dohyo surface texture with crimson outer ring & starting lines
      const topTex = makeTexture(1024, 1024, (ctx, w, h) => {
        const cx = w / 2, cy = h / 2, r = w * 0.49;
        ctx.fillStyle = '#e7cfa5'; ctx.fillRect(0, 0, w, h);
        // Subtle radial sand texture
        const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, r);
        grad.addColorStop(0, '#f3dfbb'); grad.addColorStop(0.75, '#e6ca9a'); grad.addColorStop(1, '#d3b27d');
        ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
        // Danger zone tint near edge
        ctx.strokeStyle = 'rgba(200, 62, 55, 0.20)'; ctx.lineWidth = 46;
        ctx.beginPath(); ctx.arc(cx, cy, r - 38, 0, Math.PI * 2); ctx.stroke();
        // Bold braided crimson-gold boundary ring (tawara)
        ctx.strokeStyle = '#c83e37'; ctx.lineWidth = 24;
        ctx.beginPath(); ctx.arc(cx, cy, r - 18, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fff5dc'; ctx.lineWidth = 6; ctx.setLineDash([18, 14]);
        ctx.beginPath(); ctx.arc(cx, cy, r - 18, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        // Center sumo crest & shikiri-sen starting lines
        ctx.strokeStyle = 'rgba(255,250,238,0.85)'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(cx - 125, cy - 85); ctx.lineTo(cx - 125, cy + 85); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 125, cy - 85); ctx.lineTo(cx + 125, cy + 85); ctx.stroke();
      });

      const topMat = new T.MeshStandardMaterial({ map: topTex, roughness: 0.88 });
      const rimWood = new T.MeshStandardMaterial({ color: 0x7c5534, roughness: 0.72 });
      const stoneBase = new T.MeshStandardMaterial({ color: 0x5c6870, roughness: 0.85 });

      // Top clay platform (exact cylinder matching MuJoCo: top surface at y = 0, radius = ringR!)
      const plat = new T.Mesh(new T.CylinderGeometry(ringR, ringR * 1.02, 0.50, 48), [rimWood, topMat, rimWood]);
      plat.position.y = -0.25;
      plat.receiveShadow = true; plat.castShadow = true;
      dohyoGroup.add(plat);

      // Decorative braided straw border torus right at edge (slightly below top lip so zero clipping)
      const tawara = new T.Mesh(
        new T.TorusGeometry(ringR - 0.03, 0.045, 10, 48),
        new T.MeshStandardMaterial({ color: 0xd9a756, roughness: 0.85 })
      );
      tawara.rotation.x = Math.PI / 2;
      tawara.position.y = -0.02;
      dohyoGroup.add(tawara);

      // Tapered floating stone/wood support pillar down into the water lagoon!
      const pedestal = new T.Mesh(new T.CylinderGeometry(ringR * 0.72, ringR * 0.52, 1.4, 24), stoneBase);
      pedestal.position.y = -1.18;
      dohyoGroup.add(pedestal);

      // Four decorative Sumo corner tassel posts floating slightly outside the ring
      const postMat = new T.MeshStandardMaterial({ color: 0x3b2820, roughness: 0.6 });
      const tasselColors = [0x2a9d8f, 0xc83e37, 0xf4f1ea, 0x263238]; // traditional 4 Sumo corner tassels!
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + i * (Math.PI / 2);
        const pr = ringR + 1.35;
        const px = Math.cos(a) * pr, pz = Math.sin(a) * pr;
        const pole = new T.Mesh(new T.CylinderGeometry(0.045, 0.055, 3.0, 10), postMat);
        pole.position.set(px, -0.25, pz);
        dohyoGroup.add(pole);
        const lantern = new T.Mesh(
          new T.SphereGeometry(0.18, 12, 10),
          new T.MeshStandardMaterial({ color: tasselColors[i], roughness: 0.45, emissive: tasselColors[i], emissiveIntensity: 0.18 })
        );
        lantern.position.set(px, 1.35, pz);
        lantern.scale.set(1, 1.25, 1);
        dohyoGroup.add(lantern);
      }
    }

    function loadMatch(match) {
      while (mjWorld.children.length) mjWorld.remove(mjWorld.children[0]);
      clearFx();
      buildDohyo(match.ring_r);
      activeRigs = match.fighters.map(f => {
        const r = buildFighterRig(f);
        mjWorld.add(r.root);
        mjWorld.add(r.shadow);
        return r;
      });
      crown.visible = false;
    }

    // Orbit camera controls
    let yaw = 0.55, pitch = 0.44, dist = 7.4;
    let dragging = false, lastX = 0, lastY = 0;
    let shakeAmt = 0;

    container.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
    window.addEventListener('pointerup', () => { dragging = false; });
    window.addEventListener('pointermove', e => {
      if (!dragging) return;
      yaw -= (e.clientX - lastX) * 0.007;
      pitch = Math.max(0.10, Math.min(1.32, pitch + (e.clientY - lastY) * 0.006));
      lastX = e.clientX; lastY = e.clientY;
    });
    container.addEventListener('wheel', e => {
      e.preventDefault();
      dist = Math.max(3.2, Math.min(18.0, dist * (1 + e.deltaY * 0.001)));
    }, { passive: false });

    function setCameraPreset(preset, ringR) {
      const base = ringR * 3.05;
      if (preset === 'ringside') { yaw = 0.42; pitch = 0.36; dist = base; }
      else if (preset === 'overhead') { yaw = 0.02; pitch = 1.02; dist = base * 1.05; }
      else if (preset === 'low') { yaw = 0.78; pitch = 0.18; dist = base * 0.92; }
    }

    function triggerShake(amt = 0.09) { shakeAmt = Math.max(shakeAmt, amt); }

    function resize() {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    window.addEventListener('resize', resize);
    resize();

    let tWall = 0;
    function render(fighterPoses, winnerIdx, showCrown, dtReal) {
      tWall += dtReal;
      waterTex.offset.x = (tWall * 0.015) % 1;
      waterTex.offset.y = (tWall * 0.010) % 1;

      for (let i = 0; i < activeRigs.length; i++) {
        if (fighterPoses[i]) activeRigs[i].update(fighterPoses[i], currentRingR);
      }

      // Winner golden crown bobbing over last survivor!
      if (showCrown && winnerIdx >= 0 && fighterPoses[winnerIdx]) {
        const q = fighterPoses[winnerIdx];
        const ch = activeRigs[winnerIdx].crownH || 0.7;
        crown.visible = true;
        crown.position.set(q[0], q[2] + ch + 0.12 * Math.sin(tWall * 4.5), -q[1]);
        crown.rotation.y = tWall * 1.8;
      } else {
        crown.visible = false;
      }

      // Animate sparks & splashes
      for (let i = fx.length - 1; i >= 0; i--) {
        const it = fx[i];
        it.age += dtReal;
        const p = it.age / it.maxAge;
        if (p >= 1) {
          scene.remove(it.obj);
          fx.splice(i, 1);
        } else if (it.kind === 'spark') {
          const s = 1 + p * 2.4;
          it.obj.scale.set(s, s, s);
          it.obj.children.forEach(c => { if (c.material) c.material.opacity = 1 - p; });
        } else {
          const s = 1 + p * 3.8;
          it.obj.scale.set(s, s, 1);
          it.obj.material.opacity = 0.85 * (1 - p);
        }
      }

      shakeAmt = Math.max(0, shakeAmt - dtReal * 0.45);
      const jx = (Math.random() - 0.5) * shakeAmt;
      const jy = (Math.random() - 0.5) * shakeAmt;

      const cx = dist * Math.sin(yaw) * Math.cos(pitch) + jx;
      const cy = 0.35 + dist * Math.sin(pitch) + jy;
      const cz = dist * Math.cos(yaw) * Math.cos(pitch);
      camera.position.set(cx, cy, cz);
      camera.lookAt(0, 0.35, 0);
      renderer.render(scene, camera);
    }

    return { loadMatch, render, setCameraPreset, spawnSpark, spawnSplash, triggerShake, clearFx };
  }

  return { create };
})();
