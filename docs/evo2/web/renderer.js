// MuJoCo replay layout: time, COM x/z, then center x/z, body angle and contact per geom.
window.StudioRenderer = (() => {
  const tau = 2 * Math.PI;
  const mix = (a, b, t) => a + (b - a) * t;
  const palettes = {
    earth: ['#60ebc2', '#22514b'], moon: ['#c2afff', '#393751'],
    heavy: ['#ffac77', '#593b33'], ice: ['#87deff', '#22475c'],
    stairs: ['#e5eb87', '#454c31'], quake: ['#ff8f93', '#55343d'],
    gaps: ['#ffae82', '#583443'], hurdles: ['#ffda72', '#564127'],
    boulders: ['#95cfff', '#334962']
  };
  const accent = w => palettes[w][0];
  const duration = clip => clip.frames.at(-1)[0];
  const floor = ({boxes,plane}, x) => boxes.find(b => b[0] <= x && x < b[1])?.[2] ?? plane;

  function sample(clip, t) {
    const frames = clip.frames;
    if (frames.length < 2) return {pose: frames[0], speed: 0};
    const k = Math.min(Math.floor(t / clip.dt), frames.length - 2);
    const a = frames[k], b = frames[k + 1];
    const f = Math.min(1, (t - a[0]) / (b[0] - a[0]));
    const pose = a.map((x, j) => {
      const diff = b[j] - x;
      if (j >= 3 && j % 4 === 1) return x + Math.atan2(Math.sin(diff), Math.cos(diff)) * f;
      if (j >= 3 && j % 4 === 2) return f < .5 ? x : b[j];
      return mix(x, b[j], f);
    });
    return {pose, speed: (b[1] - a[1]) / (b[0] - a[0])};
  }

  function setup(canvas) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dpr = Math.min(2.5, devicePixelRatio || 1);
    const ctx = canvas.getContext('2d');
    if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
      canvas.width = Math.round(w*dpr);
      canvas.height = Math.round(h*dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return {ctx, w, h};
  }

  function circle(c, x, y, r, fill, stroke) {
    c.beginPath(); c.arc(x, y, r, 0, tau);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.stroke(); }
  }

  // Work in screen pixels after mapping the geom centers. The pivot is the
  // local -x end of a rod or box, and the center of a sphere.
  function creature(c, clip, pose, s, X, Y, tiny, lock, ground, limb) {
    const color = accent(clip.world);
    const joints = [];
    const parts = clip.parts.map((p, i) => {
      const j = 3 + 4*i, angle = -pose[j+2];
      return {...p, i, x:X(pose[j]), y:Y(pose[j+1]), angle, touching:pose[j+3],
        r:p.radius*s, l:p.length*s, cx:Math.cos(angle), cy:Math.sin(angle)};
    });
    for (const p of parts) {
      const {x,y,l,r,angle,i,shape,joint_type:kind,cx,cy} = p;
      const hue = i && i === lock ? '#ff7971' : clip.tints?.[i] ??
        (!i ? '#e4f4f2' : i === limb ? '#ffc477' : color);
      c.save(); c.translate(x,y); c.rotate(angle);
      c.beginPath();
      if (shape === 'box') c.rect(-l/2,-r,l,2*r);
      else if (shape === 'sphere') c.arc(0,0,r,0,tau);
      else c.roundRect(-l/2-r,-r,l+2*r,r*2,r);
      const grad = c.createLinearGradient(0,-r,0,r);
      grad.addColorStop(0,hue); grad.addColorStop(.65,hue+'cf'); grad.addColorStop(1,hue+'88');
      c.fillStyle = grad;
      c.strokeStyle = '#0a171b'; c.lineWidth = tiny ? 1.5 : 4;
      c.stroke(); c.fill();
      c.strokeStyle = hue; c.lineWidth = tiny ? .65 : 1.4; c.stroke();
      c.clip();
      if (shape === 'sphere' || kind === 'wheel') {
        const center = -l/2;
        c.strokeStyle = '#12202cbb'; c.lineWidth = Math.max(1,r*.14);
        for (let a=0; a<tau-.1; a+=tau/6) {
          c.beginPath(); c.moveTo(center,0); c.lineTo(center+Math.cos(a)*r*.87,Math.sin(a)*r*.87); c.stroke();
        }
        circle(c,center+r*.75,0,r*.14,'#ffffff');
      }
      if (l > 0) {
        c.fillStyle = '#07202660'; c.fillRect(-l*.24,-r*.12,l*.48,r*.24);
        c.fillStyle = '#09222a80';
        for(let n=0;n<3;n++) c.fillRect(l*.29+n*r*.24,-r,r*.105,2*r);
        if(!tiny) circle(c,l*.43,0,Math.min(3,r*.26),'#132126');
      }
      c.restore();
      if (i) joints.push({x:x-l*cx/2, y:y-l*cy/2, i, kind, angle, r});
    }
    for (const {x,y,i,kind,angle,r} of joints) {
      const active = i === lock;
      const ink = active ? '#ff7971' : kind === 'wheel' ? '#ffc477' : '#effffe';
      const size = tiny ? 2 : Math.min(11,Math.max(4,r*.68));
      c.save(); c.translate(x,y); c.rotate(angle);
      c.lineWidth = tiny ? .8 : 1.6;
      circle(c,0,0,size,'#102128',ink);
      c.strokeStyle = ink;
      if (kind === 'hinge') circle(c,0,0,size*.4,ink);
      else if (kind === 'wheel') {
        for (let j=0;j<4;j++) {
          c.rotate(tau/4); c.beginPath(); c.moveTo(0,0); c.lineTo(0,size*.75); c.stroke();
        }
      } else if (kind === 'spring') {
        c.beginPath(); c.moveTo(-size*.7,0); c.lineTo(-size*.3,-size*.5);
        c.lineTo(size*.3,size*.5); c.lineTo(size*.7,0); c.stroke();
      } else {
        c.rotate(Math.PI/4); c.fillStyle = ink; c.fillRect(-size*.42,-size*.42,size*.84,size*.84);
      }
      c.restore();
    }
    if (tiny) return joints;
    // Contacts are recorded per geom. Approximate the contact location on
    // the visible outline, including vertical stair faces.
    for (const p of parts.filter(p => p.touching)) {
      const {x,y,l,r,cx,cy} = p;
      let gap = Infinity, hit;
      for (const [a,b] of [[-1,-1],[-1,1],[1,1],[1,-1]]) {
        const box = p.shape === 'box';
        const px = x + a*l*cx/2 - (box ? b*r*cy : 0);
        const py = y + a*l*cy/2 + (box ? b*r*cx : r);
        const dx = pose[3+4*p.i] + (px-x)/s;
        const d = Math.abs(py - Y(floor(ground,dx)));
        if (d < gap) { gap = d; hit = [px,py]; }
      }
      if (gap > Math.max(5, .04*s)) continue;
      const [px,py] = hit;
      for(let i=0;i<6;i++) {
        const t=(pose[0]*5+i*.38)%1;
        circle(c,px+(i-2.5)*t*8,py-Math.sin(t*2.8)*(4+i%3*4),1.8-t,'#ffd58c');
      }
    }
    return joints;
  }

  function thumb(canvas, clip) {
    const {ctx:c,w,h}=setup(canvas);
    if (!w || !h) return;
    const p=clip.frames[0];
    let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
    clip.parts.forEach((part,i)=>{
      const j=3+i*4, x=p[j], z=p[j+1], a=p[j+2];
      const dx=Math.abs(Math.cos(a))*part.length/2+part.radius;
      const dz=Math.abs(Math.sin(a))*part.length/2+part.radius;
      left=Math.min(left,x-dx);right=Math.max(right,x+dx);
      bottom=Math.min(bottom,z-dz);top=Math.max(top,z+dz);
    });
    const s=.79*Math.min(w/(right-left),h/(top-bottom));
    creature(c,clip,p,s,x=>w/2+s*(x-(left+right)/2),z=>h/2-s*(z-(top+bottom)/2),true);
  }

  // A screen-space contour backdrop. Only the solid foreground is collision terrain.
  function backdrop(c,w,h,world) {
    const [color,low]=palettes[world];
    const grad=c.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#10171f'); grad.addColorStop(.85,low); grad.addColorStop(1,'#10191c');
    c.fillStyle=grad; c.fillRect(0,0,w,h);
    const radius=Math.min(w*.13,h*.27);
    const sun=c.createLinearGradient(0,.08*h,0,h*.65);
    sun.addColorStop(0,color+'17'); sun.addColorStop(1,color+'00');
    c.lineWidth=1;circle(c,.785*w,h*.382,radius,sun,color+'16');
    c.save();c.translate(.785*w,.382*h);c.rotate(-.32);
    c.strokeStyle=color+'29';c.beginPath();c.ellipse(0,0,radius*1.48,radius*.235,0,0,tau);c.stroke();
    c.restore();
    for(let i=0;i<w*.12;i++) {
      const x=(i*237.19)%w, y=((i*i+3)*129.42)%(h*.67);
      circle(c,x,y,i%4===0?1:.6,color+'55');
    }
    for(let k=0;k<27;k++) {
      c.beginPath();
      for(let x=0;x<=w+4;x+=4) {
        const u=x/w*8+k*.028;
        const y=h*(.58+k*.012+(.066*Math.sin(1.57*u-1.92)+.039*Math.cos(3.4*u)
          +.01*Math.cos(11*u)+.007*Math.sin(19*u))*(1-k/33));
        c.lineTo(x,y);
      }
      c.strokeStyle=color+'21';c.lineWidth=.85;c.stroke();
    }
  }

  function obstacles(c,world,boxes,X,Y,w) {
    for(const [a,b,top] of boxes) {
      const x=X(a), right=X(b), y=Y(top), width=right-x, height=Y(0)-y;
      if(right<0 || x>w) continue;
      if(world==='gaps') {
        for(const [edge,dir] of [[x,1],[right,-1]]) {
          c.save(); c.translate(edge,y); c.scale(dir,1);
          c.fillStyle='#ff734f'; c.fillRect(0,0,2,26);
          for(let k=0;k<3;k++) {
            c.fillStyle='#ffd17c';c.beginPath();
            const u=3+k*7;
            c.moveTo(u,1);c.lineTo(u+4,1);c.lineTo(u,8);c.lineTo(u-4,8);c.fill();
          }
          c.restore();
        }
      } else if(world==='hurdles') {
        c.save();c.beginPath();c.rect(x,y,width,height);c.clip();
        c.fillStyle='#923e24';c.fillRect(x,y,width,height);
        c.lineWidth=5;c.strokeStyle='#f28c41';c.beginPath();
        for(let k=0;k<height+width;k+=13) {
          c.moveTo(x,y+k);c.lineTo(right,y+k-width);
        }
        c.stroke();c.fillStyle='#ffe399';c.fillRect(x,y,width,4);c.restore();
      } else if(world==='boulders') {
        const mid=x+width*(.35+.14*Math.sin(a*23));
        c.fillStyle='#334d68';c.fillRect(x,y,width,height);
        c.fillStyle='#496987';c.beginPath();c.moveTo(x,y);
        c.lineTo(mid,y+height*.3);c.lineTo(x,Y(0));c.fill();
        c.fillStyle='#24394f';c.beginPath();c.moveTo(mid,y+height*.3);
        c.lineTo(right,y);c.lineTo(right,Y(0));c.fill();
        c.fillStyle='#a5cdeb';c.fillRect(x,y,width,Math.min(3,height*.3));
      }
    }
  }

  function viewer(canvas,clip,lock,limb) {
    const ground=window.EVO2_DATA.worlds[clip.world], {boxes,plane}=ground;
    const course=['gaps','boulders','hurdles'].includes(clip.world);
    const bg=document.createElement('canvas');
    // A symmetric time window makes camera tracking reproducible after a seek.
    const track=clip.frames.map((frame,i)=>{
      const nearby=clip.frames.slice(Math.max(0,i-4),i+5);
      return [1,2].map(axis=>nearby.reduce((sum,p)=>sum+p[axis],0)/nearby.length);
    });
    let joints=[];
    let extent=.32;
    for(const pose of clip.frames) clip.parts.forEach((p,i)=>{
      const j=3+4*i;
      extent=Math.max(extent,Math.hypot(pose[j]-pose[1],pose[j+1]-pose[2])+p.length/2+p.radius);
    });
    function draw(time) {
      const {pose,speed}=sample(clip,Math.min(time,duration(clip)));
      const {ctx:c,w,h}=setup(canvas);
      if(!w||!h) return;
      if(bg.width!==canvas.width||bg.height!==canvas.height) {
        bg.width=canvas.width; bg.height=canvas.height;
        const b=bg.getContext('2d');b.scale(bg.width/w,bg.height/h);backdrop(b,w,h,clip.world);
      }
      c.drawImage(bg,0,0,w,h);
      const s=Math.min(w/(extent*3.1),h/(extent*2.85),h*1.1,course?w/4.8:Infinity);
      const tick=Math.min(time/clip.dt,track.length-1);
      const [x,z]=track[Math.floor(tick)].map((v,i)=>
        mix(v,track[Math.ceil(tick)][i],tick%1));
      const focus=course ? .37 : .46;
      const X=a=>focus*w+(a-x)*s;
      const Y=b=>h*.60+(z-b)*s;
      const left=Math.floor(x-w/s),right=Math.ceil(x+w/s);
      c.strokeStyle='#c3f6ff0c';c.lineWidth=1;
      const grid=s<110?1:s<220?.5:.25;
      c.beginPath();
      for(let i=left;i<right;i+=grid){c.moveTo(X(i),0);c.lineTo(X(i),h);}
      for(let y=Y(0)%(s*grid);y<h;y+=s*grid){c.moveTo(0,y);c.lineTo(w,y);}
      c.stroke();
      const color=accent(clip.world);
      if(plane<0) {
        const pit=c.createLinearGradient(0,Y(0),0,Y(plane));
        pit.addColorStop(0,'#211926');pit.addColorStop(.45,'#070810');pit.addColorStop(1,'#030409');
        c.fillStyle=pit;c.fillRect(0,Y(0),w,Y(plane)-Y(0));
      }
      c.beginPath();c.moveTo(0,Y(floor(ground,x-focus*w/s)));
      let height=plane,end=-Infinity;
      for (const [a,b,top] of boxes) {
        if(X(b)<0 || X(a)>w) continue;
        if(a>end) { if(end!==-Infinity)c.lineTo(X(end),Y(plane)); height=plane; }
        if(X(a)>=0){c.lineTo(X(a),Y(height));c.lineTo(X(a),Y(top));}
        c.lineTo(X(b),Y(top));height=top;end=b;
      }
      if(end!==-Infinity)c.lineTo(X(end),Y(plane));
      c.lineTo(w,Y(plane));c.lineTo(w,h);c.lineTo(0,h);c.closePath();
      c.fillStyle='#0e191e';c.fill(); c.strokeStyle=color+'a0';c.lineWidth=1.55;c.stroke();
      c.save();c.clip();c.strokeStyle=color+'12';c.lineWidth=1;
      c.beginPath();
      for(let i=-h-(x*s%10);i<w+h;i+=10){c.moveTo(i,h);c.lineTo(i+h,0);}
      c.stroke();c.restore();
      if(course)obstacles(c,clip.world,boxes,X,Y,w);
      c.font='11px Consolas,monospace'; c.textAlign='center';
      for(let i=left;i<=right;i++){
        const px=X(i), py=Y(floor(ground,i));
        c.fillStyle=color+'a0';c.fillRect(px,py,1,8);
        if (s>=45 || i%Math.ceil(45/s)===0) c.fillText(i+' m',px,py+23);
      }
      joints=creature(c,clip,pose,s,X,Y,false,lock,ground,limb);
      return {distance:pose[1]-clip.frames[0][1],speed};
    }
    function hit(x,y) {
      return joints.filter(j=>Math.hypot(x-j.x,y-j.y)<16)
        .sort((a,b)=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y))[0]?.i;
    }
    return {draw,hit};
  }
  return {viewer,thumb,accent,duration,sample};
})();
