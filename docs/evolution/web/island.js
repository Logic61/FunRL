'use strict'
const $=id=>document.getElementById(id)
const {W,H,DX}=Habitat
const presets={valley:'草谷',colony:'浅滩',lab:'工场',cave:'岩洞'}
const descriptions={
  valley:'11 个居民，身体大小和感受器各异。给一侧多撒点食物，看看哪一支留下更多后代。',
  colony:'18 个单杆个体，各自保有能量和控制器。观察它们接上旧骨杆，或用活动关节和邻居连成一串。',
  lab:'四只双杆生物，周围有散落材料、沟壑和低顶。试着把杆放在沟上，观察它被当作落脚点还是新身体。',
  cave:'台阶、深沟与岩架把活动空间分割开。加高地面可以进一步隔离种群。'
}
const tools=[
  ['inspect','观察','点生物看家谱与视线，拖动空处平移。滚轮缩放，空格暂停。'],
  ['drag','拖动','按住果子、石头或生物拖动。使用弹力牵引，松手后会保留惯性。'],
  ['food','撒食','点击投放红果，按住拖动可以连续投食。'],
  ['rod','骨杆','放下一根可装卸的杆。接触它的生物会根据自己的基因决定是否接上。'],
  ['rock','石块','投放能推走的石块。可以搭台阶、堵洞口，或填一道沟。'],
  ['dig','挖沟','拖动削低地面，每次降低半米。'],
  ['raise','堆土','拖动加高地面。试着筑墙隔离种群，再挖通。'],
  ['life','放生','在这里加入一个带随机基因的新个体。'],
  ['hunter','捕食者','放入一个接触其他生物时能夺取能量的个体。'],
  ['cut','拆卸','点击末端杆将其卸下，点击粉色连接使两只生物分开。点击游离材料可以移走。']
]
const options=[['gravity','重力',0,30,.1],['food','每秒落果',0,6,.1],['mutation','变异概率',0,1,.01],['exchange','共享倍率',0,2,.05]]
const toggles=[['vision','视觉'],['assembly','装卸'],['society','结群'],['erosion','踩踏'],['clock','时钟'],['messages','关节消息']]
const edits=[['eyes','视线数量',0,7,1],['focus','视距',1,5,.1],['view','眼睛方向',-.9,.9,.05],['mount','眼睛位置',0,1,.01],
  ['response','视觉响应',-1,1,.05],['gain','动作幅度',.4,1.45,.05],['grip','接杆倾向',-1,1,.05],
  ['release','脱落倾向',-1,1,.05],['social','连接意愿',-1,1,.05],['share','共享意愿',0,1,.05],
  ['bite','夺食能力',0,1,.05],['fertility','繁殖门槛',84,145,1]]
