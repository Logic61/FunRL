// Inference for the two exported 19 → 32 → 32 → 32 → 1 graph actors.
// Edges are built from live hinges, including new ones. No vertex padding.
'use strict'
globalThis.cortex = (() => {
  const v = (n=32) => new Float64Array(n)
  const weights = {}
  for(const [id,actor] of Object.entries(globalThis.actors)){
    weights[id]=actor.layers.map(l=>({w:l.w.map(row=>Float64Array.from(row)),b:l.b}))
  }
  function linear({w,b}, x){
    const out=v(w.length)
    for(let j=0;j<w.length;j++){
      const r=w[j]
      let s=b[j]
      for(let i=0;i<r.length;i++)s+=x[i]*r[i]
      out[j]=Math.tanh(s)
    }
    return out
  }
  function infer(id,x,parents,cut=false){
    const layers=weights[id]
    let h=x.map(row=>linear(layers[0],row))
    for(let k=1;k<=2;k++){
      const msg=h.map(row=>{const a=v(96);a.set(row);return a})
      if(!cut)for(let i=1;i<h.length;i++){
        const p=parents[i]
        msg[i].set(h[p],32)
        for(let j=0;j<32;j++)msg[p][64+j]+=h[i][j]
      }
      h=msg.map(row=>linear(layers[k],row))
    }
    return h.slice(1).map(row=>linear(layers[3],row)[0])
  }
  function control(a,time,neighbors,clock){
    if(a.parts.length<2)return []
    const direction=a.dir,phase=2*Math.PI*1.7*time+a.phase
    const parents=a.parts.map(p=>p.parent?a.parts.indexOf(p.parent):-1)
    const obs=a.parts.map((p,i)=>{
      const b=p.body,g=p.spec,vel=b.getLinearVelocity()
      const angle=direction>0?b.getAngle():Math.PI-b.getAngle()
      return [
        +!i, g.length*2,g.radius*20,g.friction,g.anchor*2-1,Math.cos(g.angle),Math.sin(g.angle),i?g.torque/8:0,
        Math.sin(angle),Math.cos(angle),+p.touch,Math.max(0,Math.min(2,p.height*3)),
        i?direction*p.hinge.getJointAngle()/g.limit:0,
        direction*(i?p.hinge.getJointSpeed()*.1:b.getAngularVelocity()*.15),
        p.last,i?0:direction*vel.x*.5,i?0:vel.y*.5,
        clock?Math.sin(phase):0,clock?Math.cos(phase):0
      ].map(n=>n>4?4:n< -4?-4:n)
    })
    return infer(a.genes.actor,obs,parents,!neighbors)
  }
  return {infer,control}
})()
