'use strict';
const $=id=>document.getElementById(id), app=window.SOFT, ctx=$('view').getContext('2d');
let terrain,id,replay,values,playing=true,elapsed=0,last=0,maxY,span,frame=-1;
const fmt=n=>n.toFixed(2);
const set=(name,text)=>$(name).textContent=text;
const mode=(name,on)=>{$(name).classList.toggle('on',on);$(name).setAttribute('aria-pressed',on)};
set('run',app.config.mode+'  /  seed '+app.config.seed+'  /  '+app.config.generations+' generations');
function heat(){
 const grid=terrain.grid, root=$('heat'), scores=Object.values(grid).map(r=>r.check.score_dt);
 const low=Math.min(...scores), high=Math.max(...scores);
 root.replaceChildren();
 set('count',scores.length+' / 64');
 for(let y=7;y>=0;y--)for(let x=0;x<8;x++){
   const key=''+x+y,b=document.createElement('button'),e=grid[key];
   if(e){
     const t=(e.check.score_dt-low)/Math.max(.001,high-low);
     const stops=[[32,56,77],[24,125,134],[142,250,195]],k=t>.5?1:0;
     b.style.background='rgb('+stops[k].map((v,i)=>Math.round(v+(2*t-k)*(stops[k+1][i]-v))).join(',')+')';
     b.title='Niche '+x+', '+y+' · '+e.body.n_voxels+' voxels · '+fmt(e.check.score_dt)+' DT score / '+fmt(e.body.fill_ratio)+' fill'+(e.check.passed?'':' · failed verification');
     b.setAttribute('aria-label',b.title);
     b.dataset.key=key;
     b.textContent=key===terrain.champ?'★':!e.check.passed?'×':'';
     b.onclick=()=>choose(key,false);
   }else{b.disabled=true;b.title='Empty niche'}
   root.append(b);
 }
}
function select(name){
 terrain=app.terrains[name];
 set('terrainNote',({gaps:'7 pits · widths 1.2 to 4.0 vx',hurdles:'8 hurdles · heights 1.0 to 2.4 vx',
   hot_floor:'Contact cost ' + (app.config.beta?.[name]||0).toFixed(2) + ' per mean ground node'})[name]);
 $('contact').classList.toggle('hot',name==='hot_floor');
 $('clearance').hidden=!terrain.shapes.length;
 $('jump').style.display=terrain.jump?'flex':'none';
 document.querySelectorAll('nav button').forEach(b=>{
   b.classList.toggle('on',b.dataset.name===name);
   b.setAttribute('aria-pressed',b.dataset.name===name);
 });
 const flyers=Object.entries(terrain.grid).filter(([,e])=>e.check.passed&&e.body.fill_ratio<=.65&&e.stats.dx>0);
 flyers.sort(([,a],[,b])=>b.stats.airborne_fraction-a.stats.airborne_fraction);
 $('hopper').hidden=!flyers.length;
 if(flyers.length){
   const [key,r]=flyers[0];
   set('hopper','Most airborne sparse gait / '+(100*r.stats.airborne_fraction).toFixed(1)+'%');
   $('hopper').onclick=()=>choose(key,false);
 }
 heat();choose(terrain.champ,true);
 const a=terrain.grid[terrain.champ].stats.score,b=terrain.v1.stats.score;
 set('base',fmt(a));set('trained',fmt(b));
 set('gain',(b>=a?'+':'')+(100*(b-a)/Math.max(.1,Math.abs(a))).toFixed(1)+'%');
 $('wave').style.width=100*Math.max(0,a)/Math.max(a,b,.01)+'%';
 $('nca').style.width=100*Math.max(0,b)/Math.max(a,b,.01)+'%';
}
function choose(key,closed){
 const jump=key==='jump';
 id=key;let e=jump?terrain.jump:terrain.grid[key],body=e.body;
 replay=closed?terrain.v1:e;
 const txt=atob(replay.frames),buf=new Uint8Array(txt.length);
 for(let i=0;i<txt.length;i++)buf[i]=txt.charCodeAt(i);
 values=Float64Array.from(new Int32Array(buf.buffer),v=>v/10000);
 span=0;maxY=0;
 for(let j=0;j<values.length;j+=replay.stride){
   for(let i=0;i<replay.nodes;i++){
     span=Math.max(span,Math.abs(values[j+4+i*3]-values[j]));
     maxY=Math.max(maxY,values[j+5+i*3]);
   }
 }
 $('seek').max=replay.stats.steps;elapsed=0;frame=-1;
 mode('v0',!closed&&!jump);mode('v1',closed);mode('jump',jump);
 document.querySelectorAll('#heat button').forEach(b=>b.classList.toggle('on',b.dataset.key===id));
 set('specimen','Niche '+key[0]+' / '+key[1]+'   ·   '+body.n_voxels+' voxels');
 set('title',key===terrain.champ?'Champion replay':'Archive replay');
 if(jump){
   set('specimen','Separate trial · '+body.n_voxels+' voxels');
   set('title','Airborne COM crossing');
 }
 set('status',replay.check.passed?'✓  DT/4 verified':'×  Check failed · '+(replay.fine?'DT/4':'DT'));
 $('status').classList.toggle('fail',!replay.check.passed);
 set('drift',!replay.fine?'DT/4 invalid. Showing DT.':'Score drift  '+(100*replay.check.relative_drift).toFixed(3)+'%');
 set('fill',(100*body.fill_ratio).toFixed(1)+'%');
 set('air',(100*replay.stats.airborne_fraction).toFixed(1)+'%');
 set('bounce',fmt(replay.stats.com_y_oscillation)+' vx');
 set('avg',fmt(replay.stats.avg_ground_contacts));
 set('size',body.rest_width+' × '+body.rest_height+' body');
 set('score','Score '+fmt(replay.stats.score));draw(0);
}
function line(x,y,u,v,color,width=1){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function draw(index){
 frame=index;
 const canvas=$('view'),W=canvas.clientWidth,H=canvas.clientHeight,dpr=Math.min(devicePixelRatio,2);
 if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){
   canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
 }
 ctx.setTransform(dpr,0,0,dpr,0,0);
 const offset=replay.stride*index,f=values.subarray(offset,offset+replay.stride);
 const floor=H*.79,S=Math.min((floor-48)/Math.max(4.5,maxY),W/Math.max(12,span*2.7+2),83);
 const X=x=>W*.425+(x-f[0])*S,Y=y=>floor-S*y;
 const sky=ctx.createLinearGradient(0,0,0,H);
 sky.addColorStop(0,'#0d1821');sky.addColorStop(.8,'#1c3742');sky.addColorStop(1,'#09141d');
 ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 const x0=Math.floor(f[0]-W/S),x1=Math.ceil(f[0]+W/S);
 for(let i=x0;i<=x1;i++)line(X(i),0,X(i),floor,'#90c8dc11');
 for(let y=1;Y(y)>0;y++){
   line(0,Y(y),W,Y(y),'#90c8dc11');
   for(let i=x0;i<=x1;i++){
     ctx.fillStyle='#88bbcc40';ctx.fillRect(X(i)-1,Y(y)-1,2,2);
   }
 }
 function slab(l,r,top,bottom,roof=false){
   const a=Math.max(-2,X(l)),b=Math.min(W+2,X(r));
   if(a>=b)return;
   ctx.save();ctx.beginPath();ctx.rect(a,top,b-a,bottom-top);ctx.clip();
   ctx.fillStyle=roof?'#2d3941':'#101f2a';ctx.fill();
   for(let x=a-(bottom-top);x<b;x+=11)line(x,bottom,x+bottom-top,top,roof?'#fcbb6430':'#6cb5ca1c',1.5);
   ctx.restore();
   const h=roof?bottom:top,color=roof?'#ffc477':'#80bbbc';
   line(a,h,b,h,color,2);line(a,top,a,bottom,color,2);line(b,top,b,bottom,color,2);
 }
 if(terrain.kind===3){
   let start=x0;
   terrain.shapes.forEach(([a,b])=>{slab(start,a,floor,H);start=b});
   slab(start,x1,floor,H);
 }else slab(x0,x1,floor,H);
 if(terrain.kind===4){
   for(const [l,r,h] of terrain.shapes){
     const a=X(l),b=X(r),top=Y(h);
     if(b<0||a>W)continue;
     const grad=ctx.createLinearGradient(a,top,a,floor);
     grad.addColorStop(0,'#996237');grad.addColorStop(1,'#392e2d');
     ctx.fillStyle=grad;ctx.fillRect(a,top,b-a,floor-top);
     ctx.save();ctx.beginPath();ctx.rect(a,top,b-a,9);ctx.clip();
     for(let x=a-8;x<b;x+=14)line(x,top+10,x+10,top,'#ffcb78',6);
     ctx.restore();
     ctx.lineWidth=1.5;ctx.strokeStyle='#ffbf73';ctx.strokeRect(a,top,b-a,floor-top);
     ctx.fillStyle='#ffdbab';ctx.textAlign='center';ctx.font='12px Consolas, monospace';
     ctx.fillText(h.toFixed(1),(a+b)/2,top-9);
   }
 }
 if(terrain.kind===5){
   const glow=ctx.createLinearGradient(0,floor-S,0,floor+S);
   glow.addColorStop(0,'#ff562000');glow.addColorStop(.48,'#ff592865');
   glow.addColorStop(.5,'#ffb442');glow.addColorStop(.56,'#e33c1eaa');glow.addColorStop(1,'#ad221100');
   ctx.fillStyle=glow;ctx.fillRect(0,floor-S,W,2*S);
   line(0,floor,W,floor,'#ffdc80',3);
   for(let i=x0;i<x1;i++){
     const rise=(index*.03+i*1.51+200)%1;
     line(X(i+.3),floor-rise*S*.68,X(i+.32),floor-rise*S*.68-4,
          'rgba(255,161,71,'+(1-rise)+')',2);
   }
 }
 if(terrain.kind===1){
   const [a,b,h]=terrain.shapes[0];
   slab(a,b,0,Y(h),true);
   ctx.fillStyle='#ffdda8';ctx.textAlign='center';ctx.font='12px Consolas, monospace';
   ctx.fillText('2.2 vx',(X(a)+X(b))/2,Y(h)-14);
 }
 if(terrain.kind===2)for(const [x,y,r] of terrain.shapes){
    ctx.save();ctx.beginPath();ctx.rect(0,0,W,floor);ctx.clip();
    ctx.beginPath();ctx.arc(X(x),Y(y),S*r,0,2*Math.PI);
    const grad=ctx.createLinearGradient(0,Y(y+r),0,floor);
    grad.addColorStop(0,'#657e89');grad.addColorStop(1,'#263744');
    ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle='#abbfc5';ctx.lineWidth=2;ctx.stroke();ctx.restore();
 }
 ctx.font='11px Consolas, monospace';ctx.textAlign='center';
 for(let i=x0;i<=x1;i++){
    line(X(i),floor+3,X(i),floor+(i%2?7:11),'#93bcc3');
    if(!(i%2)){ctx.fillStyle='#a7bcc5';ctx.fillText(i,X(i),floor+25)}
 }
 const nodes=Array.from({length:replay.nodes},(_,i)=>[X(f[4+3*i]),Y(f[5+3*i]),f[6+3*i]]);
 const point=i=>nodes[i].slice(0,2);
 replay.quads.forEach((q,i)=>{
   const m=replay.materials[i],u=f[4+3*nodes.length+i],color=m===1?'#73e4a6':m===2?'#ffefd5':u<0?'#ff5e58':'#32ccff';
   ctx.beginPath();q.forEach(j=>ctx.lineTo(...point(j)));ctx.closePath();
   ctx.globalAlpha=m===1?.75:m===2?.94:.42+.58*Math.abs(u);ctx.fillStyle=color;
   ctx.shadowColor=color;ctx.shadowBlur=m>2?11*Math.abs(u):0;ctx.fill();ctx.shadowBlur=0;ctx.globalAlpha=1;
   ctx.strokeStyle='#0d2633';ctx.lineWidth=2.3;ctx.stroke();
   for(let j=0;j<2;j++)line(...point(q[j]),...point(q[j+2]),'#10202c77',1.2);
 });
 for(let [x,y,c] of nodes){
   if(terrain.kind===5 && (c&1)){
     ctx.beginPath();ctx.arc(x,y,S*.15,0,Math.PI*2);
     ctx.strokeStyle='#ffe79e';ctx.lineWidth=2;ctx.stroke();
   }
   ctx.beginPath();ctx.arc(x,y,Math.max(2,S*.061),0,Math.PI*2);
   ctx.fillStyle=c?'#ffdb79':'#16232a';ctx.fill();ctx.lineWidth=1.2;ctx.strokeStyle=c?'#ffce5e':'#e8f8f9';ctx.stroke();
 }
 const metric=(target,n,unit)=>$(target).innerHTML=n+'<small> '+unit+'</small>';
 metric('dist',fmt(f[0]-values[0]),'vx');metric('vel',fmt(f[2]),'vx/s');
 metric('height',Math.round(f[3]*100),'%');metric('contact',nodes.filter(p=>p[2]&1).length,'/ '+nodes.length);
 if(replay.full){
   set('cleared','Cleared: '+replay.full[index]+'/'+terrain.shapes.length);
   set('com','COM '+replay.com[index]+'/'+terrain.shapes.length);
 }
 const flying=replay.event&&index>=replay.event.takeoff&&index<replay.event.landing;
 set('tick',(flying?'Airborne / ':'Frame ')+String(index).padStart(3,'0'));
 set('clock',fmt(index*.02)+' / '+fmt(replay.stats.steps*.02)+' s');$('seek').value=index;
}
function toggle(){
 playing=!playing;set('play',playing?'Ⅱ':'▶');$('play').setAttribute('aria-label',playing?'Pause':'Play');
}
$('play').onclick=toggle;$('reset').onclick=()=>{elapsed=0;draw(0)};
$('seek').oninput=e=>{if(playing)toggle();elapsed=+e.target.value;draw(elapsed)};
$('v0').onclick=()=>choose(id==='jump'?terrain.champ:id,false);$('v1').onclick=()=>choose(terrain.champ,true);
$('jump').onclick=()=>choose('jump',false);
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>select(b.dataset.name));
window.onresize=()=>draw(frame);
function loop(now){
 if(last&&playing){
   elapsed=(elapsed+Math.min(100,now-last)*Number($('speed').value)/20)%(replay.stats.steps+1);
   if(Math.floor(elapsed)!==frame)draw(Math.floor(elapsed));
 }
 last=now;requestAnimationFrame(loop);
}
select('gaps');set('play','Ⅱ');requestAnimationFrame(loop);
