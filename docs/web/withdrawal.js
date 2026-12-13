'use strict'
const data=window.EXPERIMENT
const {seeds,arms,runs,dt,means}=data
const $=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const groups=[
  ['怎么撤掉',['keep','fade','cut'],'三组从同一份受罚训练的权重出发，续训 48 轮。'],
  ['什么时候加',['never','late','cut'],'三组都训练了 228 轮。后加组从第 181 轮才开始扣分，直撤组恰好相反。'],
  ['为什么有效',['raw','clock','base'].filter(k=>arms[k]),arms.clock?'三组都练了 180 轮。中间只按时间扣分，右边每次换脚就重置计时。':'两组都练了 180 轮。惩罚组每次换脚就重置计时。']
]
if(window.CASES)groups.push(['换个搭档',[[53,53],[53,61],[61,53]],'保留原配、只换右腿、只换左腿。三组都没有再训练。'])
const conditions={raw:'前 180 轮不罚',base:'换脚后重新计时',clock:'换脚也不重置',keep:'维持每步最高 0.75',fade:'续训第 16 轮降到 0',cut:'续训 48 轮都不罚',never:'全程 228 轮不罚',late:'最后 48 轮才罚'}
const pct=x=>(100*x).toFixed(1)+'%'
const summary=k=>means.find(r=>r.arm===k&&r.test==='primary')
const find=(s,k)=>runs.find(r=>r.s===s&&r.arm===k)
const metrics={
  qualified:['9 秒交替达标率','达到 9 秒、走出 4 米以上，双踝前后换位至少 8 次，其中 3 秒后至少 4 次。每格 64 局。',pct],
  tail:['30 秒末段达标率','活到 30 秒，在最后 9 秒内走出 4 米以上且换位至少 8 次。每格另测 16 局。',pct],
  x:['9 秒净位移','每格 64 局，含提前摔倒的局。单位为米。',v=>v.toFixed(2)],
  passes:['前后换位','双踝前后超越的次数，领先需要超过 10 厘米。每格 64 局均值。',v=>v.toFixed(1)],
  transfers:['换支撑脚','连续两帧单脚着地，且与上次确认的支撑脚不同，记为一次。每格 64 局均值。',v=>v.toFixed(1)],
  success:['撑满 9 秒','每格 64 局，无前进或换位要求。',pct],
  score:['原始回报','使用速度、姿态、机械功和存活的原始任务回报，包含所有失败局，每格 64 局均值。',v=>v.toFixed(1)]
}
const url=new URLSearchParams(location.search)
let seed=seeds.includes(+url.get('seed'))?+url.get('seed'):37
let group=groups[+url.get('group')]?+url.get('group'):0
let caseArm=['cut','motors'].includes(url.get('case'))?url.get('case'):'base'
let running=false,at=0,last=0,raf=0,side=false
const total=300
function toggleSet(element,options,select){
  for(const [key,title] of options){
    const b=document.createElement('button')
    b.textContent=title
    b.dataset.key=key
    b.onclick=()=>select(key)
    element.appendChild(b)
  }
}
function highlight(element,value){
  for(const b of element.children)b.setAttribute('aria-pressed',b.dataset.key===String(value))
}
const lanes=Array.from({length:3},()=>{
  const pane=document.createElement('article')
  pane.innerHTML='<div class="line"><h3></h3><strong></strong></div><div class="view"><span></span><span class="passes"></span><b class="fall" hidden>摔倒</b></div><div class="contact"><canvas height="40" width="900" aria-label="左右脚触地时间"></canvas><i></i></div><p class="condition"></p>'
  $('tracks').appendChild(pane)
  const pick=k=>pane.querySelector(k)
  let scene
  try {scene=createScene(pick('.view'))}
  catch(e){$('fallback').hidden=false}
  return {pane,scene,view:pick('.view'),title:pick('h3'),distance:pick('strong'),speed:pick('.view span'),
    fall:pick('.fall'),count:pick('.passes'),raster:pick('.contact canvas'),needle:pick('.contact i'),condition:pick('.condition')}
})
// Same two ankle lengths and 10 cm hysteresis as the MuJoCo evaluation.
function passesByFrame(frames){
  let lead=0,count=0
  return frames.map((f,k)=>{
    if(!k)return 0
    const ankle=i=>-.41*Math.sin(f[2]+f[i])-.405*Math.sin(f[2]+f[i]+f[i+1])
    const dx=ankle(3)-ankle(6)
    if(Math.abs(dx)>.1){
      if(dx*lead<0)count++
      lead=Math.sign(dx)
    }
    return count
  })
}
function resetLane(lane,key){
  lane.pane.hidden=!key
  if(!key)return
  if(group===3&&caseArm==='motors'){
    const index=lanes.indexOf(lane)
    lane.run=window.MOTORS[index]
    lane.title.textContent=['正常','关左腿','关右腿'][index]
    lane.condition.textContent='撑满 '+lane.run.metrics.alive+'/64 局'
  }else if(group===3){
    const r=lane.run=window.CASES.find(r=>r.arm===caseArm&&r.i===key[0]&&r.j===key[1])
    lane.title.textContent='左 '+r.i+' × 右 '+r.j
    lane.condition.textContent=(r.i===r.j?'原配':r.i===53?'换右腿':'换左腿')+' · '+r.metrics.qualified+'/64 达标'
  }else{
    lane.run=find(seed,key)
    lane.title.textContent=arms[key]
    lane.condition.textContent=conditions[key]
  }
  const r=lane.run
  lane.passes=passesByFrame(r.frames)
  const ctx=lane.raster.getContext('2d')
  ctx.clearRect(0,0,900,40)
  for(const i of [0,1]){
    ctx.fillStyle='#e6e7e1';ctx.fillRect(0,i*22,900,18)
    ctx.fillStyle=i?'#347ce1':'#ee5640'
    r.frames.slice(1).forEach((f,k)=>{if(f[9+i])ctx.fillRect(k*3,i*22,3,18)})
  }
}
function draw(time){
  at=Math.min(total,Math.max(0,time))
  const idx=Math.floor(at)
  $('position').value=idx
  $('stamp').textContent=(idx*dt).toFixed(2)+' s'
  for(const lane of lanes){
    if(lane.pane.hidden)continue
    const r=lane.run
    const k=Math.min(idx,r.frames.length-1)
    const f=r.frames[k]
    lane.scene?.draw(f)
    lane.distance.textContent=f[0].toFixed(2)+' m'
    lane.count.textContent='换位 '+lane.passes[k]+' 次'
    lane.needle.style.left=(k/total*100)+'%'
    const fallen=!r.trials[0].success&&k===r.frames.length-1
    lane.speed.textContent=fallen?(k*dt).toFixed(2)+' s':(Math.abs(f[19])<.005?0:f[19]).toFixed(2)+' m/s'
    lane.fall.textContent=fallen?'摔倒':'电机关闭'
    lane.fall.hidden=!fallen&&!(r.mode?.startsWith('off')&&k>100)
  }
}
function playing(yes){
  cancelAnimationFrame(raf)
  running=yes
  $('toggle').textContent=yes?'暂停':at===total?'重播':'播放'
  if(!yes)return
  if(at===total)draw(0)
  last=performance.now()
  raf=requestAnimationFrame(tick)
}
function tick(time){
  const t=at+Math.max(0,Math.min(time-last,120))*Number($('speed').value)/(1000*dt)
  last=time
  if(Math.floor(t)>Math.floor(at))draw(t)
  else at=t
  if(at>=total)playing(false)
  else raf=requestAnimationFrame(tick)
}
function table(){
  const key=$('metric').value
  const [,note,format]=metrics[key]
  $('definition').textContent=note
  const keys=['raw','clock','base','never','late','keep','fade','cut'].filter(k=>arms[k])
  const cell=(s,k)=>key==='tail'?data.longResults.find(r=>r.s===s&&r.arm===k).q:find(s,k).metrics[key]
  const vals=keys.flatMap(k=>seeds.map(s=>cell(s,k)))
  const floor=key==='score'?Math.min(...vals):0
  const ceil=['qualified','success','tail'].includes(key)?1:Math.max(...vals)
  $('results').innerHTML='<thead><tr><th scope="col">训练方式</th>'+seeds.map(s=>'<th scope="col">S'+s+'</th>').join('')+'<th scope="col">均值</th></tr></thead><tbody></tbody>'
  const body=$('results').tBodies[0]
  for(const k of keys){
    const row=body.insertRow()
    if(k==='never')row.className='divider'
    row.innerHTML='<th scope="row">'+arms[k]+'</th>'
    let sum=0
    for(const s of seeds){
      const v=cell(s,k)
      sum+=v
      const u=(v-floor)/(ceil-floor||1)
      const b=document.createElement('button')
      b.textContent=format(v)
      b.style.backgroundColor='hsl(168 35% '+(93-68*u)+'%)'
      b.style.color=u>.76?'white':'#102420'
      b.classList.toggle('chosen',seed===s&&groups[group][1].includes(k))
      b.setAttribute('aria-label','查看 S'+s+' '+arms[k]+'，'+format(v))
      b.onclick=()=>{
        switchTo(s,groups.findIndex(g=>g[1].includes(k)),true)
        $('experiment').scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'})
      }
      row.insertCell().appendChild(b)
    }
    row.insertCell().textContent=format(sum/seeds.length)
  }
}
function switchTo(s,g,restart=false){
  seed=s;group=g
  $('pick').hidden=g===3
  $('pairPick').hidden=g!==3
  highlight($('mode'),g);highlight($('pick'),s)
  highlight($('pairPick'),caseArm)
  const [,keys,desc]=groups[g]
  $('setup').textContent=g===3&&caseArm==='motors'?'左 53 × 右 61 · 第 1 局　3 秒后关闭一侧电机，关节仍保留阻尼。':(g===3?'新初态复测':'S'+s)+' · 第 1 局　'+desc
  lanes.forEach((l,i)=>resetLane(l,keys[i]))
  table()
  draw(restart||at===total?(reduced?55:0):at)
  playing(restart?!reduced:running)
}
toggleSet($('mode'),groups.map((g,i)=>[i,g[0]]),i=>switchTo(seed,i))
toggleSet($('pick'),seeds.map(s=>[s,'S'+s]),s=>switchTo(s,group))
toggleSet($('pairPick'),[['base','惩罚起点'],['cut','直接撤除后'],['motors','关电机']],k=>{caseArm=k;switchTo(seed,3,true)})
for(const [k,v] of Object.entries(metrics))$('metric').add(new Option(v[0],k))
$('metric').onchange=table
$('toggle').onclick=()=>playing(!running)
$('angle').onclick=()=>{
  side=!side
  lanes.forEach(l=>l.scene?.toggle())
  $('angle').textContent=side?'切换斜视':'切换侧视'
  draw(at)
}
$('position').oninput=e=>{draw(+e.target.value);playing(false)}
const retained=k=>seeds.filter(s=>find(s,'base').metrics.learned&&find(s,k).metrics.learned).length
$('answer').innerHTML='8 对搭档中，<b>'+summary('base').learned+' 对</b>在惩罚下学会交替。再练 48 轮，直接撤除后有 <b>'+retained('cut')+' 对</b>保留，逐渐撤除后有 <b>'+retained('fade')+' 对</b>保留。'
switchTo(seed,group,true)
new ResizeObserver(()=>{
  for(const l of lanes)if(!l.pane.hidden)l.scene?.resize()
  draw(at)
}).observe($('tracks'))