const SLOT='funrl.island.slot.v1',AUTO='funrl.island.auto.v1'
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
function timer(t){
  return [Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')
}
function notice(text){
  clearTimeout(notice.id)
  $('notice').hidden=false;$('notice').textContent=text
  notice.id=setTimeout(()=>$('notice').hidden=true,3300)
}
let sim,selected,tool='inspect',following=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
let speed=1,drag,painting,cam,dirty=true,saveMode,stale=-1
function current(){return sim.people.get(selected)}
function resetCam(full=false){
  cam={zoom:1,full,x:W/2,y:2.9}
  following=false;dirty=true
}
function pick(id){
  selected=id;following=false
  const a=current()
  if(a){
    const p=a.parts[0].body.getPosition()
    cam.x=p.x;cam.y=p.y+1.1
  }
  dirty=true
  status()
}
function openWorld(world){
  sim=world;selected=sim.people.keys().next().value||0
  if(!sim.people.has(selected))selected=0
  $('seedline').textContent=presets[sim.preset]+'  /  种子 '+sim.seed
  $('preset').value=sim.preset
  drag=painting=null;stale=-1
  resetCam();buildOptions();status()
}
function start(){
  try{
    const data=localStorage.getItem(AUTO)
    if(data){openWorld(Habitat.restore(data));notice('已恢复上次离开时的岛');return}
  }catch{notice('无法打开自动存档，已创建新世界')}
  openWorld(new Habitat())
}
function save(key,manual=false){
  try{
    localStorage.setItem(key,sim.snapshot())
    if(manual)notice('已保存整个世界和家谱')
  }catch{
    if(manual||!save.warned)notice('浏览器存储不可用，存档没有写入')
    save.warned=true
  }
}
function slot(mode){
  saveMode=mode
  let desc
  try{
    const s=JSON.parse(localStorage.getItem(SLOT))
    if(s)desc=presets[s.preset]+' · 种子 '+s.seed+' · '+timer(s.tick/60)+' · '+s.people.length+' 个居民'
  }catch{notice('此浏览器无法读取本地存档');return}
  if(mode==='load'&&!desc){notice('还没有手动存档');return}
  $('commit').textContent=mode==='save'?'存入':'读取'
  $('slotInfo').textContent=mode==='save'?(desc?'将覆盖已有快照 '+desc:'将当前世界保存到本机的手动存档位。'):'将用快照替换当前世界。'+desc
  $('slot').showModal()
}
function slider(setting,value,onChange){
  const [key,title,lo,hi,step]=setting
  const row=document.createElement('label')
  row.innerHTML='<span>'+title+'</span><input name="'+key+'" type="range" min="'+lo+'" max="'+hi+'" step="'+step+'"><output></output>'
  const input=row.querySelector('input'),out=row.querySelector('output')
  input.value=value;out.textContent=input.value
  input.oninput=()=>{out.textContent=input.value;onChange?.(+input.value);dirty=true}
  return row
}
function buildOptions(){
  $('knobs').replaceChildren();$('switches').replaceChildren()
  for(const row of options){
    const key=row[0]
    $('knobs').append(slider(row,sim.options[key],v=>{
      if(key==='gravity')sim.setGravity(v)
      else sim.options[key]=v
    }))
  }
  for(const [key,label] of toggles){
    const el=document.createElement('label')
    const chk=document.createElement('input');chk.type='checkbox';chk.checked=sim.options[key];chk.name=key
    chk.onchange=()=>{
      sim.options[key]=chk.checked
      if(key==='society'&&!chk.checked)for(const l of [...sim.links])sim.unlink(l)
      if(key==='vision')for(const a of sim.people.values())sim.see(a)
      dirty=true
    }
    el.append(chk,label);$('switches').append(el)
  }
}
function setSpeed(x){
  speed=x
  ;[.5,1,2,4].forEach((v,i)=>$('speed').children[i].setAttribute('aria-pressed',x===v))
}
function pause(v){
  paused=v;$('play').textContent=v?'播放':'暂停';dirty=true
}
function toolSelect(id){
  tool=id
  for(const btn of $('tools').children)btn.setAttribute('aria-pressed',btn.dataset.id===tool)
  $('hint').textContent=tools.find(x=>x[0]===id)[2]
}
function zoom(mult){
  cam.zoom=clamp((cam.full?1:cam.zoom)*mult,1,5)
  cam.full=false;dirty=true
}
function cursor(e){
  const box=$('canvas').getBoundingClientRect()
  return paintLife.coords(e.clientX-box.left,e.clientY-box.top)
}
function operate(e,first){
  const {x,y}=cursor(e)
  const t=performance.now()
  if(x<0||x>=W||y<0||y>H)return
  const i=Math.floor(x/DX)
  if(!first){
    if(tool==='dig'||tool==='raise'){
      if(painting.cell===i)return
    }else if(tool!=='food'||t-painting.time<100)return
  }
  painting={time:t,cell:i}
  const p=sim.closest(x,y,Math.max(.19,13/paintLife.map.scale))
  if(tool==='inspect'){
    if(p?.owner)pick(p.owner.id)
    else{
      following=false
      drag={cx:paintLife.map.mx,cy:paintLife.map.my,px:e.clientX,py:e.clientY}
    }
  }
  if(tool==='drag'&&p){drag={obj:p,x,y};pause(false)}
  const free=Math.max(y,sim.level(x)+.28)
  if(['food','rod','rock'].includes(tool)){
    if(sim.count(tool)>=(tool==='rock'?45:tool==='rod'?90:80))return notice('材料已达上限，试试拆卸工具')
    if(tool==='food')sim.fruit(x,free)
    if(tool==='rock')sim.rock(clamp(x,.38,W-.38),clamp(free,.35,H-.4))
    if(tool==='rod')sim.rod(clamp(x,.55,W-.55),free)
  }
  if(tool==='life'||tool==='hunter'){
    const g=sim.genes()
    if(tool==='hunter'){g.bite=1;g.hue=8;g.native=3;g.social=-.3}
    const a=sim.spawn(x,y,g)
    if(a)selected=a.id
    else notice('当前最多同时容纳 34 个个体')
  }
  if(tool==='dig'||tool==='raise')sim.floor(i,sim.profile[i]+(tool==='dig'?-.5:.5))
  if(tool==='cut'){
    const l=sim.links.find(l=>{const v=l.hinge.getAnchorA();return Math.hypot(v.x-x,v.y-y)<.19})
    if(l)sim.unlink(l)
    else if(p?.owner){if(!sim.shed(p))notice('只能拆下没有子杆的末梢')}
    else if(p)sim.erase(p)
  }
  dirty=true;status()
}
const canvas=$('canvas')
canvas.onpointerdown=e=>{
  if(e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  operate(e,true)
}
canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return
  if(drag?.obj)Object.assign(drag,cursor(e))
  else if(drag){
    cam.x=drag.cx-(e.clientX-drag.px)/paintLife.map.scale
    cam.y=drag.cy+(e.clientY-drag.py)/paintLife.map.scale
    dirty=true
  }else if(painting)operate(e,false)
}
canvas.onlostpointercapture=()=>{drag=painting=null;dirty=true}
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?.8:1.25)},{passive:false})
function actionTick(){
  if(drag?.obj&&sim.items.has(drag.obj.id)){
    const b=drag.obj.body,p=b.getPosition(),v=b.getLinearVelocity(),m=b.getMass()
    b.applyForceToCenter(planck.Vec2(m*clamp(85*(drag.x-p.x)-10*v.x,-110,110),
      m*clamp(85*(drag.y-p.y)-10*v.y,-110,110)),true)
  }
  sim.step();dirty=true
}
function draw(){
  if(following&&current()){
    const p=current().parts[0].body.getPosition()
    cam.x=p.x;cam.y=p.y+.8
  }
  paintLife.draw(canvas,sim,cam,{rays:$('rays').checked,labels:$('labels').checked,
    focus:following||cam.zoom>1.3},selected,drag)
  dirty=false
}
function idButton(id){
  return '<button data-pick="'+id+'" '+(sim.people.has(id)?'':'disabled')+'>#'+id+'</button>'
}
function eventLine(e){
  const who=idButton(e.a),other=e.b?idButton(e.b):''
  const words={birth:'诞下了 '+other,death:'死亡，骨杆留在原地',join:'与 '+other+' 连接',split:'与 '+other+' 分开',
    drop:'卸下了杆 '+e.n,grip:'接上'+(other?other+' 留下的':'')+'杆 '+e.n,
    bite:'从 '+other+' 夺取 '+e.n.toFixed(1)+' 能量'}
  return '<div><time>'+timer(e.t)+'</time> '+who+words[e.type]+'</div>'
}
function status(){
  const s=sim.stats,a=current()
  $('alive').textContent=sim.people.size;$('born').textContent=s.births
  $('lost').textContent=s.deaths;$('joins').textContent=sim.links.length
  $('elapsed').textContent=timer(sim.time)
  if(stale!==s.deaths+sim.nextId){
    stale=s.deaths+sim.nextId
    $('choose').replaceChildren(new Option('选择居民',0),...[...sim.people.values()].map(b=>new Option('#'+b.id+' · 第 '+b.gen+' 代',b.id)))
  }
  $('choose').value=a?a.id:0
  $('who').textContent=a?'居民 #'+a.id:sim.people.size?(selected?'#'+selected+' 已死亡':'选择居民'):'全岛灭绝 · 可放生'
  $('animal').hidden=!a
  if(a){
    const g=a.genes
    $('traits').innerHTML='<strong>'+Math.ceil(a.energy)+' / '+Math.round(g.fertility)+'</strong> 繁殖能量<span>'+a.parts.length+' 根杆 · '+g.eyes+' 条视线</span>'
    $('energy').style.width=Math.min(a.energy/g.fertility*100,100)+'%'
    $('life').textContent='脑型 '+g.actor+' · 年龄 '+Math.floor(sim.time-a.born)+' 秒 · 吃果 '+a.food+' 个 · 后代 '+a.children+' 个'
    const ties=sim.bonds(a).map(l=>'#'+(l.a===a?l.b.id:l.a.id)).join('、')
    $('relations').textContent=(a.parent?'亲本 #'+a.parent:'始祖')+' · '+(ties?'连接 '+ties:'独立生活')+' · 净转入 '+(a.received-a.given).toFixed(1)
    $('watch').textContent=following?'取消跟随':'跟随'
    $('free').disabled=!ties
  }
  const html=sim.events.slice(0,7).map(eventLine).join('')||'等待第一次相遇…'
  if($('feed').innerHTML!==html)$('feed').innerHTML=html
}
function charts(){
  const {c,w,h}=surface($('population'))
  c.fillStyle='#fffef9';c.fillRect(0,0,w,h)
  for(const [k,color] of [[1,ink],[2,'#c24635']]){
    c.beginPath();c.lineWidth=2;c.strokeStyle=color
    sim.history.forEach((row,i)=>c.lineTo(3+i*(w-6)/Math.max(1,sim.history.length-1),h-7-row[k]*(h-24)/36))
    c.stroke()
    c.fillStyle=color;c.font='13px Microsoft YaHei'
    c.fillText(k===1?'存活':'连接',k===1?5:55,15)
  }
  const s=sim.stats
  const lines=[['已吃果实',s.eaten],['累计结群',s.unions],['拆下杆件',s.shed],['自主接杆',s.adopted],
    ['接用他人旧杆',s.adoptionsByOther],['地面下陷次数',s.worn],['共享总能量',s.shared.toFixed(1)],['夺取总能量',s.stolen.toFixed(1)]]
  $('summary').innerHTML=lines.map(([k,v])=>'<div>'+k+'　<b>'+v+'</b></div>').join('')
  $('ancestry').textContent=selected?'家谱　'+sim.ancestry(selected).reverse().map(x=>'#'+x).join(' → '):'选择岛民可查看家谱'
}
$('download').onclick=()=>{
  const data={options:sim.options,family:sim.family,history:sim.history,columns:['s','population','links','mean_rays','births','deaths'],
    events:sim.events,stats:sim.stats,seed:sim.seed,preset:sim.preset,seconds:sim.time}
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  a.download='island-'+sim.seed+'-'+sim.tick+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('choose').onchange=e=>pick(+e.target.value)
$('watch').onclick=()=>{following=!following;cam.zoom=following?2.5:1;cam.full=false;status();dirty=true}
$('clone').onclick=()=>{
  const a=current()
  if(!a)return
  const p=a.parts[0].body.getPosition()
  const copy=sim.spawn(p.x+1,p.y+1,{...a.genes},a.id,72,a.dir)
  if(copy){notice('已复制基因，加入居民 #'+copy.id);status();dirty=true}
  else notice('已达种群上限')
}
$('free').onclick=()=>{
  for(const l of sim.bonds(current()))sim.unlink(l)
  dirty=true;status()
}
$('gene').onclick=()=>{
  const a=current()
  if(!a)return
  $('geneName').textContent='居民 #'+a.id+' 的基因'
  $('edits').innerHTML='<label>神经网络<select name="actor"><option value="11">地球 11 号</option><option value="43">地球 43 号</option></select></label>'
  $('editForm').elements.actor.value=a.genes.actor
  for(const row of edits)$('edits').append(slider(row,a.genes[row[0]]))
  $('editor').showModal()
}
$('editForm').onsubmit=e=>{
  e.preventDefault()
  const a=current()
  for(const [key,v] of new FormData(e.target))a.genes[key]=+v
  a.genes.native=Math.min(a.genes.native,actors[a.genes.actor].bones.length)
  sim.think(a)
  $('editor').close();dirty=true;status()
}
$('feed').onclick=e=>{if(e.target.dataset.pick)pick(+e.target.dataset.pick)}
$('play').onclick=()=>pause(!paused)
$('step').onclick=()=>{pause(true);for(let i=0;i<6;i++)actionTick();status()}
$('save').onclick=()=>slot('save')
$('transplant').onclick=()=>$('transfer').showModal()
$('transferForm').onsubmit=e=>{
  e.preventDefault()
  const values=new FormData(e.target)
  try{
    openWorld(sim.transplant(values.get('residents')==='living',values.get('land')==='worn'))
    toolSelect('inspect');pause(true);save(AUTO);notice('迁岛完成，按播放开始')
  }catch(err){notice(err.message)}
  $('transfer').close()
}
$('load').onclick=()=>slot('load')
$('saveForm').onsubmit=e=>{
  e.preventDefault()
  if(saveMode==='save')save(SLOT,true)
  else{
    try{openWorld(Habitat.restore(localStorage.getItem(SLOT)));pause(true);notice('已读档，按播放继续')}
    catch{notice('读取失败，当前世界保持不变')}
  }
  $('slot').close()
}
$('help').onclick=()=>$('guide').showModal()
$('records').onclick=()=>{$('stats').showModal();charts()}
$('ruleReset').onclick=()=>{
  const options=new Habitat(0,'valley',true).options
  sim.options=options;sim.setGravity(options.gravity);buildOptions();dirty=true
}
$('new').onclick=()=>{
  $('seed').value=Math.floor(Math.random()*1000000)
  $('preset').onchange()
  $('setup').showModal()
}
$('preset').onchange=()=>$('setupText').textContent=descriptions[$('preset').value]
$('reseed').onsubmit=e=>{
  e.preventDefault()
  openWorld(new Habitat(+$('seed').value,$('preset').value))
  toolSelect('inspect');pause(false);setSpeed(1)
  $('setup').close();save(AUTO)
}
$('in').onclick=()=>zoom(1.35)
$('out').onclick=()=>zoom(.74)
$('home').onclick=()=>resetCam(true)
$('rays').onchange=$('labels').onchange=()=>{dirty=true}
for(const el of document.querySelectorAll('[data-close]'))el.onclick=()=>el.closest('dialog').close()
for(const [i,btn] of [...$('speed').children].entries())btn.onclick=()=>setSpeed([.5,1,2,4][i])
for(const [id,title] of tools){
  const btn=document.createElement('button')
  btn.dataset.id=id
  btn.innerHTML='<canvas width="46" height="42" aria-hidden="true"></canvas>'+title
  paintLife.legend(btn.firstElementChild,id)
  btn.onclick=()=>toolSelect(id)
  $('tools').append(btn)
}
function busy(){return document.hidden||!!document.querySelector('dialog[open]')}
document.addEventListener('keydown',e=>{
  if(e.code==='Space'&&!busy()&&!e.repeat&&!['INPUT','SELECT'].includes(e.target.tagName)){
    e.preventDefault();pause(!paused)
  }
})
let prev=0,bank=0,lastInfo=0,lastSave=0
function frame(now){
  if(!busy()&&!paused){
    bank+=Math.min(.12,(now-prev)/1000)*60*speed
    const start=performance.now()
    while(bank>=1){
      actionTick();bank--
      if(performance.now()-start>14){bank=Math.min(bank,3);break}
    }
  }
  prev=now
  if(dirty)draw()
  if(now-lastInfo>230){status();lastInfo=now}
  if(now-lastSave>10000&&!busy()){save(AUTO);lastSave=now}
  requestAnimationFrame(frame)
}
stamp($('mark'));start();toolSelect('inspect');pause(paused);setSpeed(1)
window.addEventListener('pagehide',()=>save(AUTO))
document.addEventListener('visibilitychange',()=>{if(document.hidden)save(AUTO);prev=performance.now()})
new ResizeObserver(()=>{dirty=true}).observe(canvas)
requestAnimationFrame(frame)
