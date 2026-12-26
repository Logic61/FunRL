/* 3D Three.js stadium, 7 detailed everyday-object rigs, red-white hurdles & impact rings. */
window.ApplianceStage = (() => {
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

  function makeShadowDisc(r) {
    const s = new T.Mesh(
      new T.CircleGeometry(r, 24),
      new T.MeshBasicMaterial({ color: 0x2c3c3e, transparent: true, opacity: 0.22 })
    );
    s.position.z = 0.005;
    return s;
  }

  /* ======================== 1. FRENCH-DOOR FRIDGE ======================== */
  function buildFridgeRig(bodyHex, accentHex, tagText) {
    const root = new T.Group();
    const enamel = new T.MeshStandardMaterial({ color: bodyHex, roughness: 0.28, metalness: 0.08 });
    const innerMat = new T.MeshStandardMaterial({ color: 0xecf7f5, roughness: 0.65 });
    const chrome = new T.MeshStandardMaterial({ color: 0xe6edf2, roughness: 0.16, metalness: 0.88 });
    const rubber = new T.MeshStandardMaterial({ color: 0x263138, roughness: 0.88 });
    const glass = new T.MeshStandardMaterial({
      color: 0xc9f2f0, roughness: 0.15, transparent: true, opacity: 0.52
    });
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

    const milkTex = makeTexture(128, 128, (ctx) => {
      ctx.translate(0, 128); ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#3b82f6'; ctx.fillRect(0, 44, 128, 36);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center'; ctx.fillText('MILK', 64, 71);
    });
    addMesh(root, new T.BoxGeometry(0.10, 0.10, 0.20),
      new T.MeshStandardMaterial({ map: milkTex, roughness: 0.5 }), 0.06, 0.18, 0.36);

    const melonTex = makeTexture(128, 64, (ctx) => {
      ctx.fillStyle = '#3ca34b'; ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#1d5e28';
      for (let i = 0; i < 8; i++) ctx.fillRect(i * 16, 0, 6, 64);
    });
    addMesh(root, new T.SphereGeometry(0.095, 16, 12),
      new T.MeshStandardMaterial({ map: melonTex, roughness: 0.45 }), 0.05, -0.12, 0.12);

    const canRed = new T.MeshStandardMaterial({ color: 0xe63946, roughness: 0.25, metalness: 0.6 });
    const canGold = new T.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.25, metalness: 0.6 });
    for (let i = 0; i < 3; i++) {
      const can = addMesh(root, new T.CylinderGeometry(0.032, 0.032, 0.11, 12),
        i === 1 ? canGold : canRed, 0.08, 0.10 + i * 0.075, 0.09);
      can.rotation.x = Math.PI / 2;
    }
    addMesh(root, new T.BoxGeometry(0.14, 0.22, 0.05),
      new T.MeshStandardMaterial({ color: 0xe9d8a6, roughness: 0.85 }), 0.04, -0.12, 0.29);
    addMesh(root, new T.BoxGeometry(0.32, 0.52, 0.22),
      new T.MeshStandardMaterial({ color: 0x90e0ef, roughness: 0.2, transparent: true, opacity: 0.78 }),
      0.04, 0, -0.38);

    for (const sx of [0.20, -0.20]) {
      for (const sy of [0.30, -0.30]) {
        addMesh(root, new T.SphereGeometry(0.036, 10, 8), rubber, sx, sy, -0.605);
      }
    }

    const doorTexL = makeTexture(512, 256, (ctx) => {
      ctx.translate(0, 256); ctx.rotate(-Math.PI / 2);
      const w = 256, h = 512;
      ctx.fillStyle = '#' + new T.Color(bodyHex).getHexString();
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(18, 0, 22, h);
      ctx.fillStyle = '#24343b'; ctx.fillRect(58, 72, 140, 38);
      ctx.fillStyle = '#fff9ec'; ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center'; ctx.fillText(tagText, 128, 99);
      ctx.save(); ctx.translate(152, 235); ctx.rotate(-0.09);
      ctx.fillStyle = '#ffe566'; ctx.fillRect(-48, -48, 96, 96);
      ctx.fillStyle = '#d62828'; ctx.beginPath(); ctx.arc(0, -36, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2b2d42'; ctx.font = 'bold 28px sans-serif'; ctx.fillText('别跑!', 0, 14);
      ctx.restore();
      ctx.fillStyle = accentHex; ctx.beginPath(); ctx.arc(76, 360, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('★', 76, 367);
    });
    const doorMatL = [
      new T.MeshStandardMaterial({ map: doorTexL, roughness: 0.28, metalness: 0.08 }),
      innerMat, enamel, enamel, enamel, enamel
    ];

    const doorLPivot = new T.Group();
    doorLPivot.position.set(0.265, 0.355, 0.21);
    root.add(doorLPivot);
    addMesh(doorLPivot, new T.BoxGeometry(0.056, 0.344, 0.76), doorMatL, 0.028, -0.172, 0);
    addMesh(doorLPivot, new T.BoxGeometry(0.012, 0.31, 0.72), innerMat, -0.002, -0.172, 0);
    addMesh(doorLPivot, new T.BoxGeometry(0.055, 0.27, 0.055), glass, -0.028, -0.172, -0.16);
    addMesh(doorLPivot, new T.BoxGeometry(0.055, 0.27, 0.055), glass, -0.028, -0.172, 0.10);
    addMesh(doorLPivot, new T.BoxGeometry(0.028, 0.024, 0.36), chrome, 0.072, -0.305, -0.02);
    addMesh(doorLPivot, new T.BoxGeometry(0.032, 0.022, 0.022), chrome, 0.056, -0.305, 0.14);
    addMesh(doorLPivot, new T.BoxGeometry(0.032, 0.022, 0.022), chrome, 0.056, -0.305, -0.18);

    const doorRPivot = new T.Group();
    doorRPivot.position.set(0.265, -0.355, 0.21);
    root.add(doorRPivot);
    const doorMatR = [enamel, innerMat, enamel, enamel, enamel, enamel];
    addMesh(doorRPivot, new T.BoxGeometry(0.056, 0.344, 0.76), doorMatR, 0.028, 0.172, 0);
    addMesh(doorRPivot, new T.BoxGeometry(0.012, 0.31, 0.72), innerMat, -0.002, 0.172, 0);
    addMesh(doorRPivot, new T.BoxGeometry(0.055, 0.27, 0.055), glass, -0.028, 0.172, -0.16);
    addMesh(doorRPivot, new T.BoxGeometry(0.055, 0.27, 0.055), glass, -0.028, 0.172, 0.10);
    addMesh(doorRPivot, new T.BoxGeometry(0.012, 0.14, 0.22),
      new T.MeshStandardMaterial({ color: 0x263238, roughness: 0.35, metalness: 0.4 }), 0.058, 0.18, 0.06);
    addMesh(doorRPivot, new T.BoxGeometry(0.028, 0.024, 0.36), chrome, 0.072, 0.305, -0.02);
    addMesh(doorRPivot, new T.BoxGeometry(0.032, 0.022, 0.022), chrome, 0.056, 0.305, 0.14);
    addMesh(doorRPivot, new T.BoxGeometry(0.032, 0.022, 0.022), chrome, 0.056, 0.305, -0.18);

    const freezerPivot = new T.Group();
    freezerPivot.position.set(0.265, 0, -0.575);
    root.add(freezerPivot);
    addMesh(freezerPivot, new T.BoxGeometry(0.060, 0.69, 0.39), doorMatR, 0.030, 0, 0.195);
    addMesh(freezerPivot, new T.BoxGeometry(0.012, 0.64, 0.34), innerMat, -0.002, 0, 0.195);
    addMesh(freezerPivot, new T.BoxGeometry(0.026, 0.46, 0.024), chrome, 0.076, 0, 0.325);
    addMesh(freezerPivot, new T.BoxGeometry(0.034, 0.024, 0.024), chrome, 0.058, 0.20, 0.325);
    addMesh(freezerPivot, new T.BoxGeometry(0.034, 0.024, 0.024), chrome, 0.058, -0.20, 0.325);

    const shadow = makeShadowDisc(0.50);
    return {
      root, shadow,
      update(f, laneY = 0) {
        root.position.set(f[0], f[1] + laneY, f[2]);
        root.quaternion.set(f[4], f[5], f[6], f[3]);
        doorLPivot.rotation.z = f[7];
        doorRPivot.rotation.z = -f[8];
        freezerPivot.rotation.y = f[9];
        shadow.position.set(f[0], f[1] + laneY, 0.005);
        const lift = Math.max(0, f[2] - 0.64);
        const sc = Math.max(0.45, 1.0 - lift * 0.35);
        shadow.scale.set(sc, sc * 1.15, 1);
        shadow.material.opacity = 0.22 / (1 + lift * 2.2);
      }
    };
  }

  /* ======================== 2. SINGLE-HINGE LAPTOP ======================== */
  function buildLaptopRig() {
    const root = new T.Group();
    const alum = new T.MeshStandardMaterial({ color: 0x5c6674, roughness: 0.28, metalness: 0.65 });
    const darkTrim = new T.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.55 });
    const rubber = new T.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.9 });

    const kbTex = makeTexture(512, 384, (ctx, w, h) => {
      ctx.fillStyle = '#6c7786'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#202630'; ctx.fillRect(34, 28, w - 68, 198);
      const rows = 5, cols = 13, kw = (w - 84) / cols, kh = 182 / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (r === 0 && c === 0) ? '#ef476f' : '#11161d';
          ctx.fillRect(42 + c * kw + 2, 36 + r * kh + 2, kw - 4, kh - 4);
        }
      }
      ctx.fillStyle = '#586270'; ctx.fillRect(166, 244, 180, 114);
      ctx.strokeStyle = '#3c4552'; ctx.lineWidth = 3; ctx.strokeRect(166, 244, 180, 114);
    });
    kbTex.center.set(0.5, 0.5); kbTex.rotation = -Math.PI / 2;

    addMesh(root, new T.BoxGeometry(0.29, 0.42, 0.020), [
      alum, alum, alum, alum,
      new T.MeshStandardMaterial({ map: kbTex, roughness: 0.45, metalness: 0.35 }), alum
    ]);
    for (const sx of [0.12, -0.12]) {
      for (const sy of [0.18, -0.18]) {
        addMesh(root, new T.SphereGeometry(0.011, 8, 8), rubber, sx, sy, -0.012);
      }
    }

    const scrTex = makeTexture(512, 360, (ctx, w, h) => {
      ctx.fillStyle = '#0e1726'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 14; ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = '#22d3ee'; ctx.font = 'bold 34px monospace'; ctx.fillText('> ESCAPE.EXE', 38, 86);
      ctx.fillStyle = '#4ade80'; ctx.font = 'bold 26px monospace'; ctx.fillText('HINGE TORQUE: MAX', 38, 140);
      ctx.fillStyle = '#fbbf24'; ctx.fillText('LEGS FOUND: 0', 38, 184);
      ctx.fillStyle = '#f87171'; ctx.fillText('STATUS: FLEEING!!', 38, 228);
      ctx.fillStyle = '#1e293b'; ctx.fillRect(38, 260, w - 76, 36);
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(42, 264, (w - 84) * 0.84, 28);
    });
    scrTex.center.set(0.5, 0.5); scrTex.rotation = Math.PI / 2;

    const backTex = makeTexture(512, 360, (ctx, w, h) => {
      ctx.fillStyle = '#5c6674'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#e2f1ff'; ctx.beginPath(); ctx.arc(w / 2, h / 2, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5c6674'; ctx.beginPath(); ctx.arc(w / 2 + 24, h / 2 - 8, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff6b6b'; ctx.fillRect(62, 250, 96, 36);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('NO LEGS', 69, 275);
    });
    backTex.center.set(0.5, 0.5); backTex.rotation = -Math.PI / 2;

    const lidPivot = new T.Group();
    lidPivot.position.set(-0.145, 0, 0.012);
    root.add(lidPivot);
    addMesh(lidPivot, new T.BoxGeometry(0.29, 0.42, 0.012), [
      darkTrim, darkTrim, darkTrim, darkTrim,
      new T.MeshStandardMaterial({ map: backTex, roughness: 0.28, metalness: 0.6 }),
      new T.MeshStandardMaterial({ map: scrTex, emissive: 0x164e63, emissiveIntensity: 0.45, roughness: 0.25 })
    ], 0.145, 0, 0.006);
    addMesh(lidPivot, new T.CylinderGeometry(0.011, 0.011, 0.34, 12), darkTrim);

    const shadow = makeShadowDisc(0.26);
    return {
      root, shadow,
      update(f, laneY = 0) {
        root.position.set(f[0], f[1] + laneY, f[2]);
        root.quaternion.set(f[4], f[5], f[6], f[3]);
        lidPivot.rotation.y = -f[7];
        shadow.position.set(f[0], f[1] + laneY, 0.005);
        const lift = Math.max(0, f[2] - 0.03);
        const sc = Math.max(0.4, 1.0 - lift * 0.6);
        shadow.scale.set(sc, sc, 1);
        shadow.material.opacity = 0.24 / (1 + lift * 3.0);
      }
    };
  }

  /* ======================== 3. FOLDING STEP LADDER ======================== */
  function buildLadderRig() {
    const root = new T.Group();
    const yellowRail = new T.MeshStandardMaterial({ color: 0xf4b942, roughness: 0.38, metalness: 0.15 });
    const alum = new T.MeshStandardMaterial({ color: 0xd4dde5, roughness: 0.25, metalness: 0.78 });
    const topCapMat = new T.MeshStandardMaterial({ color: 0xd6453a, roughness: 0.42 });
    const rubber = new T.MeshStandardMaterial({ color: 0x222831, roughness: 0.92 });
    const blueCap = new T.MeshStandardMaterial({ color: 0x3a86ff, roughness: 0.5 });

    // Top red safety cap + front yellow fiberglass rails + aluminum treads
    addMesh(root, new T.BoxGeometry(0.15, 0.50, 0.042), topCapMat, 0, 0, 0.02);
    addCapsuleBetween(root, [0.03, 0.21, 0], [0.26, 0.24, -1.01], 0.027, yellowRail);
    addCapsuleBetween(root, [0.03, -0.21, 0], [0.26, -0.24, -1.01], 0.027, yellowRail);
    addMesh(root, new T.BoxGeometry(0.11, 0.42, 0.028), alum, 0.09, 0, -0.26);
    addMesh(root, new T.BoxGeometry(0.11, 0.44, 0.028), alum, 0.15, 0, -0.52);
    addMesh(root, new T.BoxGeometry(0.11, 0.46, 0.028), alum, 0.21, 0, -0.78);
    addMesh(root, new T.SphereGeometry(0.034, 10, 8), rubber, 0.26, 0.24, -1.015);
    addMesh(root, new T.SphereGeometry(0.034, 10, 8), rubber, 0.26, -0.24, -1.015);

    // Back frame hinged at (-0.03, 0, 0), axis="0 1 0"
    const backPivot = new T.Group();
    backPivot.position.set(-0.03, 0, 0);
    root.add(backPivot);
    addCapsuleBetween(backPivot, [0, 0.20, 0], [0, 0.23, -1.01], 0.022, alum);
    addCapsuleBetween(backPivot, [0, -0.20, 0], [0, -0.23, -1.01], 0.022, alum);
    addCapsuleBetween(backPivot, [0, -0.21, -0.34], [0, 0.21, -0.34], 0.015, alum);
    addCapsuleBetween(backPivot, [0, -0.22, -0.66], [0, 0.22, -0.66], 0.015, alum);
    addMesh(backPivot, new T.SphereGeometry(0.030, 10, 8), blueCap, 0, 0.23, -1.015);
    addMesh(backPivot, new T.SphereGeometry(0.030, 10, 8), blueCap, 0, -0.23, -1.015);

    const shadow = makeShadowDisc(0.42);
    return {
      root, shadow,
      update(f, laneY = 0) {
        root.position.set(f[0], f[1] + laneY, f[2]);
        root.quaternion.set(f[4], f[5], f[6], f[3]);
        backPivot.rotation.y = f[7];
        shadow.position.set(f[0], f[1] + laneY, 0.005);
        const lift = Math.max(0, f[2] - 1.04);
        const sc = Math.max(0.45, 1.0 - lift * 0.4);
        shadow.scale.set(sc, sc, 1);
        shadow.material.opacity = 0.22 / (1 + lift * 2.0);
      }
    };
  }

  /* ======================== 4. 3-DRAWER WOODEN CABINET ======================== */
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

    // Hollow wooden shell open on +X front
    addMesh(root, new T.BoxGeometry(0.06, 0.68, 0.86), oak, -0.21, 0, 0.03);   // back
    addMesh(root, new T.BoxGeometry(0.48, 0.045, 0.86), oak, 0, 0.318, 0.03);  // left
    addMesh(root, new T.BoxGeometry(0.48, 0.045, 0.86), oak, 0, -0.318, 0.03); // right
    addMesh(root, new T.BoxGeometry(0.50, 0.70, 0.045), oak, 0, 0, 0.445);     // top overhanging slab
    addMesh(root, new T.BoxGeometry(0.48, 0.68, 0.045), oak, 0, 0, -0.385);    // bottom
    addMesh(root, new T.BoxGeometry(0.40, 0.58, 0.78), darkInside, -0.02, 0, 0.03);

    // 4 tapered Scandinavian wooden legs
    for (const sx of [0.19, -0.19]) {
      for (const sy of [0.28, -0.28]) {
        const leg = addMesh(root, new T.CylinderGeometry(0.030, 0.022, 0.14, 10), oak, sx, sy, -0.45);
        leg.rotation.x = Math.PI / 2;
      }
    }

    // Helper to build a filled sliding drawer
    function makeDrawer(zPos, contentFn) {
      const g = new T.Group();
      g.position.set(0.04, 0, zPos);
      root.add(g);
      // Drawer front slab + 2 brass knobs
      addMesh(g, new T.BoxGeometry(0.035, 0.60, 0.225), drawerFace, 0.205, 0, 0);
      for (const ky of [-0.14, 0.14]) {
        addMesh(g, new T.SphereGeometry(0.024, 10, 8), brass, 0.24, ky, 0);
      }
      // Open birch tray sides + bottom
      addMesh(g, new T.BoxGeometry(0.40, 0.56, 0.02), birch, -0.01, 0, -0.095);
      addMesh(g, new T.BoxGeometry(0.40, 0.02, 0.18), birch, -0.01, 0.27, -0.01);
      addMesh(g, new T.BoxGeometry(0.40, 0.02, 0.18), birch, -0.01, -0.27, -0.01);
      addMesh(g, new T.BoxGeometry(0.02, 0.56, 0.18), birch, -0.20, 0, -0.01);
      contentFn(g);
      return g;
    }

    // Top drawer: folded coral & navy t-shirts + red rolled socks
    const dTop = makeDrawer(0.31, (g) => {
      addMesh(g, new T.BoxGeometry(0.24, 0.22, 0.09),
        new T.MeshStandardMaterial({ color: 0xef6f6c, roughness: 0.85 }), 0.03, 0.12, -0.03);
      addMesh(g, new T.BoxGeometry(0.22, 0.20, 0.08),
        new T.MeshStandardMaterial({ color: 0x3d5a80, roughness: 0.85 }), 0.02, -0.13, -0.03);
      addMesh(g, new T.SphereGeometry(0.045, 10, 8),
        new T.MeshStandardMaterial({ color: 0xffd166, roughness: 0.9 }), 0.10, -0.14, 0.03);
    });
    // Mid drawer: colorful books + rubber ducky!
    const dMid = makeDrawer(0.04, (g) => {
      addMesh(g, new T.BoxGeometry(0.22, 0.16, 0.05),
        new T.MeshStandardMaterial({ color: 0x2a9d8f, roughness: 0.6 }), 0.03, 0.13, -0.04);
      addMesh(g, new T.BoxGeometry(0.20, 0.15, 0.045),
        new T.MeshStandardMaterial({ color: 0xe76f51, roughness: 0.6 }), 0.04, 0.12, 0.01);
      // Yellow rubber ducky!
      const duckY = new T.MeshStandardMaterial({ color: 0xffd60a, roughness: 0.35 });
      const beak = new T.MeshStandardMaterial({ color: 0xf77f00, roughness: 0.4 });
      addMesh(g, new T.SphereGeometry(0.055, 10, 8), duckY, 0.05, -0.12, -0.02);
      addMesh(g, new T.SphereGeometry(0.038, 10, 8), duckY, 0.08, -0.12, 0.04);
      addMesh(g, new T.BoxGeometry(0.03, 0.024, 0.015), beak, 0.12, -0.12, 0.038);
    });
    // Bottom drawer: cozy folded sky-blue & cream blanket
    const dBot = makeDrawer(-0.23, (g) => {
      addMesh(g, new T.BoxGeometry(0.30, 0.46, 0.10),
        new T.MeshStandardMaterial({ color: 0x8ecae6, roughness: 0.9 }), 0.01, 0, -0.02);
      addMesh(g, new T.BoxGeometry(0.24, 0.36, 0.06),
        new T.MeshStandardMaterial({ color: 0xfff1d0, roughness: 0.9 }), 0.03, 0.03, 0.04);
    });

    const shadow = makeShadowDisc(0.46);
    return {
      root, shadow,
      update(f, laneY = 0) {
        root.position.set(f[0], f[1] + laneY, f[2]);
        root.quaternion.set(f[4], f[5], f[6], f[3]);
        dTop.position.x = 0.04 + f[7];
        dMid.position.x = 0.04 + f[8];
        dBot.position.x = 0.04 + f[9];
        shadow.position.set(f[0], f[1] + laneY, 0.005);
        const lift = Math.max(0, f[2] - 0.54);
        const sc = Math.max(0.45, 1.0 - lift * 0.35);
        shadow.scale.set(sc, sc, 1);
        shadow.material.opacity = 0.22 / (1 + lift * 2.0);
      }
    };
  }

  /* ======================== 5. PEDAL TRASH CAN ======================== */
  function buildTrashcanRig() {
    const root = new T.Group();
    const sage = new T.MeshStandardMaterial({ color: 0x5c8a72, roughness: 0.34, metalness: 0.35 });
    const steel = new T.MeshStandardMaterial({ color: 0xdce4ea, roughness: 0.20, metalness: 0.82 });
    const darkBin = new T.MeshStandardMaterial({ color: 0x263138, roughness: 0.85 });

    // Main cylindrical steel drum (note rotation.x = PI/2 so cylinder aligns with MuJoCo Z!)
    const baseRim = addMesh(root, new T.CylinderGeometry(0.188, 0.188, 0.07, 24), darkBin, 0, 0, -0.285);
    baseRim.rotation.x = Math.PI / 2;
    const drum = addMesh(root, new T.CylinderGeometry(0.180, 0.184, 0.54, 24), sage, 0, 0, 0.01);
    drum.rotation.x = Math.PI / 2;
    const topRim = addMesh(root, new T.CylinderGeometry(0.186, 0.186, 0.04, 24), steel, 0, 0, 0.28);
    topRim.rotation.x = Math.PI / 2;
    // Inner dark trash pocket + crumpled paper & banana peel peeking out!
    const innerTop = addMesh(root, new T.CylinderGeometry(0.162, 0.162, 0.02, 20), darkBin, 0, 0, 0.295);
    innerTop.rotation.x = Math.PI / 2;
    addMesh(root, new T.DodecahedronGeometry(0.055, 0),
      new T.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.9 }), 0.04, 0.05, 0.29);
    addMesh(root, new T.DodecahedronGeometry(0.045, 0),
      new T.MeshStandardMaterial({ color: 0xffe066, roughness: 0.65 }), -0.05, -0.04, 0.29);

    // Front recycling badge decal
    const badgeTex = makeTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#5c8a72'; ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 64px sans-serif';
      ctx.textAlign = 'center'; ctx.fillText('♻', 64, 86);
    });
    const badge = addMesh(root, new T.PlaneGeometry(0.16, 0.16),
      new T.MeshBasicMaterial({ map: badgeTex }), 0.184, 0, 0.04);
    badge.rotation.y = Math.PI / 2; badge.rotation.x = Math.PI / 2;

    // Flip top lid at (-0.175, 0, 0.30), axis="0 -1 0"
    const lidPivot = new T.Group();
    lidPivot.position.set(-0.175, 0, 0.30);
    root.add(lidPivot);
    const lidDisc = addMesh(lidPivot, new T.CylinderGeometry(0.194, 0.194, 0.042, 24), steel, 0.175, 0, 0.022);
    lidDisc.rotation.x = Math.PI / 2;
    const lidDome = addMesh(lidPivot, new T.SphereGeometry(0.17, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      steel, 0.175, 0, 0.038);
    lidDome.rotation.x = Math.PI / 2;
    lidDome.scale.set(1, 0.24, 1);

    // Foot pedal at (0.17, 0, -0.255), axis="0 1 0"
    const pedalPivot = new T.Group();
    pedalPivot.position.set(0.17, 0, -0.255);
    root.add(pedalPivot);
    addMesh(pedalPivot, new T.BoxGeometry(0.19, 0.19, 0.032), darkBin, 0.09, 0, 0);
    addMesh(pedalPivot, new T.BoxGeometry(0.15, 0.15, 0.012), steel, 0.10, 0, 0.018);

    const shadow = makeShadowDisc(0.28);
    return {
      root, shadow,
      update(f, laneY = 0) {
        root.position.set(f[0], f[1] + laneY, f[2]);
        root.quaternion.set(f[4], f[5], f[6], f[3]);
        lidPivot.rotation.y = -f[7];
        pedalPivot.rotation.y = f[8];
        shadow.position.set(f[0], f[1] + laneY, 0.005);
        const lift = Math.max(0, f[2] - 0.33);
        const sc = Math.max(0.45, 1.0 - lift * 0.45);
        shadow.scale.set(sc, sc, 1);
        shadow.material.opacity = 0.22 / (1 + lift * 2.2);
      }
    };
  }

  /* ======================== 6. FOLDING BEACH LOUNGER ======================== */
  function buildLoungerRig() {
    const root = new T.Group();
    const stripeTex = makeTexture(256, 256, (ctx, w, h) => {
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#2b7de9' : '#fffdf7';
        ctx.fillRect(0, i * (h / 8), w, h / 8);
      }
    });
    const fabric = new T.MeshStandardMaterial({ map: stripeTex, roughness: 0.78 });
    const frame = new T.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.30, metalness: 0.45 });
    const pillowMat = new T.MeshStandardMaterial({ color: 0xff7b54, roughness: 0.82 });

    // Center seat + front U-leg
    addMesh(root, new T.BoxGeometry(0.56, 0.50, 0.044), fabric, 0, 0, 0);
    addCapsuleBetween(root, [-0.28, 0.26, 0], [0.28, 0.26, 0], 0.020, frame);
    addCapsuleBetween(root, [-0.28, -0.26, 0], [0.28, -0.26, 0], 0.020, frame);
    addCapsuleBetween(root, [0.22, 0.24, -0.02], [0.25, 0.24, -0.315], 0.020, frame);
    addCapsuleBetween(root, [0.22, -0.24, -0.02], [0.25, -0.24, -0.315], 0.020, frame);
    addCapsuleBetween(root, [0.25, -0.24, -0.315], [0.25, 0.24, -0.315], 0.020, frame);

    // Backrest at (-0.28, 0, 0), axis="0 1 0"
    const backPivot = new T.Group();
    backPivot.position.set(-0.28, 0, 0);
    root.add(backPivot);
    addMesh(backPivot, new T.BoxGeometry(0.62, 0.50, 0.042), fabric, -0.31, 0, 0);
    addCapsuleBetween(backPivot, [0, 0.26, 0], [-0.62, 0.26, 0], 0.019, frame);
    addCapsuleBetween(backPivot, [0, -0.26, 0], [-0.62, -0.26, 0], 0.019, frame);
    addCapsuleBetween(backPivot, [-0.62, -0.26, 0], [-0.62, 0.26, 0], 0.019, frame);
    addCapsuleBetween(backPivot, [-0.56, -0.20, 0.048], [-0.56, 0.20, 0.048], 0.044, pillowMat);

    // Footrest at (+0.28, 0, 0), axis="0 1 0"
    const footPivot = new T.Group();
    footPivot.position.set(0.28, 0, 0);
    root.add(footPivot);
    addMesh(footPivot, new T.BoxGeometry(0.54, 0.48, 0.038), fabric, 0.27, 0, 0);
    addCapsuleBetween(footPivot, [0, 0.25, 0], [0.54, 0.25, 0], 0.018, frame);
    addCapsuleBetween(footPivot, [0, -0.25, 0], [0.54, -0.25, 0], 0.018, frame);
    addCapsuleBetween(footPivot, [0.54, -0.25, 0], [0.54, 0.25, 0], 0.018, frame);

    // Rear folding U-leg at (-0.22, 0, -0.02), axis="0 1 0"
    const rlegPivot = new T.Group();
    rlegPivot.position.set(-0.22, 0, -0.02);
    root.add(rlegPivot);
    addCapsuleBetween(rlegPivot, [0, 0.24, 0], [-0.04, 0.24, -0.295], 0.020, frame);
    addCapsuleBetween(rlegPivot, [0, -0.24, 0], [-0.04, -0.24, -0.295], 0.020, frame);
    addCapsuleBetween(rlegPivot, [-0.04, -0.24, -0.295], [-0.04, 0.24, -0.295], 0.020, frame);

    const shadow = makeShadowDisc(0.55);
    return {
      root, shadow,
      update(f, laneY = 0) {
        root.position.set(f[0], f[1] + laneY, f[2]);
        root.quaternion.set(f[4], f[5], f[6], f[3]);
        backPivot.rotation.y = f[7];
        footPivot.rotation.y = f[8];
        rlegPivot.rotation.y = f[9];
        shadow.position.set(f[0], f[1] + laneY, 0.005);
        const lift = Math.max(0, f[2] - 0.34);
        const sc = Math.max(0.45, 1.0 - lift * 0.4);
        shadow.scale.set(sc * 1.4, sc * 0.85, 1);
        shadow.material.opacity = 0.22 / (1 + lift * 2.0);
      }
    };
  }

  /* ======================== 7. PIXAR ARCHITECT DESK LAMP ======================== */
  function buildLampRig() {
    const root = new T.Group();
    const coral = new T.MeshStandardMaterial({ color: 0xe65340, roughness: 0.28, metalness: 0.18 });
    const brass = new T.MeshStandardMaterial({ color: 0xeab64d, roughness: 0.22, metalness: 0.85 });
    const steel = new T.MeshStandardMaterial({ color: 0xdce4ea, roughness: 0.22, metalness: 0.75 });
    const bulbMat = new T.MeshBasicMaterial({ color: 0xfff3a1 });
    const beamMat = new T.MeshBasicMaterial({
      color: 0xfff1a8, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide
    });

    // Weighted round base (CylinderGeometry aligned with Z via rotation.x = PI/2)
    const base = addMesh(root, new T.CylinderGeometry(0.155, 0.170, 0.054, 24), coral, 0, 0, 0);
    base.rotation.x = Math.PI / 2;
    const stem = addMesh(root, new T.CylinderGeometry(0.034, 0.040, 0.070, 16), brass, 0, 0, 0.055);
    stem.rotation.x = Math.PI / 2;
    // Cute red power switch on base
    addMesh(root, new T.BoxGeometry(0.032, 0.022, 0.018),
      new T.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.5 }), 0.095, 0, 0.032);

    // Lower arm pivot at (0, 0, 0.085), axis="0 1 0"
    const arm1Pivot = new T.Group();
    arm1Pivot.position.set(0, 0, 0.085);
    root.add(arm1Pivot);
    addMesh(arm1Pivot, new T.SphereGeometry(0.032, 12, 10), brass, 0, 0, 0);
    // Twin parallel architect struts!
    addCapsuleBetween(arm1Pivot, [0.016, 0.018, 0], [0.016, 0.018, 0.42], 0.011, steel);
    addCapsuleBetween(arm1Pivot, [-0.016, -0.018, 0], [-0.016, -0.018, 0.42], 0.011, steel);
    addCapsuleBetween(arm1Pivot, [0.016, -0.018, 0], [0.016, -0.018, 0.42], 0.011, steel);
    addCapsuleBetween(arm1Pivot, [-0.016, 0.018, 0], [-0.016, 0.018, 0.42], 0.011, steel);

    // Elbow pivot at (0, 0, 0.42)
    const arm2Pivot = new T.Group();
    arm2Pivot.position.set(0, 0, 0.42);
    arm1Pivot.add(arm2Pivot);
    addMesh(arm2Pivot, new T.SphereGeometry(0.030, 12, 10), brass, 0, 0, 0);
    addCapsuleBetween(arm2Pivot, [0, 0.015, 0], [0, 0.015, 0.40], 0.012, coral);
    addCapsuleBetween(arm2Pivot, [0, -0.015, 0], [0, -0.015, 0.40], 0.012, coral);

    // Lamp shade head pivot at (0, 0, 0.40)
    const headPivot = new T.Group();
    headPivot.position.set(0, 0, 0.40);
    arm2Pivot.add(headPivot);
    addMesh(headPivot, new T.SphereGeometry(0.026, 10, 8), brass, 0, 0, 0);

    // Aimed cone shade along (+0.16, 0, -0.05)
    const shadeGroup = new T.Group();
    const aimDir = new T.Vector3(0.16, 0, -0.05).normalize();
    shadeGroup.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), aimDir);
    headPivot.add(shadeGroup);
    // Socket cap + flared cone shade + glowing warm lightbulb + soft light beam!
    addMesh(shadeGroup, new T.CylinderGeometry(0.042, 0.052, 0.08, 16), brass, 0, 0.01, 0);
    const shadeMat = new T.MeshStandardMaterial({ color: 0xe65340, roughness: 0.25, metalness: 0.15, side: T.DoubleSide });
    addMesh(shadeGroup, new T.CylinderGeometry(0.048, 0.135, 0.19, 22, 1, true), shadeMat, 0, -0.11, 0);
    const bulb = new T.Mesh(new T.SphereGeometry(0.052, 14, 12), bulbMat);
    bulb.position.set(0, -0.14, 0);
    shadeGroup.add(bulb);
    const beam = new T.Mesh(new T.ConeGeometry(0.28, 0.52, 18, 1, true), beamMat);
    beam.position.set(0, -0.44, 0);
    shadeGroup.add(beam);

    const shadow = makeShadowDisc(0.24);
    return {
      root, shadow,
      update(f, laneY = 0) {
        root.position.set(f[0], f[1] + laneY, f[2]);
        root.quaternion.set(f[4], f[5], f[6], f[3]);
        arm1Pivot.rotation.y = f[7];
        arm2Pivot.rotation.y = f[8];
        headPivot.rotation.y = f[9];
        shadow.position.set(f[0], f[1] + laneY, 0.005);
        const lift = Math.max(0, f[2] - 0.032);
        const sc = Math.max(0.4, 1.0 - lift * 0.45);
        shadow.scale.set(sc, sc, 1);
        shadow.material.opacity = 0.24 / (1 + lift * 2.5);
      }
    };
  }

  function buildRigForClip(clipKey, kind) {
    if (kind === 'fridge') {
      if (clipKey === 'fridge_upright') return buildFridgeRig(0xf6df9b, '#2a9d8f', 'PENGUIN');
      if (clipKey === 'fridge_hurdle') return buildFridgeRig(0x74d4c0, '#e63946', 'HURDLE-X');
      return buildFridgeRig(0x9ce0cc, '#ff6b6b', 'FROST-X');
    }
    if (kind === 'laptop') return buildLaptopRig();
    if (kind === 'ladder') return buildLadderRig();
    if (kind === 'cabinet') return buildCabinetRig();
    if (kind === 'trashcan') return buildTrashcanRig();
    if (kind === 'lounger') return buildLoungerRig();
    if (kind === 'lamp') return buildLampRig();
    return buildLaptopRig();
  }

  /* ======================== STAGE FACTORY ======================== */
  function create(container, data) {
    const scene = new T.Scene();
    scene.background = new T.Color(0xd5efed);
    scene.fog = new T.Fog(0xd5efed, 20, 62);

    const camera = new T.PerspectiveCamera(40, 1, 0.05, 160);
    const renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    scene.add(new T.HemisphereLight(0xfffaf0, 0x99c4b8, 1.35));
    const sun = new T.DirectionalLight(0xfff6e5, 1.55);
    sun.position.set(10, 16, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536);
    sun.shadow.bias = -0.0015;
    sun.shadow.normalBias = 0.035;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 55;
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 16;
    sun.shadow.camera.bottom = -16;
    scene.add(sun);
    const fill = new T.DirectionalLight(0xbbe8ff, 0.45);
    fill.position.set(-8, 6, -10);
    scene.add(fill);

    // Exact MuJoCo Z-up world inside Three.js Y-up scene
    const mjWorld = new T.Group();
    mjWorld.rotation.x = -Math.PI / 2;
    scene.add(mjWorld);

    // Wide 8-lane scrolling track (covers y from -5.6 to +5.6 -> Three z from -5.6 to +5.6)
    const trackGroup = new T.Group();
    scene.add(trackGroup);
    const grassMat = new T.MeshStandardMaterial({ color: 0x8ec99b, roughness: 0.95 });
    const trackMat = new T.MeshStandardMaterial({ color: 0xea9872, roughness: 0.85 });
    const whiteMat = new T.MeshBasicMaterial({ color: 0xfff8ec });
    const railMat = new T.MeshStandardMaterial({ color: 0xfbf5e6, roughness: 0.7 });

    const grass = new T.Mesh(new T.PlaneGeometry(180, 110), grassMat);
    grass.rotation.x = -Math.PI / 2; grass.position.set(0, -0.016, -6); grass.receiveShadow = true;
    trackGroup.add(grass);

    const track = new T.Mesh(new T.PlaneGeometry(180, 11.4), trackMat);
    track.rotation.x = -Math.PI / 2; track.position.set(0, -0.002, 0); track.receiveShadow = true;
    trackGroup.add(track);

    // Lane stripes every 1.4m (8 lanes total!)
    for (let k = -4; k <= 4; k++) {
      const stripe = new T.Mesh(new T.BoxGeometry(180, 0.004, 0.045), whiteMat);
      stripe.position.set(0, 0.001, k * 1.4);
      trackGroup.add(stripe);
    }

    const markers = [];
    for (let i = -12; i <= 32; i++) {
      const tick = new T.Mesh(new T.BoxGeometry(0.03, 0.005, 0.28), whiteMat);
      tick.position.set(i, 0.002, 5.42);
      trackGroup.add(tick);
      const tex = makeTexture(128, 64, (ctx) => {
        ctx.fillStyle = '#fff9ec'; ctx.textAlign = 'center';
        ctx.font = 'bold 42px sans-serif'; ctx.fillText(i + 'm', 64, 46);
      });
      const sign = new T.Mesh(
        new T.PlaneGeometry(0.60, 0.30),
        new T.MeshBasicMaterial({ map: tex, transparent: true })
      );
      sign.rotation.x = -Math.PI / 2;
      sign.position.set(i, 0.004, 5.95);
      sign.userData.offset = i;
      trackGroup.add(sign);
      markers.push(sign);

      const post = new T.Mesh(new T.BoxGeometry(0.05, 0.48, 0.05), railMat);
      post.position.set(i * 2, 0.24, -6.3);
      trackGroup.add(post);
    }
    const railTop = new T.Mesh(new T.BoxGeometry(180, 0.045, 0.04), railMat);
    railTop.position.set(0, 0.39, -6.3);
    trackGroup.add(railTop);

    // Checkered starting line at x = 0
    const startTex = makeTexture(64, 512, (ctx, w, h) => {
      const s = 32;
      for (let y = 0; y < h; y += s) {
        for (let x = 0; x < w; x += s) {
          ctx.fillStyle = ((x / s + y / s) % 2 === 0) ? '#ffffff' : '#24343b';
          ctx.fillRect(x, y, s, s);
        }
      }
    });
    const startLine = new T.Mesh(
      new T.PlaneGeometry(0.32, 11.2),
      new T.MeshBasicMaterial({ map: startTex, transparent: true, opacity: 0.88 })
    );
    startLine.rotation.x = -Math.PI / 2;
    startLine.position.set(0, 0.006, 0);
    scene.add(startLine);

    // Red-and-white striped Olympic Hurdles (fixed in world X at exact MuJoCo coordinates!)
    const hurdleGroup = new T.Group();
    scene.add(hurdleGroup);
    const stripeHurdleTex = makeTexture(256, 64, (ctx, w, h) => {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#e63946';
      for (let i = -2; i < 10; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 32, 0); ctx.lineTo(i * 32 + 16, 0);
        ctx.lineTo(i * 32 + 4, h); ctx.lineTo(i * 32 - 12, h);
        ctx.closePath(); ctx.fill();
      }
    });
    stripeHurdleTex.wrapS = T.RepeatWrapping;
    stripeHurdleTex.repeat.set(6, 1);
    const hurdleBarMat = new T.MeshStandardMaterial({ map: stripeHurdleTex, roughness: 0.42 });
    const hurdleLegMat = new T.MeshStandardMaterial({ color: 0xfbf8f1, roughness: 0.4, metalness: 0.25 });

    const hurdlesData = data.hurdles || [
      { x: 2.2, h: 0.20, thick: 0.06 },
      { x: 4.6, h: 0.28, thick: 0.06 },
      { x: 7.2, h: 0.36, thick: 0.06 },
    ];
    for (const b of hurdlesData) {
      const span = 6.2; // spans 4 hurdle lanes cleanly!
      const bar = addMesh(hurdleGroup, new T.BoxGeometry(b.thick, b.h, span), hurdleBarMat, b.x, b.h / 2, 0);
      // Smooth top rail matching MuJoCo capsule
      const topBar = addMesh(hurdleGroup, new T.CylinderGeometry(b.thick / 2, b.thick / 2, span, 12),
        hurdleBarMat, b.x, b.h, 0);
      topBar.rotation.x = Math.PI / 2;
      // Side L-stand posts every 1.4m
      for (const z of [-2.8, -1.4, 0, 1.4, 2.8]) {
        addMesh(hurdleGroup, new T.BoxGeometry(0.24, 0.024, 0.04), hurdleLegMat, b.x - 0.08, 0.012, z);
        addMesh(hurdleGroup, new T.BoxGeometry(0.036, b.h + 0.03, 0.036), hurdleLegMat, b.x, b.h / 2, z);
      }
    }

    // Background hills, trees & clouds
    const bgGroup = new T.Group();
    scene.add(bgGroup);
    const trunkMat = new T.MeshStandardMaterial({ color: 0x8b6748, roughness: 0.9 });
    const leaf1 = new T.MeshStandardMaterial({ color: 0x4ca476, roughness: 0.85 });
    const leaf2 = new T.MeshStandardMaterial({ color: 0x6ab96d, roughness: 0.85 });
    const hill1 = new T.MeshBasicMaterial({ color: 0x84c3af });
    const hill2 = new T.MeshBasicMaterial({ color: 0x97ceb9 });
    const cloudMat = new T.MeshBasicMaterial({ color: 0xfffef6 });

    for (let i = -16; i <= 26; i++) {
      const x = i * 2.6 + Math.sin(i * 4.3) * 0.6;
      const zTree = -9.2 - (i % 3) * 1.1;
      const trunk = new T.Mesh(new T.CylinderGeometry(0.08, 0.11, 0.9, 10), trunkMat);
      trunk.position.set(x, 0.45, zTree); bgGroup.add(trunk);
      const crown = new T.Mesh(new T.SphereGeometry(0.52 + 0.18 * Math.cos(i * 2.1), 12, 10), i % 2 ? leaf1 : leaf2);
      crown.position.set(x, 1.1, zTree); crown.scale.set(1, 1.25, 1); bgGroup.add(crown);

      const hill = new T.Mesh(new T.SphereGeometry(3.4, 16, 12), i % 2 ? hill1 : hill2);
      hill.position.set(i * 4.2, -0.5, -17.5);
      hill.scale.set(1.4, 0.65 + 0.25 * Math.sin(i * 1.7), 0.7);
      bgGroup.add(hill);

      if (i % 3 === 0) {
        const cx = i * 3.8 + 1.2, cy = 5.4 + 0.7 * Math.sin(i);
        for (const dx of [-0.65, 0, 0.68]) {
          const puff = new T.Mesh(new T.SphereGeometry(dx === 0 ? 0.62 : 0.42, 10, 8), cloudMat);
          puff.position.set(cx + dx, cy, -15.0); puff.scale.set(1.3, 0.72, 0.7); bgGroup.add(puff);
        }
      }
    }

    // Build rigs dynamically for every clip present in data.clips
    const rigs = {};
    for (const [k, clip] of Object.entries(data.clips)) {
      const r = buildRigForClip(k, clip.kind);
      mjWorld.add(r.root);
      mjWorld.add(r.shadow);
      rigs[k] = r;
    }

    // Impact shock-rings pool (triggered when an athlete slams down or clears a hurdle!)
    const rings = [];
    function spawnRing(wx, wz, colorHex = 0xfff3d6) {
      const mesh = new T.Mesh(
        new T.RingGeometry(0.18, 0.28, 20),
        new T.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.65, side: T.DoubleSide })
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(wx, 0.015, wz);
      scene.add(mesh);
      rings.push({ mesh, age: 0 });
    }

    // Orbit camera state
    let yaw = 0.42, pitch = 0.36, dist = 6.8, userZoomed = false;
    let dragging = false, lastX = 0, lastY = 0;

    container.addEventListener('pointerdown', (e) => {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
    });
    window.addEventListener('pointerup', () => { dragging = false; });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      yaw -= (e.clientX - lastX) * 0.007;
      pitch = Math.max(0.06, Math.min(1.28, pitch + (e.clientY - lastY) * 0.006));
      lastX = e.clientX; lastY = e.clientY;
    });
    container.addEventListener('wheel', (e) => {
      e.preventDefault();
      userZoomed = true;
      dist = Math.max(1.2, Math.min(26.0, dist * (1 + e.deltaY * 0.001)));
    }, { passive: false });

    function setCameraPreset(preset, scaleKind) {
      userZoomed = false;
      const baseD = scaleKind === 'small' ? 1.85 : scaleKind === 'medium' ? 3.2 : scaleKind === 'all' ? 10.8 : scaleKind === 'hurdles' ? 8.0 : 4.4;
      if (preset === 'follow') { yaw = 0.44; pitch = 0.34; dist = baseD; }
      else if (preset === 'side') { yaw = 0.0; pitch = 0.16; dist = baseD * 0.96; }
      else if (preset === 'front') { yaw = 1.15; pitch = 0.24; dist = baseD * 0.92; }
    }

    let trackBase = Infinity;
    function scrollTrack(x) {
      const b = Math.round(x);
      if (b === trackBase) return;
      trackBase = b;
      trackGroup.position.x = b;
      for (const s of markers) {
        const tex = s.material.map;
        const ctx = tex.image.getContext('2d');
        ctx.clearRect(0, 0, 128, 64);
        ctx.fillText((b + s.userData.offset) + 'm', 64, 46);
        tex.needsUpdate = true;
      }
    }

    function resize() {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    window.addEventListener('resize', resize);
    resize();

    function render(activeKeys, laneMap, isHurdles, framesByKey, dtReal) {
      hurdleGroup.visible = isHurdles;

      for (const [k, rig] of Object.entries(rigs)) {
        const show = activeKeys.includes(k) && framesByKey[k];
        rig.root.visible = show;
        rig.shadow.visible = show;
        if (show) rig.update(framesByKey[k], laneMap[k] || 0);
      }

      // Animate & prune shock rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.age += dtReal;
        const p = r.age / 0.55;
        if (p >= 1) {
          scene.remove(r.mesh);
          r.mesh.geometry.dispose();
          r.mesh.material.dispose();
          rings.splice(i, 1);
        } else {
          const s = 1 + p * 2.6;
          r.mesh.scale.set(s, s, 1);
          r.mesh.material.opacity = 0.65 * (1 - p);
        }
      }

      let focusX = 0, focusY = 0.45, focusZ = 0, activeDist = dist;
      if (activeKeys.length > 1) {
        const xs = activeKeys.map(k => framesByKey[k]?.[0] ?? 0);
        const minX = Math.min(...xs), maxX = Math.max(...xs);
        focusX = 0.48 * minX + 0.52 * maxX + 0.3;
        focusY = 0.45;
        focusZ = 0;
        if (!userZoomed) {
          const spanBase = activeKeys.length > 5 ? 9.6 : 6.4;
          activeDist = Math.min(22.0, Math.max(spanBase, spanBase * 0.72 + (maxX - minX) * 0.85));
        }
      } else if (activeKeys.length === 1) {
        const k = activeKeys[0];
        const f = framesByKey[k];
        const kind = data.clips[k]?.kind;
        focusX = f ? f[0] : 0;
        focusY = (kind === 'laptop' || kind === 'trashcan') ? Math.max(0.22, (f?.[2] ?? 0.15) + 0.08) : Math.max(0.50, (f?.[2] ?? 0.5) * 0.88);
        focusZ = f ? -(f[1] + (laneMap[k] || 0)) : 0;
      }

      scrollTrack(focusX);
      bgGroup.position.x = focusX * 0.62 + Math.round(focusX * 0.38 / 12) * 12;
      sun.position.set(focusX + 10, 16, 12);
      sun.target.position.set(focusX, 0, 0);
      sun.target.updateMatrixWorld();

      const cx = focusX + activeDist * Math.sin(yaw) * Math.cos(pitch);
      const cy = focusY + activeDist * Math.sin(pitch);
      const cz = focusZ + activeDist * Math.cos(yaw) * Math.cos(pitch);
      camera.position.set(cx, cy, cz);
      camera.lookAt(focusX, focusY, focusZ);
      renderer.render(scene, camera);
    }

    return { render, setCameraPreset, spawnRing, resize };
  }

  return { create };
})();
