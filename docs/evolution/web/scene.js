// The backdrop is procedural. Only the recorded site coordinates drive the creature.
const ink='#182e29'
function surface(canvas){
  const d=Math.min(2,window.devicePixelRatio||1)
  const {width:w,height:h}=canvas.getBoundingClientRect()
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  const c=canvas.getContext('2d')
  c.setTransform(d,0,0,d,0,0)
  c.clearRect(0,0,w,h)
  return {c,w,h}
}
function drawAnimal(c,bones,f,x,y,scale,mini=false,quiet=null){
  const line=(a,b,u,v,r,color)=>{
    c.beginPath();c.moveTo(a,b);c.lineTo(u,v);c.strokeStyle=color;c.lineCap='round'
    c.lineWidth=2*r;c.stroke()
  }
  const circle=(u,v,r,color)=>{
    c.beginPath();c.arc(u,v,r,0,2*Math.PI);c.fillStyle=color;c.fill()
  }
  const stroke=mini?1.5:Math.max(2,Math.min(3.5,scale*.014))
  const px=i=>x+scale*f[i],py=i=>y-scale*f[i]
  for(let i=bones.length-1;i>=0;i--){
    const j=4*i+1,r=Math.max(stroke*1.55,bones[i].radius*scale)
    const a=px(j),b=py(j+1),u=px(j+2),v=py(j+3)
    line(a,b,u,v,r+stroke,ink)
    line(a,b,u,v,r,i===quiet?'#075698':i?'#e57528':'#ed7728')
    line(a,b-r*.21,u,v-r*.21,r*.74,i===quiet?'#2898ff':i?'#ffad38':'#ffca42')
    line(a,b-r*.53,u,v-r*.53,r*.18,i===quiet?'#9ee2ff':'#ffe695')
  }
  for(let i=1;i<bones.length;i++){
    const j=4*i+1,a=px(j),b=py(j+1),r=Math.max(stroke*1.5,bones[i].radius*scale*.86)
    circle(a,b,r+stroke,ink);circle(a,b,r,'#fff3bb');circle(a,b,r*.49,ink)
  }
  const r=Math.max(stroke*1.85,bones[0].radius*scale)
  const a=(px(1)+px(3))/2,b=(py(2)+py(4))/2
  circle(a,b,r*1.34+stroke,ink);circle(a,b,r*1.34,'#ffbd38')
  circle(a+r*.18,b-r*.12,r*.95,ink);circle(a+r*.18,b-r*.12,r*.75,'#fffef3')
  circle(a+r*.44,b-r*.1,r*.46,ink)
  if(!mini)circle(a+r*.54,b-r*.26,r*.14,'white')
}
function stamp(canvas){
  const c=canvas.getContext('2d')
  drawAnimal(c,[{radius:5},{radius:4},{radius:4}],[0,20,24,50,20,20,24,8,46,50,20,62,42],0,64,1,true)
}
function thumbnail(canvas,clip){
  const {c,w,h}=surface(canvas)
  const f=clip.frames[0],xs=[],ys=[]
  for(let i=1;i<f.length;i+=2){xs.push(f[i]);ys.push(f[i+1])}
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.max(...ys),bottom=Math.min(...ys)
  const scale=Math.min((w-12)/(right-left+.11),(h-13)/(top-bottom+.11),110)
  drawAnimal(c,clip.genes.bones,f,(w-scale*(right+left))/2,(h+scale*(top+bottom))/2,scale,true)
}

