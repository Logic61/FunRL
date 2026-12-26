import {readFileSync,writeFileSync,mkdirSync,readdirSync,statSync} from 'node:fs'
import {dirname,resolve,relative} from 'node:path'
import {marked} from 'marked'
import assert from 'node:assert/strict'

process.chdir(import.meta.dirname)
const root=resolve(process.argv[2]||'..')
const read=path=>readFileSync(resolve(root,path),'utf8').replaceAll('\r\n','\n')
function save(path,content){
  const file=resolve('docs',path)
  assert(!relative(resolve('docs'),file).startsWith('..'))
  assert(!/C:[\\/]+Users|127\.0\.0\.1:|localhost:|gh[pous]_[a-zA-Z0-9]{30}|PRIVATE KEY-----/i.test(content),path)
  mkdirSync(dirname(file),{recursive:true})
  writeFileSync(file,content)
}
function cut(s,a,b){
  const i=s.indexOf(a),j=s.indexOf(b,i+1)
  assert(i>=0 && j>i,a)
  return s.slice(0,i)+s.slice(j)
}
function publish(path){
  let s=read(path)
  if(path==='evolution/web/index.html'){
    s=cut(s,'<dialog id="create">','</body>').replace(/<button [^>]*id="new".*?<\/button>/,'')
  }
  if(path==='evolution/web/app.js')s=cut(s,"$('new').onclick","load(experiments[0])")
  if(path.endsWith('.html')){
    const prefix='../'.repeat(path.split('/').length-1)
    const bar='<div class="funrl-nav"><a href="'+prefix+'index.html#experiments">← FunRL　实验图鉴</a></div>'
    const css='<link rel="stylesheet" href="'+prefix+'nav.css"><link rel="icon" href="'+prefix+'mark.png">'
    s=s.replace('</title>','</title>'+css)
    const point=s.includes('<body>')?'<body>':s.includes('<header>')&&s.indexOf('<header>')<s.indexOf('<main>')?'<header>':'<main>'
    assert(s.includes(point),path)
    s=s.replace(point,point==='<body>'?point+bar:bar+point)
  }
  save(path,s)
}
for(const folder of ['web','web/build','detach/web','appliances/web','sumo/web','evolution/web','evolution/web/vendor','evo2/web','evo3_soft/web','evo4_graph/web']){
  for(const name of readdirSync(resolve(root,folder))){
    if(!/^(LICENSE|[\w.-]+\.(html|css|js|csv)|[\w-]+LICENSE\.txt)$/.test(name))continue
    publish(folder+'/'+name)
  }
}
for(const path of ['index.html','coin/index.html','coin/matrix.csv','coin/eval/trials.csv','coin/signal/trials.csv','coin/signal/cases.csv'])publish('runs/coordination/'+path)
const archive=JSON.parse(read('evo4_graph/web/gaits-data.js').split(' = ')[1].trim().replace(/;$/,''))
const replay=archive.groups['104'].free.filter(r=>r.motion.distance>=10).sort((a,b)=>b.motion.flight-a.motion.flight)[0]
assert.equal(replay.motion.turns.toFixed(2),'4.16')
assert.equal(replay.stats.dx.toFixed(2),'53.66')
const {dt,scale,head}=archive
save('sample.js','window.GRAPH_EVO='+JSON.stringify({dt,scale,head,replay})+';\n')

// Keep tables and linked measurements from selected reports. Omit local launch instructions.
for(const [name,src,stop,demo] of [
  ['society','coordination/SOCIETY.md',null,null],
  ['crossings','coordination/CROSSINGS.md',null,'web/withdrawal.html'],
  ['coin','coordination/COIN.md',null,'runs/coordination/coin/index.html'],
  ['withdrawal','WITHDRAWAL.md','## 数据与复现','web/withdrawal.html'],
  ['neural','evolution/V2.md','## 实现细节','evolution/web/neural.html'],
  ['island','evolution/ISLAND.md','## 复现','evolution/web/island.html'],
  ['wheels','evo2/REPORT.md','### 复现与核验','evo2/web/index.html'],
  ['appliances','appliances/README.md','## 轻量复训','appliances/web/index.html'],
  ['sumo','sumo/README.md','## 轻量复训','sumo/web/index.html'],
  ['detach','detach/README.md',null,'detach/web/index.html']
]){
  let source=read(src)
  if(name==='society'){
    source=cut(source,'一个镜头可以连放三次。','这里的「走一步」')
    source=source.replace('这里的「走一步」','<p><a href="../society.html#union">肌肉工会</a> · <a href="../society.html#vote">肌肉投票</a> · <a href="../society.html#wage">工资传信</a></p>\n\n这里的「走一步」')
    source=source.replace('连续走 9 秒另测，见[批次说明](BATCHES.md)。','这里不考查连续走满 9 秒。')
      .replace('## 第六期　谁先复工？','## 第六期　肌肉工会，谁先复工？')
      .replace(/## (第四期|第五期|第六期|数据和复核)/g,(_,key)=>{
        const id={'第四期':'vote','第五期':'wage','第六期':'union','数据和复核':'data'}[key]
        const label={vote:'肌肉投票',wage:'工资传信',union:'肌肉工会'}[id]
        const link=label?'<a href="../society.html#'+id+'">播放'+label+'实验 ↗</a>':''
        return '<div id="'+id+'">'+link+'</div>\n\n## '+key
      })
  }
  if(stop)source=source.split(stop)[0]
  if(name==='wheels')source=cut(source,'## 快速开始','### 怎么读成绩')
  if(name==='coin')source=cut(source,'## 这次训练了什么','## 让小红自己决定')
  if(name==='island')source=cut(source,'本地网页支持','存档按浏览器')
  if(name==='neural')source=cut(source,'[并排观察]','[逐局位移').replace('，实时训练从命令行启动','')
  source=source.replace(/^\[.*$/gm,row=>row.includes('.csv')?row:'')
    .replace(/ · \[实验口径\]\(BATCHES.md\) · \[实现\]\(choice.py\)/g,'')
    .replace(/^运行 .+?可复核/gm,'复核数据见')
    .replace(/^(?:运行 |复现命令为 ).+?。/gm,'')
    .replace('源模型哈希、动作侧别、测试起点批号都保存在同目录。','')
    .replace(/^\s*\x60{3}[\s\S]*?\x60{3}/gm,'')
    .replace(/\[([^\]\n]+)\]\(([^)\n]+)\)/g,(_,label,target)=>{
      if(!target.endsWith('.csv'))return label
      const path=relative(root,resolve(root,dirname(src),target)).replaceAll('\\','/')
      assert(!path.startsWith('..'))
      if(statSync(resolve(root,path)).size>6e6)return label
      publish(path)
      return '['+label+'](../'+path+')'
    })
  const title=source.split('\n')[0].slice(2)
  const nav='<nav><a href="../index.html#experiments">← FunRL　实验图鉴</a>'+(demo?'<a href="../'+demo+'">打开回放 ↗</a>':'')+'</nav>'
  save('notes/'+name+'.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+' · FunRL</title><link rel="icon" href="../mark.png"><link rel="stylesheet" href="../notes.css">'+nav+'<article>'+marked.parse(source).replaceAll('<table>','<div class="table"><table>').replaceAll('</table>','</table></div>')+'</article>'+nav+'</html>')
}
