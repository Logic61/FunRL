'use strict';

const $ = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];
const warningHeight = data.headLimit + .30;
const view = $('view'), ctx = view.getContext('2d');
const pressed = (el, on) => el.setAttribute('aria-pressed', String(on));
const icon = name => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
for (const i of all('[data-icon]')) i.innerHTML = icon(i.dataset.icon);
$('seed').textContent = 'Seed ' + data.seed;
$('seed').title = data.run;

let world, replay, frames, time = 0, last, mode = 'jelly', eyes = true;
let animation;
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let width, height, scale, floor, camera;
const X = x => width * .46 + (x - camera) * scale;
const Y = y => floor - y * scale;
const palette = ['#314665','#336682','#248d96','#2bb9a2','#63e5b5','#d9f686'];
document.querySelector('.legend b').style.background = 'linear-gradient(90deg,' + palette + ')';

// Scenery is deterministic in world coordinates and replay time, including
// effects on reverse seeks. The floor line is exactly y=0.
const noise = n => { const v = Math.sin(134.31*n+7.21)*8372.19; return v-Math.floor(v); };
function rect(x,y,w,h,color) {
  ctx.fillStyle=color;
  ctx.fillRect(x,y,w,h);
}
function segment(x,y,u,v,color,weight=1) {
  line(ctx,{x,y},{x:u,y:v},color,weight);
}
function background(hot,abyss,t) {
  const color = hot?'#ff7132':abyss?'#5baaff':'#38d9df';
  rect(0,0,width,height,ramp(ctx.createLinearGradient(0,0,0,height),
    '#091422',hot?'#351929':'#10273a',hot?'#8d331f':abyss?'#213864':'#174256','#070e1e'));
  glow(ctx,width*.49,floor-65,width*.62,color+'35',height*.84);

  // Distant instrumentation and a calibrated parallax grid.
  const shift = camera*scale;
  for (let x=-shift*.13%44-44;x<width;x+=44) segment(x,0,x,height,'#a6eaff0e');
  for (let y=floor%44;y<height;y+=44) segment(0,y,width,y,'#a6eaff0e');
  const base = height*.77;
  for (let i=Math.floor(shift*.11/28)-1;i<shift*.11/28+width/28+1;i++) {
    const x=i*28-shift*.11, h=20+noise(i)*86;
    rect(x,base-h,27,h+height,'#06102255');
    for (let j=0;j<6;j++) if (noise(i*19+j)>.57) rect(x+5,base-h+7+j*6,13,1,color+'50');
  }
  const period=208, pan=shift*.32;
  for (let i=Math.floor(pan/period)-1;i<pan/period+width/period+1;i++) {
    const x = period*i-pan;
    segment(x,0,x-54,base,'#08152764',24);
    segment(x+12,0,x-42,base,'#87c2cf29',1);
    rect(x+31,0,19,height,'#06122377');
    rect(x+39,0,3,base*.69,color+'40');
    rect(x+37,base*.4,7,base*.29,color+'4d');
    glow(ctx,x+40,base*.58,24,color+'42',base*.32);
    rect(x+39,base*.42,3,base*.25,color+'bb');
    for (let j=0;j<4;j++) rect(x+38,base*.7+j*5,5,2,color+'98');
  }
  for (let i=0;i<85;i++) {
    const x=(noise(i)*width*2-shift*.26%width+width)%width;
    const y=noise(4*i+3)*height;
    oval(ctx,x,y,.45+noise(i+8)*.9,color+'80');
  }
  if (hot) {
    // Refract thin strips of the distant lights above the molten surface.
    const dpr=view.width/width;
    for (let j=0;j<24;j++) {
      const y=floor-54-j*3;
      const offset=3*Math.sin(t*9+j*.6)*(1-j/24);
      ctx.drawImage(view,0,y*dpr,view.width,3*dpr,offset,y,width,3);
    }
  }
  if (abyss) {
    rect(0,floor,width,height,ramp(ctx.createLinearGradient(0,floor,0,height),
      '#203e7270','#071023','#020612'));
    for (let j=0;j<22;j++) {
      const x=noise(j)*width, y=floor+(height-floor)*((noise(j+42)+t*.23)%1);
      segment(x,y,x,y+9,'#6caaef78');
    }
  } else {
    rect(0,floor-52,width,52,'#07112488');
    for (let i=0;i<5;i++) rect(0,floor-52+i*i*3,width,1,color+'50');
    for (let i=-24;i<25;i++) {
      const x=(i-(shift*.75/68)%1)*68;
      segment(width/2+x*.64,floor-52,width/2+x,floor,color+'48');
    }
    glow(ctx,width*.5,floor-49,width*.7,color+'50',18);
  }
  rect(0,0,width,112,ramp(ctx.createLinearGradient(0,0,0,112),'#040d19c9','#040d1900'));
}

