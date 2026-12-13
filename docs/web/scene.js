// MuJoCo (x, z) -> screen world (x, y). The displayed z offsets separate the legs.
function createScene(stage) {
  const T=THREE, scene=new T.Scene(), camera=new T.OrthographicCamera(-2,2,1,-1,.01,45)
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  stage.appendChild(renderer.domElement)
  scene.background=new T.Color(0xccecea)
  scene.fog=new T.Fog(0xccecea,6,16)
  scene.add(new T.HemisphereLight(0xfff9f0,0xf1e0cf,1.9))
  const sun=new T.DirectionalLight(0xfff7e6,2.25)
  sun.position.set(3,6,4); scene.add(sun)
  const flat=c=>new T.MeshBasicMaterial({color:c})
  const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.8})
  function add(p,m,x=0,y=0,z=0){p.add(m);m.position.set(x,y,z);return m}
  const group=(p,...pos)=>add(p,new T.Group(),...pos)
  function shape(p,g,c,...pos){return add(p,new T.Mesh(g,c.isMaterial?c:mat(c)),...pos)}
  const box=(p,c,w,h,d,...pos)=>shape(p,new T.BoxGeometry(w,h,d),c,...pos)
  const ball=(p,c,x,y,z,w,h=w,d=w)=>{
    const m=shape(p,new T.SphereGeometry(1,24,16),c,x,y,z)
    m.scale.set(w,h,d);return m
  }
  const cyl=(p,c,a,b,h,...pos)=>shape(p,new T.CylinderGeometry(a,b,h,36),c,...pos)
  function texture(w,h,paint) {
    const c=document.createElement('canvas');c.width=w;c.height=h
    paint(c.getContext('2d'))
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=4;return tex
  }
  const pattern=texture(768,256,c=>{
    c.fillStyle='#ffb62b';c.fillRect(0,0,768,256)
    for(let j=0;j<3;j++)for(let i=0;i<9;i++){
      c.save();c.translate(24+85*i+j%2*38,43+j*85);c.rotate(i*7+j)
      for(let k=0;k<5;k++){
        c.rotate(2*Math.PI/5);c.fillStyle=(i+j)%3?'#fff8cd':'#f15635'
        c.beginPath();c.ellipse(0,-16,10,15,0,0,Math.PI*2);c.fill()
      }
      c.fillStyle=(i+j)%3?'#e95132':'#fff6af'
      c.beginPath();c.arc(0,0,9,0,7);c.fill();c.restore()
    }
  })
  const fabric=new T.MeshStandardMaterial({map:pattern})
  const waist=group(scene), cream=0xfff9e9, rubber=0x293542
  cyl(waist,fabric,.187,.193,.158,0,.018,0).scale.x=.83
  cyl(waist,0x214745,.188,.189,.036,0,.108,0).scale.x=.84
  cyl(waist,cream,.189,.189,.008,0,.11,0).scale.x=.85
  cyl(waist,0x62452e,.173,.173,.01,0,.128,0).scale.x=.82
  const legs=[0xeb4736,0x246fd5].map((color,i)=>{
    const z=i?-.09:.09, dark=i?0x1951a6:0xb73122
    const hip=group(waist,0,0,z), knee=group(hip,0,-.41), foot=group(knee,0,-.405)
    cyl(hip,color,.073,.059,.31,0,-.246)
    cyl(hip,fabric,.098,.107,.194,0,-.086).scale.x=1.19
    cyl(hip,0xff8622,.108,.109,.021,0,-.182).scale.x=1.19
    ball(knee,color,0,0,0,.066)
    cyl(knee,dark,.038,.038,.018,0,0,i?-.058:.058).rotation.x=Math.PI/2
    cyl(knee,cream,.018,.018,.021,0,0,i?-.069:.069).rotation.x=Math.PI/2
    cyl(knee,color,.055,.039,.38,0,-.207)
    cyl(knee,cream,.051,.049,.157,0,-.319)
    for(const y of [-.26,-.283])cyl(knee,color,.052,.052,.012,0,y)
    ball(foot,dark,.045,-.012,0,.122,.065,.067)
    ball(foot,color,.108,-.025,0,.088,.042,.068)
    ball(foot,cream,.065,-.05,0,.136,.024,.072)
    box(foot,rubber,.234,.018,.123,.064,-.065,0)
    for(let j=0;j<3;j++)box(foot,cream,.011,.009,.09,.043+.021*j,.039-j*.012,0).rotation.z=-.48
    const shadow=ball(scene,new T.MeshBasicMaterial({color:0x43291c,transparent:true,opacity:.2}),0,.002,z,.19,.001,.108)
    return {hip,knee,foot,shadow}
  })
  const field=group(scene)
  box(field,flat(0x8fc79a),26,.02,16,0,-.021,-3)
  box(field,flat(0xec9c74),26,.02,2.4,0,-.011,0)
  for(const z of [-1.12,-.55,.55,1.12])box(field,flat(cream),26,.001,.022,0,0,z)
  for(let i=-6;i<=6;i++){
    for(let j=0;j<5;j++)box(field,flat(cream),.008,.001,j?.055:.125,i+j*.2,.001,.44)
    const label=texture(128,64,c=>{
      c.fillStyle='#fff8e9';c.textAlign='center';c.font='bold 48px Arial';c.fillText('0',64,50)
    })
    const sign=shape(field,new T.PlaneGeometry(.34,.17),new T.MeshBasicMaterial({map:label,transparent:true}),i,.003,.75)
    sign.rotation.x=-Math.PI/2
    sign.userData.tick=i
    box(field,flat(0xfbf5df),.021,.22,.023,i,.11,-1.6)
    if(i<6)box(field,flat(0xfbf5df),1,.03,.021,i+.5,.17,-1.6)
  }
  let base=Infinity
  function scroll(x){
    if(base===Math.round(x))return
    base=field.position.x=Math.round(x)
    for(const sign of field.children){
      if(sign.userData.tick===undefined)continue
      const tex=sign.material.map,c=tex.image.getContext('2d')
      c.clearRect(0,0,128,64);c.fillText(base+sign.userData.tick+' m',64,50);tex.needsUpdate=true
    }
  }
  const hills=group(scene)
  for(let i=-9;i<=9;i++){
    const size=.33+.15*Math.cos(i*3.4)
    const x=1.15*i+Math.sin(i*8)*.37
    cyl(hills,0x8e6946,.04,.055,.42,x,.21,-3.1)
    ball(hills,i%2?0x4fa778:0x6eb76c,x,.43,-3.1,.22,size,.23)
    ball(hills,flat(i%2?0x80bfac:0x93cab6),i*1.4,-.08,-5.7,1.65,.75+.31*Math.sin(i*2),.95)
    if(i%3===0)for(const dx of [-.24,.02,.25])
      ball(hills,flat(0xfffdf2),i+.72+dx,1.22+.17*Math.sin(i),-4.3,.25,dx===.02?.18:.09,.14)
  }
  let side=false
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight
    const v=Math.max(1.81,1.96*h/w)
    camera.left=-v*w/h/2;camera.right=-camera.left;camera.top=v/2;camera.bottom=-v/2
    camera.updateProjectionMatrix();renderer.setSize(w,h,false)
  }
  function draw(f){
    waist.position.set(f[0],f[1],0);waist.rotation.z=-f[2]
    legs.forEach(({hip,knee,foot,shadow},i)=>{
      hip.rotation.z=-f[3+3*i];knee.rotation.z=-f[4+3*i];foot.rotation.z=-f[5+3*i]
      const p=foot.localToWorld(new T.Vector3(.06,0,0))
      shadow.position.x=p.x;shadow.material.opacity=.3/(1+Math.max(0,p.y)*6)
    })
    const x=f[0]+.16
    scroll(x);hills.position.x=.68*x+Math.round(.32*x/6)*6
    camera.position.set(x+(side?0:2.75),side?.86:1.34,5)
    camera.lookAt(x,.54,0);renderer.render(scene,camera)
  }
  resize()
  return {draw,resize,toggle:()=>side=!side}
}
