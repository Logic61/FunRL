'use strict';
const data = window.EVO2_DATA;
const R = window.StudioRenderer;
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const main = $('#studio');
const fmt = (n, digits=2) => Number.isFinite(n) ? n.toFixed(digits) : '—';
const pct = n => Number.isFinite(n) ? fmt(n*100,0)+'%' : '—';
const signed = (n, digits=2) => (n>0?'+':'')+fmt(n,digits);
const escapeHTML = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;');
const planets = {earth:'地球', moon:'月球', heavy:'重力星', ice:'冰原', stairs:'阶梯星', quake:'震荡星',
  gaps:'断崖群岛', hurdles:'高墙赛道', boulders:'乱石滩'};
const tags = {wheel:'轮行型', roller:'翻滚型', hopper:'跳跃型', crawler:'爬行型', climber:'攀登型', oddity:'异形'};
const gaits = {strider:'多足迈步怪', hopper:'弹射袋鼠', starfish_roller:'无轮海星',
  inchworm:'尺蠖蠕动怪', acrobat:'越障杂技怪', true_hybrid:'多驱战车'};
const verifiedBadge = '<span class="verified">零冗余 · 全部肢体有效</span>';
const gaitBadge = '<span class="verified">原赛程 6 秒 · 零冗余</span>';
const dropLabel = trial=>Number.isFinite(trial.distance_drop_pct)?'↓'+fmt(trial.distance_drop_pct,1)+'%':'试验无效';
const joints = {hinge:'铰链', wheel:'轮轴', spring:'弹簧', fixed:'固定'};
const conditions = {wheel_free:'自由演化', rods_only_wheel:'仅杆件 · 允许轮轴', hinge_270:'铰链 ±270°', wheel_taxed:'轮轴征税'};
const groups = {earth_wheel:'地球 · 允许轮轴',earth_no_wheel:'地球 · 禁用轮轴',stairs_wheel:'阶梯星 · 允许轮轴'};
const modes = {darwinian:'达尔文',lamarckian:'拉马克',baldwin:'鲍德温'};
const colors = ['#63edc3','#ffbc71','#a4adff','#67ceff'];
const clip = index => data.clips[index];
const active = state => state?' class="active" aria-pressed="true"':' aria-pressed="false"';
const empty = (text='暂无已完成的实验数据') => `<div class="empty">${text}</div>`;
const select = (id, values, current, label) => `<select id="${id}" aria-label="${label}">
  ${Object.entries(values).map(([k,v])=>`<option value="${escapeHTML(k)}" ${k==current?'selected':''}>${escapeHTML(v)}</option>`).join('')}</select>`;
const segment = (options,current) => `<div class="segment">${Object.entries(options).map(([k,v])=>
  `<button data-option="${k}"${active(k==current)}>${v}</button>`).join('')}</div>`;
const listen = (selector,handler) => all(selector).forEach(el=>el.onclick=()=>handler(el));
const heading = (kicker,title,description,actions='') => `<div class="heading"><div><small>${kicker}</small>
  <h1>${title}</h1><p>${description}</p></div>${actions}</div>`;
const label = (title,extra='') => `<div class="row"><h2>${title}</h2>${extra}</div>`;
const icons = {
  pause:'M6 5h4v14H6zm8 0h4v14h-4z', play:'M6 4l14 8-14 8z',
  restart:'M5 5h2v14H5zm3 7 11-7v14z'
};
const icon = name=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
const planet = world=>`<span class="planet" style="--tint:${R.accent(world)}"></span>${planets[world]}`;
let playing = true, speed = 1, time = 0, previous = 0, draw = null, currentTab = 0;
const state = {world:'', tag:'', specimen:0, lock:0, ancestor:-1, track:'earth', home:'earth',
  target:'earth', disaster:0, front:'earth', seed:0, probe:'push', dv:-4,
  arena:null, race:0, paired:null, course:null, lab:'f1', cross:null, hybrid:0, frozen:0};
