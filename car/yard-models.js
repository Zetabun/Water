import {numbers} from './yard-physics.js?v=9'
import * as T from './three.js'
const half=Math.PI/2
const group=parent=>{const root=new T.Group();parent.add(root);return root}
export const mat=(color,map=null,shininess=12)=>new T.MeshPhongMaterial({color,map,shininess,specular:shininess>45?0x807a70:0x232323,side:T.DoubleSide})
export function mesh(root,geo,material,x=0,y=0,z=0){
  const o=new T.Mesh(geo,material)
  o.position.set(x,y,z);root.add(o)
  o.castShadow=o.receiveShadow=true
  return o
}
export function box(root,m,x,y,z,w,h,d){
  return mesh(root,new T.BoxGeometry(w,h,d),m,x,y,z)
}
export function tube(root,m,x,y,z,r,l,n=16){
  return mesh(root,new T.CylinderGeometry(r,r,l,n),m,x,y,z)
}
// Batch rigid assemblies by material. Moving suspension and wheels have
// their own coordinate frames. Bodywork updates only when damage changes.
export function batch(parent){
  const byMat=new Map()
  for(const child of [...parent.children]){
    if(!child.isMesh)continue
    child.updateMatrix()
    const geo=child.geometry.index?child.geometry.toNonIndexed():child.geometry
    geo.applyMatrix4(child.matrix)
    const m=child.material
    if(!byMat.has(m))byMat.set(m,[])
    byMat.get(m).push(geo)
    parent.remove(child)
  }
  for(const [m,geos] of byMat){
    const result=new T.BufferGeometry()
    for(const name of ['position','normal','uv']){
      const n=geos.reduce((v,o)=>v+o.attributes[name].array.length,0)
      const data=new Float32Array(n)
      let start=0
      for(const geo of geos){
        const arr=geo.attributes[name].array;data.set(arr,start);start+=arr.length
      }
      result.setAttribute(name,new T.BufferAttribute(data,name==='uv'?2:3))
    }
    mesh(parent,result,m)
  }
}
export function artwork(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}
export function quad(root,m,a,b,c,d){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3))
  geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
  geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals()
  return mesh(root,geo,m)
}
export function blob(root,map,w,h,y,alpha=.89){
  const plane=mesh(root,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:alpha}),0,y,0)
  plane.rotation.x=-half;plane.castShadow=plane.receiveShadow=false
  return plane
}
// Add deformation vertices to long panels only when the car first takes a
// hit. Rebuild from the same rest pose every time, including after restart.
function tessellate(geometry){
  const {position,uv}=geometry.attributes
  const points=[],coords=[]
  const vertex=i=>[position.getX(i),position.getY(i),position.getZ(i),uv.getX(i),uv.getY(i)]
  function split(a,b,c,depth){
    if(depth<6){
      const dist=(v,w)=>(v[0]-w[0])**2+(v[1]-w[1])**2+(v[2]-w[2])**2
      const ab=dist(a,b),bc=dist(b,c),ca=dist(c,a)
      if(Math.max(ab,bc,ca)>.1024){
        if(bc>ab&&bc>=ca)[a,b,c]=[b,c,a]
        else if(ca>ab)[a,b,c]=[c,a,b]
        const mid=a.map((n,i)=>(n+b[i])*.5)
        split(a,mid,c,depth+1);split(mid,b,c,depth+1)
        return
      }
    }
    for(const v of [a,b,c]){points.push(v[0],v[1],v[2]);coords.push(v[3],v[4])}
  }
  for(let i=0;i<position.count;i+=3)split(vertex(i),vertex(i+1),vertex(i+2),0)
  const result=new T.BufferGeometry()
  result.setAttribute('position',new T.Float32BufferAttribute(points,3))
  result.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  result.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(points.length).fill(1),3))
  result.userData.rest=result.attributes.position.array.slice()
  return result
}
const sat=v=>Math.max(0,Math.min(1,v))
function crush(body,damage){
  // Make a light dent legible at phone scale while capping full crush.
  const zones=damage.map(v=>Math.pow(v,.72))
  for(const part of body.children){
    if(!part.geometry.userData.rest){
      const old=part.geometry
      part.geometry=tessellate(old);old.dispose()
      part.material.vertexColors=true;part.material.needsUpdate=true
    }
    const geo=part.geometry,base=geo.userData.rest
    const {position,color}=geo.attributes
    for(let i=0;i<position.count;i++){
      const x=base[i*3],y=base[i*3+1],z=base[i*3+2]
      const k=x>0?0:5
      const end=zones[k+1],corner=zones[k+(z<0?0:2)]
      const side=zones[z<0?3:4]
      const u=Math.abs(x),v=Math.abs(z)
      const blend=sat(v*1.15)
      const strength=(1-blend)*end+blend*corner
      const crush=strength*sat((u-.94)/1.51)
      const door=side*sat(1-u*.59)*sat((v-.38)*1.7)
      const load=crush+door
      const wrinkle=Math.sin(z*13+x*8)*Math.cos(x*6+y*15)
      const fold=Math.sin(sat((u-1.02)/1.56)*Math.PI)
      const buckle=(.42*strength*fold*sat((y-.6)*3.5)-.22*crush)+load*(.09*wrinkle-.12*sat((.6-y)*4))
      position.setXYZ(i,x-Math.sign(x)*crush*(.91+.11*wrinkle),
        Math.max(.11,y+buckle+door*wrinkle*.14),
        z-Math.sign(z)*(door*.44+crush*v*.14)+load*wrinkle*.058)
      const soot=sat(load*(.73+.53*wrinkle))
      color.setXYZ(i,1-.79*soot,1-.9*soot,1-.93*soot)
    }
    position.needsUpdate=color.needsUpdate=true
    geo.computeVertexNormals();geo.computeBoundingSphere()
  }
}
function wheel(hub,k,detailed,rubber,rim,black,trim){
  for(const [r,off,len,m] of [[.382,0,.256,rubber],[.259,.127,.023,rim],[.208,.14,.02,black],[.117,.16,.02,rim],[.054,.18,.02,trim]]){
    tube(hub,m,0,0,k*off,r,len,22).rotation.x=half
  }
  if(detailed)for(let i=0;i<5;i++){
    tube(hub,trim,Math.sin(i*1.257)*.086,Math.cos(i*1.257)*.086,k*.177,.015,.021,6).rotation.x=half
  }
  batch(hub)
}

