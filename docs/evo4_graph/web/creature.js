'use strict';

const data = window.GRAPH_EVO;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const tau = 2 * Math.PI;
const fieldCanvas = document.createElement('canvas');
const layer = fieldCanvas.getContext('2d');

function decode(r, ticks=r.stats.ticks) {
  const bytes = Uint8Array.from(atob(r.frames), ch => ch.charCodeAt(0));
  const buffer = new DataView(bytes.buffer);
  const n = r.nodes.length;
  const degrees = Array(n).fill(0);
  for (const {u,v} of r.edges) { degrees[u]++; degrees[v]++; }
  let airborne = 0;
  return Array.from({length:ticks + 1}, (_, k) => {
    const get = j => buffer.getInt32(4 * (k * r.stride + j), true) / data.scale;
    const nodes = r.nodes.map((node, i) => ({
      ...node, degree:degrees[i], x:get(3+i*3), y:get(4+i*3), contact:get(5+i*3)
    }));
    const strain = r.edges.map((e,i) => get(3+3*n+i));
    const contacts = nodes.reduce((sum,p) => sum + p.contact, 0);
    if (k && !contacts) airborne++;
    return {x:get(0), y:get(1), angle:get(2), nodes, strain, contacts,
      air:k ? 100*airborne/k : 0, speed:k ? (get(0)-get(-r.stride))/data.dt : 0};
  });
}

function line(c, a, b, color, weight = 1) {
  c.strokeStyle = color;
  c.lineWidth = weight;
  c.beginPath();
  c.moveTo(a.x,a.y);
  c.lineTo(b.x,b.y);
  c.stroke();
}
function oval(c,x,y,r,color,h=r) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x,y,r,h,0,0,tau);
  c.fill();
}
function ramp(g,...colors) {
  colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color));
  return g;
}
function glow(c,x,y,r,color,h=r) {
  c.save();
  c.translate(x,y);
  c.scale(1,h/r);
  oval(c,0,0,r,ramp(c.createRadialGradient(0,0,0,0,0,r),color,color.slice(0,7)+'00'));
  c.restore();
}

