const $=id=>document.getElementById(id)
const {runs,policies,n,dt,labels}=window.EXPERIMENT
const scene=createScene($('stage'))
const pct=x=>Math.round(x*100)+'%'
const names={normal:'原配',offL:'关闭左腿',offR:'关闭右腿',flip:'翻转信号',cut:'切断通信'}
const nameOf=r=>r.title||('L'+(r.i+1)+' × R'+(r.j+1)+' · '+(r.mode==='normal'&&r.i!==r.j?'换腿':names[r.mode]))
let run,frames,pos=0,playing=false,last=0
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
runs.forEach((r,i)=>$('clips').add(new Option(nameOf(r),i)))
function pause(stop){
  playing=!stop
  $('play').textContent=stop?'▶':'Ⅱ'
  last=performance.now()
}
function choose(i){
  $('clips').value=i
  run=runs[i];frames=run.frames;pos=0
  const c=policies[run.i],m=run.metrics
  $('clipName').textContent=nameOf(run)
  $('meta').textContent=c.algo.toUpperCase()+' · '+(c.channel==='full'?'完整共享':c.channel+' bit')+
    (c.update==null?'':' · '+(c.steps*c.envs*c.update).toLocaleString()+' 步')+' · 第 '+(run.trial||1)+' 局'
  $('scrub').max=frames.length-1
  $('evalTitle').textContent='同一组 '+n+' 局评测 · 均值'
  $('metrics').innerHTML=[['位移',m.x.toFixed(2)+' m'],['存活时间',m.duration.toFixed(2)+' s'],
    ['撑满 '+(dt*c.horizon)+' 秒',Math.round(m.success*n)+' / '+n],['双脚同时触地',pct(m.both)],
    ['左 / 右做功',m.workL.toFixed(1)+' / '+m.workR.toFixed(1)+' J'],
    ...(m.leadL!=null?[['左 / 右踝领先 > 10 cm',pct(m.leadL)+' / '+pct(m.leadR)]]:[]),
    ...(m.passes!=null&&window.EXPERIMENT.heading?[['前后换位',m.passes.toFixed(2)+' 次'],['双脚腾空',pct(m.flight)]]:[]),
    ...(m.over4!=null?[['撑满且前进超过 4 m',m.over4+' / '+n],['3 秒以后净位移',m.lateX.toFixed(2)+' m']]:[]),
    ...(m.changesL!=null?[['左 / 右发信变位次数',m.changesL.toFixed(2)+' / '+m.changesR.toFixed(2)]]:[])].map(
      ([k,v])=>'<div class="reading">'+k+'<b>'+v+'</b></div>').join('')
  const canvas=$('raster'),ctx=canvas.getContext('2d')
  canvas.width=frames.length*4
  ;['#ee5640','#347ce1'].forEach((color,s)=>{
    ctx.fillStyle='#f0efe9';ctx.fillRect(0,22*s+2,canvas.width,17)
    ctx.fillStyle=color
    frames.forEach((f,k)=>{if(f[9+s])ctx.fillRect(k*4,22*s+2,4,17)})
  })
  document.querySelectorAll('#matrix button').forEach(b=>b.classList.toggle('active',+b.dataset.index===+i))
  pause(reduced);render()
}
function render(){
  const end=frames.length-1,frame=Math.min(end,Math.floor(pos)),f=frames[frame]
  const next=frames[Math.min(end,frame+1)]
  scene.draw(f.map((x,i)=>x+(pos-frame)*(next[i]-x)))
  $('scrub').value=frame
  $('needle').style.left=pct(frame/end)
  $('distance').textContent=f[0].toFixed(2)+' m'
  $('speed').textContent=f[19].toFixed(2)+' m/s'
  $('time').textContent=(dt*frame).toFixed(2)+' / '+(dt*end).toFixed(2)+' s'
  const intervention=run.mode!=='normal'&&frame>(run.after??window.EXPERIMENT.after)
  $('result').textContent=frame===end?(run.trials[(run.trial||1)-1].success?'完成本局':'摔倒 · 本局结束'):intervention?names[run.mode]:''
  function torque(x,max){
    const w=Math.abs(x/max)*50
    return x.toFixed(1)+'<i><em style="width:'+w+'%;left:'+(x<0?50-w:50)+'%"></em></i>'
  }
  const rows=[['脚底',s=>f[9+s]?'触地':'离地'],
    ...['髋','膝','踝'].map((k,j)=>[k,s=>torque(f[11+s*3+j],[95,85,45][j])]),
    ['做功',s=>f[17+s].toFixed(1)+' J']]
  if(f.length>20){
    const bits=(f.length-20)/2
    rows.push(['收信',s=>f.slice(20+s*bits,20+(s+1)*bits).map(b=>b===0?'–':b>0?'1':'0').join('')])
  }
  $('telemetry').innerHTML=rows.map(([label,fn])=>'<div class="measure"><b>'+fn(0)+'</b>'+label+'<b>'+fn(1)+'</b></div>').join('')
}
function seek(i){
  pause(true);pos=Math.max(0,Math.min(frames.length-1,+i));render()
}
$('scrub').oninput=e=>seek(e.target.value)
$('next').onclick=()=>seek(Math.floor(pos)+1)
$('back').onclick=()=>seek(Math.floor(pos)-1)
$('camera').onclick=()=>{$('camera').textContent=scene.toggle()?'切换斜视':'切换侧视';render()}
$('clips').onchange=e=>choose(+e.target.value)
$('play').onclick=()=>{if(pos>=frames.length-1)pos=0;pause(playing)}
function loop(now){
  if(playing){
    pos=Math.min(frames.length-1,pos+Math.max(0,Math.min(100,now-last))*$('rate').value/(dt*1000))
    last=now;render()
    if(pos>=frames.length-1)pause(true)
  }
  requestAnimationFrame(loop)
}
const ids=window.EXPERIMENT.matrix||policies.map((_,i)=>i)
const cells=ids.flatMap(i=>ids.map(j=>runs.findIndex(r=>r.mode==='normal'&&r.i===i&&r.j===j)))
if(ids.length>1&&cells.every(k=>k>=0)){
  $('cross').hidden=false
  const grid=$('matrix'),values=cells.map(i=>runs[i].metrics.score)
  const min=Math.min(...values),span=Math.max(...values)-min||1
  grid.style.gridTemplateColumns='64px repeat('+ids.length+',minmax(72px,1fr))'
  grid.innerHTML='<span></span>'+ids.map((_,i)=>'<b class="blue">R'+(labels?.[i]??i+1)+'</b>').join('')
  cells.forEach((idx,k)=>{
    const b=document.createElement('button'),v=(values[k]-min)/span
    if(k%ids.length===0)grid.insertAdjacentHTML('beforeend','<b class="red">L'+(labels?.[k/ids.length]??k/ids.length+1)+'</b>')
    b.textContent=values[k].toFixed(1);b.dataset.index=idx
    b.style.background='hsl(166 35% '+(90-63*v)+'%)';b.style.color=v>.6?'white':'#193f3a'
    b.onclick=()=>{choose(idx);$('stage').scrollIntoView({block:'center'})}
    grid.appendChild(b)
  })
}
choose(window.EXPERIMENT.initial||0)
new ResizeObserver(()=>{scene.resize();render()}).observe($('stage'))
requestAnimationFrame(loop)
