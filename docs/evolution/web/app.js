'use strict'
const $=id=>document.getElementById(id)
const places={earth:'地球',moon:'月球',heavy:'超重力',ice:'冰面'}
const settings={earth:'1 g',moon:'1/6 g',heavy:'3 g',ice:'低摩擦'}
const fix=(x,d=2)=>Math.abs(x)<.5*10**(-d)?(0).toFixed(d):x.toFixed(d)
const last=()=>run.series.length-1
const best=i=>run.clips[run.series[i].id]
const immigrant=w=>w===run.config.world?best(last()):run.away[w]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let run,clip,world,gen,family=false,playing=!reduced.matches,elapsed=0,prev=0,live=null
const title=c=>(c.stage==='v1'?'自由演化':'固定三杆')+'　/　'+places[c.world]+'　/　种子 '+c.seed
function opt(r,i){$('run').add(new Option(title(r.config),i))}
experiments.forEach(opt)
stamp($('mark'))

function chart(){
  const {c,w,h}=surface($('plot'))
  const high=run.series.map((_,i)=>best(i).score),mid=run.series.map(s=>s.median)
  const lo=Math.floor(Math.min(0,...mid)),hi=Math.max(1,Math.ceil(Math.max(...high)))
  const x=i=>24+(w-31)*i/Math.max(last(),1),y=v=>9+(h-18)*(hi-v)/(hi-lo)
  c.lineJoin='round';c.font='12px Consolas';c.textBaseline='middle'
  for(const v of new Set([lo,0,hi])){
    const b=y(v)
    c.fillStyle='#526761';c.fillText(v,0,b)
    c.fillStyle='#ccd6cd';c.fillRect(24,b,w-31,1)
  }
  for(const [values,color] of [[mid,'#667f78'],[high,'#b23d14']]){
    c.beginPath();c.strokeStyle=color;c.lineWidth=2
    values.forEach((v,i)=>c.lineTo(x(i),y(v)));c.stroke()
  }
  c.fillStyle=ink;c.fillRect(x(gen),6,1,h-12)
  c.beginPath();c.arc(x(gen),y(high[gen]),4,0,Math.PI*2);c.fill()
}
function draw(){
  const x=stage($('view'),clip,world,elapsed)
  $('distance').textContent=fix(x)+' m'
  $('clock').textContent=fix(elapsed)+' / 4 s'
  $('time').value=elapsed
  $('play').textContent=playing?'暂停':'播放'
}
function tick(t){
  if(playing && !document.hidden && !document.querySelector('dialog[open]')){
    elapsed=(elapsed+Math.min(.1,(t-prev)/1000)*Number($('speed').value))%4
    draw()
  }
  prev=t
  requestAnimationFrame(tick)
}
function show(i,chosen=null,place=run.config.world){
  gen=Math.min(last(),Math.max(0,i))
  clip=chosen||best(gen)
  world=place
  elapsed=0
  const g=clip.genes,n=g.bones.length,away=world!==run.config.world
  $('planet').textContent=places[world]+'　'+settings[world]
  $('gen').textContent='第 '+gen+' 代'
  $('desc').textContent=clip.quiet?'末代冠军 · 第 '+(clip.quiet+1)+' 杆恒定目标':away?'末代冠军 · 异星复测':gen===0?(n===1?'共同起点 · 一根骨杆':'固定身体 · 初始节律'):
    (clip.born!==gen?'沿用第 '+clip.born+' 代个体':(clip.id===best(gen).id?'本代冠军':'直系祖先'))+' · '+clip.mutation
  $('count').textContent=gen+' / '+run.config.generations
  $('meters').innerHTML=fix(clip.distance)+'<small>m</small>'
  $('work').innerHTML=fix(clip.work,0)+'<small>J</small>'
  $('bones').textContent=n+' / '+(n-1)
  $('freq').innerHTML=n>1?(n===2&&clip.quiet?'恒定':fix(g.hz)+'<small>Hz</small>'):'无驱动'
  $('generation').value=gen
  $('prev').disabled=gen===0
  $('next').disabled=gen===last()
  for(let b of $('strip').children)b.setAttribute('aria-pressed',!away && !clip.quiet && b.dataset.gen==gen && b.dataset.id===clip.id)
  for(let b of $('worlds').children)b.setAttribute('aria-pressed',!clip.quiet&&gen===last()&&world===b.dataset.world)
  for(let b of $('probes').children)b.setAttribute('aria-pressed',!away&&gen===last()&&+b.dataset.rod===(clip.quiet||0))
  $('note').textContent=(family?'按出生代列出末代冠军及其直系祖先。':'选取部分世代的冠军，拖动适应度图下方的滑杆可逐代查看。')+
    ' 当前个体约有 '+fix(clip.air*100,0)+'% 的采样帧全身离地，前后两秒分别移动 '+fix(clip.halves[0])+' 和 '+fix(clip.halves[1])+' 米。'
  $('detail').innerHTML='<table><tr><th>骨杆</th><th>父杆</th><th>连接比例</th><th>静息角 °</th><th>长度 m</th><th>半径 m</th><th>摩擦</th><th>力矩上限 N·m</th><th>振幅</th><th>相位 rad</th><th>偏置</th></tr>'+
    g.bones.map((b,i)=>{
      const d=g.drives[i-1]
      const row=[i+1,i?b.parent+1:'/',i?b.anchor:'/',i?fix(180*b.angle/Math.PI,1):'/',fix(b.length,3),fix(b.radius,3),fix(b.friction),i?fix(b.torque):'/',...(d?[fix(d.amp),fix(d.phase),fix(d.bias)]:['/','/','/'])]
      return '<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>'
    }).join('')+'</table>'
  chart();draw()
}
function gallery(){
  $('family').disabled=!run.lineage
  $('winners').setAttribute('aria-pressed',!family)
  $('family').setAttribute('aria-pressed',family)
  const strip=$('strip')
  strip.replaceChildren()
  let indexes=[...new Set([0,1,Math.round(last()*.1),Math.round(last()*.25),Math.round(last()*.5),Math.round(last()*.75),last()])].filter(i=>i<=last()).sort((a,b)=>a-b)
  const items=family?run.lineage.map(id=>[run.clips[id].born,run.clips[id]]):indexes.map(i=>[i,best(i)])
  for(const [i,s] of items){
    const b=document.createElement('button')
    b.dataset.gen=i;b.dataset.id=s.id
    b.innerHTML='<b>第 '+i+' 代</b><canvas></canvas><span>'+fix(s.distance)+' m</span>'
    b.title=s.mutation
    b.onclick=()=>{show(i,s);focusStage()}
    strip.append(b)
  }
  paintThumbnails()
  strip.scrollLeft=0
}
function paintThumbnails(){
  for(const b of $('strip').children)thumbnail(b.querySelector('canvas'),run.clips[b.dataset.id])
}
function focusStage(){
  if($('view').getBoundingClientRect().top<0)$('view').scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'})
}
function trials(){
  $('worlds').replaceChildren()
  $('dots').replaceChildren()
  $('probes').replaceChildren()
  $('intervene').hidden=!run.probes?.length
  document.querySelector('.trials').hidden=!run.away
  if(!run.away)return
  for(const [w,label] of Object.entries(places)){
    const s=immigrant(w),b=document.createElement('button')
    b.innerHTML=label+'<b>'+fix(s.distance)+' m</b>'
    b.dataset.world=w
    b.onclick=()=>{show(last(),s,w);focusStage()}
    $('worlds').append(b)
  }
  const avg=run.perturbed.reduce((a,b)=>a+b,0)/run.perturbed.length
  $('robust').textContent='末代冠军在母星换 8 组初始倾角与相位，4 秒平均前进 '+fix(avg)+' 米。保持原起步连续跑 12 秒，前进 '+fix(run.long)+' 米。'
  for(const x of run.perturbed){
    const span=document.createElement('span')
    span.textContent=fix(x)
    if(x<0)span.className='negative'
    $('dots').append(span)
  }
  const original=best(last())
  for(const s of [original,...(run.probes||[])]){
    const b=document.createElement('button')
    const rod=s.quiet||0,distances=s.perturbed||run.perturbed
    b.dataset.rod=rod
    b.innerHTML='<b>'+(rod?'第 '+(rod+1)+' 杆恒定目标':'原始动作')+'</b><span>原起步　'+fix(s.distance)+' m</span><span>换姿势均值　'+fix(distances.reduce((a,x)=>a+x,0)/distances.length)+' m</span>'
    b.onclick=()=>{show(last(),s);focusStage()}
    $('probes').append(b)
  }
}
function load(r){
  run=r;family=false
  $('generation').max=last()
  gallery();trials();show(last())
}
$('run').onchange=()=>{load(experiments[+$('run').value]);$('status').hidden=true}
$('prev').onclick=()=>show(gen-1)
$('next').onclick=()=>show(gen+1)
$('generation').oninput=e=>show(+e.target.value)
$('plot').onclick=e=>show(Math.round((e.offsetX-24)/($('plot').clientWidth-31)*last()))
$('time').oninput=e=>{playing=false;elapsed=+e.target.value;draw()}
$('play').onclick=()=>{playing=!playing;draw()}
$('winners').onclick=()=>{family=false;gallery();show(gen)}
$('family').onclick=()=>{family=true;gallery();show(last())}
$('about').onclick=()=>$('info').showModal()
load(experiments[0])
new ResizeObserver(()=>{chart();draw();paintThumbnails()}).observe($('view'))
requestAnimationFrame(tick)
