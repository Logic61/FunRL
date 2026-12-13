'use strict';
const $ = id => document.getElementById(id);
const ctx = null;
let tick = 0, last = 0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const panels = ['原版档案', '行为档案', '行为档案 · 允许头部触地'].map((label, index) => {
  const article = document.createElement('article');
  article.innerHTML = `<h2><small>0${index+1}</small>${label}</h2><canvas width="560" height="400"></canvas><select aria-label="${label}"></select><output></output>`;
  document.querySelector('main').append(article);
  return {context:article.querySelector('canvas').getContext('2d'), menu:article.querySelector('select'),
    output:article.querySelector('output'), mode:['v2','behavior','free'][index]};
});
function choose(panel, replay) {
  panel.replay = replay;
  panel.frames = decode(replay);
  const {flight, switches, turns} = replay.motion;
  panel.output.textContent = `位移 ${replay.stats.dx.toFixed(1)} u　腾空 ${(100*flight).toFixed(1)}%　轮换 ${switches} 次　净转 ${turns.toFixed(2)} 圈`;
  panel.unit = Math.min(64, ...panel.frames.map(frame => Math.min(...frame.nodes.map(point =>
    Math.min(260/(Math.abs(point.x-frame.x)+.85), 330/(point.y+.85))))));
  drawPanel(panel);
}
function populate() {
  tick = 0;
  for (const panel of panels) {
    const rows = [...data.groups[$('seed').value][panel.mode]];
    const key = $('pick').value === 'variety' ? {v2:'dx', behavior:'switches', free:'flight'}[panel.mode] : $('pick').value;
    const rank = row => key === 'dx' ? row.stats.dx : row.motion.distance < 10 ? -1 : row.motion[key];
    rows.sort((left,right) => rank(right)-rank(left) || right.stats.dx-left.stats.dx);
    panel.menu.replaceChildren(...rows.map(row => new Option(`${row.niche.join(' · ')}　${row.family}　/　${row.stats.dx.toFixed(1)} u`, row.niche.join(''))));
    panel.menu.onchange = () => choose(panel, rows[panel.menu.selectedIndex]);
    choose(panel, rows[0]);
  }
  paint();
}
function drawPanel({context, frames, replay, unit}) {
  const frame = frames[Math.round(tick)];
  const nodes = frame.nodes.map(point => ({...point, x:280+(point.x-frame.x)*unit, y:355-point.y*unit}));
  context.clearRect(0,0,560,400);
  for (let mark=Math.floor(frame.x-280/unit); mark<=frame.x+280/unit; mark++) {
    const left = 280+(mark-frame.x)*unit;
    context.fillStyle = '#89f9e51a';
    context.fillRect(left,0,1,355);
    context.fillStyle = '#a5dcd7';
    context.fillRect(left,355,1,8);
    context.font='14px monospace';
    if (mark%2===0) context.fillText(mark,left-6,384);
  }
  context.save();
  context.beginPath(); context.rect(0,0,560,355); context.clip();
  body(context,replay,{nodes,strain:frame.strain},unit,$('style').value,tick*data.dt,frame.speed,0,true);
  context.restore();
  context.fillStyle='#76ead6'; context.fillRect(0,354,560,2);
  for (const point of nodes) if (point.contact) oval(context,point.x,355,5,'#ffc665');
}
function paint() {
  panels.forEach(drawPanel);
  $('seek').value = Math.round(tick);
  document.querySelector('time').textContent = `${(tick*data.dt).toFixed(2)} / 6.40 s`;
  $('play').textContent = playing ? '暂停' : '播放';
}
function animate(now) {
  if (playing && last) {
    tick = (tick + Math.min(100, now-last)*Number($('rate').value)/(1000*data.dt)) % 320;
    paint();
  }
  last = now;
  requestAnimationFrame(animate);
}
for (const seed of Object.keys(data.groups).reverse()) $('seed').add(new Option(seed,seed));
$('seed').onchange = $('pick').onchange = populate;
$('style').onchange = paint;
$('play').onclick = () => { playing = !playing; paint(); };
$('seek').oninput = () => { playing = false; tick = +$('seek').value; paint(); };
populate();
requestAnimationFrame(animate);
