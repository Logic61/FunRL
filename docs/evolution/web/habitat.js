// A side-view habitat. The same simulation runs in Node for experiments and in Canvas.
'use strict'
globalThis.Habitat = (()=>{
  const {World,Vec2:V,Box,Circle,RevoluteJoint}=globalThis.planck
  const W=21,H=8.4,DX=.5,HZ=60,MAX_POP=34,MAX_RODS=7
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
  const xy=p=>({x:p.x,y:p.y})
  const at=(p,d)=>p.body.getWorldPoint(V(p.spec.length*d,0))
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const clean=x=>Math.atan2(Math.sin(x),Math.cos(x))
  const knobs={
    size:[.75,1.35],power:[.45,1.5],gain:[.4,1.45],bias:[-.4,.4],grip:[-1,1],
    release:[-1,1],social:[-1,1],share:[0,1],loyalty:[-1,1],bite:[0,1],
    view:[-.9,.9],focus:[1,5],scan:[0,1.6],response:[-1,1],mount:[0,1],
    friction:[.45,1.4],fertility:[84,145],stamina:[55,155]
  }
  const defaults={gravity:9.81,food:1.6,mutation:.16,vision:true,assembly:true,
    society:true,clock:true,messages:true,exchange:1,erosion:true}
  class Habitat{
    constructor(seed=61,preset='valley',empty=false){
      this.seed=this.rng=seed>>>0
      this.preset=preset
      this.options={...defaults}
      this.world=new World(V(0,-this.options.gravity))
      this.tick=0;this.serial=0;this.nextId=0;this.foodMeter=0
      this.people=new Map();this.items=new Map();this.links=[];this.events=[];this.family={}
      this.stats={births:0,deaths:0,eaten:0,adopted:0,shed:0,unions:0,splits:0,shared:0,stolen:0,worn:0,adoptionsByOther:0}
      this.profile=[];this.terrain=[];this.footprints=new Array(W/DX).fill(0);this.obstacles=[]
      this.wall(-.2,H/2,.4,H+2)
      this.wall(W+.2,H/2,.4,H+2)
      this.wall(W/2,H+.25,W+1,.5)
      this.wall(W/2,-.15,W+1,.3)
      if(!empty)this.populate()
    }
    get time(){return this.tick/HZ}
    rand(){
      this.rng=(Math.imul(1664525,this.rng)+1013904223)>>>0
      return this.rng/4294967296
    }
    range(l,h){return l+(h-l)*this.rand()}
    wall(x,y,w,h,kind='wall'){
      const b=this.world.createBody({position:V(x,y)})
      b.createFixture(Box(w/2,h/2),{friction:.78})
      const obj={body:b,kind,x,y,w,h}
      b.setUserData(obj)
      return obj
    }
    ledge(x,y,w,h){
      this.obstacles.push(this.wall(x,y,w,h,'ledge'))
    }
    floor(i,h){
      if(i<0||i>=W/DX)return
      h=clamp(h,.15,5.5)
      if(this.terrain[i])this.world.destroyBody(this.terrain[i].body)
      this.profile[i]=h
      const tile=this.wall((i+.5)*DX,h/2,DX,h,'soil')
      tile.cell=i
      this.terrain[i]=tile
      this.footprints[i]=0
    }
    level(x){return this.profile[clamp(Math.floor(x/DX),0,this.profile.length-1)]}
    setGravity(g){
      this.options.gravity=g
      this.world.setGravity(V(0,-g))
      for(const obj of this.items.values())obj.body.setAwake(true)
    }
    event(type,a,b=0,n=0){
      this.events.unshift({type,t:this.time,a:a.id,b,n})
      if(this.events.length>36)this.events.pop()
    }
    populate(){
      const mode=this.preset
      for(let i=0;i<W/DX;i++){
        const x=DX*(i+.5)
        let h=1.15
        if(mode==='valley')h+=.14*Math.round(2*Math.cos(x*.92)+Math.sin(x*1.7))
        if(mode==='cave')h+=x>8&&x<11?-.9:Math.floor(3*Math.sin(x*.9))*.16
        if(mode==='lab')h+=x>9&&x<10.5?-.92:0
        if(mode==='colony')h+=.1*Math.round(3*Math.cos(x*.55))
        this.floor(i,h)
      }
      if(mode==='cave'){
        this.ledge(5,2.75,3.6,.52)
        this.ledge(16,2.35,3.5,.5)
        this.ledge(11.9,2.08,.65,1.05)
      }
      if(mode==='lab')this.ledge(15,2.45,4.2,.42)
      const num={valley:11,cave:9,colony:18,lab:4}[mode]
      for(let i=0;i<num;i++){
        const x=W*(i+.54)/num
        this.spawn(x,this.level(x)+.98,this.genes(),0,72,i%2?-1:1)
      }
      for(let i=0;i<(mode==='lab'?22:14);i++){
        const x=this.range(.5,W-.5)
        this.rod(x,this.level(x)+this.range(.35,1.9),this.range(-1,1))
      }
      for(let i=0;i<5;i++){
        const x=this.range(.4,W-.4)
        this.rock(x,this.level(x)+1.75)
      }
      for(let i=0;i<22;i++)this.fruit(.65+i*.93,this.range(2.5,4.1))
      this.timeline()
    }
    genes(){
      const s=this.preset==='colony',lab=this.preset==='lab'
      const actor=this.rand()<.5?11:43
      return {actor,native:s?1:lab?2:this.rand()<.5?2:actors[actor].bones.length,
        hue:Math.floor(this.range(0,360)),size:this.range(.9,1.16),power:this.range(.8,1.1),
        gain:this.range(.85,1.12),bias:this.range(-.1,.1),friction:this.range(.8,1.2),
        grip:this.range(lab?.45:-.25,.95),release:this.range(-.6,.45),
        social:this.range(s?.45:-.28,1),share:this.rand(),loyalty:this.range(-.45,.8),
        bite:this.rand()<.1?.62:0,eyes:Math.floor(this.range(0,5)),view:this.range(-.65,.45),
        focus:this.range(1.5,4),scan:this.range(0,.9),response:this.range(-.85,1),
        mount:this.rand(),fertility:this.range(92,120),stamina:this.range(76,126)}
    }
    mutate(parent){
      const g={...parent},m=this.options.mutation
      for(const [k,[lo,hi]] of Object.entries(knobs)){
        if(this.rand()<m)g[k]=clamp(g[k]+this.range(-.19,.19)*(hi-lo),lo,hi)
      }
      if(this.rand()<m)g.hue=(g.hue+this.range(-18,18)+360)%360
      if(this.rand()<m)g.eyes=clamp(g.eyes+(this.rand()<.5?1:-1),0,7)
      if(this.rand()<m*.2)g.actor=g.actor===11?43:11
      if(this.rand()<m)g.native+=this.rand()<.5?1:-1
      g.native=clamp(g.native,1,actors[g.actor].bones.length)
      return g
    }
    makeAgent(genes,energy,dir,parent=0){
      const id=++this.nextId,gen=parent?this.family[parent].gen+1:0
      const a={id,gen,parent,genes,energy,dir,phase:this.range(0,2*Math.PI),born:this.time,
        lastGrip:-5,lastLink:-5,lastBite:-5,received:0,given:0,children:0,food:0,
        parts:[],rays:[],vision:0}
      this.people.set(id,a)
      this.family[id]={parent,gen,born:this.time,hue:genes.hue}
      return a
    }
    spawn(x,y,genes=this.genes(),parent=0,energy=72,dir=this.rand()<.5?1:-1){
      if(this.people.size>=MAX_POP)return null
      const a=this.makeAgent(genes,energy,dir,parent)
      x=clamp(x,.95,W-.95);y=clamp(y,this.level(x)+.72,H-1.25)
      const source=actors[genes.actor].bones
      for(let i=0;i<genes.native;i++){
        const base=source[i]
        const spec={...base,length:base.length*genes.size,radius:base.radius*genes.size,
          friction:base.friction*genes.friction}
        const parent=a.parts[base.parent]
        const angle=parent?parent.body.getAngle()+dir*base.angle:dir<0?Math.PI:0
        const origin=parent?at(parent,base.anchor-.5):V(x-dir*spec.length/2,y)
        const p=this.rod(origin.x+.5*spec.length*Math.cos(angle),origin.y+.5*spec.length*Math.sin(angle),angle,spec)
        p.owner=a;p.native=true;a.parts.push(p)
        if(parent)this.joint(parent,p,origin)
      }
      return a
    }
    item(kind,x,y,angle,spec,id=++this.serial){
      const body=this.world.createDynamicBody({position:V(x,y),angle,angularDamping:.06,linearDamping:.025})
      const obj={id,kind,body,spec,born:this.time}
      body.setUserData(obj);this.items.set(id,obj)
      if(kind==='rod'){
        const {length:l,radius:r,friction}=spec
        const material={density:12,friction,restitution:.015}
        body.createFixture(Box(l/2,r),material)
        for(const sign of [-1,1])body.createFixture(Circle(V(sign*l/2,0),r),material)
        Object.assign(obj,{owner:null,parent:null,hinge:null,last:0,touch:false,height:0,
          native:false,from:0,since:this.time})
      }else if(kind==='food'){
        body.createFixture(Circle(spec.radius),{density:.24,friction:.86,restitution:.1})
      }else{
        body.createFixture(Box(spec.w/2,spec.h/2),{density:spec.density,friction:.85})
      }
      return obj
    }
    rod(x,y,angle=0,spec){
      return this.item('rod',x,y,angle,spec||{length:this.range(.3,.91),radius:.04,
        friction:.78,anchor:1,angle:0,torque:this.range(2.2,6),limit:1.18})
    }
    rock(x,y){
      return this.item('rock',x,y,0,{w:this.range(.3,.64),h:this.range(.25,.55),density:6})
    }
    fruit(x,y){
      return this.item('food',x,y,0,{radius:.094,value:this.range(14,23)})
    }
    erase(p){
      this.items.delete(p.id)
      this.world.destroyBody(p.body)
    }
    hinge(a,b,point,def,opts){
      const anchors=def||{localAnchorA:a.body.getLocalPoint(point),localAnchorB:b.body.getLocalPoint(point),
        referenceAngle:b.body.getAngle()-a.body.getAngle()}
      return this.world.createJoint(new RevoluteJoint({...anchors,bodyA:a.body,bodyB:b.body,...opts}))
    }
    joint(p,q,point,def=null){
      q.parent=p
      q.hinge=this.hinge(p,q,point,def,{enableLimit:true,lowerAngle:-q.spec.limit,upperAngle:q.spec.limit,
        enableMotor:true,maxMotorTorque:q.spec.torque*q.owner.genes.power})
    }
    adopt(p,q,point){
      const a=p.owner
      if(!a||q.owner||a.parts.length>=MAX_RODS)return false
      const anchor=clamp(p.body.getLocalPoint(point).x/p.spec.length+.5,0,1)
      q.spec={...q.spec,anchor,angle:clean(q.body.getAngle()-p.body.getAngle())*a.dir,limit:1.17}
      q.owner=a;q.native=false;q.since=this.time;q.last=0
      a.parts.push(q);a.lastGrip=this.time
      this.joint(p,q,point)
      this.stats.adopted++
      if(q.from&&q.from!==a.id)this.stats.adoptionsByOther++
      this.event('grip',a,q.from,q.id)
      return true
    }
    shed(p){
      const a=p.owner
      if(!a||!p.parent||a.parts.some(q=>q.parent===p))return false
      for(const l of [...this.links])if(l.p===p||l.q===p)this.unlink(l)
      this.world.destroyJoint(p.hinge)
      a.parts.splice(a.parts.indexOf(p),1)
      a.lastGrip=this.time
      Object.assign(p,{owner:null,parent:null,hinge:null,from:a.id,native:false,since:this.time})
      this.event('drop',a,0,p.id);this.stats.shed++
      return true
    }
    bonds(a){return this.links.filter(l=>l.a===a||l.b===a)}
    connect(p,q,point,def=null){
      const a=p.owner,b=q.owner
      if(!a||!b||a===b||this.links.some(l=>(l.a===a&&l.b===b)||(l.a===b&&l.b===a)))return
      const l={a,b,p,q,born:this.time,hinge:this.hinge(p,q,point,def,this.linkOptions())}
      this.links.push(l)
      a.lastLink=b.lastLink=this.time
      this.stats.unions++;this.event('join',a,b.id)
      return l
    }
    unlink(l){
      this.world.destroyJoint(l.hinge)
      this.links.splice(this.links.indexOf(l),1)
      l.a.lastLink=l.b.lastLink=this.time
      this.stats.splits++;this.event('split',l.a,l.b.id)
    }
    linkOptions(){
      return {enableMotor:true,enableLimit:true,lowerAngle:-1.5,upperAngle:1.5,
        maxMotorTorque:2.3,collideConnected:false}
    }
    driveLink(l){
      // Two independent proposals, weighted by each partner's muscle investment.
      const {a,b,hinge:h}=l
      const urge=c=>Math.sin(2*Math.PI*1.7*this.time+c.phase)*(.72*(+this.options.clock))
        +c.genes.response*c.vision+c.genes.bias+.24*Math.tanh(c.parts[0].body.getAngularVelocity())
      const weight=a.genes.power/(a.genes.power+b.genes.power)
      const target=weight*urge(a)-(1-weight)*urge(b)
      h.setMotorSpeed(clamp(9*(target-h.getJointAngle()),-9,9))
      const work=Math.abs(h.getMotorTorque(HZ)*h.getJointSpeed())*.012/HZ
      a.energy-=work*weight;b.energy-=work*(1-weight)
    }
    die(a){
      for(const l of this.bonds(a))this.unlink(l)
      for(const q of a.parts){
        if(q.hinge)this.world.destroyJoint(q.hinge)
        Object.assign(q,{owner:null,parent:null,hinge:null,from:a.id,native:false,since:this.time})
      }
      this.family[a.id].died=this.time
      this.people.delete(a.id)
      this.stats.deaths++;this.event('death',a)
    }
    see(a){
      const g=a.genes
      a.rays=[];a.vision=0
      if(!this.options.vision||!g.eyes)return
      const mount=a.parts[Math.min(a.parts.length-1,Math.floor(a.parts.length*g.mount))]
      const origin=mount.body.getPosition()
      const front=mount.body.getAngle()+a.dir*(g.view+g.scan*Math.sin(2.1*this.time+a.phase))
      for(let i=0;i<g.eyes;i++){
        const angle=front+a.dir*(i-(g.eyes-1)/2)*.41
        const end=V(origin.x+g.focus*Math.cos(angle),origin.y+g.focus*Math.sin(angle))
        const ray={from:xy(origin),to:xy(end),hit:'',strength:0}
        this.world.rayCast(origin,end,(fixture,point,normal,fraction)=>{
          const other=fixture.getBody().getUserData()
          if(other.owner===a)return -1
          ray.hit=other.kind;ray.to=xy(point);ray.strength=1-fraction
          return fraction
        })
        a.rays.push(ray)
        const sign=ray.hit==='food'?1:ray.hit==='rod'?.35:-.55
        a.vision+=sign*ray.strength/g.eyes
      }
    }
    think(a){
      const g=a.genes
      for(const p of a.parts){
        const left=at(p,-.5),right=at(p,.5)
        p.height=Math.min(left.y-this.level(left.x),right.y-this.level(right.x))-p.spec.radius
        p.touch=false
        for(let edge=p.body.getContactList();edge;edge=edge.next){
          if(edge.contact.isTouching()&&edge.other.getUserData().owner!==a){p.touch=true;break}
        }
      }
      this.see(a)
      const result=cortex.control(a,this.time,this.options.messages,this.options.clock)
      for(let i=1;i<a.parts.length;i++){
        const p=a.parts[i]
        const local=g.response*a.vision*(1+.25*(+p.touch))
        p.last=clamp(result[i-1]*g.gain+g.bias+local,-1,1)
      }
    }
    drive(a){
      for(let i=1;i<a.parts.length;i++){
        const p=a.parts[i],target=a.dir*p.last*p.spec.limit
        p.hinge.setMotorSpeed(clamp(16*(target-p.hinge.getJointAngle()),-13,13))
      }
    }
    transfer(a,b,amount){
      const value=clamp(amount,0,Math.max(0,a.energy))
      a.energy-=value;b.energy+=value
      a.given+=value;b.received+=value
      return value
    }
    socialize(){
      for(const l of [...this.links]){
        const {a,b}=l
        // Both partners can opt out when strained or depleted. No group brain.
        const age=this.time-l.born,force=l.hinge.getReactionForce(HZ).length()
        const leaves=c=>c.genes.loyalty+.5+clamp((c.energy-50)/100,-.5,.4)-
            Math.min(1,force/130)-.023*age<0
        if(this.options.society&&age>1.6&&(leaves(a)||leaves(b))){
          this.unlink(l);continue
        }
        const [rich,poor]=a.energy>b.energy?[a,b]:[b,a]
        const share=Math.min(.9,(rich.energy-poor.energy)*.045)*rich.genes.share*this.options.exchange
        this.stats.shared+=this.transfer(rich,poor,share)
      }
    }
    encounter(p,q,point){
      const a=p.owner
      if(!a)return
      const g=a.genes
      if(q.kind==='soil'){
        if(this.options.erosion)this.footprints[q.cell]+=.02+p.body.getMass()*.06
        return
      }
      if(q.kind==='food'){
        a.energy+=q.spec.value;a.food++;this.stats.eaten++
        this.erase(q);return
      }
      if(q.kind!=='rod'||q.owner===a)return
      const b=q.owner
      if(!b){
        if(!this.options.assembly||this.time-a.lastGrip<1.4||this.time-q.since<.6)return
        // A heritable threshold policy for accepting a tool, not a reward for assembly.
        const interest=g.grip-.22*(a.parts.length-g.native)+.4*a.vision+.3*(a.energy/100-.5)
        if(interest>0)this.adopt(p,q,point)
        return
      }
      if(g.bite>.48&&this.time-a.lastBite>1.1&&a.energy<g.fertility&&this.time-b.born>2){
        const eaten=this.transfer(b,a,g.bite*6)
        if(eaten>0){a.lastBite=this.time;this.stats.stolen+=eaten;this.event('bite',a,b.id,eaten)}
        return
      }
      if(!this.options.society)return
      const accepts=(a,b)=>this.time-a.lastLink>2&&this.bonds(a).length<3&&
        a.genes.social+.2*(1-a.energy/100)-b.genes.bite*.55+.12*a.vision>0
      if(accepts(a,b)&&accepts(b,a))this.connect(p,q,point)
    }
    contacts(){
      // Collect first: changes to joints and fixtures invalidate the contact list.
      const list=[]
      for(let c=this.world.getContactList();c;c=c.getNext()){
        if(!c.isTouching())continue
        const a=c.getFixtureA().getBody().getUserData(),b=c.getFixtureB().getBody().getUserData()
        if(!a.owner&&!b.owner)continue
        const point=c.getWorldManifold(null)?.points[0]
        if(point)list.push([a,b,xy(point)])
      }
      for(const [a,b,point] of list){
        if(a.id&&!this.items.has(a.id)||b.id&&!this.items.has(b.id))continue
        if(a.owner)this.encounter(a,b,point)
        if(b.owner)this.encounter(b,a,point)
      }
      this.socialize()
      if(this.options.assembly)for(const a of this.people.values()){
        if(this.time-a.lastGrip<1.5)continue
        for(const p of [...a.parts].reverse()){
          if(!p.parent||this.time-p.since<2.3)continue
          const load=Math.abs(p.hinge.getMotorTorque(HZ))/p.spec.torque
          const urge=a.genes.release+.35*load+.12*(a.parts.length-2)+
                     .5*(.45-a.energy/100)-.18*a.vision-.75*(+p.native)
          if(urge>.46&&this.shed(p))break
        }
      }
    }
    metabolism(a){
      const g=a.genes
      let cost=.59+.23*a.parts.length+.53*g.bite
      if(this.options.vision)cost+=g.eyes*(.025+.018*g.focus)
      for(let i=1;i<a.parts.length;i++){
        const h=a.parts[i].hinge
        cost+=Math.abs(h.getMotorTorque(HZ)*h.getJointSpeed())*.012
      }
      a.energy-=cost/HZ
      if(a.energy<=0||this.time-a.born>g.stamina){
        this.die(a)
        return
      }
      if(a.energy>=g.fertility&&this.time-a.born>4&&this.people.size<MAX_POP){
        const pos=a.parts[0].body.getPosition(),dir=this.rand()<.5?1:-1
        const child=this.spawn(pos.x+dir*.73,pos.y+.73,this.mutate(g),a.id,a.energy*.43,dir)
        a.energy*=.52;a.children++;this.stats.births++;this.event('birth',a,child.id)
      }
    }
    weather(){
      this.foodMeter+=this.options.food/HZ
      if(this.foodMeter>=1){
        this.foodMeter-=1
        if(this.count('food')<50)this.fruit(this.range(.35,W-.35),H-.3)
      }
      if(this.tick%HZ!==0)return
      if(this.options.erosion)for(let i=0;i<this.profile.length;i++){
        if(this.footprints[i]>6&&this.profile[i]>.32){
          this.floor(i,this.profile[i]-.08);this.stats.worn++
          const j=i+(this.rand()<.5?1:-1)
          if(j>=0&&j<this.profile.length&&this.profile[j]<this.profile[i]+.14)this.floor(j,this.profile[j]+.04)
        }
      }
      const loose=Array.from(this.items.values()).filter(o=>o.kind==='rod'&&!o.owner)
      loose.sort((a,b)=>a.since-b.since)
      for(let i=0;i<loose.length-90;i++)this.erase(loose[i])
      this.timeline()
    }
    timeline(){
      const people=Array.from(this.people.values())
      this.history??=[]
      this.history.push([Math.floor(this.time),people.length,this.links.length,
        people.reduce((s,a)=>s+a.genes.eyes,0)/Math.max(1,people.length),this.stats.births,this.stats.deaths])
      if(this.history.length>600)this.history.shift()
    }
    count(kind){
      let n=0
      for(const o of this.items.values())if(o.kind===kind&&!o.owner)n++
      return n
    }
    step(){
      for(const a of this.people.values()){
        if(this.tick%3===0)this.think(a)
        this.drive(a)
      }
      for(const l of this.links)this.driveLink(l)
      this.world.step(1/HZ,8,4)
      this.tick++
      if(this.tick%6===0)this.contacts()
      for(const a of [...this.people.values()])this.metabolism(a)
      this.weather()
    }
    closest(x,y,radius=.4){
      let best=null
      for(const o of this.items.values()){
        const point=V(x,y)
        let d=dist(o.body.getPosition(),point)
        if(o.kind==='rod'){
          const local=o.body.getLocalPoint(point)
          d=Math.hypot(local.y,Math.max(0,Math.abs(local.x)-o.spec.length/2))
        }
        if(d<radius){best=o;radius=d}
      }
      return best
    }
    ancestry(id){
      const result=[]
      while(id&&this.family[id]){
        result.push(id);id=this.family[id].parent
      }
      return result
    }
    transplant(useDescendants,keepGround){
      // Rebuild an independent world. Match the initial food, rock and rod layout
      // to the seed, then change only the inherited soil and/or starting genotypes.
      const virgin=new Habitat(this.seed,this.preset)
      const arena=new Habitat(this.seed,this.preset,true)
      const terrain=keepGround?this.profile:virgin.profile
      terrain.forEach((y,i)=>arena.floor(i,y))
      for(const b of virgin.obstacles)arena.ledge(b.x,b.y,b.w,b.h)
      arena.options={...this.options}
      arena.setGravity(this.options.gravity)
      const samples=Array.from((useDescendants?this:virgin).people.values())
      if(useDescendants)samples.reverse()
      if(!samples.length)throw Error('岛上没有可以迁移的居民')
      const n=virgin.people.size
      for(let i=0;i<n;i++){
        const x=W*(i+.54)/n
        arena.spawn(x,arena.level(x)+.98,{...samples[i%samples.length].genes},0,72,i%2?-1:1)
      }
      for(const item of virgin.items.values()){
        if(item.owner)continue
        const {x,y}=item.body.getPosition()
        const height=arena.level(x)
        const spawnY=item.kind==='food'?Math.max(y,height+.2):y-virgin.level(x)+height
        arena.item(item.kind,x,spawnY,item.body.getAngle(),{...item.spec})
      }
      arena.timeline()
      return arena
    }
    snapshot(){
      const joint=j=>({localAnchorA:xy(j.getLocalAnchorA()),localAnchorB:xy(j.getLocalAnchorB()),referenceAngle:j.getReferenceAngle()})
      const people=Array.from(this.people.values(),({parts,rays,...a})=>({...a,parts:parts.map(p=>p.id)}))
      const items=Array.from(this.items.values(),({owner,body,hinge,parent,...p})=>({
        ...p,pos:xy(body.getPosition()),angle:body.getAngle(),vel:xy(body.getLinearVelocity()),
        spin:body.getAngularVelocity(),parent:parent?.id,joint:hinge?joint(hinge):null}))
      const links=this.links.map(l=>({p:l.p.id,q:l.q.id,joint:joint(l.hinge),born:l.born}))
      const obstacles=this.obstacles.map(({x,y,w,h})=>[x,y,w,h])
      const state={version:1,items,links,people,obstacles}
      for(const k of ['seed','preset','options','profile','tick','rng','serial','nextId','foodMeter','stats','history','events','family','footprints'])state[k]=this[k]
      return JSON.stringify(state)
    }
    static restore(text){
      const s=JSON.parse(text)
      if(s.version!==1||s.profile.length!==W/DX)throw Error('存档格式不兼容')
      const sim=new Habitat(s.seed,s.preset,true)
      s.profile.forEach((h,i)=>sim.floor(i,h))
      for(const rect of s.obstacles)sim.ledge(...rect)
      for(const k of ['options','tick','rng','serial','nextId','foodMeter','stats','history','events','family','footprints'])sim[k]=s[k]
      sim.setGravity(sim.options.gravity)
      for(const data of s.items){
        const {kind,id,pos,angle,spec,vel,spin,joint,parent,...meta}=data
        const p=sim.item(kind,pos.x,pos.y,angle,spec,id)
        Object.assign(p,meta)
        p.body.setLinearVelocity(V(vel.x,vel.y));p.body.setAngularVelocity(spin)
      }
      const meta=new Map(s.items.map(p=>[p.id,p]))
      for(const a of s.people){
        a.parts=a.parts.map(id=>sim.items.get(id));a.rays=[]
        sim.people.set(a.id,a)
        for(const p of a.parts){
          p.owner=a
          const d=meta.get(p.id)
          if(d.parent)sim.joint(sim.items.get(d.parent),p,null,d.joint)
        }
      }
      for(const link of s.links){
        const p=sim.items.get(link.p),q=sim.items.get(link.q)
        const hinge=sim.hinge(p,q,null,link.joint,sim.linkOptions())
        sim.links.push({p,q,a:p.owner,b:q.owner,born:link.born,hinge})
      }
      return sim
    }
  }
  Object.assign(Habitat,{W,H,DX,HZ,MAX_POP,MAX_RODS,at})
  return Habitat
})()
