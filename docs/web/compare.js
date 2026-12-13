// Synchronized sagittal projections of the first evaluation trial.
// The display follows each pelvis. One tick on the ground is half a metre.
{
  const races=runs.filter(r=>r.i===r.j)
  const overview=document.createElement('section')
  overview.id='overview'
  overview.innerHTML=`
    <div class="raceTitle"><h2>同一起点 · 第 1 局</h2><a href="#cross">查看换腿矩阵 ↓</a></div>
    <div id="runners"></div>
    <div id="raceControls">
      <button id="racePlay">一起播放</button><input aria-label="八组同步回放" id="racePosition" type="range" min="0" step="1" value="0">
      <output id="raceTime"></output>
    </div>
    <p>每格跟随自己的骨盆，地面每格 0.5 米。摔倒后停在最后一帧。点选任意一组，查看它的关节和 64 局统计。</p>`
  document.querySelector('.layout').before(overview)
  const track=$('racePosition')
  const lastFrame=Math.round(policies[0].horizon)
  track.max=lastFrame
  const show=races.map(r=>{
    const pane=document.createElement('button')
    pane.className='lane'
    pane.innerHTML='<canvas width="540" height="294"></canvas>'
    pane.setAttribute('aria-label','查看种子 '+labels[r.i]+' 的关节')
    pane.onclick=()=>{
      stop()
      choose(runs.indexOf(r))
      seek(Math.min(+track.value,r.frames.length-1))
      $('stage').scrollIntoView({block:'center'})
    }
    $('runners').appendChild(pane)
    const c=pane.firstChild.getContext('2d')
    c.scale(2,2)
    function stroke(col,w,...pts){
      c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round'
      c.beginPath();c.moveTo(...pts[0]);pts.slice(1).forEach(p=>c.lineTo(...p));c.stroke()
    }
    return k=>{
      const f=r.frames[Math.min(k,r.frames.length-1)]
      const fallen=k>=r.frames.length-1&&!r.trials[0].success
      c.fillStyle=fallen?'#e8e6e0':'#e0f1ed';c.fillRect(0,0,270,147)
      c.fillStyle='#edbc99';c.fillRect(0,128,270,19)
      for(let j=-4;j<=4;j++){
        const x=129+45*j-(f[0]*90)%45
        stroke('#fff8ea',1,[x,130],[x,136])
      }
      c.fillStyle='#17332e';c.textAlign='left';c.font='bold 16px Consolas,monospace'
      c.fillText('S'+labels[r.i],10,22)
      c.textAlign='right';c.fillText(f[0].toFixed(2)+' m',260,22)
      if(fallen){c.fillStyle='#953829';c.font='bold 13px Microsoft YaHei,sans-serif';c.fillText('已摔倒',260,42)}
      const hip=[129,128-90*f[1]]
      function end(origin,a,len){return [origin[0]-90*len*Math.sin(a),origin[1]+90*len*Math.cos(a)]}
      for(const side of [1,0]){
        const color=side?'#246bc6':'#dc4232'
        let a=f[2]+f[3+3*side]
        const knee=end(hip,a,.41)
        a+=f[4+3*side]
        const ankle=end(knee,a,.405)
        a+=f[5+3*side]
        const sole=end(ankle,a,.042)
        stroke(color,9,hip,knee,ankle)
        stroke('#fffaf0',3,knee,knee)
        stroke(color,6,end(sole,a-Math.PI/2,-.04),end(sole,a-Math.PI/2,.164))
      }
      c.save();c.translate(...hip);c.rotate(f[2])
      c.fillStyle='#f9a733';c.fillRect(-14,-10,28,20)
      c.fillStyle='#fff6cf'
      for(const x of [-9,0,9])for(const y of [-2,6]){c.beginPath();c.arc(x,y,2,0,7);c.fill()}
      c.fillStyle='#1c443d';c.fillRect(-14,-11,28,4)
      c.restore()
    }
  })
  let active=false,request=0,t0=0
  function update(k){
    track.value=k
    $('raceTime').textContent=(k*dt).toFixed(2)+' s'
    show.forEach(draw=>draw(k))
  }
  function stop(){
    active=false;cancelAnimationFrame(request);$('racePlay').textContent='一起播放'
  }
  function tick(now){
    const k=Math.min(lastFrame,Math.max(0,Math.floor((now-t0)/(1000*dt))))
    if(+track.value!==k)update(k)
    if(k===lastFrame)stop()
    else request=requestAnimationFrame(tick)
  }
  function start(){
    pause(true)
    active=true
    if(+track.value===lastFrame)update(0)
    $('racePlay').textContent='暂停'
    t0=performance.now()-track.value*dt*1000
    request=requestAnimationFrame(tick)
  }
  track.oninput=()=>{stop();update(+track.value)}
  $('racePlay').onclick=()=>active?stop():start()
  document.querySelector('main').addEventListener('click',e=>{
    if(!overview.contains(e.target))stop()
  })
  pause(true)
  update(reduced?22:0)
  if(!reduced)start()
}
