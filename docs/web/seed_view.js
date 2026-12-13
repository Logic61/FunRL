// The seed study reuses the offline player and its choice of trial.
document.title='8 组换腿实验 · FunRL'
const heading=document.querySelector('h1')
heading.innerHTML='八条裤子，六十四种搭配<span>。</span>'
const intro=document.querySelector('.intro')
intro.innerHTML='每对独立训练 1,105,920 步。用相同的 64 个起点，看看换腿后还能走多远。 <a href="withdrawal.html">撤掉惩罚，还会换脚吗？</a>'
const study=$('cross')
const grid=$('matrix')
const pairs=runs.filter(r=>r.i===r.j)
const others=runs.filter(r=>r.i!==r.j)
const average=(group,field)=>group.reduce((a,r)=>a+r.metrics[field],0)/group.length
const selector=document.createElement('select')
selector.setAttribute('aria-label','矩阵指标')
const fields={x:'平均位移（米）',survived:'撑满 9 秒的局数',over4:'撑满且前进超过 4 米的局数',score:'平均回报'}
for(const [k,v] of Object.entries(fields))selector.add(new Option(v,k))
study.querySelector('h2').appendChild(selector)
study.querySelector('p').textContent='红色行号是左腿的训练种子，蓝色列号是右腿的训练种子。对角线为原配，颜色越深数值越大。点选任意格子回看第 1 局。'
grid.style.maxWidth='100%'
const summary=document.createElement('p')
summary.style.cssText='font-weight:600;margin:12px 0'
grid.before(summary)
function colorGrid(){
  const key=selector.value
  const values=runs.map(r=>r.metrics[key])
  const minimum=Math.min(0,...values),span=Math.max(...values)-minimum||1
  const format=v=>v.toFixed(key==='x'?2:1)
  const suffix=key==='x'?' m':key==='score'?'':' / 64 局'
  summary.textContent='原配平均 '+format(average(pairs,key))+suffix+'　·　换腿平均 '+format(average(others,key))+suffix
  grid.querySelectorAll('button').forEach(b=>{
    const r=runs[+b.dataset.index],m=r.metrics,v=(m[key]-minimum)/span
    b.style.cssText='padding:12px 4px;font-size:15px;background:hsl(166 35% '+(92-66*v)+'%);color:'+(v>.58?'#fff':'#193f3a')
    if(r.i===r.j)b.style.boxShadow='inset 0 0 0 2px #2a5954'
    b.textContent=key==='over4'||key==='survived'?m[key]:format(m[key])
    b.title=r.title+' · '+m.x.toFixed(2)+' 米 · 撑满 '+m.survived+'/'+n+' 局'
    b.setAttribute('aria-label',b.title)
  })
}
selector.onchange=colorGrid
colorGrid()

const panel=document.createElement('section')
panel.innerHTML='<h2>原配时，哪只脚在前？</h2><p>脚踝水平相距超过 10 厘米才计入领先。红色代表左脚，蓝色代表右脚，灰色代表两脚接近。每行是 64 局的均值。</p>'
const table=document.createElement('div')
table.style.cssText='display:grid;grid-template-columns:76px 1fr 78px 78px;align-items:center;gap:8px;text-align:center;margin-top:16px'
table.innerHTML='<b>种子</b><b>领先时间占比</b><b>位移</b><b>撑满</b>'
for(const r of pairs){
  const m=r.metrics,index=runs.indexOf(r)
  const b=document.createElement('button')
  b.textContent=labels[r.i]
  b.onclick=()=>{choose(index);$('stage').scrollIntoView({block:'center'})}
  table.appendChild(b)
  const bar=document.createElement('div')
  bar.style.cssText='height:26px;display:flex;justify-content:space-between;align-items:center;background:linear-gradient(to right,#f6b1a5 '+m.leadL*100+'%,#ecebe3 '+m.leadL*100+'% '+(1-m.leadR)*100+'%,#aacdf8 '+(1-m.leadR)*100+'%);border-radius:5px;padding:0 6px;font:600 14px Consolas,monospace'
  bar.innerHTML='<span>'+pct(m.leadL)+'</span><span>'+pct(m.leadR)+'</span>'
  table.appendChild(bar)
  table.insertAdjacentHTML('beforeend','<span>'+m.x.toFixed(2)+' m</span><span>'+m.survived+' / 64</span>')
}
panel.appendChild(table)
study.after(panel)
