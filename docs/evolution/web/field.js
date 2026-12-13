'use strict'
const $=id=>document.getElementById(id)
const {probes,childhood}=fieldTests
const rounds=[...new Set(childhood.map(c=>c.generation))]
const budgets=[...new Set(childhood.map(c=>c.budget))]
const fmt=x=>Math.abs(x)<.005?'0.00':x.toFixed(2)
const count=v=>v.toLocaleString('en-US')
const titles=['换个大脑，还会走吗？','走路需要时钟吗？','如果关节不能交换消息','少一根杆，能重新学会吗？','给落选者更长的童年']
const stories=[
 '保留身体、伺服器、起步姿势和时钟相位，直接换上另一副身体训练出的网络。换完没有重新训练。',
 '把公共时钟的正弦、余弦输入同时置零。关节仍能感知上次动作、角度变化和身体运动。',
 '把父杆和子杆传来的神经消息置零。各杆仍在物理上相连，保留本地感觉和共享权重。',
 '开局前取下一根没有子杆的末端杆。蓝色是将要移除的部分。11 号另做了 40 轮适应练习。',
 '从地球 11 号出发。左侧一出生就参加选拔，右侧有时间学习。点击下表可以追踪每个候选，包括被淘汰的个体。'
]
const probe=(id,key)=>probes.find(p=>p.body===id&&p.condition===key)
let mode=0,body=11,gen=1,candidate=1,budget=budgets.at(-1),key='swap',time=0,last=0
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,clips=[]
const panels=[0,1].map(()=>{
  const pane=document.createElement('div');pane.className='sim'
  pane.innerHTML='<div class="row"><b></b><span class="stat"></span></div><div class="scene"><canvas></canvas><output></output></div>'
  $('panes').append(pane);return pane
})
function pair(a,b,l,r,blue=null){
  let x=.54,y=.93
  for(const clip of [a,b])for(const f of clip.frames)for(let j=1;j<f.length;j+=2){
    x=Math.max(x,Math.abs(f[j]-f[0])+.09);y=Math.max(y,f[j+1]+.1)
  }
  clips=[{...a,zoom:[x,y],quiet:blue},{...b,zoom:[x,y]}]
  clips.forEach((clip,i)=>{
    panels[i].querySelector('b').textContent=i?r:l
    panels[i].querySelector('.stat').innerHTML='<small>均值</small>'+fmt(clip.mean)+' m'
  })
  $('caption').textContent='画面播放第 1 局，均值为另外保留的 32 组起步在 4 秒内的质心位移。平均机械功为左侧 '+Math.round(a.avgWork)+' J，右侧 '+Math.round(b.avgWork)+' J。'
  time=0;draw()
}
function variants(){
  if(mode===4)return budgets.map(b=>[b,count(b)+' 次决策'])
  if(mode===0)return [['swap','互换']]
  if(mode===1)return [['clock','直接关掉'],...(body===11?[['relearn','关掉后再练 40 轮']]:[])]
  if(mode===2)return [['cut','只切断消息'],['both','同时关掉时钟']]
  const rows=probes.filter(c=>c.body===body&&c.condition.startsWith('lose'))
    .map(c=>[c.condition,'移除第 '+c.condition.slice(4)+' 杆'])
  if(body===11)rows.push(['heal','移除第 2 杆后再练 40 轮'])
  return rows
}
function render(){
  $('title').textContent=titles[mode]
  $('story').textContent=stories[mode]
  ;[...$('choices').children].forEach((el,i)=>el.setAttribute('aria-pressed',mode===i))
  $('subject').replaceChildren(...(mode===4?rounds:[11,43]).map(v=>new Option(mode===4?'第 '+v+' 代':'地球 '+v+' 号',v)))
  $('subject').value=mode===4?gen:body
  const opts=variants()
  if(mode!==4&&!opts.some(([k])=>key===k))key=opts[0][0]
  $('variant').replaceChildren(...opts.map(([k,s])=>new Option(s,k)))
  $('variant').hidden=opts.length===1
  $('variant').value=mode===4?budget:key
  if(mode===4){
    const groups=childhood.filter(c=>c.generation===gen)
    const a=groups.find(r=>r.budget===0),b=groups.find(r=>r.budget===budget)
    pair(a.candidates[candidate].test,b.candidates[candidate].test,'出生即选拔',count(budget)+' 次决策')
    $('matrix').innerHTML='<h2>第 '+gen+' 代的选拔结果</h2><table><thead><tr><th>候选</th>'+
      groups.map(g=>'<th>'+count(g.budget)+' 次决策</th>').join('')+'</tr></thead><tbody>'+
      a.candidates.map(({name,k})=>'<tr><th>'+name+'</th>'+groups.map(g=>{
        const c=g.candidates[k]
        return '<td><button data-k="'+k+'" data-budget="'+g.budget+'" aria-pressed="'+(k===candidate&&g.budget===budget)+'">'+c.count+' 杆 · '+(g.winner===k?'入选':'落选')+'<span>'+fmt(c.test.mean)+' m</span></button></td>'
      }).join('')+'</tr>').join('')+'</tbody></table>'
    $('note').textContent='上表显示独立测试位移。选拔另用 12 局验证，适应度会扣除做功和前后半程位移差。当前候选在右侧条件下的验证位移为 '+fmt(b.candidates[candidate].mean)+' 米，验证适应度为 '+fmt(b.candidates[candidate].score)+'。三组使用相同的代数和起始亲本，计算预算不同，后续各自继承上代入选者的网络。'
  }else{
    const ref=key==='heal'?'lose2':key==='relearn'?'clock':'original'
    const names={original:'原身体与网络',clock:'关闭时钟',swap:'换上 '+(body===11?43:11)+' 号网络',cut:'切断消息',both:'切断消息和时钟',heal:'再练 40 轮',relearn:'再练 40 轮'}
    const label=k=>names[k]||'移除第 '+k.slice(4)+' 杆'
    if(key==='heal')$('story').textContent='两边都移除了第 2 杆。右侧在剩下的两杆身体上额外练习了 70,400 次决策。'
    pair(probe(body,ref),probe(body,key),label(ref),label(key),key.startsWith('lose')?+key.slice(4)-1:null)
    $('matrix').innerHTML='<h2>身体与网络对照</h2><table><tr><th>身体</th><th>原网络</th><th>互换</th><th>无时钟</th><th>无消息</th><th>两者都关</th></tr>'+
      [11,43].map(id=>'<tr><th>'+id+' 号</th>'+['original','swap','clock','cut','both'].map((k,i)=>{
        const s=fmt(probe(id,k).mean)+' m'
        return '<td>'+(i?'<button data-body="'+id+'" data-key="'+k+'" aria-pressed="'+(body===id&&key===k)+'">'+s+'</button>':s)+'</td>'
      }).join('')+'</tr>').join('')+'</table>'
    $('note').textContent='时钟和关节消息的直接干预从预热开始，物理连接仍保留。关掉外部时钟后仍能运动，可能利用了身体的周期变化或上次动作，无法单独确定节律的来源。'
  }
}
$('matrix').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(mode===4){candidate=+b.dataset.k;budget=+b.dataset.budget}
  else{body=+b.dataset.body;key=b.dataset.key;mode=key==='swap'?0:key==='clock'?1:2}
  render()
}
$('subject').onchange=e=>{if(mode===4)gen=+e.target.value;else body=+e.target.value;render()}
$('variant').onchange=e=>{if(mode===4)budget=+e.target.value;else key=e.target.value;render()}
;[...$('choices').children].forEach((b,i)=>b.onclick=()=>{mode=i;render()})
function draw(){
  clips.forEach((c,i)=>{
    const x=stage(panels[i].querySelector('canvas'),c,'earth',time)
    panels[i].querySelector('output').textContent=fmt(x)+' m'
  })
  $('time').value=time;$('clock').textContent=fmt(time)+' / 4 s';$('play').textContent=playing?'暂停':'播放'
}
$('play').onclick=()=>{playing=!playing;draw()}
$('time').oninput=e=>{time=+e.target.value;playing=false;draw()}
function frame(t){
  if(playing&&!document.hidden){time=(time+Math.min(.1,(t-last)*.001)*Number($('speed').value))%4;draw()}
  last=t;requestAnimationFrame(frame)
}
if(location.hash==='#childhood')mode=4
stamp($('mark'));render()
new ResizeObserver(draw).observe($('panes'))
requestAnimationFrame(frame)
