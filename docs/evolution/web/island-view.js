'use strict'
// World coordinates in metres, y upwards. Preserve the same scale on both axes.
const paintLife=(()=>{
  const {W,H,DX,at}=Habitat
  const map={scale:1,x:0,y:0}
  let c,unit
  function dot(x,y,r,fill,outline,width=1.6){
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
    if(outline){c.lineWidth=width;c.strokeStyle=outline;c.stroke()}
  }
  function line(x,y,u,v,width,color){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineCap='round'
    c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  function rect(x,y,w,h,color){
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))
  }
  const black='#192e30'
  function eye(x,y,r,dir,alert){
    dot(x,y,r,alert?'#ffe1bd':'#fffef5',black,Math.max(1.25,r*.26))
    dot(x+.25*r*dir,y-.01*r,.57*r,black)
    if(r>=4)dot(x+.13*r*dir,y-.26*r,.17*r,'white')
    if(alert)line(x-r*dir,y-1.23*r,x+.86*r*dir,y-.56*r,r*.36,black)
  }
  function apple(x,y,r){
    line(x,y,x+.37*r,y-1.32*r,Math.max(1,r*.34),'#5a3b24')
    line(x+.3*r,y-r,x+1.1*r,y-r*1.3,Math.max(1,r*.52),'#285c32')
    dot(x,y,r,'#f34b3b','#832e26',Math.max(1,r*.2))
    dot(x-.3*r,y-.29*r,.26*r,'#ffdd91')
  }
  function stick(x,y,u,v,r,hue,loose=false){
    const sw=Math.max(1.4,r*.43)
    const a=loose?'#a69d8c':'hsl('+hue+' 68% 45%)'
    const b=loose?'#ebe2cc':'hsl('+hue+' 90% 65%)'
    line(x,y,u,v,r*2+2*sw,loose?'#514b42':black)
    line(x,y,u,v,r*2,a)
    line(x,y-r*.22,u,v-r*.22,r*1.39,b)
    if(r>=2.5)line(x,y-r*.49,u,v-r*.49,r*.35,'#fff9')
  }
  function legend(canvas,tool){
    c=canvas.getContext('2d');c.setTransform(2,0,0,2,0,0)
    if(tool==='inspect')eye(11,11,7,1,false)
    if(tool==='food')apple(11,12,6)
    if(tool==='rod')stick(4,15,19,6,2.6,0,true)
    if(tool==='rock'){
      rect(3,7,16,11,'#384b56');rect(6,4,10,10,'#384b56')
      rect(6,7,10,8,'#8294a1');rect(7,7,7,3,'#bec4c3')
    }
    if(tool==='dig'||tool==='raise'){
      for(let i=0;i<5;i++){
        const y=(tool==='dig'?4:13)+(i>0&&i<4?tool==='dig'?8:-8:0)
        rect(i*4+1,y,4,19-y,'#9b6444');rect(i*4+1,y,4,3,'#51814a')
      }
    }
    if(tool==='life'||tool==='hunter'){
      stick(4,14,18,10,3.3,tool==='life'?39:9);eye(11,10,5,1,tool==='hunter')
    }
    if(tool==='cut'){
      stick(3,16,7,12,2,36);stick(16,7,20,3,2,36)
      line(9,4,14,17,2,'#c7452c')
    }
    if(tool==='drag'){
      for(let i=0;i<4;i++)dot(3+i*5,i%2?6:10,2,black)
      dot(19,12,5,'#9db6cc',black)
    }
  }
  function draw(canvas,sim,cam,flags,selected,drag){
    const area=surface(canvas),{w,h}=area
    c=area.c
    const s=cam.full?Math.min(w/W,h/H):Math.max(w/W,h/H)*cam.zoom
    unit=s
    const limit=(v,n,shown)=>shown>=n?n/2:Math.max(shown/2,Math.min(n-shown/2,v))
    const mx=limit(cam.x,W,w/s),my=limit(cam.y,H,h/s)
    Object.assign(map,{x:w/2-mx*s,y:h/2+my*s,scale:s,mx,my})
    const X=x=>map.x+x*s,Y=y=>map.y-y*s
    const theme=sim.preset==='cave'?'heavy':sim.preset==='colony'?'ice':'earth'
    const layers=scenery(theme)
    c.imageSmoothingEnabled=false
    const tile=Math.ceil(h*1024/191)
    for(let i=0;i<=4;i++){
      const off=Math.round(-mx*s*[0,.015,.07,.11,.15][i])%tile
      for(let x=off;x<w;x+=tile)c.drawImage(layers[i],x,0,tile,Math.ceil(h*208/191))
      if(i===0)dot(w*.73,h*.217,h*.1,'#fff6b6')
    }
    const ground=Y(0)
    c.save()
    c.beginPath();c.rect(X(0),0,W*s,Math.min(ground,h));c.clip()
    const green=theme==='ice'?'#e4ffff':theme==='heavy'?'#ffc972':'#d7ea68'
    const darkGreen=theme==='ice'?'#6fb3ba':theme==='heavy'?'#ac572b':'#80b94b'
    for(let i=0;i<sim.profile.length;i++){
      const left=X(i*DX),top=Y(sim.profile[i]),bw=s*DX
      if(left>w||left+bw<0)continue
      rect(left,top,bw+.5,ground-top+1,'#684538')
      rect(left,top,bw+.5,.34*s,'#a56842')
      rect(left,top,bw+.5,.15*s,darkGreen)
      rect(left,top,bw+.5,.06*s,green)
      for(let j=0;j<Math.min(30,sim.profile[i]*9);j++){
        const dx=((i*103+j*251)%91)/91
        const dy=((i*197+j*67)%53)/53
        rect(left+dx*bw,top+s*(.19+dy*(sim.profile[i]-.19)),.052*s,.045*s,j%2?'#412f3270':'#ffc88140')
      }
      if(theme==='earth'&&sim.profile[i]>.45){
        for(let j=0;j<3;j++){
          const x=left+(j+.4)*bw/3
          const y=top-((17*i+j*7)%5)*s*.028
          rect(x,y,.035*s,top-y+1,darkGreen)
          if((i+j*11)%7===0)rect(x-.02*s,y-.025*s,.069*s,.064*s,i%2?'#ffca36':'#fffce0')
        }
      }
    }
    for(const ledge of sim.obstacles){
      const x=X(ledge.x-ledge.w/2),y=Y(ledge.y+ledge.h/2)
      rect(x,y,ledge.w*s,ledge.h*s,'#6a4947')
      rect(x,y,ledge.w*s,ledge.h*s*.7,'#98645b')
      rect(x,y,ledge.w*s,.08*s,'#e59968')
    }
    for(const obj of sim.items.values()){
      if(obj.owner)continue
      const p=obj.body.getPosition(),x=X(p.x),y=Y(p.y)
      if(x< -s||x>w+s)continue
      if(obj.kind==='rock'){
        const b=obj.spec
        c.save();c.translate(x,y);c.rotate(-obj.body.getAngle())
        rect(-b.w*s/2,-b.h*s/2,b.w*s,b.h*s,'#334d53')
        rect(-b.w*s/2+2,-b.h*s/2+2,b.w*s-4,b.h*s-5,'#7c9092')
        rect(-b.w*s/2+3,-b.h*s/2+2,b.w*s-7,b.h*s*.17,'#b5c5b8')
        c.restore()
      }else if(obj.kind==='food')apple(x,y,obj.spec.radius*s)
      else{
        const a=at(obj,-.5),b=at(obj,.5)
        stick(X(a.x),Y(a.y),X(b.x),Y(b.y),obj.spec.radius*s,0,true)
      }
    }
    for(const a of sim.people.values()){
      if(flags.rays||a.id===selected&&flags.focus){
        for(const ray of a.rays){
          const {from,to}=ray
          line(X(from.x),Y(from.y),X(to.x),Y(to.y),1.45,ray.hit==='food'?'#b03724b0':'#13202770')
          if(ray.hit)dot(X(to.x),Y(to.y),2.6,'#eaff6d',black,1)
        }
      }
    }
    for(const a of sim.people.values()){
      const g=a.genes,p=a.parts[0].body.getPosition(),x=X(p.x),y=Y(p.y)
      if(a.id===selected){
        for(const part of a.parts){
          const start=at(part,-.5),end=at(part,.5)
          line(X(start.x),Y(start.y),X(end.x),Y(end.y),2*part.spec.radius*s+9,'#fffbb7')
        }
      }
      for(let i=a.parts.length-1;i>=0;i--){
        const part=a.parts[i],start=at(part,-.5),end=at(part,.5)
        stick(X(start.x),Y(start.y),X(end.x),Y(end.y),part.spec.radius*s,g.hue+(part.native?0:22))
      }
      for(const part of a.parts.slice(1)){
        const pv=part.hinge.getAnchorA(),r=Math.max(2.6,part.spec.radius*s*1.06)
        dot(X(pv.x),Y(pv.y),r,part.native?'#fffbc1':'#9cf6ff',black,1.2)
        dot(X(pv.x),Y(pv.y),r*.38,black)
      }
      const r=Math.max(4,.096*s)
      eye(x,y,r,a.dir,g.bite>.48)
      if(flags.labels||a.id===selected){
        c.textAlign='center';c.font='bold 13px Consolas, monospace'
        const label='#'+a.id,tw=c.measureText(label).width+12
        const ly=y-Math.max(33,.49*s)
        rect(x-tw/2,ly-12,tw,21,black)
        rect(x-tw/2+1,ly+6,(tw-2)*Math.min(a.energy/g.fertility,1),3,'#dbf488')
        c.fillStyle='#fff';c.fillText(label,x,ly+2)
      }
    }
    for(const link of sim.links){
      const p=link.hinge.getAnchorA(),x=X(p.x),y=Y(p.y),r=Math.max(4,s*.068)
      c.save();c.translate(x,y);c.rotate(.7854)
      rect(-r-1.4,-r-1.4,r*2+2.8,r*2+2.8,black)
      rect(-r,-r,r*2,r*2,'#ff90c1')
      c.restore()
    }
    if(drag&&drag.obj){
      const p=drag.obj.body.getPosition()
      line(X(p.x),Y(p.y),X(drag.x),Y(drag.y),2,'#183f45')
    }
    c.restore()
    if(ground<h)rect(0,ground,w,h-ground,'#523832')
  }
  function coords(x,y){return {x:(x-map.x)/unit,y:(map.y-y)/unit}}
  return {draw,coords,map,legend}
})()
