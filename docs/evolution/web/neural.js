'use strict'
const $=id=>document.getElementById(id)
const {bodies,family,pairs,kickTime}=neuralRuns
const fmt=x=>Math.abs(x)<.005?'0.00':x.toFixed(2)
const nameOf=b=>b.body.replace(/^v1-earth-/,'地球 ')+(b.body.startsWith('v1-earth-')?' 号':'')
let mode='study',idx=0,child=0,after=false,velocity=neuralRuns.impulse
let checkpoint=bodies[0].clips.length-1,time=0,prev=0,clips=[],labels=[]
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
stamp($('mark'))
const panes=[],plots=[]
for(let i=0;i<2;i++){
  const panel=document.createElement('div')
  panel.className='sim'
  panel.innerHTML='<div class="row"><b></b><span class="stat"></span></div><div class="scene"><canvas></canvas><output></output><em></em></div>'
  $('panes').append(panel)
  panes.push(panel)
  const graph=document.createElement('div')
  graph.innerHTML='<b></b><canvas></canvas>'
  $('plots').append(graph)
  const canvas=graph.querySelector('canvas')
  canvas.onclick=e=>seek(4*e.offsetX/canvas.clientWidth)
  plots.push(canvas)
}
function changeMode(next){
  mode=next
  for(const b of $('modes').children)b.setAttribute('aria-pressed',b.dataset.mode===mode)
  const entries=mode==='grow'?family.rows.map(r=>'11 号后代　/　第 '+r.generation+' 代'):bodies.map(b=>nameOf(b)+'　/　'+b.clips[0].genes.bones.length+' 根杆')
  $('run').replaceChildren(...entries.map((label,i)=>new Option(label,i)))
  $('run').selectedIndex=mode==='grow'?child:idx
  $('kicks').hidden=mode!=='push'
  $('learning').hidden=mode!=='study'
  $('children').hidden=mode!=='grow'
  $('signals').hidden=mode==='rhythm'
  update()
}
function update(){
  const b=bodies[idx],final=b.clips.at(-1)
  let story
  if(mode==='study'){
    checkpoint=Math.min(checkpoint,b.clips.length-1)
    const c=b.clips[checkpoint]
    clips=[b.clips[0],c]
    labels=['刚出生','第 '+c.update+' 轮']
    story='把原来的摆动程序拿掉，给同一副身体装上随机初始化的神经网络。它每秒感知和调整 20 次，靠向前移动获得奖励。'
    $('budget').textContent='累计 '+(b.steps*c.update/final.update).toLocaleString('en-US')+' 次决策'
    $('steps').replaceChildren()
    const high=Math.max(.01,...b.clips.map(s=>Math.abs(s.mean)))
    for(const [i,s] of b.clips.entries()){
      const btn=document.createElement('button')
      btn.innerHTML=fmt(s.mean)+'<i><u style="height:'+Math.max(1,Math.abs(s.mean)/high*100)+'%"></u></i><span>'+s.update+' 轮</span>'
      btn.setAttribute('aria-pressed',i===checkpoint)
      btn.onclick=()=>{checkpoint=i;update()}
      $('steps').append(btn)
    }
  }else if(mode==='push'){
    const pair=b.kicks[velocity]
    clips=[pair.tape,pair.pushed]
    labels=['重放原动作','实时调整']
    story='在第 '+kickTime+' 秒同时改变两边的水平速度。左边照搬未受推时的动作，右边继续根据感觉调整。负值往后推，正值往前推。'
    for(const btn of $('kicks').querySelectorAll('button'))btn.setAttribute('aria-pressed',+btn.dataset.v===velocity)
  }else if(mode==='grow'){
    const row=family.rows[child],when=after?'After':'Birth'
    labels=['随机网络','继承父代']
    clips=[row['fresh'+when],row['inherited'+when]]
    story='给 11 号的后代加一根骨杆。左边重新初始化所有权重，右边把父代网络直接用到新身体上。蓝色标出新增骨杆。'
    $('birth').setAttribute('aria-pressed',!after)
    $('after').setAttribute('aria-pressed',after)
    $('familyInfo').textContent='切换出生与学习后的表现。两边各练习 '+family.updates+' 轮，每轮 '+family.n+' 局。下列三位候选都继承了父代网络，按另 12 局的平均适应度选出下一代亲本。'
    $('selection').replaceChildren()
    for(const s of row.offspring){
      const line=document.createElement('div')
      const won=s.tag===row.winner
      if(won)line.className='won'
      line.innerHTML='<b>'+s.mutation+(won?' · 入选':'')+'</b><small>'+s.bones+' 根杆，适应度 '+fmt(s.score)+'</small>'
      $('selection').append(line)
    }
  }else{
    labels=['原有节律','神经网络']
    clips=[b.rhythm,final]
    story='左边沿用身体演化时选出的正弦摆动，右边用强化学习重新训练的网络。两边的骨架、起始倾角和初相位相同，练习预算不同。'
  }
  $('story').textContent=story
  const limits=clips[0].genes.bones.slice(1)
  const oldJoint=$('joint').selectedIndex
  $('joint').replaceChildren(...limits.map((b,i)=>new Option('第 '+(i+2)+' 杆',i)))
  $('joint').selectedIndex=mode==='grow'?limits.length-1:Math.max(0,Math.min(limits.length-1,oldJoint))
  clips=clips.map(c=>({...c,quiet:mode==='grow'?c.genes.bones.length-1:null}))
  // Give both cameras the same pixels per metre, including when only one body jumps.
  let x=.54,y=.93
  for(const c of clips)for(const f of c.frames)for(let k=1;k<f.length;k+=2){
    x=Math.max(x,Math.abs(f[k]-f[0])+.09)
    y=Math.max(y,f[k+1]+.1)
  }
  clips.forEach((c,i)=>{
    c.zoom=[x,y]
    panes[i].querySelector('b').textContent=labels[i]
    panes[i].querySelector('.stat').innerHTML='<small>均值</small>'+fmt(c.mean)+' m'
    plots[i].previousElementSibling.textContent=labels[i]
  })
  const diff=clips[1].mean-clips[0].mean
  const wins=clips[1].distance.filter((d,i)=>d>clips[0].distance[i]).length
  $('caption').textContent='画面播放第 1 局，均值取 '+pairs.length+' 局的 4 秒位移。'+
    (Math.abs(diff)<.00001?'两边平均位移相同。':labels[1]+'平均'+(diff>0?'多':'少')+'前进 '+fmt(Math.abs(diff))+' 米，'+wins+' 局领先。')
  $('raw').innerHTML='<thead><tr><th>局</th><th>倾角 rad</th><th>相位 rad</th><th>'+labels[0]+' m</th><th>'+labels[1]+' m</th><th>差值 m</th></tr></thead><tbody>'+
    pairs.map(([a,p],i)=>{
      const l=clips[0].distance[i],r=clips[1].distance[i]
      return '<tr><td>'+(i+1)+'</td>'+[a,p,l,r,r-l].map(x=>'<td>'+x.toFixed(3)+'</td>').join('')+'</tr>'
    }).join('')+'</tbody>'
  time=0
  paint()
}