function reset() {
  draw=null; time=0; previous=0; playing=true;
}
function player(panes,{large=false, freeze=null, push=null, lock=0}={}) {
  const box=$('#player');
  if(!panes.some(([,id])=>clip(id))) { box.innerHTML=empty(); return; }
  const duration=Math.max(...panes.map(([,id])=>clip(id)?R.duration(clip(id)):0));
  box.innerHTML=`<div class="panes count${panes.length} ${large?'large':''}">${panes.map(([title,id,footer])=>{
    const r=clip(id);
    if(!r) return empty(title+' · 暂无回放');
    return `<div class="pane" style="--tint:${R.accent(r.world)}">
      <canvas data-clip="${id}" aria-label="${title} 物理轨迹"></canvas>
      <div class="overlay"><div class="pane-title">${title}</div>
      <div class="readouts"><span>位移 <b class="distance"></b> m</span>
        <span>速度 <b class="velocity"></b> m/s</span>
        ${large?`<span>全程做功 <b>${fmt(r.work,1)}</b> J</span>`:''}</div></div>
      ${large?`<div class="environment">${planet(r.world)}<br><code>g = ${fmt(data.worlds[r.world].gravity)} m/s²</code></div>`:''}
      ${r.error?`<span class="error">无效试验 · ${escapeHTML(r.error)}</span>`:''}
      ${footer?`<div class="caption">${footer}</div>`:''}
    </div>`;
  }).join('')}</div>
  <div class="controls">
    <button id="play"></button><button id="restart" aria-label="回到起点">${icon('restart')}</button>
    <code id="clock"></code>
    <div class="scrub"><input aria-label="时间轴" type="range" min="0" max="${duration}" step="0.001" value="0">
      ${push!=null&&duration?`<i title="扰动时刻" style="left:${push/duration*100}%"></i>`:''}</div>
    <code>${fmt(duration)} s</code>
    ${select('rate',{'0.25':'0.25×','0.5':'0.5×','1.0':'1×','1.5':'1.5×','2.0':'2×'},speed,'播放速度')}
  </div>`;
  const screens=all('#player canvas').map(canvas=>{
    const tints=panes.find(([,id])=>id===+canvas.dataset.clip)?.[3];
    const original=clip(canvas.dataset.clip);
    const replay=tints?{...original,tints}:original;
    const isChild=currentTab===4&&['limb','adapt'].includes(state.probe)
      && replay.n_parts>clip(data.neural[state.seed].limb.original)?.n_parts;
    const view=R.viewer(canvas,replay,lock,isChild?replay.n_parts-1:null);
    if(freeze) {
      const jointAt=e=>view.hit(e.offsetX,e.offsetY);
      canvas.onpointermove=e=>canvas.style.cursor=freeze.can(jointAt(e))?'pointer':'default';
      canvas.onclick=e=>{const i=jointAt(e);if(freeze.can(i))freeze.set(i);};
    }
    return {view,d:canvas.parentElement.querySelector('.distance'),v:canvas.parentElement.querySelector('.velocity')};
  });
  const slider=$('.scrub input'),clock=$('#clock'),toggle=$('#play');
  function button() {
    toggle.innerHTML=icon(playing?'pause':'play');
    toggle.setAttribute('aria-label',playing?'暂停':'播放');
  }
  draw=delta=>{
    if(playing&&duration&&delta){
      time+=delta*speed;
      if(time>duration)time%=duration;
    }
    for(const {view,d,v} of screens) {
      const telemetry=view.draw(time);
      if(telemetry){d.textContent=fmt(telemetry.distance);v.textContent=fmt(telemetry.speed);}
    }
    clock.textContent=fmt(time)+' s';
    slider.value=time;
    slider.style.setProperty('--progress',duration?time/duration*100+'%':'0%');
  };
  toggle.onclick=()=>{playing=!playing;button();};
  $('#restart').onclick=()=>{time=0;draw(0);};
  slider.oninput=()=>{time=+slider.value;playing=false;button();draw(0);};
  $('#rate').onchange=e=>speed=+e.target.value;
  button(); draw(0);
}
function animate(now) {
  if(draw&&playing&&!document.hidden)draw(previous?Math.min(.1,(now-previous)/1000):0);
  previous=now;
  requestAnimationFrame(animate);
}
function thumbs() {
  all('[data-thumb]').forEach(canvas=>R.thumb(canvas,clip(canvas.dataset.thumb)));
}
function gaitEvidence(m) {
  const trials=new Map(m.leaf_trials.map(t=>[t.part,t]));
  return `<section class="panel block film">
    ${label('原赛程步态验证 · 6 s',`<code>剪去 ${m.cuts.length} 件 · 剩余死肢 0</code>`)}
    <div class="gait-stats">
      <span>有效触地 <b>${m.active_ground_parts}</b></span>
      <span>交替支撑 <b>${m.contact_switches} 次</b></span>
      <span>腾空 <b>${pct(m.airborne_frac)}</b></span>
      <span>重心起伏 <b>${fmt(m.com_z_amp)} m</b></span>
      <span>躯干 <b>${signed(m.torso_turns)} 圈</b></span>
    </div>
    <p>逐个拆除末端后，位移均低于原来的 92% 或步态不再达标。</p>
    <details><summary>逐件触地、做功与拆除试验</summary>
      ${m.part_contacts.map((f,i)=>{
        const trial=trials.get(i);
        return `<p>#${i} · 触地 ${fmt(100*f,1)}%
          ${i in m.joint_work?` · ${fmt(m.joint_work[i],1)} J · ${fmt(m.joint_rom[i])} rad`:''}
          ${trial?` · 拆后保留 ${fmt(trial.retained*100,1)}%${trial.qualified?'':'（步态失效）'}`:''}</p>`;
      }).join('')}
    </details></section>`;
}
function gallery() {
  const scroll=$('.list')?.scrollTop || 0;
  const scrollX=$('.list')?.scrollLeft || 0;
  const filtered=data.zoo.map((m,i)=>({...m,i})).filter(m=>
    (!state.world||m.world===state.world)&&(!state.tag||m.archetype===state.tag||
      (state.tag==='verified'&&m.verified)));
  if(!filtered.some(m=>m.i===state.specimen)){
    state.specimen=filtered[0]?.i;state.ancestor=-1;state.lock=0;
  }
  main.innerHTML=`<div class="gallery">
    <aside class="panel"><div class="filters">
    ${label(data.gait_zoo?.length?'真·奇行种图鉴':'生物图鉴',`<code>${filtered.length} / ${data.zoo.length}</code>`)}
    <div>${select('world',{'':'全部星球',...planets},state.world,'按星球筛选')}
    ${select('tag',{'':'全部形态',...(data.gait_zoo?.length?{verified:'零冗余'}:{}),...tags},state.tag,'按形态筛选')}</div></div>
    <div class="list">${filtered.map(m=>`
      <button data-creature="${m.i}" style="--tint:${R.accent(m.world)}"${active(m.i===state.specimen)}>
        <canvas data-thumb="${m.clip}"></canvas>
        <span><strong>${m.verified?`${gaits[m.niche]} <code>✓</code>`:`${tags[m.archetype]} <code>#${m.id}</code>`}</strong>
        <span>${planets[m.world]} · ${fmt(clip(m.clip).distance)} m</span></span>
        ${m.champion?'<span class="crown" title="实验冠军">♛</span>':''}
      </button>`).join('')||empty('没有匹配的个体')}</div></aside>
      <div id="specimen"></div></div>`;
  for(const k of ['world','tag']) $('#'+k).onchange=e=>{
    state[k]=e.target.value;state.specimen=null;reset();gallery();
  };
  listen('[data-creature]',el=>{
    state.specimen=+el.dataset.creature;state.lock=0;state.ancestor=-1;
    reset();gallery();
  });
  $('.list').scrollTop=scroll;
  $('.list').scrollLeft=scrollX;
  const m=data.zoo[state.specimen], root=$('#specimen');
  if(!m){root.innerHTML=empty(data.zoo.length?'换个星球或形态试试':'尚未导出已完成的个体');return;}
  const base=clip(m.clip), index=state.ancestor, lock=state.lock;
  const final=index===-1||index===m.lineage.length-1;
  const shown=final?m.lineage.at(-1):m.lineage[index];
  const id=lock?m.freeze[lock]:shown?.clip??m.clip;
  const r=clip(id);
  const change=r.distance-base.distance;
  const title=`${gaits[m.niche]||tags[m.archetype]} <code>#${m.id}</code>`;
  root.innerHTML=`<section class="panel stage">
    <div class="spec-head">
      <div><small title="${escapeHTML(m.group)}">${m.champion?'实验冠军':'生态位专家'} &nbsp;/&nbsp; EXP ${m.experiment.at(-1)} · SEED ${m.seed}</small>
      <h1>${title}</h1>${m.verified?gaitBadge:''}</div>
      <div class="morph">${[['部件',r.n_parts],['轮轴',r.n_wheels],['对称度',pct(r.symmetry_score)],
        m.verified?['位移 / m',fmt(r.distance)]:['适应度',fmt(r.score)]]
        .map(([k,v])=>`<span>${k}<b>${v}</b></span>`).join('')}</div>
    </div>
    <div id="player"></div></section>
    <div class="analysis">
      ${m.verified?gaitEvidence(m):`<section class="panel block film">${label('谱系演化',`<code>G0 → G${m.final_gen}</code>`)}
        <div class="strip">${m.lineage.map((step,i)=>`<button data-step="${i}" title="${step.id} · ${step.mutation.join(' / ')}"
          ${active(shown===step)}><canvas data-thumb="${step.clip}"></canvas>
          ${step.id==='ancestor'?'始祖':i===m.lineage.length-1?'终态 · G'+step.born:'G'+step.born}</button>`).join('')}</div>
        <p>${shown?.id==='ancestor'?'单一部件 · 无驱动':`出生于 G${shown?.born} · ${shown?.mutation.join(' + ')}`}</p>
      </section>`}
      <section class="panel block ablate">${label('关节冻结',`<code>${Object.keys(m.freeze).length} 个驱动</code>`)}
        <div class="locks"><button data-lock="0"${active(!lock&&final)}>正常</button>
          ${Object.entries(m.freeze).map(([i,id])=>`<button data-lock="${i}" ${id==null?'disabled':''}
           ${active(+i===lock)}>${joints[base.parts[i].joint_type]} ${i}${m.verified?' '+dropLabel(m.essentiality[i]):''}</button>`).join('')}</div>
        <p>${lock?`全程位移 ${fmt(r.distance)} m · 相比正常 <b>${signed(change)} m</b>`:
          m.verified?'百分比为单独冻结该关节后的位移损失。超过 100% 表示反向移动。点击对比回放。':
          Object.keys(m.freeze).length?'点击终态的驱动关节，查看固定在初始角度后的运动。':'该个体没有驱动关节。'}</p>
      </section>
    </div>`;
  const freeze={can:i=>final&&i!=null&&m.freeze[i]!=null,set:i=>{
    state.ancestor=-1;state.lock=i===state.lock?0:i;reset();gallery();
  }};
  listen('[data-step]',el=>{state.ancestor=+el.dataset.step;state.lock=0;reset();gallery();});
  listen('[data-lock]',el=>freeze.set(+el.dataset.lock));
  thumbs();
  const strip=$('.strip'),chosen=$('.strip .active');
  if(chosen)strip.scrollLeft=chosen.offsetLeft-strip.offsetLeft+(chosen.offsetWidth-strip.clientWidth)/2;
  player([[`${lock?'冻结 · '+joints[base.parts[lock].joint_type]+' '+lock:final?'终态回放':'祖先回放 · G'+shown.born}`,id]],
    {large:true,freeze,lock});
}

