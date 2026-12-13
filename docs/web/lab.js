{
 const {archive,league,signals,probes}=window.EXPERIMENT
 const css=document.createElement('style')
 css.textContent=`
 .experiment{border-top:1px solid #c8cdc7;padding:22px 0;margin:20px 0}
 .experiment p{margin:6px 0 16px;font-size:14px;max-width:85ch}
 .experiment .sheet{overflow:auto}
 .experiment table{border-spacing:4px;width:100%;font-variant-numeric:tabular-nums;white-space:nowrap}
 .experiment th,.experiment td{text-align:center;padding:6px;font-size:14px}
 .experiment th:first-child,.experiment td:first-child{text-align:left;font-weight:600;position:sticky;left:0;background:#f8f7f0}
 .experiment td{background:#efeee7;border-radius:5px}
 .experiment td:has(button){padding:0}
 .experiment button{width:100%;padding:10px 7px;border:none;font:600 15px Consolas,monospace}
 .experiment td button:hover{outline:2px solid #284640}
 .experiment select{font-size:14px}
 .experiment td.blank{background:#e7e6de;color:#838e86}
 .quick{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0}
 .quick button{font-size:14px}
 `
 document.head.appendChild(css)
 const quick=document.createElement('div')
 quick.className='quick'
 for(const [i,r] of runs.slice(0,3).entries()){
   const b=document.createElement('button')
   b.textContent=r.title+' · '+r.metrics.x.toFixed(2)+' m'
   b.onclick=()=>choose(i)
   quick.appendChild(b)
 }
 document.querySelector('.layout').before(quick)
 function section(title,desc){
   const s=document.createElement('section')
   s.className='experiment'
   s.innerHTML='<h2>'+title+'</h2><p>'+desc+'</p><div class="sheet"><table></table></div>'
   document.querySelector('footer').before(s)
   return s
 }
 function fill(s,headers,rows){
   s.querySelector('table').innerHTML='<thead><tr>'+headers.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+
     rows.map(row=>'<tr>'+row.map(x=>x===null?'<td class="blank">—</td>':'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody>'
   s.querySelectorAll('button[data-run]').forEach(b=>b.onclick=()=>{
     choose(+b.dataset.run);$('stage').scrollIntoView({block:'center'})
   })
 }
 function tile(value,ratio,i,tip){
   const v=Math.max(0,Math.min(1,ratio))
   return '<button title="'+tip+'" data-run="'+i+'" style="background:hsl(166 35% '+(93-68*v)+'%);color:'+(v>.58?'white':'#193f3a')+'">'+value+'</button>'
 }
 const fmt=(v,d=2)=>v==null?'—':(+v).toFixed(d)
 const a=section('01　步态档案','横轴是每秒前后换位次数，纵轴是腾空比例。坐标取搜索时所在区间的下界，格内显示独立复测的平均位移（米）。点击回放，留意高频换位也可能伴随早摔。')
 const xs=[0,...archive.x],ys=[0,...archive.y]
 fill(a,['腾空 / 换位',...xs.map(v=>v+' Hz')],ys.map((y,j)=>[pct(y),...xs.map((x,i)=>{
   const k=archive.elites.findIndex(e=>e.col===i&&e.row===j)
   if(k<0)return null
   const e=archive.elites[k],v=archive.validation[k]
   return tile(fmt(v.x),v.x/7,e.clip,'复测 '+fmt(v.hz)+' Hz，腾空 '+pct(v.air)+'，存活 '+pct(v.success))
 })]).reverse())
 const l=section('02　联赛与陌生搭档','行选左腿，列选右腿。71、83 只作测试。social 是冻结池学出的左腿，r2 和 r2d 是第二代右腿，后者使用多样性激励。l3 是第三代左腿。每格 64 局，达标需撑满 9 秒且前进超过 4 米。')
 const select=document.createElement('select')
 select.setAttribute('aria-label','联赛指标')
 for(const [key,name] of Object.entries({over4:'达标局数',survived:'撑满局数',x:'平均位移（米）',score:'平均回报'}))select.add(new Option(name,key))
 l.querySelector('h2').appendChild(select)
 const left=[...new Set(league.map(v=>v.L))],right=[...new Set(league.map(v=>v.R))]
 function matrix(){
   const k=select.value
   fill(l,['左 / 右',...right],left.map(i=>[i,...right.map(j=>{
     const r=league.find(v=>v.L===i&&v.R===j)
     return tile(fmt(r[k],k==='x'?2:0),r[k]/(k==='x'?8:k==='score'?440:64),r.clip,'左 '+i+' × 右 '+j+'，位移 '+fmt(r.x)+' 米')
   })]))
 }
 select.onchange=matrix;matrix()
 const t=section('03　刹车前 0.21 秒','小红提前看见下一条指令。表中发 1 的比例取第一包。力矩差为翻转这包后小蓝下次动作变化的范数。速度误差仅统计指令生效后仍存活的时段，越低越好。')
 const methods={silent:'无通信',plain:'普通 1 bit',radio:'全网辅助',focused:'局部辅助',conflict:'局部辅助 + 冲突'}
 function signal(rows){
   const get=(cmd,mode)=>rows.find(r=>r.command===cmd&&r.mode===mode)
   const percent=r=>r.ones==null?'—':pct(r.ones)
   return [percent(get(0,'normal')),percent(get(1,'normal')),fmt(get(0,'flip')?.deltaNm),
      ...['normal','flip','cut'].map(mode=>fmt(get(0,mode)?.mae,3)),get(0,'normal').survived+' / 64']
 }
 fill(t,['方法','停时发 1','走时发 1','翻转 Δ N·m','停 · 原始 m/s','停 · 翻转','停 · 断线','撑满 6 秒'],Object.entries(signals).map(([k,v])=>[methods[k],...signal(v)]))
 const p=section('04　从左腿解码右腿','线性探针按整局划分。单搭档探针只用 23 号右腿的数据。混合探针在原有 8 条右腿上拟合，在没有见过的 71 和 83 上测试。角度用 R²，接触用平衡准确率。')
 const out=[]
 for(const [actor,data] of Object.entries(probes)){
   for(const test of ['original','unseen']){
     const get=f=>data.find(r=>r.test===test&&r.feature===f)
     out.push([actor,test==='original'?'右腿 23':'陌生右腿',...['obs','history','gru','obs_gru'].map(f=>fmt(get(f).knee_r2,3)),
       ...['obs','gru'].map(f=>(100*get(f).balanced).toFixed(1)+'%')])
   }
 }
 fill(p,['左腿','测试','单帧 R²','四帧 R²','GRU R²','单帧 + GRU','触地 · 单帧','触地 · GRU'],out)
}
