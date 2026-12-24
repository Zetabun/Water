import * as T from './three.js'
import {tau,road,length,tyres,angle,clamp,width,wheelZones} from './yard-physics.js?v=8'
import {mesh,mat,artwork,box,carModel,batch,looseWheels} from './yard-models.js?v=8'

const {sin,cos,PI}=Math
const loader=new T.TextureLoader()
async function texture(file){
  const map=await loader.loadAsync('./'+file+'.webp')
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
  return map
}
function strip(scene,m,from,to,a,b,y,repeat=6,curve=()=>0){
  const n=Math.ceil((to-from)/.95)
  const pos=[],uv=[],indices=[]
  for(let j=0;j<=n;j++){
    const s=from+(to-from)*j/n
    for(const d of [a,b]){
      const p=road(s,d+curve(s))
      pos.push(p.x,y,p.y);uv.push((s-from)/repeat,(d-a)/repeat)
    }
    const i=j*2
    if(j)indices.push(i-2,i-1,i,i,i-1,i+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  return mesh(scene,geo,m)
}
function circuit(scene,tex){
  let seed=283
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const yard=new T.Group(),fixed=new T.Group()
  scene.add(yard,fixed)
  const soil=mat(0xc5b9ab,tex.earth)
  soil.map.repeat.set(37,29)
  mesh(yard,new T.PlaneGeometry(370,290),soil).rotation.x=-PI/2
  const tar=mat(0xd3cfd1,tex.asphalt,5)
  strip(yard,tar,0,length,-width,width,.017,5.4)
  const white=mat(0xece6ce),red=mat(0xc54c2d),black=mat(0x202126)
  const stripe=mat(0xdad5bf,tex.asphalt)
  const sign=artwork(512,180,(g,w,h)=>{
    g.fillStyle='#1d2022';g.fillRect(0,0,w,h);g.fillStyle='#ffb723'
    for(let x=9;x<w-100;x+=126){
      g.beginPath();g.moveTo(x,12);g.lineTo(x+54,12);g.lineTo(x+116,90)
      g.lineTo(x+54,168);g.lineTo(x,168);g.lineTo(x+62,90);g.fill()
    }
  })
  const boards=mat(0xffffff,sign)
  for(const k of [-1,1]){
    strip(yard,mat(0x423932,tex.asphalt),0,length,k*11.66,k*12.9,.024)
    strip(yard,white,0,length,k*8.05,k*8.22,.029)
    strip(yard,stripe,0,length,k*8.27,k*8.47,.031)
    for(let s=0;s<length;s+=2.6){
      const bend=angle(road(s+5).a-road(s-5).a)
      if(Math.abs(bend)>.08){
        strip(yard,Math.round(s/2.6)%2?red:white,s,s+2.602,k*8.26,k*9.31,.037)
        if(k*bend<0&&Math.round(s/2.6)%5===1){
          const p=road(s,12.48*k)
          box(fixed,black,p.x,1.18,p.y,.12,2.32,.15)
          const panel=mesh(fixed,new T.PlaneGeometry(3.95,1.32),boards,p.x,2.15,p.y)
          panel.rotation.y=-p.a-PI/2-k*.61
          if(k>0)panel.scale.x=-1
        }
      }
    }
  }
  const line=mat(0xe7e1d3)
  for(let i=-15;i<15;i++)for(let j=0;j<3;j++)box(yard,(i+j)%2?line:black,j*.53,.038,-40+i*.53,.535,.008,.535)
  for(let j=0;j<8;j++){
    const p=road(-6-j*6,j%2?2.5:-2.5)
    box(yard,white,p.x,.036,p.y,.13,.009,3)
    for(const d of [-1.45,1.45])box(yard,white,p.x-.9,.036,p.y+d,1.9,.009,.1)
  }
  const scuffs=mat(0x181819)
  scuffs.transparent=true;scuffs.opacity=.165;scuffs.depthWrite=false
  for(let n=0;n<52;n++){
    const s=rand()*(length-40),d=rand()*9-4.5
    for(const t of [-1,1]){
      const a=d+t*.92
      strip(yard,scuffs,s,s+9+rand()*39,a,a+.11+rand()*.14,.041,3,x=>1.6*sin((x-s)*.093))
    }
  }
  batch(yard);yard.children.forEach(m=>m.castShadow=false)
  // Instance a shared tyre profile across the two continuous barriers.
  const profile=[[.28,-.14],[.49,-.14],[.56,-.085],[.56,.085],[.49,.14],[.28,.14],[.28,-.14]]
  const ring=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),12)
  const matrix=new T.Matrix4(),colour=new T.Color()
  for(let start=0;start<tyres.length;start+=13){
    const slice=tyres.slice(start,start+13)
    const stack=new T.InstancedMesh(ring,mat(0xffffff),slice.length*4)
    stack.receiveShadow=true
    let j=0
    for(const t of slice){
      for(let q=0;q<4;q++){
        matrix.makeTranslation(t.x+rand()*.047,.14+q*.277,t.y+rand()*.055)
        stack.setMatrixAt(j,matrix)
        const tone=Math.floor(t.s/4)%7
        stack.setColorAt(j++,colour.set(q===3&&tone===1?0xd59534:q===3&&tone===2?0xb6aea0:rand()>.52?0x262526:0x323133))
      }
    }
    scene.add(stack)
  }
  // Corrugated containers and the industrial perimeter.
  const metal=mat(0x595552),pallet=[0x91452c,0x345660,0x47545f,0x904932,0x898272].map(c=>mat(c))
  for(let s=2;s<length;s+=16){
    for(const side of [-1,1]){
      const p=road(s,side*(18+rand()*5))
      if(side>0&&Math.abs(p.y)>6||rand()<.31)continue
      const stack=rand()<.38?2:1
      for(let q=0;q<stack;q++){
        const m=pallet[Math.floor(rand()*pallet.length)]
        const a=p.a+rand()*.15
        const block=(material,x,y,z,w,h,d)=>{
          box(fixed,material,p.x+x*cos(a)-z*sin(a),q*2.7+y,p.y+x*sin(a)+z*cos(a),w,h,d).rotation.y=-a
        }
        block(m,0,1.35,0,11.95,2.68,2.48)
        for(let i=-5.8;i<5.85;i+=.39)block(m,i,1.35,-side*1.25,.13,2.61,.13)
        for(const y of [.1,2.6])block(m,0,y,-side*1.27,12,.14,.17)
        for(const x of [-5.3,-4.78])block(white,x,1.9,-side*1.33,.32,.6,.02)
      }
    }
  }
  for(let s=0;s<length;s+=4){
    const p=road(s,-15)
    box(fixed,metal,p.x,1.78,p.y,.115,3.55,.115)
    for(const y of [1,2.92,3.51])box(fixed,metal,p.x,y,p.y,6,.065,.065).rotation.y=-p.a
    if(s%32===0){
      box(fixed,metal,p.x,4.4,p.y,.19,8.8,.19)
      box(fixed,black,p.x,8.5,p.y,2,.9,.47).rotation.y=-p.a
      box(fixed,white,p.x-.25*sin(p.a),8.5,p.y+.25*cos(p.a),1.88,.74,.06).rotation.y=-p.a
    }
  }
  for(let s=6;s<length;s+=11){
    const p=road(s,-33-rand()*17)
    const h=7+rand()*9
    box(fixed,pallet[Math.floor(rand()*pallet.length)],p.x,h/2,p.y,14,h,14)
    box(fixed,metal,p.x,h,p.y,14.5,.42,14.5)
  }
  // A large painted grid marker in the infield.
  const name=artwork(1024,170,(g,w,h)=>{
    g.fillStyle='#1b1e20';g.fillRect(0,0,w,h);g.fillStyle='#f9b633'
    g.font='italic 900 121px sans-serif';g.textAlign='center';g.fillText('BREAKER’S YARD',w/2,128,945)
  })
  mesh(fixed,new T.PlaneGeometry(10.8,1.85),mat(0xffffff,name),0,2.5,-26).rotation.y=PI
  for(const x of [-4,4])box(fixed,black,x,1.55,-25.93,.17,3.2,.17)
  batch(fixed)
}
function effects(scene,tex){
  const count=560,marks=new T.InstancedMesh(new T.PlaneGeometry(1,1),
    new T.MeshBasicMaterial({color:0x16151a,transparent:true,opacity:.49,depthWrite:false}),count)
  marks.count=0;marks.frustumCulled=false;scene.add(marks)
  let cursor=0,last=null,hit=null,clock=0,smokeClock=0
  const seen=new WeakMap()
  const dummy=new T.Object3D()
  const particles=Array.from({length:55},()=>{
    const obj=new T.Sprite(new T.SpriteMaterial({map:tex.puff,transparent:true,depthWrite:false}))
    obj.visible=false;scene.add(obj);return obj
  })
  let n=0
  function emit(x,z,spark,soil){
    const o=particles[n++%particles.length]
    o.visible=true;o.spark=spark;o.life=o.max=spark?.18+Math.random()*.23:.66+Math.random()*.4
    o.position.set(x,spark?.57:.21,z);o.vx=(Math.random()-.5)*(spark?16:2)
    o.vy=spark?2+Math.random()*6:.8;o.vz=(Math.random()-.5)*(spark?16:2)
    o.material.blending=spark?T.AdditiveBlending:T.NormalBlending
    o.material.color.set(spark?0xffa132:soil?0xc79d70:0xe0dfdb)
    o.material.rotation=Math.random()*PI
  }
  return (sim,dt,reset)=>{
    if(reset){
      marks.count=cursor=0;last=null;hit=sim.hit
      for(const o of particles)o.visible=false
      return
    }
    const c=sim.player
    if(sim.hit&&sim.hit!==hit){
      hit=sim.hit
      for(let j=0;j<22;j++)emit(hit.x,hit.y,true,false)
    }
    smokeClock+=dt
    for(const car of sim.cars){
      if(car.finish)continue
      const {lastHit:h,damage:d}=car
      if(h&&h!==seen.get(car)&&sim.time-h.time<.18&&car!==c){
        seen.set(car,h)
        for(let j=0;j<10;j++)emit(h.x,h.y,true,false)
      }
      if(smokeClock>.09&&car.lost&&Math.abs(car.forward)>2){
        for(const i of wheelZones){
          if(car.suspension[i]!==1)continue
          const x=i<3?1.36:-1.36,z=i===0||i===5?-.95:.95
          for(let j=0;j<3;j++){
            emit(car.x+cos(car.a)*x-sin(car.a)*z,car.y+sin(car.a)*x+cos(car.a)*z,true,false)
            const o=particles[(n-1)%particles.length]
            o.position.y=.15;o.vy*=.55;o.vx*=.42;o.vz*=.42
          }
        }
      }
      if(smokeClock>.09&&Math.max(d[0],d[1],d[2])>=.76){
        emit(car.x+cos(car.a)*1.5,car.y+sin(car.a)*1.5,false,false)
        const o=particles[(n-1)%particles.length]
        o.position.y=1.1;o.material.color.set(0x373634);o.vy=2
      }
    }
    if(smokeClock>.09)smokeClock=0
    if(c.slip>.17){
      const next=[-1,1].map(side=>[c.x-1.51*cos(c.a)-side*.94*sin(c.a),c.y-1.51*sin(c.a)+side*.94*cos(c.a)])
      clock+=dt
      if(clock>.038){
        next.forEach(([x,y],i)=>{if(c.suspension[5+i*2]!==1)emit(x,y,false,Math.abs(sim.d)>width)})
        clock=0
      }
      if(!last)last=next
      if(Math.hypot(next[0][0]-last[0][0],next[0][1]-last[0][1])>.24){
        next.forEach(([x,y],i)=>{
          if(c.suspension[5+i*2]===1)return
          const [a,b]=last[i],dist=Math.hypot(x-a,y-b)
          dummy.position.set((x+a)/2,.056,(y+b)/2)
          dummy.rotation.set(-PI/2,-Math.atan2(y-b,x-a),0,'YXZ')
          dummy.scale.set(dist+.04,.202,1);dummy.updateMatrix()
          marks.setMatrixAt(cursor++%count,dummy.matrix);marks.count=Math.min(count,cursor)
        })
        marks.instanceMatrix.needsUpdate=true;last=next
      }
    }else last=null
    for(const o of particles)if(o.visible){
      o.life-=dt
      if(o.life<=0){o.visible=false;continue}
      o.position.x+=dt*o.vx;o.position.z+=dt*o.vz;o.position.y+=dt*o.vy
      if(o.spark)o.vy-=dt*18
      const progress=o.life/o.max
      o.material.opacity=progress*(o.spark?1:.52)
      o.scale.set(o.spark?.12:2.95-progress*2.3,o.spark?.53:2.55-progress*2,1)
    }
  }
}
export async function build(canvas){
  const context=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
  if(!context)throw new Error('WebGL 2 unavailable')
  const renderer=new T.WebGLRenderer({canvas,context})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.5,165)
  scene.background=new T.Color(0xb5aea1);scene.fog=new T.FogExp2(0xb8aa96,.0095)
  const sky=new T.HemisphereLight(0xe4eeff,0x947b6a,1.42)
  const sun=new T.DirectionalLight(0xffe3b6,3.32)
  scene.add(sky,sun,sun.target);sun.castShadow=true
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  sun.shadow.mapSize.set(1024,1024)
  Object.assign(sun.shadow.camera,{left:-34,right:34,bottom:-34,top:34,near:.4,far:110})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00045;sun.shadow.normalBias=.038
  const [earth,asphalt,steel]=await Promise.all(['earth','asphalt','steel'].map(texture))
  const fade=(outer)=>artwork(96,96,g=>{
    const grad=g.createRadialGradient(48,48,0,48,48,48)
    grad.addColorStop(0,outer);grad.addColorStop(outer==='#000'?.55:.16,outer);grad.addColorStop(1,'transparent')
    g.fillStyle=grad;g.fillRect(0,0,96,96)
  })
  const windows=artwork(192,128,g=>{
    const grad=g.createLinearGradient(0,128,48,0)
    for(const [i,c] of [[0,'#0e141a'],[.39,'#1e272e'],[.53,'#364553'],[.58,'#18262c'],[1,'#657786']])grad.addColorStop(i,c)
    g.fillStyle=grad;g.fillRect(0,0,192,128)
    g.transform(1,0,-.6,1,0,0);g.fillStyle='#dfefef18'
    for(const [x,w] of [[96,18],[124,5],[155,23]])g.fillRect(x,0,w,128)
  })
  const primer=artwork(512,512,g=>{
    g.drawImage(steel.image,0,0,512,512)
    const pixels=g.getImageData(0,0,512,512),d=pixels.data
    for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=Math.min(255,d[i]*.5+d[i+1]*.62)
    g.putImageData(pixels,0,0)
  })
  const tex={earth,asphalt,steel,windows,primer,shadow:fade('#000'),puff:fade('#fff')}
  circuit(scene,tex)
  const playerGroup=new T.Group()
  scene.add(playerGroup)
  const debris=looseWheels(scene,tex)
  const cars=Array.from({length:5},(_,i)=>carModel(i?scene:playerGroup,tex,i))
  // Reuse the actual body mesh and WebGL context for paused inspections.
  const bay=new T.Scene(),inspection=new T.OrthographicCamera(-3.18,3.18,1.95,-1.95,.1,30)
  bay.background=new T.Color(0x10161c)
  const keyLight=new T.DirectionalLight(0xffebc9,2.9)
  bay.add(new T.HemisphereLight(0xeaf5ff,0x8f8277,1.85),keyLight)
  function inspect(c,out,zone){
    const side=[-.91,-.49,.91,-1.48,1.48,-2.23,-2.65,2.23][zone]+c.a
    const x=cos(side),z=sin(side)
    inspection.position.set(c.x+x*9,6.2,c.y+z*9)
    inspection.lookAt(c.x,.72,c.y)
    keyLight.position.set(x-z*.55,1.3,z+x*.55)
    const w=Math.min(canvas.width,Math.floor(canvas.height*6.36/3.9),out.width)
    const h=Math.round(w*3.9/6.36)
    bay.add(playerGroup)
    try{
      renderer.setViewport(0,0,w,h)
      renderer.render(bay,inspection)
      out.getContext('2d').drawImage(canvas,0,canvas.height-h,w,h,0,0,out.width,out.height)
    }finally{
      scene.add(playerGroup)
      renderer.setViewport(0,0,canvas.width,canvas.height)
      renderer.render(scene,camera)
    }
  }
  const marker=new T.Sprite(new T.SpriteMaterial({depthTest:false,depthWrite:false,map:artwork(64,42,g=>{
    g.fillStyle='#ffce29';g.strokeStyle='#201911';g.lineWidth=5
    g.beginPath();g.moveTo(5,5);g.lineTo(59,5);g.lineTo(32,36);g.closePath();g.fill();g.stroke()
  })}))
  marker.renderOrder=10;scene.add(marker)
  const fx=effects(scene,tex),focus=new T.Vector3(),camTarget=new T.Vector3()
  let heading=0,zoom=0,slow=0,low=false,stationary=false
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
  function resize(){
    const w=innerWidth,h=innerHeight
    const ratio=Math.min(devicePixelRatio||1,1.65,(low?720:1260)/Math.max(w,h))
    camera.aspect=w/h;camera.fov=w<h?41:43;camera.updateProjectionMatrix()
    renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false)
    stationary=false
  }
  resize();window.addEventListener('resize',resize)
  function render(sim,delta,fixed,reset=false){
    const c=sim.player
    if(!reset&&stationary&&!sim.time)return
    stationary=!sim.time
    if(!low&&sim.time>.2){
      slow=clamp(slow+(delta>.033?1:-1),0,26)
      if(slow>14){
        low=true
        renderer.shadowMap.enabled=false
        resize()
      }
    }
    const speed=Math.hypot(c.vx,c.vy)
    const portrait=camera.aspect<1
    // Look ahead along the track, blending out the assistance for spins or
    // reversing. Camera aim does not steer or constrain the car.
    const roadAngle=road(sim.s).a
    const bend=angle(road(sim.s+clamp(speed*.84+6,8,27)).a-roadAngle)
    const aligned=clamp((1.38-Math.abs(angle(c.a-roadAngle)))*1.5,0,1)
    const assist=aligned*clamp(c.forward/8,0,1)
    const desired=fixed?-.64:c.a+(angle(roadAngle-c.a)*.72+bend*.55)*assist-(portrait?.06:.19)
    if(reset){heading=desired;zoom=0}
    const rate=1-Math.exp(-delta*5.8)
    heading+=clamp(angle(desired-heading)*rate,-delta*2.4,delta*2.4)
    zoom+=(Math.min(1,speed/25)-zoom)*rate
    const dist=(portrait?34:22.5)*(1+zoom*.39)
    const elevation=fixed?.863:portrait?.674:.552
    const lead=(fixed?3:portrait?5:4.6)+zoom*(fixed?1.6:portrait?3.2:2.8)
    const along=c.forward<0?clamp(1+c.forward*.27,-.7,1):1
    const aim=c.a+assist*(angle(roadAngle-c.a)*.74+bend*.28)
    camTarget.set(c.x+cos(aim)*lead*along,0,c.y+sin(aim)*lead*along)
    if(reset)focus.copy(camTarget)
    else focus.lerp(camTarget,1-Math.exp(-delta*13))
    const across=(focus.z-c.y)*cos(heading)-(focus.x-c.x)*sin(heading)
    const bound=portrait?Math.min(2.1,dist*camera.aspect*.12):dist*.145
    const excess=across-clamp(across,-bound,bound)
    focus.x+=sin(heading)*excess;focus.z-=cos(heading)*excess
    const shake=sim.hit&&!reduced?Math.max(0,1-(sim.time-sim.hit.time)*4.1)*Math.min(.29,sim.hit.force*.017):0
    camera.position.set(focus.x-dist*cos(heading)*cos(elevation),dist*sin(elevation)+shake*sin(sim.time*107),focus.z-dist*sin(heading)*cos(elevation))
    camera.lookAt(focus.x+shake*cos(sim.time*132),.23,focus.z)
    const x=Math.round(c.x*8)/8,z=Math.round(c.y*8)/8
    sun.target.position.set(x,0,z);sun.position.set(x+24,28,z-31)
    marker.position.set(c.x,2.32,c.y)
    marker.scale.set(dist*.043,dist*.029,1)
    cars.forEach((fn,i)=>{
      const car=sim.cars[i]
      if(car?.finish&&i){
        const age=sim.time-car.finish
        fn(age<1.4?{...car,...road(car.s+age*18,car.d)}:null)
      }else fn(car)
    })
    debris(sim.debris)
    fx(sim,delta,reset)
    renderer.render(scene,camera)
  }
  const projected=new T.Vector3()
  render.anchor=c=>{
    projected.set(c.x,1.55,c.y).project(camera)
    if(Math.abs(projected.z)>1||Math.abs(projected.x)>1||Math.abs(projected.y)>1)return null
    return [(projected.x+1)*50,(1-projected.y)*50]
  }
  render.inspect=inspect
  return render
}