function bars(entries,format=n=>fmt(n),max=null) {
  const scale=max||Math.max(...entries.map(([,v])=>Math.abs(v)),.001);
  return `<div class="bars">${entries.map(([key,v],i)=>`<div>
    <span>${key}</span><div class="bar"><i style="width:${Math.abs(v)/scale*100}%;background:${v<0?'#ff8888':colors[i%4]}"></i></div>
    <code>${format(v)}</code></div>`).join('')}</div>`;
}
function wheels() {
  const rows=data.wheels[state.track];
  main.innerHTML=heading('EXPERIMENT A','轮子为什么没统治动物界？',
    '四组回放采用各组最高分个体。图表比较各组所有已完成种子的冠军均值，轮轴征税组每个轮轴扣 4 分。',
    segment({earth:'地球',stairs:'阶梯星'},state.track))+
    `<section class="panel" id="player"></section>
    <div class="two">${[['平均位移 · m','distance'],['轮轴出现率','wheel_fraction'],['平均适应度','score'],['平均做功 · J','work']]
    .map(([title,k])=>`<section class="panel block">${label(title)}
      ${bars(Object.entries(conditions).filter(([id])=>rows[id]).map(([id,v])=>[v,rows[id][k]]),
        k==='wheel_fraction'?pct:undefined,k==='wheel_fraction'?1:null)}</section>`).join('')}</div>`;
  listen('[data-option]',el=>{state.track=el.dataset.option;reset();wheels();});
  player(Object.entries(conditions).map(([k,v])=>{
    const row=rows[k], r=clip(row?.clip);
    return [v,row?.clip,r?`${k} · n=${row.n} · 最佳适应度 ${fmt(r.score)}`:''];
  }));
}
function olympics() {
  const worlds=Object.keys(data.matrix);
  const values=Object.values(data.matrix).flatMap(row=>Object.values(row)).filter(c=>c.valid).map(c=>c.score);
  const scale=Math.max(...values.map(Math.abs),.01);
  const cell=data.matrix[state.home][state.target];
  main.innerHTML=heading('EXPERIMENT B','星际运动会','每行是一位主场冠军，每列是一颗比赛星球。选择色块，查看对应的跨星球实测回放。')+
    `<div class="olympics"><section class="panel block">
      ${label('跨环境适应度','<code>主场 ↓ &nbsp; 赛场 →</code>')}
      <div class="table-wrap"><table><thead><tr><th></th>${worlds.map(w=>`<th>${planets[w]}</th>`).join('')}</tr></thead>
      <tbody>${worlds.map(home=>`<tr><th>${planets[home]}</th>${worlds.map(target=>{
        const entry=data.matrix[home][target], score=entry?.score;
        const tint=score<0?'255 132 114':'68 230 183';
        return `<td><button data-home="${home}" data-target="${target}" ${entry?'':'disabled'}
          aria-label="${planets[home]} 到 ${planets[target]}，${entry?.valid?fmt(score):entry?'无效':'无数据'}"
          style="background:rgb(${tint} / ${entry?.valid ? .09+.57*Math.abs(score)/scale:.025})"
          ${active(home===state.home&&target===state.target)}>${entry?.valid?fmt(score,1):entry?'×':'—'}</button></td>`;
      }).join('')}</tr>`).join('')}</tbody></table></div>
      <p>橙色为负分，绿色为正分。颜色越深，绝对值越小。× 为无效试验。</p>
    </section>
    <section class="panel"><div class="block">${label(planets[state.home]+' → '+planets[state.target],
    `<code>SEED ${cell?.seed??'—'} · 适应度 ${fmt(cell?.score)}</code>`)}</div><div id="player"></div></section></div>`;
  listen('[data-home]',el=>{Object.assign(state,el.dataset);reset();olympics();});
  player([['跨星球回放',cell?.clip]],{large:true});
}