// Compact radial kernels in a local bounding box. A zero-length capsule is
// a node. The projected distance limits the field to real graph segments.
let density = new Float32Array(0), pixels;
function skin(c, nodes, edges, unit, xray) {
  const left = Math.floor(Math.min(...nodes.map(p=>p.x))-1.4*unit)-2;
  const top = Math.floor(Math.min(...nodes.map(p=>p.y))-1.4*unit)-2;
  const w = Math.ceil(Math.max(...nodes.map(p=>p.x))-left+1.4*unit)+2;
  const h = Math.ceil(Math.max(...nodes.map(p=>p.y))-top+1.4*unit)+2;
  if (density.length < w*h) {
    fieldCanvas.width = fieldCanvas.height = Math.ceil(Math.sqrt(w*h)*1.4);
    density = new Float32Array(fieldCanvas.width*fieldCanvas.height);
  }
  if (w > fieldCanvas.width) fieldCanvas.width = w;
  if (h > fieldCanvas.height) fieldCanvas.height = h;
  if (!pixels || pixels.width !== w || pixels.height !== h) pixels = layer.createImageData(w,h);
  density.fill(0,0,w*h);
  const f = density;
  function capsule(a,b,ra,rb,pinch) {
    const ax = a.x-left, ay = a.y-top, dx = b.x-a.x, dy = b.y-a.y;
    const inv = 1 / (dx*dx + dy*dy || 1);
    const pad = Math.max(ra,rb);
    const x0 = Math.max(1,Math.floor(ax+Math.min(0,dx)-pad));
    const x1 = Math.min(w-1,ax+Math.max(0,dx)+pad);
    const y0 = Math.max(1,Math.floor(ay+Math.min(0,dy)-pad));
    const y1 = Math.min(h-1,ay+Math.max(0,dy)+pad);
    for (let y=y0;y<y1;y++) {
      for (let x=x0;x<x1;x++) {
        const t = clamp(((x-ax)*dx+(y-ay)*dy)*inv);
        const u = x-ax-t*dx, v = y-ay-t*dy;
        const radius = lerp(ra,rb,t)*(1-pinch*t*(1-t));
        const s = 1-(u*u+v*v)/(radius*radius);
        if (s>0) f[y*w+x] += s*s*s;
      }
    }
  }
  for (const p of nodes) {
    const r = unit*(p===nodes[data.head] ? .53+1.75*p.radius : .23+1.65*p.radius);
    capsule(p,p,r,r,0);
  }
  for (const e of edges) {
    const a = nodes[e.u], b = nodes[e.v];
    const slender = clamp((e.rest-1.8)/1.8);
    const radius = p => unit*(.25+1.26*p.radius)*(1-.27*slender);
    capsule(a,b,radius(a),radius(b),.3+.48*slender);
  }

  // Compress the cosmetic skin at solid ground. A rounded distance to
  // the nearest ledge leaves tissue free to hang over the edge of a pit.
  if (c===ctx && top+h>floor-unit*.65) {
    for (let x=1;x<w-1;x++) {
      const wx=camera+(left+x-width*.46)/unit;
      const gap=world.gaps.find(([a,b])=>wx>a && wx<b);
      const side=gap ? Math.min(wx-gap[0],gap[1]-wx) : 0;
      if (side>.65) continue;
      for (let y=Math.max(1,Math.floor(floor-top-unit*.65));y<h-1;y++) {
        const i=y*w+x;
        if (f[i]===0) continue;
        const up=(floor-top-y)/unit;
        const dist=gap ? Math.hypot(side,Math.max(0,up)) : up;
        const wall=Math.max(0,.24+3.5*dist+6*Math.max(0,dist)**2);
        const blend=clamp(1-Math.abs(f[i]-wall)/.4);
        f[i]=Math.min(f[i],wall)-.1*blend*blend;
      }
    }
  }

  // Treat the density gradient as the normal of a convex translucent film.
  // Warm backlighting, cool lower edge and a narrow wet specular lobe.
  const out = pixels.data;
  for (let i=0;i<w*h;i++) {
    const d = f[i], j = i*4;
    if (d<.18) { out[j+3]=0; continue; }
    const gx = (f[i-1]-f[i+1])*unit, gy = (f[i-w]-f[i+w])*unit;
    const gz = 1.4 + Math.min(d,4)*2.8;
    const inv = 1/Math.sqrt(gx*gx+gy*gy+gz*gz);
    const nx = gx*inv, ny = gy*inv, nz = gz*inv;
    const light = clamp(.48-.34*nx-.58*ny+.12*nz);
    const rim = clamp(1-Math.abs(d-.26)*4.8);
    const spec = clamp(-.36*nx-.69*ny+.627*nz);
    const cube = spec*spec*spec;
    const ninth = cube*cube*cube;
    const gloss = ninth*ninth*ninth;
    const highlight = gloss*.85+rim*(.48+.39*light);
    const depth = clamp(d/3);
    out[j] = 213+43*light+34*rim+55*highlight;
    out[j+1] = 42+106*light+30*depth+136*highlight;
    out[j+2] = 61+20*light+41*(1-light)*(1-light)+135*highlight;
    out[j+3] = clamp((d-.18)*unit*.27)*(xray ? 30+rim*100 : 236+18*depth);
  }
  layer.putImageData(pixels,0,0);
  c.drawImage(fieldCanvas,0,0,w,h,left,top,w,h);
}

function face(c,p,r,vx,vy,t) {
  const blink = 1-.92*clamp(1-Math.abs((t+.5)%2.75-1.375)*14);
  for (const side of [-1,1]) {
    c.save();
    c.translate(p.x+side*r*.86,p.y-r*(.20+side*.11));
    c.scale(side===1 ? 1 : .92,blink);
    oval(c,0,r*.12,r*1.08,'#a4384377');
    oval(c,0,0,r,ramp(c.createLinearGradient(0,-r,0,r),'#fffef4','#fffdf5','#ffcfbd'));
    const x = r*.34*Math.tanh(vx/4), y = -r*.26*Math.tanh(vy/4);
    oval(c,x,y,r*.58,'#2a1728',r*.66);
    oval(c,x-r*.16,y-r*.26,r*.19,'#fffff8');
    oval(c,x+r*.23,y+r*.14,r*.075,'#ffded0');
    c.restore();
  }
}