function trace(canvas,clip){
  const {c,w,h}=surface(canvas),k=+$('joint').value
  const b=clip.genes.bones[k+1],a=Math.abs(b.angle)
  const margin=b.anchor===1?Math.PI-a:b.anchor===0?a:Math.min(a,Math.PI-a)
  const limit=Math.max(.18,Math.min(1.35,margin-.36))
  const data=clip.motors,dx=w/data.length
  c.fillStyle='#c9d4ca';c.fillRect(0,h*.45,w,1)
  if(mode==='push'&&velocity){
    c.fillStyle='#ba6a3c';c.fillRect(w*kickTime/4,0,1,h)
  }
  for(const key of ['action','angle']){
    c.strokeStyle=key==='action'?'#cf4b14':'#22483c'
    c.lineWidth=2;c.beginPath()
    data.forEach((f,i)=>{
      const y=h*(.45-.38*f[key][k]/(key==='angle'?limit:1))
      c.lineTo(i*dx,y)
      if(f.near[k+1]){c.fillStyle='#579669';c.fillRect(i*dx,h-8,dx+.4,6)}
    })
    c.stroke()
  }
  c.fillStyle=ink;c.fillRect(w*time/4-1,0,2,h)
}
function paint(){
  $('clock').textContent=fmt(time)+' / 4 s'
  $('time').value=time
  $('play').textContent=playing?'暂停':'播放'
  clips.forEach((clip,i)=>{
    const p=panes[i]
    const d=stage(p.querySelector('canvas'),clip,mode==='grow'?family.world:bodies[idx].world,time)
    p.querySelector('output').textContent=fmt(d)+' m'
    p.querySelector('em').textContent=mode==='push'&&velocity&&time>=kickTime&&time<kickTime+.65?(velocity>0?'向前推 →':'← 向后推'):''
    if(mode!=='rhythm')trace(plots[i],clip)
  })
}
function seek(t){playing=false;time=t;paint()}
function tick(t){
  if(playing&&!document.hidden&&!$('info').open){
    time=(time+Math.min(.1,(t-prev)/1000)*Number($('speed').value))%4
    paint()
  }
  prev=t
  requestAnimationFrame(tick)
}
for(const v of Object.keys(bodies[0].kicks).map(Number).sort((a,b)=>a-b)){
  const btn=document.createElement('button')
  btn.dataset.v=v
  btn.textContent=v?(v>0?'+':'')+v+' m/s':'不推'
  btn.onclick=()=>{velocity=v;update()}
  $('kicks').querySelector('.tabs').append(btn)
}
for(const btn of $('modes').children)btn.onclick=()=>changeMode(btn.dataset.mode)
if(!family)document.querySelector('[data-mode=grow]').hidden=true
$('run').onchange=e=>{
  if(mode==='grow')child=+e.target.value
  else idx=+e.target.value
  update()
}
$('joint').onchange=paint
$('birth').onclick=()=>{after=false;update()}
$('after').onclick=()=>{after=true;update()}
$('about').onclick=()=>$('info').showModal()
$('time').oninput=e=>seek(+e.target.value)
$('play').onclick=()=>{playing=!playing;paint()}
changeMode('study')
new ResizeObserver(paint).observe($('panes'))
requestAnimationFrame(tick)
