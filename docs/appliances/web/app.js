/* Interactive controller for All-Stars Flat Race, 4-Way Hurdle Finals & Solo Inspection. */
(() => {
  const DATA = window.APPLIANCE_DATA;
  if (!DATA) {
    document.body.innerHTML = '<div style="padding:40px;font-family:sans-serif">Missing web/data.js — run train.py first.</div>';
    return;
  }

  const META = {
    fridge_chaos: {
      label: '🧊 越狱冰箱', short: '越狱冰箱', color: '#2a9d8f', scale: 'large',
      desc: '双开门 + 下冷冻门 3 铰链，彻底放弃直立尊严，蛙泳甩门飞驰！',
      joints: [
        { name: '左开门', min: 0.02, max: 2.85, unit: '°' },
        { name: '右开门', min: 0.02, max: 2.85, unit: '°' },
        { name: '下冷冻门', min: 0.02, max: 2.35, unit: '°' },
      ],
    },
    fridge_upright: {
      label: '🐧 直立冰箱', short: '直立冰箱', color: '#d99616', scale: 'large',
      desc: '同样 3 扇门但要求站稳别摔，靠狂甩门和拍冷冻门一路蹦跶！',
      joints: [
        { name: '左开门', min: 0.02, max: 2.85, unit: '°' },
        { name: '右开门', min: 0.02, max: 2.85, unit: '°' },
        { name: '下冷冻门', min: 0.02, max: 2.35, unit: '°' },
      ],
    },
    laptop_sprint: {
      label: '💻 单铰链笔记本', short: '笔记本', color: '#4f6d7a', scale: 'small',
      desc: '全身仅 1 个 5°–175° 屏幕转轴，从桌面平静开机瞬间暴走翻身！',
      joints: [{ name: '屏幕转轴', min: 0.08, max: 3.05, unit: '°' }],
    },
    ladder_sprint: {
      label: '🪜 折叠人字梯', short: '人字梯', color: '#e09f24', scale: 'large',
      desc: '仅顶部 1 个开合折页（没膝盖），纯靠人字劈叉和收腿硬跨！',
      joints: [{ name: '顶折页', min: -0.10, max: 2.05, unit: '°' }],
    },
    cabinet_sprint: {
      label: '🗄️ 三层五斗柜', short: '五斗柜', color: '#b57b4a', scale: 'large',
      desc: '零旋转铰链！全身只有 3 个滑动抽屉，靠疯狂“吐舌头”甩重心前进！',
      joints: [
        { name: '顶抽屉', min: 0.0, max: 0.50, unit: 'cm' },
        { name: '中抽屉', min: 0.0, max: 0.50, unit: 'cm' },
        { name: '底抽屉', min: 0.0, max: 0.50, unit: 'cm' },
      ],
    },
    trash_sprint: {
      label: '🗑️ 翻盖垃圾桶', short: '垃圾桶', color: '#4a7c64', scale: 'medium',
      desc: '脚踏厨房垃圾桶，只有顶盖和脚踏板 2 个铰链！',
      joints: [
        { name: '翻盖', min: 0.02, max: 2.75, unit: '°' },
        { name: '脚踏板', min: -0.55, max: 1.35, unit: '°' },
      ],
    },
    lounger_sprint: {
      label: '🏖️ 折叠沙滩椅', short: '沙滩椅', color: '#2b7de9', scale: 'large',
      desc: '靠背 + 脚托 + 后折腿 3 折页，夏日躺椅化身毛毛虫弹射狂奔！',
      joints: [
        { name: '靠背折页', min: -1.35, max: 1.35, unit: '°' },
        { name: '脚托折页', min: -1.25, max: 1.55, unit: '°' },
        { name: '后折腿', min: -1.15, max: 1.15, unit: '°' },
      ],
    },
    lamp_sprint: {
      label: '💡 跳跳台灯', short: '跳跳台灯', color: '#e65340', scale: 'medium',
      desc: '经典皮克斯式三节弹簧臂台灯，天生蓄力起跳选手！',
      joints: [
        { name: '底座臂', min: -1.25, max: 1.25, unit: '°' },
        { name: '肘关节', min: -2.15, max: 2.15, unit: '°' },
        { name: '灯头', min: -1.85, max: 1.85, unit: '°' },
      ],
    },
    fridge_hurdle: {
      label: '🧊 冰箱 · 跨栏', short: '跨栏冰箱', color: '#1f9d8b', scale: 'large',
      desc: '22 kg 对开门冰箱挑战 20 / 28 / 36 cm 三级实心栏架！',
      joints: [
        { name: '左开门', min: 0.02, max: 2.85, unit: '°' },
        { name: '右开门', min: 0.02, max: 2.85, unit: '°' },
        { name: '下冷冻门', min: 0.02, max: 2.35, unit: '°' },
      ],
    },
    lamp_hurdle: {
      label: '💡 台灯 · 跨栏', short: '跨栏台灯', color: '#e65340', scale: 'medium',
      desc: '皮克斯跳跳灯现场表演弹簧蓄力飞越红白栏架！',
      joints: [
        { name: '底座臂', min: -1.25, max: 1.25, unit: '°' },
        { name: '肘关节', min: -2.15, max: 2.15, unit: '°' },
        { name: '灯头', min: -1.85, max: 1.85, unit: '°' },
      ],
    },
    lounger_hurdle: {
      label: '🏖️ 沙滩椅 · 跨栏', short: '跨栏躺椅', color: '#2b7de9', scale: 'large',
      desc: '折叠沙滩椅拱背起跳，硬刚三道红白栏架！',
      joints: [
        { name: '靠背折页', min: -1.35, max: 1.35, unit: '°' },
        { name: '脚托折页', min: -1.25, max: 1.55, unit: '°' },
        { name: '后折腿', min: -1.15, max: 1.15, unit: '°' },
      ],
    },
    ladder_hurdle: {
      label: '🪜 人字梯 · 跨栏', short: '跨栏梯子', color: '#e09f24', scale: 'large',
      desc: '单铰链人字梯尝试跨步翻越三级障碍栏！',
      joints: [{ name: '顶折页', min: -0.10, max: 2.05, unit: '°' }],
    },
  };

  const FLAT_KEYS = [
    'fridge_chaos', 'lounger_sprint', 'lamp_sprint', 'ladder_sprint',
    'cabinet_sprint', 'trash_sprint', 'fridge_upright', 'laptop_sprint'
  ].filter(k => DATA.clips[k]);

  const HURDLE_KEYS = [
    'fridge_hurdle', 'lamp_hurdle', 'lounger_hurdle', 'ladder_hurdle'
  ].filter(k => DATA.clips[k]);

  // Build top mode tabs dynamically from available clips
  const tabsEl = document.getElementById('tabs');
  const tabDefs = [
    { mode: 'race_flat', text: `🏆 平地全明星 (${FLAT_KEYS.length})`, cls: '' },
  ];
  if (HURDLE_KEYS.length) {
    tabDefs.push({ mode: 'race_hurdles', text: `🚧 跨栏决赛 (${HURDLE_KEYS.length})`, cls: 'hurdle-tab' });
  }
  tabDefs.push({ sep: true });
  for (const k of FLAT_KEYS) {
    tabDefs.push({ mode: k, text: META[k]?.label || k, cls: '' });
  }
  if (HURDLE_KEYS.length) {
    tabDefs.push({ sep: true });
    for (const k of HURDLE_KEYS) {
      tabDefs.push({ mode: k, text: META[k]?.label || k, cls: 'hurdle-tab' });
    }
  }
  tabsEl.innerHTML = tabDefs.map(d =>
    d.sep ? '<span class="tab-sep"></span>'
          : `<button class="tab-btn ${d.cls}" data-mode="${d.mode}">${d.text}</button>`
  ).join('');

  const stageEl = document.getElementById('stage');
  const stage = window.ApplianceStage.create(stageEl, DATA);
  const hudEl = document.getElementById('hud');
  const tickerText = document.getElementById('tickerText');
  const playBtn = document.getElementById('playBtn');
  const scrub = document.getElementById('scrub');
  const timeLabel = document.getElementById('timeLabel');

  let viewMode = 'race_flat';
  let camPreset = 'follow';
  let playing = true;
  let speed = 1.0;
  let simTime = 0;
  const duration = DATA.duration || 10.0;
  scrub.max = String(duration);

  function getActiveSetup(mode) {
    if (mode === 'race_flat') {
      const n = FLAT_KEYS.length;
      const laneMap = {};
      FLAT_KEYS.forEach((k, i) => { laneMap[k] = ((n - 1) / 2 - i) * 1.4; });
      return { keys: FLAT_KEYS, laneMap, isHurdles: false, scaleKind: 'all' };
    }
    if (mode === 'race_hurdles') {
      const n = HURDLE_KEYS.length;
      const laneMap = {};
      HURDLE_KEYS.forEach((k, i) => { laneMap[k] = ((n - 1) / 2 - i) * 1.4; });
      return { keys: HURDLE_KEYS, laneMap, isHurdles: true, scaleKind: 'hurdles' };
    }
    const clip = DATA.clips[mode];
    const isHurdles = clip?.course === 'hurdles';
    return { keys: [mode], laneMap: { [mode]: 0 }, isHurdles, scaleKind: META[mode]?.scale || 'large' };
  }

  function sampleClip(clip, t) {
    const frames = clip.frames;
    const dt = clip.dt || DATA.dt || 0.025;
    const idx = Math.min(frames.length - 2, Math.max(0, Math.floor(t / dt)));
    const alpha = Math.min(1, Math.max(0, (t - idx * dt) / dt));
    const a = frames[idx], b = frames[idx + 1];
    const out = new Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = a[i] + (b[i] - a[i]) * alpha;
    const dot = a[3]*b[3] + a[4]*b[4] + a[5]*b[5] + a[6]*b[6];
    const sgn = dot < 0 ? -1 : 1;
    let qw = a[3] + (b[3]*sgn - a[3]) * alpha;
    let qx = a[4] + (b[4]*sgn - a[4]) * alpha;
    let qy = a[5] + (b[5]*sgn - a[5]) * alpha;
    let qz = a[6] + (b[6]*sgn - a[6]) * alpha;
    const norm = Math.hypot(qw, qx, qy, qz) || 1;
    out[3] = qw / norm; out[4] = qx / norm; out[5] = qy / norm; out[6] = qz / norm;
    return { frame: out, vx: (b[0] - a[0]) / dt, vz: (b[2] - a[2]) / dt };
  }

  // Track hurdle clearances to trigger celebratory rings!
  let lastClearedCount = {};
  function checkMilestones(setup, sampled) {
    if (!setup.isHurdles) return;
    const hurdles = DATA.hurdles || [{ x: 2.2 }, { x: 4.6 }, { x: 7.2 }];
    for (const k of setup.keys) {
      const x = sampled[k].frame[0];
      const cleared = hurdles.filter(h => x > h.x + 0.2).length;
      const prev = lastClearedCount[k] || 0;
      if (cleared > prev) {
        const hx = hurdles[cleared - 1].x;
        stage.spawnRing(hx + 0.2, -(sampled[k].frame[1] + (setup.laneMap[k] || 0)), 0xffe066);
      }
      lastClearedCount[k] = cleared;
    }
  }

  function updateTicker(setup, sampled) {
    const hurdles = DATA.hurdles || [{ x: 2.2 }, { x: 4.6 }, { x: 7.2 }];
    if (setup.keys.length > 1) {
      const sorted = setup.keys.map(k => ({ k, x: sampled[k].frame[0], vx: sampled[k].vx })).sort((a, b) => b.x - a.x);
      const lead = sorted[0], second = sorted[1];
      if (simTime < 0.5) {
        tickerText.textContent = setup.isHurdles
          ? '发令枪响！全员冲向 1 号栏架（2.2m / 高 20cm），谁能成功起飞？'
          : '发令枪响！零假腿全明星同时暴走，门轴、抽屉、折页全面超载！';
      } else if (setup.isHurdles) {
        const c = hurdles.filter(h => lead.x > h.x + 0.25).length;
        tickerText.textContent = c > 0
          ? `${META[lead.k].short} 强势领跑（${lead.x.toFixed(2)}m），已翻越 ${c}/3 道红白栏架！`
          : `${META[lead.k].short} 冲在最前（${lead.x.toFixed(2)}m），正准备强攻第 1 道栏架！`;
      } else {
        const gap = second ? (lead.x - second.x).toFixed(2) : '0.00';
        tickerText.textContent = `${META[lead.k].short} 以 ${lead.x.toFixed(2)}m 领跑全场，甩开第二名 ${META[second.k].short} ${gap}m！`;
      }
    } else {
      const k = setup.keys[0];
      const f = sampled[k].frame;
      const clip = DATA.clips[k];
      if (setup.isHurdles) {
        const c = hurdles.filter(h => f[0] > h.x + 0.25).length;
        tickerText.textContent = `${META[k].label} · 当前 ${f[0].toFixed(2)}m，已越栏 ${c}/3（10s 实测 ${clip.dt4_dist.toFixed(2)}m）`;
      } else {
        tickerText.textContent = `${META[k].label} · 实时速度 ${sampled[k].vx.toFixed(1)} m/s，腾空率 ${clip.airborne_pct}%（点击左侧/上方随时切换视角）`;
      }
    }
  }

  function updateHud(setup, sampled) {
    if (setup.keys.length > 1) {
      const hurdles = DATA.hurdles || [{ x: 2.2 }, { x: 4.6 }, { x: 7.2 }];
      const order = setup.keys.map(k => ({
        key: k, x: sampled[k].frame[0], vx: sampled[k].vx,
        finalX: DATA.clips[k].dt4_dist,
        clearedNow: hurdles.filter(h => sampled[k].frame[0] > h.x + 0.25).length,
        clearedEnd: DATA.clips[k].hurdles_cleared || 0,
      })).sort((a, b) => b.x - a.x);
      const maxRef = Math.max(1.5, ...order.map(o => Math.max(o.finalX, o.x)));
      hudEl.innerHTML = `
        <div class="hud-title">
          <span>${setup.isHurdles ? '🚧 跨栏障碍决赛' : '🏆 平地全明星赛'}</span>
          <span class="badge ${setup.isHurdles ? 'hurdle' : ''}">DT/4 实测</span>
        </div>
        <div class="hud-desc">${setup.isHurdles
          ? '3 道实心红白栏架 (20 / 28 / 36 cm)，点击任意选手切入特写！'
          : '全部零假腿，只驱动自带门轴/抽屉/折页。点击任意选手看单机特写！'}</div>
        ${order.map((o, idx) => `
          <div class="racer-row" data-jump="${o.key}">
            <span class="racer-dot" style="background:${META[o.key].color}"></span>
            <div class="racer-meta">
              <div class="racer-name">
                <span>#${idx + 1} ${META[o.key].short}</span>
                <span>${o.x.toFixed(2)} m</span>
              </div>
              <div class="racer-sub">${setup.isHurdles
                ? `越栏 ${o.clearedNow}/3 · 终程 ${o.finalX.toFixed(2)}m`
                : `瞬时 ${o.vx.toFixed(1)} m/s · 终程 ${o.finalX.toFixed(2)}m`}</div>
              <div class="bar-bg">
                <div class="bar-fill" style="width:${Math.max(2, Math.min(100, (o.x / maxRef) * 100))}%;background:${META[o.key].color}"></div>
              </div>
            </div>
          </div>
        `).join('')}
      `;
      hudEl.querySelectorAll('.racer-row').forEach(row => {
        row.addEventListener('click', () => switchMode(row.dataset.jump));
      });
    } else {
      const k = setup.keys[0];
      const clip = DATA.clips[k];
      const meta = META[k];
      const s = sampled[k];
      const f = s.frame;
      const jointsHtml = meta.joints.map((j, i) => {
        const val = f[7 + i];
        const pct = Math.max(0, Math.min(100, ((val - j.min) / (j.max - j.min)) * 100));
        const txt = j.unit === 'cm' ? `${Math.round(val * 100)}cm` : `${Math.round(val * 180 / Math.PI)}°`;
        return `
          <div class="joint-row">
            <span>${j.name}</span>
            <div class="joint-track"><div class="joint-fill" style="width:${pct}%;background:${meta.color}"></div></div>
            <span class="joint-deg">${txt}</span>
          </div>
        `;
      }).join('');
      hudEl.innerHTML = `
        <div class="hud-title">
          <span>${meta.label}</span>
          <span class="badge ${setup.isHurdles ? 'hurdle' : ''}">${setup.isHurdles ? `越栏 ${clip.hurdles_cleared}/3` : `漂移 ${clip.drift_pct.toFixed(1)}%`}</span>
        </div>
        <div class="hud-desc">${meta.desc}</div>
        <div class="stats-grid">
          <div class="stat-box"><div class="stat-label">当前位移</div><div class="stat-val">${f[0].toFixed(2)} m</div></div>
          <div class="stat-box"><div class="stat-label">10s 实测 (DT/4)</div><div class="stat-val">${clip.dt4_dist.toFixed(2)} m</div></div>
          <div class="stat-box"><div class="stat-label">瞬时速度</div><div class="stat-val">${s.vx.toFixed(2)} m/s</div></div>
          <div class="stat-box"><div class="stat-label">腾空占比</div><div class="stat-val">${clip.airborne_pct}%</div></div>
        </div>
        <div class="joints-box">${jointsHtml}</div>
      `;
    }
  }

  function switchMode(mode) {
    viewMode = mode;
    lastClearedCount = {};
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
    const setup = getActiveSetup(mode);
    stage.setCameraPreset(camPreset, setup.scaleKind);
  }

  tabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (btn) switchMode(btn.dataset.mode);
  });
  document.querySelectorAll('.pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      camPreset = btn.dataset.cam;
      document.querySelectorAll('.pill-btn').forEach(b => b.classList.toggle('active', b === btn));
      stage.setCameraPreset(camPreset, getActiveSetup(viewMode).scaleKind);
    });
  });
  document.querySelectorAll('.spd-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      speed = parseFloat(btn.dataset.spd);
      document.querySelectorAll('.spd-btn').forEach(b => b.classList.toggle('active', b === btn));
    });
  });

  function setPlaying(p) {
    playing = p;
    playBtn.textContent = playing ? '⏸' : '▶';
  }
  playBtn.addEventListener('click', () => setPlaying(!playing));
  scrub.addEventListener('input', () => {
    simTime = parseFloat(scrub.value);
    lastClearedCount = {};
    setPlaying(false);
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); setPlaying(!playing); }
    if (e.code === 'ArrowRight') { simTime = Math.min(duration, simTime + 0.2); setPlaying(false); }
    if (e.code === 'ArrowLeft') { simTime = Math.max(0, simTime - 0.2); lastClearedCount = {}; setPlaying(false); }
  });

  const initialHash = (location.hash || '').replace(/^#/, '');
  if (initialHash === 'hurdles' && HURDLE_KEYS.length) switchMode('race_hurdles');
  else if (DATA.clips[initialHash]) switchMode(initialHash);
  else switchMode('race_flat');

  let lastTs = performance.now();
  function tick(now) {
    const dtReal = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    if (playing) {
      simTime += dtReal * speed;
      if (simTime > duration) { simTime = 0; lastClearedCount = {}; }
      scrub.value = simTime.toFixed(3);
    }
    timeLabel.textContent = `${simTime.toFixed(2)}s / ${duration.toFixed(0)}s`;

    const setup = getActiveSetup(viewMode);
    const sampled = {};
    const framesByKey = {};
    for (const k of setup.keys) {
      sampled[k] = sampleClip(DATA.clips[k], simTime);
      framesByKey[k] = sampled[k].frame;
    }
    checkMilestones(setup, sampled);
    stage.render(setup.keys, setup.laneMap, setup.isHurdles, framesByKey, dtReal);
    updateHud(setup, sampled);
    updateTicker(setup, sampled);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