function hinges(c, joints, nodes, unit) {
  c.save();
  c.strokeStyle='#edacff';
  c.shadowColor='#bc55ff';
  c.shadowBlur=5;
  for (const h of joints) {
    if (!h.amp) continue;
    const a=nodes[h.i], p=nodes[h.j], b=nodes[h.k];
    const start=Math.atan2(a.y-p.y,a.x-p.x);
    const end=Math.atan2(b.y-p.y,b.x-p.x);
    // Canvas y runs down. With 3+ rays the cyclic sector is counterclockwise,
    // even for a reflex angle. A knee takes the short arc between its rays.
    const ccw=p.degree>2 || Math.sin(end-start)<0;
    const rad=p.radius*unit+Math.max(7,.135*unit);
    c.beginPath();
    c.arc(p.x,p.y,rad,start,end,ccw);
    c.lineWidth=1.6+2*h.amp;
    c.stroke();
    oval(c,p.x+Math.cos(end)*rad,p.y+Math.sin(end)*rad,2.2,'#fff1ff');
  }
  c.restore();
}

function halo(c,p,unit,t,jelly) {
  const clearance=(floor-p.y)/unit-p.radius;
  const low=clearance<warningHeight;
  const pulse=low ? .5+.5*Math.sin(12*t) : 0;
  const radius=unit*(jelly ? .43+1.4*p.radius : p.radius)+5+3*pulse;
  const color=low ? '#ffbd50' : '#8efde3';
  c.save();
  c.shadowColor=color;
  c.shadowBlur=low ? 9+8*pulse : 5;
  c.strokeStyle=color;
  c.globalAlpha=low ? .65+.35*pulse : jelly ? .33 : .86;
  c.lineWidth=low ? 2.5 : 1.4;
  c.beginPath();
  c.arc(p.x,p.y,radius,0,tau);
  c.stroke();
  if (!jelly) {
    c.beginPath();
    c.arc(p.x,p.y,radius+3,-2.2,-.94);
    c.stroke();
  }
  c.restore();
}

function body(c,r,frame,unit,style,t,vx,vy,showEyes) {
  const {nodes,strain} = frame, jelly = style==='jelly', xray = style==='xray';
  c.save();
  c.lineCap='round';
  if (jelly || xray) skin(c,nodes,r.edges,unit,xray);
  for (const [i,e] of r.edges.entries()) {
    const a = nodes[e.u], b = nodes[e.v];
    const muscle = e.kind===2, strength = clamp(Math.abs(strain[i])*4);
    const color = ['#ffb549','#fff6db',strain[i]<0?'#ff536e':'#3ae6ff'][e.kind];
    if (jelly) {
      c.globalAlpha = muscle ? .08+strength*.15 : .09;
      line(c,a,b,muscle && strain[i]<0 ? '#ad2048' : '#fff9ba',unit*(.08+.12*strength));
      c.globalAlpha = 1;
    } else if (xray) {
      c.shadowColor=color;
      c.shadowBlur=muscle ? 4+12*strength : 0;
      const weight = muscle ? 3+5*strength : e.kind===1 ? 4 : 2;
      line(c,a,b,color,weight);
      c.shadowBlur=0;
      if (muscle) line(c,a,b,'#fffc',1);
    } else {
      line(c,a,b,muscle ? '#63efdd' : '#bdccde',muscle ? 2.3 : 1.5);
    }
  }
  for (const [i,p] of nodes.entries()) {
    const rad = p.radius*unit;
    if (jelly) {
      for (let j=0;j<3;j++) {
        const a = i*14+j*2+t*.7;
        oval(c,p.x+rad*.72*Math.sin(a),p.y+rad*.7*Math.cos(a),rad*(.055+.03*j),'#fffcca55');
      }
    } else {
      const center = p.contact ? '#ffbc5a' : xray ? '#fff6dc' : '#8ffff0';
      oval(c,p.x,p.y,rad,'#0a202cce');
      c.strokeStyle=center;
      c.lineWidth=p.contact ? 3 : 1.5;
      c.stroke();
      oval(c,p.x,p.y,rad*.32,center);
      if (xray) {
        c.beginPath();
        c.arc(p.x,p.y,rad+4,Math.PI*.5-p.friction*1.7,Math.PI*.5+p.friction*1.7);
        c.strokeStyle=p.contact?'#ffb64d':'#77e5fc';
        c.lineWidth=2;
        c.stroke();
      }
    }
  }
  if (!jelly) hinges(c,r.hinges,nodes,unit);
  const p=nodes[data.head];
  if (c===ctx) halo(c,p,unit,t,jelly);
  if (jelly && showEyes) {
    face(c,p,Math.max(3,unit*(.15+.59*p.radius)),vx,vy,t);
  }
  c.restore();
}