// SVG plots use the actual generation numbers, including short smoke series.
function lines(series,boundary=null,changes=[]) {
  const points=series.flatMap(s=>s.points).filter(p=>Number.isFinite(p[1]));
  if(!points.length)return empty();
  const end=Math.max(1,...points.map(p=>p[0]));
  const lo=Math.min(0,...points.map(p=>p[1])), hi=Math.max(.001,...points.map(p=>p[1]));
  const X=x=>60+600*x/end, Y=y=>194-164*(y-lo)/(hi-lo);
  const ticks=Array.from({length:Math.min(end,5)+1},(_,i)=>Math.round(end*i/Math.min(end,5)));
  const founders=[...new Set(changes.map(row=>row.founder))];
  return `<svg class="plot" viewBox="0 0 694 ${changes.length?278:235}" role="img" aria-label="按代数的适应度曲线">
    ${[0,.25,.5,.75,1].map(f=>{const y=lo+(hi-lo)*f;return `<path d="M60 ${Y(y)}H660"/>
      <text x="51" y="${Y(y)+5}" text-anchor="end">${fmt(y)}</text>`;}).join('')}
    ${ticks.map(t=>`<text x="${X(t)}" y="218" text-anchor="middle">G${t}</text>`).join('')}
    ${boundary==null?'':`<path style="stroke:#ffab7c" stroke-dasharray="5 4" d="M${X(boundary)} 26V194"/>
      <text x="${X(boundary)}" text-anchor="middle" y="17">切换 G${boundary}</text>`}
    ${series.map(({points,color,dash,name})=>{
      const pts=points.filter(p=>Number.isFinite(p[1]));
      return `<polyline fill="none" stroke="${color}" stroke-width="2.6" stroke-dasharray="${dash?'6 5':'none'}"
        points="${pts.map(([x,y])=>X(x)+','+Y(y)).join(' ')}"/>
        ${pts.map(([x,y])=>`<circle cx="${X(x)}" cy="${Y(y)}" r="${pts.length>40?2:4}" fill="${color}">
        <title>${name} · G${x} · ${fmt(y,3)}</title></circle>`).join('')}`;
    }).join('')}
    ${changes.length?`<text x="60" y="254">领跑者谱系</text>`:''}
    ${changes.map(({gen,founder},i)=>`<rect x="${X(gen)}" y="239" height="17"
      width="${Math.max(2,X(changes[i+1]?.gen??end)-X(gen))}" fill="${colors[founders.indexOf(founder)%4]}">
      <title>G${gen} · ${founder??'重启'}</title></rect>`).join('')}
  </svg><div class="legend">${series.map(s=>`<span style="--line:${s.color}" class="${s.dash?'dash':''}">${s.name}</span>`).join('')}</div>`;
}
function scatter() {
  const points=data.pareto[state.front]||[];
  const box=$('#scatter');
  if(!points.length){box.innerHTML=empty();return;}
  const maxX=Math.max(...points.map(p=>p.body_cost),1),maxY=Math.max(...points.map(p=>p.muscle_cost),1);
  const maxD=Math.max(.001,...points.map(p=>Math.abs(p.distance)));
  box.innerHTML=`<svg class="plot" viewBox="0 0 654 300" aria-label="身体成本与肌肉成本">
    <text x="50" y="18">肌肉成本</text><text x="335" y="293" text-anchor="middle">身体成本</text>
    ${[0,.25,.5,.75,1].map(t=>`<path d="M55 ${245-t*206}H620 M${55+t*565} 39V245"/>
      <text text-anchor="end" x="45" y="${250-t*206}">${fmt(t*maxY,1)}</text>
      <text text-anchor="middle" x="${55+t*565}" y="268">${fmt(t*maxX,1)}</text>`).join('')}
    ${points.map((p,i)=>`<circle data-point="${i}" tabindex="0" role="button"
      aria-label="个体 ${p.id} 位移 ${fmt(p.distance)} 米" cx="${55+p.body_cost/maxX*565}"
      cy="${245-p.muscle_cost/maxY*206}" r="${4+5*Math.abs(p.distance)/maxD}"
      fill="${p.distance<0?'#ff8e80':'#6ce6c3'}" fill-opacity=".66"><title>#${p.id} · ${fmt(p.distance)} m</title></circle>`).join('')}
    </svg><div id="point"></div>`;
  function inspect(el) {
    const p=points[el.dataset.point];
    all('[data-point]').forEach(dot=>dot.classList.toggle('chosen',dot===el));
    $('#point').innerHTML=`<code>#${p.id} · SEED ${p.seed}</code> 身体 ${fmt(p.body_cost)} + 肌肉 ${fmt(p.muscle_cost)}
    = ${fmt(p.body_cost+p.muscle_cost)} &nbsp; <b>${fmt(p.distance)} m</b>`;
  }
  listen('[data-point]',inspect);
  all('[data-point]').forEach(el=>{el.onfocus=()=>inspect(el);});
  inspect($('[data-point]'));
}
function ecology() {
  const run=data.extinction[state.disaster];
  main.innerHTML=heading('EXPERIMENT D','大灭绝','环境切换后重新评估种群和档案。下方色带记录切换后各代领跑者的创始祖先。',
    run?select('disaster',data.extinction.map(r=>'地球 → '+planets[r.group.split('_').at(-1)]+' · '+r.seed),state.disaster,'灾变实验'):'')+
    (run?`<section class="panel block">${label('灾变前后',`<code>G${run.boundary} · 切换环境</code>`)}
    <div class="disaster"><div>${lines(['冠军','中位数'].map((name,i)=>({name,color:colors[i],points:run.curve.map(r=>[r[0],r[i+1]])})),
      run.boundary,run.founder_changes)}
      <p>最终创始祖先 ${run.final_founder??'重新播种'} · ${run.final_descends_from_champion?'继承灾变前冠军谱系':'来自其他谱系'}${run.marginal_takeover?' · 边缘个体接管':''}</p>
    </div><div id="player"></div></div></section>`:empty())+
    `<div class="two research"><section class="panel block"><small>EXPERIMENT C</small>
    ${label('100 单位预算 · Pareto 前沿',segment({earth:'地球',stairs:'阶梯星'},state.front))}
    <p>气泡大小表示位移绝对值，橙色表示后退。点击查看个体成本。</p><div id="scatter"></div></section>
    <section class="panel block"><small>EXPERIMENT E</small>${label('趋同演化 · 冠军形态')}
    ${Object.entries(data.convergence).map(([name,row])=>{
      const counts={};
      for(const n of row.distributions.n_parts.values) counts[n]=(counts[n]||0)+1;
      return `<div class="distribution">${label(groups[name],`<code>n=${row.n}</code>`)}
        ${bars([['轮轴出现率',row.wheel_fraction]],pct,1)}
        <div class="hist">${bars(Object.entries(counts).map(([k,v])=>[k+' 部件',v]),String,row.n)}
        ${bars(Object.entries(row.archetypes).map(([k,v])=>[tags[k],v]),String,row.n)}</div></div>`;
    }).join('')||empty()}</section></div>`;
  if(run){
    $('#disaster').onchange=e=>{state.disaster=+e.target.value;reset();ecology();};
    player([['灾变前 · 地球',run.before],['终代 · '+planets[clip(run.after)?.world],run.after]]);
  }
  listen('[data-option]',el=>{state.front=el.dataset.option;reset();ecology();});
  scatter();
}

function neural() {
  const run=data.neural[state.seed];
  main.innerHTML=heading('STAGE 03 · GNN + PPO','神经共同演化',
    '达尔文组跳过 PPO。拉马克组继承学习后的权重，鲍德温组按学习后成绩选择，却只继承学习前的权重。',
    run?select('seed',data.neural.map(r=>planets[r.world]+' · SEED '+r.seed),state.seed,'共同演化种子'):'');
  if(!run){main.innerHTML+=empty();return;}
  const trial=run.cases.find(c=>c.push_dv===state.dv)??run.cases[0];
  const probe=state.probe;
  const buttons=probe==='push'?`<div class="segment">${run.cases.map(c=>
    `<button data-push="${c.push_dv}"${active(c===trial)}>${signed(c.push_dv,0)}</button>`).join('')}</div>`:'';
  const series=Object.entries(modes).flatMap(([k,name],i)=>['mean_post','mean_pre'].map((metric,n)=>({
    name:name+(n?' · 先天':' · 学习后'),color:colors[i],dash:n,points:(run.curves[k]||[]).map(r=>[r.generation,r[metric]])
  })));
  main.innerHTML+=`<div class="brain">
    <section class="panel"><div class="block">
      ${label('同步回放',segment({push:'扰动恢复',champions:'三组冠军',limb:'新肢迁移',adapt:'适应后'},probe))}
      <div class="probe"><p>${probe==='push'?`在 ${fmt(run.push_time)} s 施加水平速度变化 (m/s)`:
        probe==='champions'?'各模式历代最佳个体':probe==='limb'?'金色标记新增肢体 · 无额外训练':`金色标记新增肢体 · 各训练 ${run.updates} 次`}</p>${buttons}</div>
    </div><div id="player"></div></section>
    <section class="panel block curves">${label('种群平均适应度')}
      ${lines(series)}<p>虚线为先天得分，实线为学习后得分。达尔文组两条线重合。</p>
      <div class="source">${label('末代学习增益')}
      ${bars(Object.entries(modes).map(([k,name])=>[name,run.curves[k]?.at(-1)?.mean_gain]).filter(([,v])=>v!=null),v=>signed(v,3))}
      <p>探针来源 · ${modes[run.source?.mode]??'—'} #${run.source?.id??'—'}</p></div>
    </section></div>`;
  $('#seed').onchange=e=>{state.seed=+e.target.value;reset();neural();};
  listen('[data-option]',el=>{state.probe=el.dataset.option;reset();neural();});
  listen('[data-push]',el=>{state.dv=+el.dataset.push;reset();neural();});
  const lane=(name,id)=>{
    const r=clip(id);
    return [name,id,r?`位移 ${fmt(r.distance,3)} m · 适应度 ${fmt(r.score,3)}`:''];
  };
  if(probe==='push') {
    player(['closed_loop','open_loop'].map((k,i)=>{
      const id=trial?.[k], r=clip(id);
      return [i?'开环 · 动作带':'闭环 · GNN 反馈',id,r?
        `相对无扰动 Δx ${signed(r.distance_delta,3)} m · 末段 Δv ${signed(r.tail_speed_delta,3)} m/s`:''];
    }),{push:run.push_time});
  } else if(probe==='champions') {
    player(Object.entries(modes).map(([k,name])=>lane(name,run.champions[k])));
  } else if(probe==='limb') {
    player([lane('原始身体',run.limb.original),lane('新肢 · 零样本',run.limb.zero_shot),lane('新肢 · 随机初始化',run.limb.random_init)]);
  } else player([lane('继承后适应',run.limb.adapted),lane('随机初始化后适应',run.limb.random_adapted)]);
}

const regimes={sprint:'冲刺',standard:'标准',strict:'节能'};
const rivals={wheel_free:'允许轮轴',hinge_270:'禁用轮轴 · 铰链 ±270°'};
const courses={
  gaps:'从 2 m 处起，跨过宽 0.55 至 0.95 m 的深沟。岛面长 1.8 m。',
  hurdles:'从 2.2 m 处起，每隔 2.4 m 翻越一道墙。墙高按 22、30、38 cm 循环。',
  boulders:'从 2 m 处起，穿行在高 5 至 32 cm 的岩块之间。留意落脚处的缝隙。',
  earth:'平地对照组。移除障碍后，观察多部件身体如何在平地加速。'
};

function arena() {
  const fair=data.fair_motor||[], extras=data.oddities||[], zoo=data.gait_zoo||[];
  state.arena??=zoo.length?'H':fair.length?'F':'G';
  const showdown=state.arena==='F', functional=state.arena==='H';
  main.innerHTML=heading('EXPERIMENT '+state.arena,functional?'真·奇行种步态图鉴':showdown?'公平电机对决':'奇行种障碍赛',
    functional?'逐件拆除末端，逐个冻结驱动。选择一只奇行种，查看它如何借力前进。':
      showdown?'轮轴与铰链共用扭矩曲线。转速越高，可用扭矩越小，在 45 rad/s 时降至零。':
      '每只生物有 6 至 14 个部件，使用公平电机。做功照常记录，计分时不扣能耗。',
    segment({H:'H · 真奇行种',F:'F · 公平对决',G:'G · 奇行种'},state.arena));
  listen('[data-option]',el=>{state.arena=el.dataset.option;reset();arena();});
  if(functional) {
    if(!zoo.length) {
      main.insertAdjacentHTML('beforeend',empty('暂无通过验证的个体。请完成 gait_zoo 实验并重新导出。'));
      return;
    }
    main.insertAdjacentHTML('beforeend',`<section class="panel block">
      ${label('冻结单个关节后的位移损失',gaitBadge)}
      <div class="roster gait-roster">${zoo.map(i=>{
        const m=data.zoo[i], r=clip(m.clip);
        const drops=Object.entries(m.essentiality).map(([j,v])=>`#${j} ${dropLabel(v)}`);
        return `<button data-gait="${i}"><canvas data-thumb="${m.clip}"></canvas>
          <span><strong>${gaits[m.niche]}</strong> · ${planets[m.world]}
          <code>${r.n_parts} 部件 · ${fmt(r.distance)} m</code><code>${drops.join('　')}</code></span>↗</button>`;
      }).join('')}</div></section>`);
    listen('[data-gait]',el=>{
      Object.assign(state,{world:'',tag:'verified',specimen:+el.dataset.gait,ancestor:-1,lock:0});
      tab(0);$('.list .active')?.scrollIntoView({block:'nearest',inline:'nearest'});
    });
    thumbs();
    return;
  }
  if(!(showdown?fair:extras).length) {
    main.insertAdjacentHTML('beforeend',empty('暂无已完成的比赛。完成实验后，请运行 python -m evo2.export_web。'));
    return;
  }
  const section=document.createElement('section');
  section.className='panel arena';
  main.append(section);
  if(showdown) {
    const row=fair[state.race];
    const seeds=[...new Set(Object.keys(rivals).flatMap(k=>row[k]?.trials.map(t=>t.seed)??[]))];
    if(!seeds.includes(state.paired)) state.paired=seeds[0];
    const header=['位移 / m','做功 / J','适应度'].map(t=>`<th>${t}</th>`).join('');
    const matches=fair.map(r=>planets[r.world]+' · '+regimes[r.regime]+' · '+fmt(r.energy_coeff,3));
    section.innerHTML=`<div class="row block">
      ${select('match',matches,state.race,'赛场与能耗系数')}
      ${select('paired',Object.fromEntries(seeds.map(s=>[s,'SEED '+s])),state.paired,'配对种子')}</div>
      <div id="player"></div>`;
    const board=document.createElement('section');
    board.className='panel block results';
    board.innerHTML=label('各组冠军均值')+`<p>选择赛场与能耗档位，同步回放同一种子的两位冠军。表中 n 为各组已完成的种子数。</p>
      <div class="table-wrap"><table><thead><tr><th rowspan="2">赛场 / 能耗系数</th>
      ${Object.entries(rivals).map(([k,v])=>`<th colspan="4">${v} · ${k}</th>`).join('')}</tr>
      <tr><th>n</th>${header}<th>n</th>${header}</tr></thead><tbody>
      ${fair.map((r,i)=>`<tr class="${i===state.race?'selected':''}"><th>
        <button data-race="${i}"${active(i===state.race)}>${planets[r.world]} · ${regimes[r.regime]} <code>${fmt(r.energy_coeff,3)}</code></button></th>
        ${Object.keys(rivals).map(k=>`<td>${r[k]?.n??'—'}</td><td>${fmt(r[k]?.distance)}</td>
          <td>${fmt(r[k]?.work,1)}</td><td>${fmt(r[k]?.score)}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>`;
    main.append(board);
    listen('[data-race]',el=>{state.race=+el.dataset.race;reset();arena();});
    all('.results tbody tr').forEach(tr=>tr.onclick=e=>{if(!e.target.closest('button'))tr.querySelector('button').click();});
    $('#match').onchange=e=>{state.race=+e.target.value;reset();arena();};
    $('#paired').onchange=e=>{state.paired=+e.target.value;reset();arena();};
    player(Object.entries(rivals).map(([k,v])=>{
      const id=row[k]?.trials.find(t=>t.seed===state.paired)?.clip, r=clip(id);
      return [v,id,r?`${r.n_wheels} 轮轴 · ${r.n_hinges} 铰链　${fmt(r.distance)} m　${fmt(r.work,1)} J　适应度 ${fmt(r.score)}`:''];
    }));
  } else {
    const available=[...new Set(extras.map(i=>data.zoo[i].world))];
    state.course??=available[0];
    const entries=extras.filter(i=>data.zoo[i].world===state.course);
    const name=m=>(m.champion?'冠军':'生态位专家')+' · '+(m.group.endsWith('/legged')?'禁用轮轴':'允许轮轴');
    section.innerHTML=`<div class="block"><div class="segment">${available.map(w=>
      `<button data-course="${w}"${active(w===state.course)}>${planet(w)}</button>`).join('')}</div>
      <p>${courses[state.course]}</p></div><div id="player"></div>
      <div class="block">${label('查看谱系与关节')}
      <div class="roster">${entries.map(i=>{
        const m=data.zoo[i], r=clip(m.clip);
        return `<button data-zoo="${i}"><canvas data-thumb="${m.clip}"></canvas>
          <span>${name(m)}<code>${r.n_parts} 部件 · ${fmt(r.speed)} m/s · #${m.id}</code></span>↗</button>`;
      }).join('')}</div></div>`;
    listen('[data-course]',el=>{state.course=el.dataset.course;reset();arena();});
    listen('[data-zoo]',el=>{
      Object.assign(state,{world:state.course,tag:'',specimen:+el.dataset.zoo,ancestor:-1,lock:0});
      tab(0);$('.list .active')?.scrollIntoView({block:'nearest',inline:'nearest'});
    });
    thumbs();
    player(entries.map(i=>data.zoo[i]).filter(m=>m.champion).map(m=>{
      const r=clip(m.clip);
      return [name(m),m.clip,`SEED ${m.seed} · ${r.n_parts} 部件 · ${r.n_wheels} 轮轴 · ${r.n_hinges} 铰链 · ${r.n_springs} 弹簧 · ${fmt(r.distance)} m`];
    }));
  }
}

const hybridName = label => {
  const niche=Object.keys(gaits).find(k=>label===k||label.startsWith(k+'_'));
  if(!niche) return '#'+escapeHTML(label);
  const variant=label.slice(niche.length+1).split('_')[0];
  return gaits[niche]+(variant==='gaps'?' · 断崖':variant==='boulders'?' · 乱石':'')+
    (label.endsWith('_alt')?' II':'');
};
const method = m=>m.op==='graft'?'分支嫁接':'对端融合';
const gain = ratio=>Number.isFinite(ratio)?signed((ratio-1)*100,1)+'%':'—';
const originTag = (name,index)=>`<span class="origin" style="--origin:${colors[index]}">${name}</span>`;

function hybridLab() {
  const lab=data.hybrids;
  const first=state.lab==='f1';
  main.innerHTML=heading('HYBRID LAB　/　09 S',first?'F1 杂交矩阵':'9 秒多代混血终极奇行种',
    first?'地球 · 预热 1 秒后计时。选择一对亲本，同步比较三条轨迹。':
      '每 3 秒检查一次前进距离。逐件拆除末端，再逐个冻结驱动，检验每个部件的作用。',
    segment({f1:'F1 杂交矩阵',evolved:'多代混血'},state.lab));
  listen('[data-option]',el=>{state.lab=el.dataset.option;reset();hybridLab();});
  if(!lab || !(first?lab.parents:lab.evolved).length) {
    main.insertAdjacentHTML('beforeend',empty('暂无通过验证的记录。请完成 hybridize 实验并重新导出。'));
    return;
  }
  if(first) f1View(lab);
  else evolvedView(lab.evolved);
}

function f1View({parents,pairs,n}) {
  const byGain=[...pairs].sort((a,b)=>b.heterosis_best-a.heterosis_best);
  const best=byGain[0];
  state.cross??=best?[best.i,best.j]:[0,0];
  const names=parents.map(p=>hybridName(p.label));
  const findPair=(i,j)=>pairs.find(p=>p.i===Math.min(i,j)&&p.j===Math.max(i,j));
  const cell=(i,j)=>{
    const m=findPair(i,j), diagonal=i===j;
    if(!m&&!diagonal) return '<td>—</td>';
    const r=clip((m||parents[i]).clip);
    const strength=diagonal?0:Math.min(.68,.09+.3*m.heterosis_best);
    const bg=diagonal?'#18232d':m.heterosis_best>1?
      'rgba(54,192,148,'+strength+')':'rgba(84,112,171,'+strength+')';
    return `<td><button data-cross="${i},${j}" style="background:${bg}"
      aria-label="${names[i]} × ${names[j]} · ${fmt(r.distance)} 米">
      ${fmt(r.distance)} <span>${diagonal?'亲本':gain(m.heterosis_best)}</span></button></td>`;
  };
  main.insertAdjacentHTML('beforeend',`<section class="panel lab-stage">
    <div class="row" id="crossInfo"></div><div id="player"></div></section>
    <section class="panel matrix-lab">
      ${label('9 秒位移 / m',`<code>${pairs.length} 组 · 每组 ${n} 次试验</code>`)}
      <div class="table-wrap"><table><thead><tr><th>亲本 × 亲本</th>
        ${names.map(v=>`<th scope="col">${v}</th>`).join('')}</tr></thead>
        <tbody>${names.map((v,i)=>`<tr><th scope="row">${v}</th>
          ${names.map((_,j)=>cell(i,j)).join('')}</tr>`).join('')}</tbody></table></div>
      <p>绿色表示超过较快亲本，蓝色表示未超过。杂种优势按位移比减 1 计算。对角线可单独回放亲本。</p>
    </section>`);
  function compare(i,j) {
    reset();state.cross=[i,j];
    for(const el of all('[data-cross]')){
      const on=el.dataset.cross===state.cross.join(',');
      el.setAttribute('aria-pressed',on);
      el.classList.toggle('active',on);
    }
    const m=findPair(i,j);
    const parent=(k,side)=>[names[k],parents[k].clip,'亲本 · '+fmt(clip(parents[k].clip).distance)+' m',
      clip(parents[k].clip).parts.map(()=>colors[side])];
    if(!m) {
      $('#crossInfo').innerHTML=originTag(names[i],0)+`<code>跨栏对照 · ${fmt(parents[i].hurdles)} m</code>`;
      player([parent(i,0)]);
      return;
    }
    const tints=m.origins.map(v=>colors[v===parents[i].label?0:1]);
    $('#crossInfo').innerHTML=`<div class="origins">${originTag(names[i],0)} × ${originTag(names[j],1)}
      <code>${method(m)} · ${m.valid}/${n} 持续前进</code></div>
      <div class="gain">较优亲本 <b>${gain(m.heterosis_best)}</b>　双亲均值 <b>${gain(m.heterosis_mean)}</b></div>`;
    player([parent(i,0),['F1 · '+method(m),m.clip,
      'F1 · '+fmt(clip(m.clip).distance)+' m',tints],parent(j,1)]);
  }
  listen('[data-cross]',el=>{
    compare(...el.dataset.cross.split(',').map(Number));
    $('.lab-stage').scrollIntoView({block:'nearest'});
  });
  compare(...state.cross);
}

function evolvedView(rows) {
  const arenas={earth_wheelless:'地球 · 无轮',earth_hybrid:'地球 · 多驱',hurdles_wheelless:'跨栏 · 无轮',gaps_hybrid:'断崖 · 混血'};
  const m=rows[state.hybrid], lock=state.frozen;
  const base=clip(m.clip), id=lock?m.freeze[lock]:m.clip;
  const origins=[...new Set(m.origins)];
  const tints=m.origins.map(v=>colors[origins.indexOf(v)]||'#df9eff');
  main.insertAdjacentHTML('beforeend',`<section class="panel lab-stage">
    <div class="row"><div class="origins">${origins.map((v,k)=>originTag(hybridName(v),k)).join('')}</div>
    ${select('hybrid',rows.map(r=>arenas[r.arena]+' · '+r.seed+' · '+fmt(clip(r.clip).distance)+' m'),
      state.hybrid,'赛场与种子')}</div>
    <div id="player"></div></section>
    <div class="analysis"><section class="panel block">
      ${label('混血谱系',verifiedBadge)}
      <p>${m.generations} 代 · 个体 #${escapeHTML(m.id)} · ${method(m)} · ${m.parents.map(hybridName).join(' × ')}</p>
      <div class="gait-stats">${m.segments.map((d,i)=>`<span>${3*i}–${3*i+3} s　<b>${fmt(d)} m</b></span>`).join('')}</div>
      <p>剪除 ${m.cuts} 个部件，保留 ${base.n_parts} 个。颜色对应创始亲本。</p>
      <div class="origins">${origins.map((v,k)=>originTag(hybridName(v)+'　'+
        m.origins.flatMap((o,i)=>o===v?['#'+i]:[]).join(' '),k)).join('')}</div>
      ${data.hybrids.rejected?.length?`<p>未通过终审的场次 · ${data.hybrids.rejected.map(r=>
        arenas[r.arena]+' '+r.seed).join('，')}</p>`:''}
    </section><section class="panel block">
      ${label('关节冻结',`<code>正常位移 ${fmt(base.distance)} m</code>`)}
      <div class="locks"><button data-freeze="0"${active(!lock)}>正常</button>
      ${Object.entries(m.essentiality).map(([i,t])=>`<button data-freeze="${i}"${active(+i===lock)}>
        ${joints[base.parts[i].joint_type]} ${i} ↓${fmt(t.distance_drop_pct,1)}%</button>`).join('')}</div>
      <p>${lock?`冻结后位移 ${fmt(clip(id).distance)} m，变化 ${signed(clip(id).distance-base.distance)} m。`:
        '点击关节或按钮，查看单独冻结后的 9 秒位移损失。超过 100% 表示反向移动。'}</p>
    </section></div>`);
  $('#hybrid').onchange=e=>{state.hybrid=+e.target.value;state.frozen=0;reset();hybridLab();};
  const freeze={can:i=>i!=null&&m.freeze[i]!=null,set:i=>{
    state.frozen=i===lock?0:i;reset();hybridLab();
  }};
  listen('[data-freeze]',el=>freeze.set(+el.dataset.freeze));
  player([[lock?'冻结关节 #'+lock:arenas[m.arena],id,null,tints]],{large:true,freeze,lock});
}

function tab(i) {
  currentTab=i;reset();
  all('nav button').forEach((el,j)=>el.setAttribute('aria-current',i===j?'page':'false'));
  [gallery,wheels,olympics,ecology,neural,arena,hybridLab][i]();
}
async function init() {
  if(!data){main.innerHTML=empty('请先运行 python -m evo2.export_web 生成 data.js');return;}
  if(data.gzipFrames) {
    const bytes=Uint8Array.from(atob(data.gzipFrames),c=>c.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const frames=await new Response(stream).json();
    data.clips.forEach((r,i)=>r.frames=frames[i]);
    delete data.gzipFrames;
  }
  $('#dataset').textContent=data.smoke?'SMOKE · 预览':'实验数据';
  all('nav button').forEach((el,i)=>el.onclick=()=>tab(i));
  window.onresize=()=>{thumbs();draw?.(0);};
  document.onkeydown=e=>{
    if(e.code==='Space'&&e.target===document.body&&$('#play')){
      e.preventDefault();$('#play').click();
    }
  };
  tab(currentTab);requestAnimationFrame(animate);
}
init().catch(error=>{
  main.innerHTML=empty('数据加载失败，请用新版浏览器打开，或重新导出数据。');
  console.error(error);
});
