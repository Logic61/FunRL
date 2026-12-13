'use strict'
const ctx=null
const surface=document.querySelector('#creature')
const pen=surface.getContext('2d')
const frames=decode(data.replay)
const seek=document.querySelector('#seek'), play=document.querySelector('#play')
const clock=document.querySelector('#clock')
const baseline=366
const unit=Math.min(67,...frames.flatMap(frame=>frame.nodes.map(p=>348/(p.y+p.radius+.3))))
let cursor=113,lastFrame=-1,previous=0,active=false,visible=true,request=0
function render(){
  const i=Math.round(cursor)
  if(lastFrame===i)return
  lastFrame=i
  const frame=frames[i]
  const project=x=>540+(x-frame.x)*unit
  pen.clearRect(0,0,900,414)
  const small=surface.clientWidth<490
  pen.font=(small?'25':'18')+'px Consolas,monospace'
  pen.textAlign='center'
  for(let m=Math.floor(frame.x-540/unit);project(m)<901;m++){
    const x=Math.round(project(m))
    pen.fillStyle='#94ebd018'
    pen.fillRect(x,0,1,baseline)
    pen.fillStyle='#9dbcb9'
    pen.fillRect(x,baseline,1,9)
    if(m%(small?4:2)===0)pen.fillText(m,x,401)
  }
  for(let y=baseline-unit;y>0;y-=unit){
    pen.fillStyle='#94ebd010'
    pen.fillRect(0,Math.round(y),900,1)
  }
  pen.fillStyle='#91e5c9'
  pen.fillRect(0,baseline,900,2)
  pen.save()
  pen.beginPath()
  pen.rect(0,0,900,baseline)
  pen.clip()
  for(const offset of [42,30,18,0]){
    if(i<offset)continue
    const f=frames[i-offset]
    const nodes=f.nodes.map(p=>({...p,x:project(p.x),y:baseline-p.y*unit}))
    if(offset){
      for(const link of data.replay.edges)line(pen,nodes[link.u],nodes[link.v],'rgba(159,238,216,'+(.36-offset*.006)+')',3)
      for(const p of nodes)oval(pen,p.x,p.y,5,'rgba(184,255,220,'+(.46-offset*.009)+')')
    }else{
      body(pen,data.replay,{nodes,strain:f.strain},unit,'xray',i*data.dt,f.speed,0,true)
      for(const p of nodes)if(p.contact)oval(pen,p.x,baseline,9,'#ffb44e')
    }
  }
  pen.restore()
  seek.value=i
  clock.value=(i*data.dt).toFixed(2)+' / 6.40 s'
}
function step(now){
  if(!active || !visible || document.hidden)return
  if(previous)cursor=(cursor+Math.min(100,now-previous)/40)%320
  previous=now
  render()
  request=requestAnimationFrame(step)
}
function sync(){
  cancelAnimationFrame(request)
  previous=0
  if(active&&visible&&!document.hidden)request=requestAnimationFrame(step)
}
function toggle(next){
  if(active===next)return
  active=next
  play.textContent=next?'暂停':'播放'
  sync()
}
play.onclick=()=>toggle(!active)
seek.oninput=()=>{toggle(false);cursor=Number(seek.value);render()}
document.addEventListener('visibilitychange',sync)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(surface)
render()
toggle(!matchMedia('(prefers-reduced-motion: reduce)').matches)
const filters=document.querySelector('#filters')
filters.hidden=false
for(const tab of filters.children)tab.onclick=()=>{
  for(const other of filters.children)other.setAttribute('aria-pressed',other===tab)
  for(const item of document.querySelectorAll('[data-topic]'))item.hidden=tab.dataset.filter!=='all'&&tab.dataset.filter!==item.dataset.topic
}