const landscapes={
  earth:['#77c6ef','#fcf5cb','#fff3ac','#8fbcc5','#6ba4ac','#478c82','#236959','#86bc4a','#ccde60','#90613f','#583e38'],
  moon:['#626fa3','#d9bfe4','#bef2fb','#a097c1','#837baa','#716e99','#4b5379','#aba8bb','#e3def3','#696580','#393e5a'],
  heavy:['#ee9961','#ffe4a0','#ffefb4','#db835b','#b26750','#8e514d','#713d40','#ca6334','#ffb64e','#864539','#4e3033'],
  ice:['#83c6dd','#ffdcd7','#fff6bd','#a2bfd6','#7e9fbe','#5985a4','#35647d','#9de0ec','#ebfaff','#4389a2','#255369']
}
const cache={}
function scenery(world){
  if(cache[world])return cache[world]
  let seed=831
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const colors=landscapes[world],W=1024,H=208,ground=173,layers=[]
  const moon=world==='moon',earth=world==='earth',ice=world==='ice'
  for(let layer=0;layer<6;layer++){
    const canvas=document.createElement('canvas')
    canvas.width=W;canvas.height=H
    const c=canvas.getContext('2d')
    const rect=(x,y,w,h,col)=>{
      c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))
    }
    const disc=(x,y,r,col)=>{
      for(let dy=-r;dy<=r;dy++){
        let dx=Math.round(Math.sqrt(r*r-dy*dy));rect(x-dx,y+dy,2*dx+1,1,col)
      }
    }
    if(!layer){
      const grad=c.createLinearGradient(0,0,0,145)
      grad.addColorStop(0,colors[0]);grad.addColorStop(1,colors[1])
      rect(0,0,W,H,grad)
      if(moon){
        for(let i=0;i<180;i++)rect(random()*W,random()*130,1,1,'#fff8')
      }
    }else if(layer===1 && !moon){
      for(let i=0;i<9;i++){
        let x=30+i*118, y=35+random()*51
        for(let j=0;j<9;j++){
          const width=9+random()*24
          rect(x+6*j,y-Math.sin(j*.39)*14-random()*4,width,9,'#fffef1be')
        }
        rect(x-12,y+4,87,4,'#fffef19f')
        rect(x-26,y+5,10,2,'#fffef1ab')
      }
    }else if(layer>=2 && layer<5){
      const k=layer-2
      const noise=Array.from({length:32},()=>random()-.5)
      const jagged=(t,n)=>{
        const a=t*n/W,b=Math.floor(a),f=a-b
        return noise[b%n]*(1-f)+noise[(b+1)%n]*f
      }
      for(let x=0;x<W;x++){
        const hill= Math.sin(x*Math.PI*(8+k*4)/W+k*4)*.22+jagged(x,8+k*4)+jagged(x,32)*.28
        const y=Math.floor(105+25*k+(moon?36:52)*hill/(1+.7*k)+random()*1.8)
        rect(x,y,1,ground-y,colors[layer+1])
        if(!k && (earth||ice)){
          const snow= (ice?101:87)+Math.sin(x*.16)*3+random()*5
          if(y<snow)rect(x,y,1,snow-y,'#eef5e8')
        }
        if(k && (earth||ice) && random()<.24){
          const h=3+Math.floor(random()*(k===1?9:19)),color=colors[layer+1]
          for(let t=0;t<h;t++){
            const r=Math.floor(t*.21*(.65+(t%5)/9))
            rect(x-r,y-h+t,2*r+1,1,color)
          }
        }
        if(!earth && !ice && random()<.07)rect(x,y-random()*5,random()*7,6,colors[layer+1])
      }
      if(k===2){
        for(let i=0;i<90;i++){
          let x=random()*W
          disc(x,168,Math.floor(4+random()*9),colors[6])
        }
        rect(0,164,W,9,colors[6])
      }
    }else if(layer===5){
      rect(0,ground,W,H-ground,colors[10])
      for(let x=0;x<W;x++){
        rect(x,ground,1,9+random()*3,colors[9])
        rect(x,ground,1,4+random()*3,colors[7])
        rect(x,ground,1,2,colors[8])
        if(earth && random()<.26){
          let y=ground-1-Math.floor(random()*5)
          rect(x,y,1,ground-y,colors[7])
          if(random()<.22)rect(x-1,y-1,2,2,random()<.5?'#ffd95f':'#fffbd3')
        }
      }
      for(let i=0;i<660;i++)rect(random()*W,ground+6+random()*29,random()*3,1+random(),random()<.5?'#140d2526':'#ffffd21c')
    }
    layers.push(canvas)
  }
  return cache[world]=layers
}

function stage(canvas,clip,world,time){
  const {c,w,h}=surface(canvas),layers=scenery(world)
  const n=Math.min(clip.frames.length-1,time/clip.dt),i=Math.floor(n),r=n-i
  const f=clip.frames[i].map((x,j)=>x+(clip.frames[Math.ceil(n)][j]-x)*r)
  const ground=h*173/208,pixel=h/208
  if(clip.zoom===undefined){
    let maxX=.54,maxY=.93
    for(const row of clip.frames)for(let j=1;j<row.length;j+=2){
      maxX=Math.max(maxX,Math.abs(row[j]-row[0])+.09)
      maxY=Math.max(maxY,row[j+1]+.1)
    }
    clip.zoom=[maxX,maxY]
  }
  const scale=Math.min(w*.45/clip.zoom[0],h*.66/clip.zoom[1],w*.43)
  const origin=w*.48-f[0]*scale
  c.imageSmoothingEnabled=false
  layers.forEach((layer,k)=>{
    const period=layer.width*pixel, offset=(-f[0]*scale*[0,.025,.07,.15,.3,1][k])%period
    for(let x=offset>0?offset-period:offset;x<w;x+=period){
      c.drawImage(layer,Math.round(x),0,Math.ceil(period)+1,h)
    }
    if(!k){
      c.fillStyle=landscapes[world][2]
      c.beginPath();c.arc(w*.76,h*.238,h*.095,0,Math.PI*2);c.fill()
    }
  })
  c.fillStyle=world==='moon'?'#fff':'#ffffffd9'
  c.textAlign='center';c.font='bold '+Math.max(12,Math.round(h*.037))+'px Consolas, monospace'
  for(let a=Math.ceil(-origin/scale);a<=(w-origin)/scale;a++){
    const x=origin+a*scale
    c.fillRect(x,ground+3,2,h*.039)
    c.fillText(a+' m',x,ground+h*.116)
  }
  c.fillStyle='#17311b4a'
  c.beginPath();c.ellipse(w*.48,ground,scale*.24,scale*.024,0,0,Math.PI*2);c.fill()
  drawAnimal(c,clip.genes.bones,f,origin,ground,scale,false,clip.quiet)
  return f[0]
}
