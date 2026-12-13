'use strict'
const $=id=>document.getElementById(id)
const topics={
 union:{
  title:'只给一块肌肉加薪，工会还会停工吗？',sky:'#e7efe5',
  intro:'至少两名同意停工的成员真的拒单，才算集体停工。找出拒单者中最能影响位移的一位，私下给它加价，其他成员的合同保持原样。',
  labels:['原价，集体停工','给一名成员加价','只保留它的出力'],
  info:r=>'报价 '+(r.price<.001?'不足 0.001':r.price.toFixed(3))+' · '+(r.took?'接单':'拒单')+' · 停工 '+r.strikers+' 人',
  summary:'可反悔组 · 3,072 串四轮任务',
  metrics:['首次停工','加价后接单','集体停工结束','单独出力达标'],
  explain:([n,t,e,a,b])=>'每串只看第一次停工。'+t+' 次接单里，有 '+(t-e)+' 次仍有至少两人拒单。只让获加薪的成员出力，'+n+' 次中仅 '+a+' 次达标。另一个有约束性承诺的组出现了 '+b+' 次首次停工，规则禁止反悔。',
  sample:'在新起点中，筛出加价后恢复接单、集体停工结束，但单独出力未达标的局，取加价后朝目标改善最多的一局。'
 },
 vote:{
  title:'一票算十票，身体会跟着转向吗？',sky:'#dfeaf4',
  intro:'每块肌肉都有自己想去的地方，投输了仍按自己的目标拿奖励。把第一位选民的一票算十次，或只让它改投另一边，比较票箱和身体各自选了哪边。',
  labels:['一人一票','第一票算十票','第一票改投另一边'],
  info:r=>'左 '+(r.votes-r.right)+' 票 · 右 '+r.right+' 票 · 票决向'+(r.goal<0?'左':'右'),
  summary:'自由投票组 · 1,536 次加权对照',
  metrics:['多数方向改变','身体位移反向'],
  explain:([a,b])=>'一票算十票后，'+(a/15.36).toFixed(1)+'% 的票决改了方向，身体位移反向的比例为 '+(b/15.36).toFixed(1)+'%。两项各自以全部决策为分母，轻微晃动也计入位移反向。',
  sample:'在第一轮里挑出票决因加权而改变、身体仍朝原方向移动的局，取加权后位移绝对值最大的一局。'
 },
 wage:{
  title:'只换工资比例，身体会走反吗？',sky:'#f6e8d3',
  intro:'只有大脑知道要往哪走。让它为相反方向再开一份工资单，只拿来替换原来的总额，或只替换每块肌肉分到的比例，实际目的地始终不变。',
  labels:['原工资单','只换总额','只换分配比例'],
  info:r=>'总报价 '+r.cost.toFixed(2)+' · '+r.took+' 人接单',
  summary:'分人报价组 · 各 1,536 次决策的达标次数',
  metrics:['原工资单','只换总额','只换分配比例'],
  explain:([a,b,c])=>'保持总报价不变，只换分配比例，达标次数从 '+a+' 降到 '+c+'。工资里有方向信息，但换价也会改变接单和用力的收益，不能把差异全归因于传信。',
  sample:'在原来达标、只换比例后未达标的局里，取朝目标位移下降最多的一局。'
 }
}
let current,experiment,panels,frame=20,active=false,last=0,request
function draw(canvas,clip,t){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const scale=h*.44,ox=w*.5,oy=h*.86
 const x=v=>ox+v*scale,y=v=>oy-v*scale
 c.fillStyle=experiment.sky;c.fillRect(0,0,w,h)
 c.fillStyle='#173c3610'
 for(let i=-12;i<=12;i++)c.fillRect(x(i/5),0,2,oy)
 c.fillStyle='#23423d';c.fillRect(0,oy,w,h-oy)
 for(let i=-16;i<=16;i++){
  c.fillStyle='#9fc4ae';c.fillRect(x(i/10),oy,2,i%5?9:17)
 }
 c.fillStyle='#edffed';c.font='bold 21px Consolas, monospace';c.textAlign='center'
 for(let i=-1;i<=1;i++)c.fillText(i*50+' cm',x(i/2),oy+41)
 c.setLineDash([7,7]);c.strokeStyle='#47665c';c.lineWidth=2
 c.beginPath();c.moveTo(ox,0);c.lineTo(ox,oy);c.stroke();c.setLineDash([])
 c.fillStyle='#dc602f';c.fillRect(x(.1*clip.goal)-2,0,4,oy)
 c.fillStyle='#953814';c.font='bold 24px system-ui'
 c.fillText(clip.goal<0?'← 目标':'目标 →',clip.goal<0?84:w-84,46)
 function pose(index,ghost){
  for(const [side,r,...points] of clip.frames[index]){
   const color=ghost?'#64897533':side>.001?'#305f9b':side<-.001?'#ef7540':'#183b3a'
   c.beginPath()
   c.moveTo(x(points[0]),y(points[1]))
   for(let j=2;j<points.length;j+=2)c.lineTo(x(points[j]),y(points[j+1]))
   c.lineCap='round';c.lineJoin='round'
   if(!r){
    c.closePath();c.fillStyle=color;c.fill()
    if(!ghost){c.lineWidth=2;c.strokeStyle='#102e2c';c.stroke()}
   }else{
    if(!ghost){c.lineWidth=2*r*scale+4;c.strokeStyle='#173332';c.stroke()}
    c.lineWidth=2*r*scale;c.strokeStyle=color;c.stroke()
    if(!ghost&&Math.abs(side)>.001){
     c.beginPath();c.arc(x(points[0]),y(points[1]),5,0,Math.PI*2);c.fillStyle='#fff3cb';c.fill()
    }
   }
  }
 }
 if(t>0)pose(0,true)
 pose(t,false)
}
function paint(){
 const t=Math.round(frame)
 $('seek').value=t
 $('time').value=(.03*t).toFixed(2)+' / 0.60 s'
 panels.forEach((canvas,i)=>draw(canvas,current.clips[i],t))
}
function advance(now){
 if(last)frame+=Math.min(now-last,120)*Number($('speed').value)/30
 last=now
 if(frame>=20){frame=20;stop()}else request=requestAnimationFrame(advance)
 paint()
}
function stop(){
 active=false
 cancelAnimationFrame(request)
 $('play').textContent='播放'
}
function toggle(){
 if(active){stop();return}
 if(frame>=20)frame=0
 last=0;active=true
 $('play').textContent='暂停'
 paint()
 request=requestAnimationFrame(advance)
}
function load(){
 stop()
 const topic=Object.hasOwn(topics,location.hash.slice(1))?location.hash.slice(1):'union'
 const m=$('body').value
 experiment=topics[topic]
 current=window.societyData[topic][m]
 for(const link of document.querySelectorAll('nav a')){
  if(link.hash==='#'+topic){link.setAttribute('aria-current','page');document.title=link.textContent+' · FunRL'}
  else link.removeAttribute('aria-current')
 }
 document.body.style.setProperty('--sky',experiment.sky)
 $('question').textContent=experiment.title
 $('intro').textContent=experiment.intro
 $('lanes').replaceChildren()
 panels=current.clips.map((r,i)=>{
   const article=document.createElement('article')
   const signed=r.dx<0?'向左':'向右'
   article.innerHTML='<h3>'+experiment.labels[i]+'</h3><canvas width="660" height="390" aria-label="'+experiment.labels[i]+'动作回放"></canvas><div><strong>'+signed+' '+Math.abs(r.dx*100).toFixed(1)+' cm</strong>　'+(r.reached?'<b>达标</b>':r.fall?'摔倒':'未达标')+'<p>'+experiment.info(r)+'</p></div>'
   $('lanes').append(article)
   return article.querySelector('canvas')
 })
 $('summary').textContent=experiment.summary
 $('numbers').innerHTML=experiment.metrics.map((name,i)=>'<span><strong>'+current.totals[i].toLocaleString('en-US')+'</strong>'+name+'</span>').join('')
 $('finding').textContent=experiment.explain(current.totals)
 $('keys').textContent='种子 '+current.seed+'　批次 '+current.batch+'　试次 '+current.trial+'　轮次 '+current.round+(topic==='union'?'　成员 '+current.target:'')+'（原始编号）'
 $('sample').textContent=experiment.sample+' 三路由同一状态和随机数重放，逐条核过位移。换身体时会换样本，图中个例不代表平均水平。'
 $('report').href='notes/society.html#'+topic
 frame=20;paint()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)toggle()
}
$('play').onclick=toggle
$('seek').oninput=()=>{stop();frame=+$('seek').value;paint()}
$('body').onchange=load
window.addEventListener('hashchange',load)
load()