function crossMaps(cross){
  const key=$('pairMetric').value
  $('maps').replaceChildren()
  for(const [arm,name] of Object.entries(cross.arms)){
    const pane=document.createElement('div')
    const totals=cross.summary.filter(r=>r.group==='all'&&r.arm===arm)
    const rates=totals.map(r=>(r.cross?'换腿 ':'原配 ')+pct(r[key]/r.episodes))
    pane.innerHTML='<h3>'+name+' · '+(arm==='cut'?228:180)+' 轮</h3><p>'+rates.join('　')+'</p><div class="heat"><span></span></div>'
    const grid=pane.querySelector('.heat')
    for(const s of seeds)grid.insertAdjacentHTML('beforeend','<span class="blue">'+s+'</span>')
    for(const i of seeds){
      grid.insertAdjacentHTML('beforeend','<span class="red">'+i+'</span>')
      for(const j of seeds){
        const r=cross.rows.find(d=>d.arm===arm&&d.i===i&&d.j===j)
        const b=document.createElement('button')
        const val=r[key]/cross.n
        const pair=name+' · 左 '+i+' × 右 '+j
        b.textContent=r[key]
        b.dataset.pair=arm+'-'+i+'-'+j
        b.classList.toggle('original',i===j)
        b.setAttribute('aria-label',pair+'，'+r[key]+' 局')
        b.style.backgroundColor='hsl(168 35% '+(93-68*val)+'%)'
        b.style.color=val>.76?'white':'#102420'
        b.onclick=()=>{
          $('maps').querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
          b.setAttribute('aria-pressed','true')
          $('pairDetail').textContent=pair+'　平均前进 '+r.x.toFixed(2)+' m，存活 '+r.duration.toFixed(2)+' 秒，换位 '+r.passes.toFixed(1)+' 次。'+r.alive+' 局撑满，'+r.over4+' 局撑满且超过 4 米，'+r.qualified+' 局交替达标。'
        }
        grid.appendChild(b)
      }
    }
    $('maps').appendChild(pane)
  }
  $('maps').querySelector('[data-pair="base-53-61"]').click()
}
if(window.CROSS_PLAY){
  $('swaps').hidden=false
  $('pairMetric').onchange=()=>crossMaps(window.CROSS_PLAY)
  $('pairMetric').onchange()
}
