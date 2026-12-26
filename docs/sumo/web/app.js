/* Interactive Sumo Tournament Controller (4 1v1 duels + 4-Way Royal Rumble). */
(() => {
  const DATA = window.SUMO_DATA;
  if (!DATA) {
    document.body.innerHTML = '<div style="padding:40px;font-family:sans-serif">Missing web/data.js — run train.py first.</div>';
    return;
  }

  const COLORS = {
    mint: '#2a9d8f', cream: '#d99616', blue: '#2b7de9',
    coral: '#e05a47', oak: '#b57b4a', yellow: '#e09f24'
  };
  const TAB_ICONS = {
    fridge_derby: '🧊 冰箱互扇',
    fridge_vs_lounger: '🧊 冰箱 vs 🏖️ 沙滩椅',
    cabinet_vs_lamp: '🗄️ 五斗柜 vs 💡 台灯',
    ladder_vs_lounger: '🪜 梯子 vs 🏖️ 沙滩椅',
    royal_rumble: '👑 四机大逃杀',
  };

  const MATCH_KEYS = [
    'fridge_derby', 'fridge_vs_lounger', 'cabinet_vs_lamp', 'ladder_vs_lounger', 'royal_rumble'
  ].filter(k => DATA.matches[k]);

  const tabsEl = document.getElementById('tabs');
  tabsEl.innerHTML = MATCH_KEYS.map(k =>
    `<button class="tab-btn ${k === 'royal_rumble' ? 'rumble-tab' : ''}" data-match="${k}">${TAB_ICONS[k] || k}</button>`
  ).join('');

  const stage = window.SumoStage.create(document.getElementById('stage'));
  const hudEl = document.getElementById('hud');
  const koBanner = document.getElementById('koBanner');
  const tickerText = document.getElementById('tickerText');
  const playBtn = document.getElementById('playBtn');
  const scrub = document.getElementById('scrub');
  const timeLabel = document.getElementById('timeLabel');

  let matchKey = MATCH_KEYS[0];
  let camPreset = 'ringside';
  let playing = true;
  let speed = 1.0;
  let simTime = 0;
  let duration = 12.0;

  let firedSparks = new Set();
  let splashed = new Set();
  let bannerTimer = 0;

  function showKoToast(text) {
    koBanner.textContent = text;
    koBanner.classList.add('show');
    bannerTimer = 2.4;
  }

  function resetFxState() {
    firedSparks = new Set();
    splashed = new Set();
    koBanner.classList.remove('show');
    bannerTimer = 0;
    stage.clearFx();
  }

  function switchMatch(key) {
    matchKey = key;
    simTime = 0;
    scrub.value = '0';
    resetFxState();
    const m = DATA.matches[key];
    duration = m.duration || ((m.frames.length - 1) * (m.dt || DATA.dt || 0.025));
    scrub.max = duration.toFixed(2);
    stage.loadMatch(m);
    stage.setCameraPreset(camPreset, m.ring_r);
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.match === key));
  }

  function sampleMatch(match, t) {
    const frames = match.frames;
    const dt = match.dt || DATA.dt || 0.025;
    const idx = Math.min(frames.length - 2, Math.max(0, Math.floor(t / dt)));
    const alpha = Math.min(1, Math.max(0, (t - idx * dt) / dt));
    const a = frames[idx], b = frames[idx + 1];

    const poses = [];
    let off = 0;
    for (const f of match.fighters) {
      const len = 7 + f.na;
      const q = new Array(len);
      for (let i = 0; i < len; i++) q[i] = a[off + i] + (b[off + i] - a[off + i]) * alpha;
      // Quaternion slerp-approx with hemisphere flip check
      const dot = a[off+3]*b[off+3] + a[off+4]*b[off+4] + a[off+5]*b[off+5] + a[off+6]*b[off+6];
      const sgn = dot < 0 ? -1 : 1;
      let qw = a[off+3] + (b[off+3]*sgn - a[off+3]) * alpha;
      let qx = a[off+4] + (b[off+4]*sgn - a[off+4]) * alpha;
      let qy = a[off+5] + (b[off+5]*sgn - a[off+5]) * alpha;
      let qz = a[off+6] + (b[off+6]*sgn - a[off+6]) * alpha;
      const norm = Math.hypot(qw, qx, qy, qz) || 1;
      q[3] = qw / norm; q[4] = qx / norm; q[5] = qy / norm; q[6] = qz / norm;
      poses.push(q);
      off += len;
    }
    return poses;
  }

  function updateHudAndCommentary(match, poses) {
    const ringR = match.ring_r;
    const koTimes = match.ko_time;
    const aliveNow = match.fighters.map((_, i) => koTimes[i] === null || simTime < koTimes[i]);
    const aliveCount = aliveNow.filter(Boolean).length;
    const matchEnded = aliveCount <= 1 || simTime >= duration - 0.1;

    hudEl.innerHTML = `
      <div class="hud-title">
        <span>🥊 ${match.title}</span>
        <span class="badge">DT/4 实测</span>
      </div>
      <div class="hud-desc">擂台半径 ${ringR.toFixed(2)}m · 零假腿对抗演化，先落水者出局！</div>
      ${match.fighters.map((f, i) => {
        const q = poses[i];
        const r = Math.hypot(q[0], q[1]);
        const rPct = Math.min(100, Math.round((r / ringR) * 100));
        const isKo = !aliveNow[i];
        const isWin = matchEnded && i === match.winner;
        let pillCls = 'status-ok', pillTxt = '稳居中场';
        if (isKo) { pillCls = 'status-ko'; pillTxt = `💀 ${koTimes[i].toFixed(1)}s 落水`; }
        else if (isWin) { pillCls = 'status-win'; pillTxt = '👑 擂主胜出'; }
        else if (rPct >= 72) { pillCls = 'status-edge'; pillTxt = '⚠️ 悬崖边缘'; }
        const col = COLORS[f.skin] || '#c83e37';
        return `
          <div class="fighter-card ${isKo ? 'ko' : ''} ${isWin ? 'winner' : ''}">
            <div class="fighter-head">
              <span class="fighter-left"><span class="dot" style="background:${col}"></span>${f.name}</span>
              <span class="status-pill ${pillCls}">${pillTxt}</span>
            </div>
            <div class="meter-row">
              <span>距崖边</span>
              <div class="bar-bg"><div class="bar-fill" style="width:${isKo ? 100 : rPct}%;background:${rPct >= 72 || isKo ? '#c83e37' : col}"></div></div>
              <span>${isKo ? 'OUT' : Math.max(0, ringR - r).toFixed(2) + 'm'}</span>
            </div>
          </div>
        `;
      }).join('')}
      <div class="match-meta">
        <div class="meta-box"><div class="meta-label">实测碰撞帧</div><div class="meta-val">${match.contacts}</div></div>
        <div class="meta-box"><div class="meta-label">最终胜者</div><div class="meta-val">${match.winner >= 0 ? match.fighters[match.winner].name : '平局'}</div></div>
      </div>
    `;

    // Live broadcast ticker
    if (simTime < 0.6) {
      tickerText.textContent = `锣响开打！${match.fighters.map(f => f.name).join(' vs ')} 冲向土俵中央！`;
    } else if (matchEnded && match.winner >= 0) {
      const wf = match.fighters[match.winner];
      const kos = koTimes.filter(x => x !== null).length;
      tickerText.textContent = kos > 0
        ? `👑 终局决出！${wf.name} 顶住乱战，成功将对手全部送进水池加冕擂主！`
        : `👑 ${duration.toFixed(0)} 秒激战结束！${wf.name} 占据圆心优势判定获胜！`;
    } else {
      const edgeIdx = match.fighters.findIndex((_, i) => aliveNow[i] && Math.hypot(poses[i][0], poses[i][1]) / ringR > 0.75);
      if (edgeIdx >= 0) {
        tickerText.textContent = `⚠️ 惊险！${match.fighters[edgeIdx].name} 已被逼到土俵边缘，随时可能掉进水里！`;
      } else {
        tickerText.textContent = `激烈缠斗中！场上还剩 ${aliveCount}/${match.fighters.length} 台家电死守圆台！`;
      }
    }
    return { showCrown: matchEnded && match.winner >= 0 && aliveNow[match.winner] };
  }

  tabsEl.addEventListener('click', e => {
    const btn = e.target.closest('.tab-btn');
    if (btn) switchMatch(btn.dataset.match);
  });
  document.querySelectorAll('.pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      camPreset = btn.dataset.cam;
      document.querySelectorAll('.pill-btn').forEach(b => b.classList.toggle('active', b === btn));
      stage.setCameraPreset(camPreset, DATA.matches[matchKey].ring_r);
    });
  });
  document.querySelectorAll('.spd-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      speed = parseFloat(btn.dataset.spd);
      document.querySelectorAll('.spd-btn').forEach(b => b.classList.toggle('active', b === btn));
    });
  });
  function setPlaying(p) { playing = p; playBtn.textContent = playing ? '⏸' : '▶'; }
  playBtn.addEventListener('click', () => setPlaying(!playing));
  scrub.addEventListener('input', () => {
    simTime = parseFloat(scrub.value);
    resetFxState();
    setPlaying(false);
  });
  window.addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); setPlaying(!playing); }
    if (e.code === 'ArrowRight') { simTime = Math.min(duration, simTime + 0.25); setPlaying(false); }
    if (e.code === 'ArrowLeft') { simTime = Math.max(0, simTime - 0.25); resetFxState(); setPlaying(false); }
  });

  const hash = (location.hash || '').replace(/^#/, '');
  switchMatch(DATA.matches[hash] ? hash : MATCH_KEYS[0]);

  let lastTs = performance.now();
  function tick(now) {
    const dtReal = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    if (playing) {
      simTime += dtReal * speed;
      if (simTime > duration) { simTime = 0; resetFxState(); }
      scrub.value = simTime.toFixed(3);
    }
    timeLabel.textContent = `${simTime.toFixed(2)}s / ${duration.toFixed(1)}s`;

    const match = DATA.matches[matchKey];
    const poses = sampleMatch(match, simTime);

    // Trigger physical collision sparks!
    if (playing) {
      match.sparks.forEach((sp, idx) => {
        if (!firedSparks.has(idx) && simTime >= sp[0] && simTime <= sp[0] + 0.25) {
          firedSparks.add(idx);
          stage.spawnSpark(sp[1], sp[2], sp[3]);
          stage.triggerShake(0.08);
        }
      });
      // Trigger water splash & KO banner when fighter hits water plane!
      match.fighters.forEach((f, i) => {
        const q = poses[i];
        if (!splashed.has(i) && q[2] < -1.25) {
          splashed.add(i);
          stage.spawnSplash(q[0], q[1]);
          stage.triggerShake(0.14);
          showKoToast(`💦 K.O.! ${f.name} 掉进水里了！`);
        }
      });
    }

    if (bannerTimer > 0) {
      bannerTimer -= dtReal;
      if (bannerTimer <= 0) koBanner.classList.remove('show');
    }

    const { showCrown } = updateHudAndCommentary(match, poses);
    stage.render(poses, match.winner, showCrown, dtReal);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