function platform(a,b,abyss) {
  const x=X(a), w=X(b)-x;
  if (x>width || x+w<0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x,floor,w,height);
  ctx.clip();
  const tint = abyss ? '#74aaff' : '#63d8de';
  rect(x,floor,w,height,ramp(ctx.createLinearGradient(0,floor,0,floor+100),
    abyss?'#325491':'#245264','#0e1d30','#091320'));
  rect(x,floor,w,3,abyss?'#c2edff':'#affffc');
  rect(x,floor+7,w,1,tint+'87');
  rect(x,floor+43,w,2,'#53698260');
  ctx.font='bold 12px Consolas,monospace';
  ctx.textAlign='center';
  for (let i=Math.floor(a*4);i<=b*4;i++) {
    const u=X(i/4), major=i%8===0;
    rect(u,floor+8,major?2:1,major?10:4,tint+'ab');
    if (major) {
      ctx.fillStyle='#b5d5e5';
      if (u>20 && u<width-20 && u>x+17 && u<x+w-17) ctx.fillText(i/4+' u',u,floor+34);
      segment(u,floor+45,u-33,floor+100,'#364e65',2);
      rect(u+15,floor+50,scale*.95,3,'#305572');
    }
  }
  if (abyss) {
    for (const u of [x,x+w]) {
      glow(ctx,u,floor,40,'#42d3ffcc',105);
      rect(u-3,floor,6,height,'#8fefff');
    }
  }
  ctx.restore();
}

function lava(t) {
  const wave = (x,z) => Math.sin(.057*x+t*5+z)*1.8+Math.cos(.19*x-3*t)*1.2;
  rect(0,floor,width,height,ramp(ctx.createLinearGradient(0,floor,0,height),
    '#ffaf31','#fe4814','#77151a','#300d18'));
  for (let j=0;j<6;j++) {
    const size=34+j*4;
    for (let i=Math.floor(-X(0)/size)-2;i<(width-X(0))/size+2;i++) {
      const x=X(0)+i*size, y=floor+4+j*17;
      ctx.beginPath();
      for (const [dx,dy] of [[0,0],[.5,-.22],[.94,0],[1.13,.58],[.7,.91],[.23,.86],[-.14,.53]]) {
        const u=x+size*(dx+.12*noise(i+j+dy));
        ctx.lineTo(u,y+dy*18+wave(u,j));
      }
      ctx.closePath();
      ctx.fillStyle=['#aa2915','#6c1920','#42131b','#2a1220','#200f1a','#1d0e19'][j];
      ctx.fill();
      ctx.strokeStyle='rgba(255,166,46,'+(.45+.34*Math.sin(i+4*t+j))+')';
      ctx.stroke();
    }
  }
  for (let i=0;i<4;i++) {
    ctx.beginPath();
    for(let x=0;x<=width+6;x+=6) ctx.lineTo(x,floor-6-i*6+wave(x+camera*scale,i));
    ctx.strokeStyle='#ffac561b';
    ctx.stroke();
  }
  rect(0,floor-2,width,5,'#fff19a');
  glow(ctx,width*.5,floor,width,'#ff5d1dcc',48);
  for (let i=0;i<80;i++) {
    const age=(t*(.35+noise(i)*.37)+noise(i+3))%1;
    const x=((noise(i+41)+1-camera*scale*.5/width%1)%1)*width+8*Math.sin(age*6+i);
    const y=floor-age*(45+noise(i+11)*175);
    ctx.globalAlpha=1-age;
    glow(ctx,x,y,7,'#ff742ab5');
    oval(ctx,x,y,1.3,'#ffcf64',2);
  }
  ctx.globalAlpha=1;
}