// One shared mesh template, with at most four detached wheels per car.
export function looseWheels(scene,tex){
  const template=new T.Group(),pool=[]
  wheel(template,1,true,mat(0x222021),mat(0x474342),mat(0x14171b),mat(0xa29e93))
  return debris=>{
    while(pool.length<debris.length){
      const hub=template.clone(),shadow=blob(scene,tex.shadow,1.35,1.08,.045,.78)
      scene.add(hub);pool.push({hub,shadow})
    }
    pool.forEach(({hub,shadow},i)=>{
      const w=debris[i]
      hub.visible=shadow.visible=!!w
      if(!w)return
      hub.position.set(w.x,w.h,w.y)
      hub.rotation.set(-w.lean,-w.a,-w.spin,'YXZ')
      shadow.position.set(w.x,.045,w.y)
      shadow.material.opacity=.8/Math.max(1,2.5*w.h)
    })
  }
}

export function carModel(scene,tex,index){
  const root=group(scene),body=group(root),wheels=[]
  const numText=String(numbers[index]).padStart(2,'0')
  const paint=mat([0xffeecf,0xff5639,0x398dfa,0xf4f4eb,0x1ec891][index],index?tex.primer:tex.steel,24)
  const black=mat(0x14171b),rubber=mat(0x222021),rim=mat(0x474342,null,39)
  const trim=mat(0xa29e93,null,70),hood=mat(0x363539,tex.asphalt,24)
  const glass=mat(0xffffff,tex.windows,55)
  glass.specular.set(0x191916)
  const lights=[]
  blob(root,tex.shadow,7,3.47,.048)
  box(body,black,0,.34,0,4.77,.28,1.8)
  for(const k of [-1,1]){
    // The angled rubber trim visually follows the physical wheel opening.
    for(const x of [-1.51,1.51]){
      const arch=mesh(body,new T.RingGeometry(.403,.458,24,1,0,Math.PI),rim,x,.365,1.011*k)
      arch.rotation.y=k<0?Math.PI:0
    }
    box(body,trim,-.18,1.537,k*.719,1.31,.022,.027)
    box(body,rim,1.635,1.014,k*.681,1.15,.021,.018).rotation.z=-.048
    box(body,rim,-1.826,1.04,k*.768,.665,.019,.014).rotation.z=.077
  }
  // Folded coachwork around wheel openings, waistline and deck.
  const frames=[[-2.42,.9,.89],[-2.21,.99,.99],[-1.55,1.05,1.005],[-1.03,1.055,1.01],
    [.95,1.04,1.01],[1.62,1.025,1],[2.26,.96,.98],[2.45,.91,.88]]
  for(let i=1;i<frames.length;i++){
    const [x,y,z]=frames[i-1],[u,v,w]=frames[i]
    const panel=x>=.95?hood:paint
    quad(body,panel,[x,y,-z+.1],[x,y,z-.1],[u,v,w-.1],[u,v,-w+.1])
    for(const side of [-1,1]){
      const A=side*z,B=side*w
      quad(body,paint,[x,y,A-side*.1],[u,v,B-side*.1],[u,v-.115,B],[x,y-.115,A])
      quad(body,paint,[x,y-.115,A],[u,v-.115,B],[u,.596,B],[x,.596,A])
      if(i!==2&&i!==3&&i!==6)
        quad(body,paint,[x,.596,A],[u,.596,B],[u,.32,B*.94],[x,.32,A*.94])
    }
  }
  box(body,paint,0,.43,0,2.15,.33,1.98)
  box(body,paint,-2.19,.44,0,.49,.32,1.85)
  box(body,paint,2.13,.44,0,.51,.32,1.86)
  // Glass and roof are built from sloped faces so reflections follow yaw.
  const h=1.49
  quad(body,glass,[1.07,1.04,.886],[1.07,1.04,-.886],[.445,h,-.708],[.445,h,.708])
  quad(body,glass,[-1.52,1.049,-.855],[-1.52,1.049,.855],[-.87,h,.707],[-.87,h,-.707])
  box(body,paint,-.215,h+.022,0,1.38,.063,1.47)
  for(const k of [-1,1]){
    const z=k*.89,t=k*.724
    quad(body,glass,[1.05,1.04,z],[.45,h,t],[-.87,h,t],[-1.5,1.05,z])
    quad(body,paint,[-1.55,1.052,z],[-.87,h+.045,t],[-.67,h+.045,t],[-1.16,1.05,z])
    quad(body,trim,[1.09,1.04,z],[.48,h+.05,t],[.43,h+.05,t],[1.01,1.04,z])
    quad(body,black,[-.43,1.034,z*1.02],[-.44,h,t*1.025],[-.54,h,t*1.025],[-.54,1.034,z*1.02])
    box(body,trim,-.15,1.037,k*.905,2.29,.027,.032)
    box(body,black,-.1,.321,k*.979,2.06,.073,.062)
    box(body,trim,-.54,.934,k*1.002,.218,.03,.036)
    box(body,black,-.75,.66,k*1.012,.014,.59,.008)
    box(body,black,.88,.66,k*1.012,.014,.59,.008)
    box(body,trim,.805,1.107,k*1.052,.115,.114,.22)
    const bumper=box(body,trim,k*2.435,.406,0,.167,.196,1.956)
    bumper.rotation.x=k*.016
    box(body,black,k*2.452,.655,0,.063,.301,1.78)
    const lamps=mat(0xa01b11),bulb=mat(0xeee4c5,null,60)
    lights.push({lamps,bulb,side:k<0?0:2})
    box(body,lamps,-2.495,.67,k*.573,.037,.154,.5)
    for(let j=0;j<3;j++)box(body,black,-2.523,.67,k*(.462+j*.125),.019,.16,.023)
    for(let j=0;j<2;j++){
      const cyl=tube(body,bulb,2.489,.682,k*(.57+j*.218),.098,.066)
      cyl.rotation.z=half
    }
    for(const x of [-1.51,1.51]){
      const hub=group(root)
      hub.position.set(x,.372,k*.96);wheels.push(hub)
      wheel(hub,k,!index,rubber,rim,black,trim)
      // A torn-off wheel leaves the brake and bent suspension behind.
      const stub=group(root)
      box(stub,rim,0,.01,-k*.16,.13,.112,.35)
      tube(stub,trim,0,0,0,.17,.055,16).rotation.x=half
      tube(stub,black,0,0,k*.036,.105,.05,12).rotation.x=half
      tube(stub,rim,0,0,k*.086,.058,.09,10).rotation.x=half
      batch(stub);stub.visible=false
      hub.zone=(x>0?0:5)+(k>0?2:0);hub.stub=stub
    }
  }
  box(body,trim,-2.48,.859,0,.028,.041,1.746)
  for(let j=0;j<5;j++)box(body,rim,2.488,.54+j*.052,0,.024,.019,.886)
  tube(body,black,-2.352,.245,.65,.067,.54).rotation.z=half
  {
    const num=artwork(256,192,g=>{
      g.translate(124,99);g.transform(1,0,-.12,1,0,0)
      g.font='900 179px sans-serif';g.textBaseline='middle';g.textAlign='center'
      g.strokeStyle='#141312';g.lineWidth=17;g.strokeText(numText,0,5,225)
      g.fillStyle='#eee4c9';g.fillText(numText,0,5,225)
    })
    const decal=mat(0xffffff,num);decal.alphaTest=.5
    const roof=mesh(body,new T.PlaneGeometry(1.06,.87),decal,-.218,1.55,0)
    roof.rotation.set(-half,-half,0,'YXZ')
    for(const k of [-1,1])mesh(body,new T.PlaneGeometry(.93,.64),decal,0,.689,k*1.02).rotation.y=k<0?Math.PI:0
    const tag=artwork(256,72,g=>{
      g.fillStyle='#d4a743';g.fillRect(0,0,256,72);g.fillStyle='#151618';g.font='bold 56px monospace';g.fillText('BDK  '+numText,9,55,238)
    })
    mesh(body,new T.PlaneGeometry(.55,.163),mat(0xffffff,tag),-2.5,.66,0).rotation.y=-half
    // Visible cross brace on the rear glass.
    for(const k of [-1,1])quad(body,black,[-1.52,1.055,-.6*k],[-1.52,1.055,-.54*k],[-.88,h+.005,.6*k],[-.88,h+.005,.54*k])
  }
  // Each upgrade uses its own material so it can be hidden in practice.
  // Welded components join the deformable body and share its rest pose.
  let intake,guard,calipers
  if(index===0){
    intake=mat(0x242629,null,54);guard=mat(0x7b807f,null,78)
    calipers=mat(0xcc3921,null,25)
    box(body,intake,1.55,1.077,0,.76,.15,.68)
    for(const z of [-.20,0,.20])box(body,intake,1.63,1.16,z,.58,.055,.075)
    for(const k of [-1,1]){
      box(body,guard,0,.49,k*1.025,1.92,.11,.082)
      for(const z of [-.8,.8])box(body,guard,k*2.51,.56,z,.12,.52,.098)
      box(body,guard,k*2.55,.44,0,.12,.13,1.96)
    }
    for(const hub of wheels){
      hub.caliper=box(root,calipers,0,0,0,.115,.18,.045)
    }
  }
  batch(body)
  let current,revision=0,sag=0,roll=0,pitch=0
  return c=>{
    root.visible=!!c
    if(!c)return
    if(current!==c||c.revision!==revision){
      if(c.revision||revision)crush(body,c.damage)
      current=c;revision=c.revision
      if(index===0){
        intake.visible=c.mods[0]>0;guard.visible=c.mods[2]>0
        calipers.visible=c.mods[3]>0
      }
      sag=roll=pitch=0
      for(const hub of wheels){
        const side=hub.position.z<0?-1:1
        const axle=hub.zone<3?1:-1
        const wear=c.suspension[hub.zone],d=c.damage[hub.zone],off=wear===1
        hub.visible=!off;hub.stub.visible=off
        if(hub.caliper){
          hub.scale.z=1+.075*c.mods[1]
          hub.caliper.visible=!off
          hub.caliper.position.set(axle*(1.51-.22*d)-.15,.39,side*(1.113-.12*d+.012*c.mods[1]))
        }
        hub.stub.position.set(axle*(1.51-.2*d),.189,side*.94)
        hub.stub.rotation.x=side*.32
        hub.position.z=side*(.96-.12*d)
        hub.position.x=axle*(1.51-.22*d)
        const drop=off?1:wear*.38
        sag+=drop*.067;roll+=side*drop*.082;pitch-=axle*drop*.049
      }
    }
    root.position.set(c.x,.031,c.y);root.rotation.y=-c.a
    body.position.y=-Math.min(.145,sag)
    body.rotation.x=c.roll+roll;body.rotation.z=c.pitch+pitch
    for(const {lamps,bulb,side} of lights){
      const front=c.damage[side]+c.damage[1]*.33>.8
      const rear=c.damage[5+side]+c.damage[6]*.33>.8
      bulb.color.set(front?0x25211f:0xeee4c5)
      bulb.emissive.set(front?0:0xffdb9a).multiplyScalar(.62)
      lamps.color.set(rear?0x221b1a:0xa01b11)
      lamps.emissive.set(rear?0:c.braking?0xff2815:0x340300)
    }
    for(const hub of wheels){
      if(!hub.visible)continue
      const wear=c.suspension[hub.zone],side=Math.sign(hub.position.z)
      hub.rotation.order='YXZ'
      hub.rotation.x=side*(wear*.31+Math.sin(c.wheel)*wear*.075)
      hub.rotation.y=(hub.zone<3?-c.steer:0)+side*wear*.125
      hub.rotation.z=-c.wheel
    }
  }
}