function scene(t,k) {
  const hot=world.name==='hot_floor', abyss=world.name==='gaps';
  background(hot,abyss,t);
  if (hot) lava(t);
  else {
    let a=camera-width/scale-1;
    const end=camera+width/scale+1;
    for (const [left,right] of world.gaps) {
      if (left>a) platform(a,Math.min(left,end),abyss);
      a=Math.max(a,right);
      if (a>=end) break;
    }
    if (a<end) platform(a,end,abyss);
  }
  // Spawn particles only at the recorded transition to contact.
  for (let j=Math.max(1,k-16);j<=k;j++) {
    const age=(t-j*data.dt)/.34;
    if (age<0 || age>1) continue;
    frames[j].nodes.forEach((p,i)=>{
      if (!p.contact || frames[j-1].nodes[i].contact) return;
      const spark=hot || mode==='truss';
      for (let s=0;s<10;s++) {
        const a=noise(j*11+s+17*i), b=noise(j+s*5+7*i);
        const x=X(p.x)+age*(a-.59)*95;
        const y=Y(Math.min(0,p.y))-age*(b*65+15)*(spark?2:1)+age*age*55;
        ctx.globalAlpha=1-age;
        if (spark) segment(x,y,x-6*(a-.59),y+4,'#ffe495',1.8);
        else glow(ctx,x,y,5+age*20,'#bddcf780');
      }
      ctx.globalAlpha=1;
    });
  }
}

function trail(k,p) {
  for (let j=Math.max(1,k-60);j<=k;j++) {
    const a=frames[j-1], b=frames[j];
    ctx.globalAlpha=1-(k-j)/61;
    segment(X(a.x),Y(a.y),X(b.x),Y(b.y),'#ffc979',2);
  }
  ctx.globalAlpha=1;
  const x=X(p.x),y=Y(p.y),r=19;
  oval(ctx,x,y,5,'#ffca79');
  ctx.beginPath();
  ctx.arc(x,y,r,0,tau);
  ctx.strokeStyle='#ffca7988';
  ctx.stroke();
  const u=x+r*Math.cos(p.angle),v=y-r*Math.sin(p.angle);
  segment(x,y,u,v,'#ffca79',2);
  oval(ctx,u,v,3,'#ffca79');
}

const metrics = [
  ['distance',p=>p.x-frames[0].x,2,'u'],
  ['speed',p=>p.speed,2,'u/s'],
  ['headHeight',p=>p.nodes[data.head].y-p.nodes[data.head].radius,3,'u'],
  ['contacts',p=>p.contacts,0,''],
  ['air',p=>p.air,1,'%'],
  ['drift',()=>100*Math.max(replay.check.score_drift,replay.check.dx_drift),2,'%']
].map(([id,value,digits,unit])=>{
  const graph=document.createElement('canvas');
  graph.width=240;
  graph.height=48;
  const number=document.createTextNode('');
  const suffix=document.createElement('small');
  suffix.textContent=' '+unit;
  $(id).append(number,suffix);
  $(id).after(graph);
  return {number,value,digits,graph,id};
});

let lastTick;
function telemetry(k) {
  if (lastTick===k) return;
  lastTick=k;
  for (const m of metrics) {
    const {id,digits,number,graph,series,low,range}=m;
    const value=series[k].toFixed(digits);
    if (id==='headHeight') $(id).classList.toggle('low',series[k]<warningHeight);
    if (number.data!==value) number.data=value;
    const c=graph.getContext('2d');
    c.clearRect(0,0,240,48);
    if (id==='drift') {
      for (let i=0;i<30;i++) {
        c.fillStyle=i<Math.round(series[k]*3)?'#53cbb2':'#7792af44';
        c.fillRect(i*8,14,5,22);
      }
      continue;
    }
    const x=i=>i*234/(series.length-1)+3, y=i=>43-38*(series[i]-low)/range;
    const color=id==='headHeight' && series[k]<warningHeight ? '#e28b21' :
      matchMedia('(prefers-color-scheme: light)').matches?'#007660':'#55dfc5';
    c.beginPath();
    for(let i=0;i<series.length;i++) c.lineTo(x(i),y(i));
    c.strokeStyle='#829bb855';
    c.lineWidth=2;
    c.stroke();
    c.save();
    c.beginPath();
    c.rect(0,0,x(k),48);
    c.clip();
    c.beginPath();
    for(let i=0;i<=k;i++) c.lineTo(x(i),y(i));
    c.strokeStyle=color;
    c.lineWidth=3;
    c.stroke();
    c.lineTo(x(k),48);
    c.lineTo(0,48);
    c.fillStyle=ramp(c.createLinearGradient(0,0,0,48),color+'65',color+'00');
    c.fill();
    c.restore();
    oval(c,x(k),y(k),4,color);
  }
  if (world.gaps.length) {
    $('com').textContent='COM '+replay.com[k]+'/'+world.gaps.length;
    $('full').textContent='Full body '+replay.full[k]+'/'+world.gaps.length;
  }
  $('seek').value=k;
  $('seek').style.setProperty('--progress',100*k/replay.stats.ticks+'%');
  $('clock').textContent=(k*data.dt).toFixed(2)+' / '+(replay.stats.ticks*data.dt).toFixed(2)+'s';
}

function resize() {
  // Navigation and layout changes can briefly collapse the stage. Retain
  // the last valid backing store until the next nonzero observation.
  if (!view.clientWidth || !view.clientHeight) return;
  width=view.clientWidth;
  height=view.clientHeight;
  const dpr=Math.min(devicePixelRatio,2);
  if(view.width!==Math.round(width*dpr)) view.width=Math.round(width*dpr);
  if(view.height!==Math.round(height*dpr)) view.height=Math.round(height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  // Keep a stable world scale for the gait. Pull back on unusually high
  // jumps using a symmetric envelope so a seek and a play give the same view.
  floor=height*.8;
  const top=world.gaps.length ? 88 : 54;
  const side=Math.max(...frames.flatMap(f=>f.nodes.map(p=>Math.abs(p.x-f.x)+.87)));
  const limits=frames.map(f=>Math.min((floor-top)/Math.max(...f.nodes.map(p=>p.y+.82)),
    width*.43/side,height/6.8));
  const normal=limits.slice().sort((a,b)=>a-b)[Math.floor(.42*limits.length)];
  frames.forEach((f,i)=>{
    f.zoom=normal;
    for(let j=Math.max(i-35,0);j<=Math.min(i+35,frames.length-1);j++)
      f.zoom=Math.min(f.zoom,limits[j]*(1+.0009*(i-j)**2));
  });
  draw();
}

function draw() {
  if (!width || !height) return;
  const at=clamp(time/data.dt,0,frames.length-1);
  const k=Math.floor(at+1e-8), p=frames[k], q=frames[k+1]||p;
  const mix=(a,b)=>lerp(a,b,at-k);
  scale=mix(p.zoom,q.zoom);
  camera=mix(p.x,q.x);
  scene(time,k);
  const nodes=p.nodes.map((a,i)=>({...a,x:X(mix(a.x,q.nodes[i].x)),y:Y(mix(a.y,q.nodes[i].y))}));
  if(!world.gaps.length) glow(ctx,X(camera),floor,scale*2.9,'#020915aa',scale*.26);
  body(ctx,replay,{nodes,strain:p.strain},scale,mode,time,p.speed,
    k ? (p.y-frames[k-1].y)/data.dt : 0,eyes);
  if (mode==='truss') trail(k,p);
  telemetry(k);
}

function preview(canvas,r) {
  const f=decode(r,0)[0];
  canvas.width=144;
  canvas.height=112;
  const x=f.nodes.map(p=>p.x), y=f.nodes.map(p=>p.y);
  const mid=a=>(Math.max(...a)+Math.min(...a))/2;
  const size=a=>Math.max(...a)-Math.min(...a)+1.9;
  const unit=Math.min(144/size(x),112/size(y));
  const nodes=f.nodes.map(p=>({...p,x:72+(p.x-mid(x))*unit,y:56-(p.y-mid(y))*unit}));
  body(canvas.getContext('2d'),r,{nodes,strain:f.strain},unit,'jelly',0,3,0,true);
}

function select(slot,closed=false) {
  replay=closed?world.v1:world.grid[slot];
  frames=decode(replay);
  time=0;
  last=undefined;
  lastTick=undefined;
  $('seek').max=replay.stats.ticks;
  $('family').textContent=replay.family[0].toUpperCase()+replay.family.slice(1)+' · niche ('+replay.niche.join(', ')+')';
  $('family').title='Seed lineage and niche (limb sparsity, stride lift)';
  $('anatomy').textContent=replay.nodes.length+' Nodes · '+replay.edges.length+' Edges · '+replay.hinges.length+' Hinges';
  $('anatomy').title=replay.hinges.filter(h=>h.amp).length+' active hinges • '+frames[0].nodes.filter(n=>n.degree===1).length+' leaves';
  const {dx_drift,score_drift}=replay.check;
  $('drift').parentElement.title='Maximum drift • score '+(100*score_drift).toFixed(3)+'%, displacement '+(100*dx_drift).toFixed(3)+'%';
  $('speed').parentElement.title='Horizontal COM velocity over the last control tick';
  $('headHeight').parentElement.title='Head lower edge above ground • minimum '+replay.stats.min_head_clearance.toFixed(3)+' u • failure below '+data.headLimit+' u';
  $('air').parentElement.title='Fraction of elapsed ticks without contact';
  pressed($('v0'),!closed);
  pressed($('v1'),closed);
  for(const b of all('#heat button')) pressed(b,!closed && b.dataset.slot===slot);
  for(const b of all('[data-pick]')) pressed(b,!closed && world[b.dataset.pick]===slot);
  for(const m of metrics) {
    m.series=frames.map(m.value);
    m.low=Math.min(0,...m.series);
    m.range=Math.max(...m.series)-m.low || 1;
  }
  resize();
}

function terrain(name) {
  world=data.terrains[name];
  for(const b of all('[data-terrain]')) pressed(b,b.dataset.terrain===name);
  $('clearance').hidden=!world.gaps.length;
  const scores=Object.values(world.grid).map(r=>r.stats.score);
  const lo=Math.min(...scores), hi=Math.max(...scores);
  $('count').textContent=scores.length+' / 64 occupied';
  $('low').textContent='Score '+lo.toFixed(1);
  $('high').textContent=hi.toFixed(1);
  $('heat').replaceChildren();
  for(let y=7;y>=0;y--) for(let x=0;x<8;x++) {
    const slot=''+x+y, entry=world.grid[slot];
    const button=document.createElement('button');
    button.dataset.slot=slot;
    button.disabled=!entry;
    button.title='Limb sparsity '+x+', lift '+y+(entry?' • '+entry.family+' • score '+entry.stats.score.toFixed(2):' • empty');
    button.setAttribute('aria-label',button.title);
    if (entry) {
      const value=(entry.stats.score-lo)/(hi-lo||1)*(palette.length-1);
      const i=Math.min(Math.floor(value),palette.length-2);
      button.style.background='color-mix(in srgb,'+palette[i]+' '+(100*(1-value+i))+'%,'+palette[i+1]+')';
      button.onclick=()=>select(slot);
    }
    $('heat').append(button);
  }
  for(const b of all('[data-pick]')) {
    const role=b.dataset.pick,slot=world[role],r=world.grid[slot],s=r.stats;
    preview(b.querySelector('canvas'),r);
    b.querySelector('small').textContent={
      champ:s.score.toFixed(2)+' score',
      stilt:s.mean_head_clearance.toFixed(2)+' u mean',
      jumper:(s.airborne_fraction*100).toFixed(1)+'% airborne'
    }[role]+' · '+r.family;
    b.onclick=()=>select(slot);
  }
  select(world.champ);
}

function play(on) {
  playing=on;
  last=undefined;
  if (on && time>=replay.stats.ticks*data.dt) time=0;
  $('play').innerHTML=icon(on?'player-pause':'player-play');
  $('play').setAttribute('aria-label',on?'Pause':'Play');
  cancelAnimationFrame(animation);
  if (on) animation=requestAnimationFrame(animate);
}
function animate(now) {
  if (!playing) return;
  if (last!==undefined) {
    time+=Math.min((now-last)/1000,.15)*Number($('rate').value);
    const duration=replay.stats.ticks*data.dt;
    if (time>duration+data.dt) time%=duration+data.dt;
  }
  last=now;
  draw();
  animation=requestAnimationFrame(animate);
}

for(const b of all('[data-terrain]')) b.onclick=()=>terrain(b.dataset.terrain);
for(const b of all('[data-mode]')) b.onclick=()=>{
  mode=b.dataset.mode;
  for(const item of all('[data-mode]')) pressed(item,b===item);
  $('eyes').disabled=mode!=='jelly';
  $('key').hidden=mode!=='xray';
  draw();
};
$('eyes').onclick=()=>{eyes=!eyes; pressed($('eyes'),eyes); draw()};
$('v0').onclick=()=>select(world.champ);
$('v1').onclick=()=>select(world.champ,true);
$('play').onclick=()=>play(!playing);
$('reset').onclick=()=>{time=0;last=undefined;draw()};
$('seek').oninput=()=>{play(false);time=Number($('seek').value)*data.dt;draw()};
terrain('sprint');
document.querySelector('[data-mode="jelly"]').click();
new ResizeObserver(resize).observe(view);
play(playing);
