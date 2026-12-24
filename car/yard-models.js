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
// their own coordinate frames. No CPU geometry rebuilding while driving.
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
export function carModel(scene,tex,index){
  const root=group(scene),body=group(root),wheels=[]
  const wreck=index!==0
  const paint=mat([0xffeecf,0xc14c32,0x788ca0,0x9c9c84,0x648871][index],tex.steel,24)
  const black=mat(0x14171b),rubber=mat(0x222021),rim=mat(0x474342,null,39)
  const trim=mat(0xa29e93,null,70),hood=mat(0x363539,tex.asphalt,24)
  const glass=mat(wreck?0x807067:0xffffff,tex.windows,55)
  glass.specular.set(0x191916)
  const lamps=mat(0xa01b11),bulb=mat(0xeee4c5,null,60)
  if(!wreck)bulb.emissive.set(0xffdb9a).multiplyScalar(.62)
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
  const h=wreck?1.32:1.49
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
    bumper.rotation.x=k*(wreck?.082:.016)
    box(body,black,k*2.452,.655,0,.063,.301,1.78)
    box(body,lamps,-2.495,.67,k*.573,.037,.154,.5)
    for(let j=0;j<3;j++)box(body,black,-2.523,.67,k*(.462+j*.125),.019,.16,.023)
    for(let j=0;j<2;j++){
      const cyl=tube(body,bulb,2.489,.682,k*(.57+j*.218),.098,.066)
      cyl.rotation.z=half
    }
    for(const x of [-1.51,1.51]){
      const hub=group(root)
      hub.position.set(x,.372,k*.96);wheels.push(hub)
      for(const [r,off,len,m] of [[.382,0,.256,rubber],[.259,.127,.023,rim],[.208,.14,.02,black],[.117,.16,.02,rim],[.054,.18,.02,trim]]){
        tube(hub,m,0,0,k*off,r,len,22).rotation.x=half
      }
      if(!wreck)for(let i=0;i<5;i++){
        tube(hub,trim,Math.sin(i*1.257)*.086,Math.cos(i*1.257)*.086,k*.177,.015,.021,6).rotation.x=half
      }
      batch(hub)
    }
  }
  box(body,trim,-2.48,.859,0,.028,.041,1.746)
  for(let j=0;j<5;j++)box(body,rim,2.488,.54+j*.052,0,.024,.019,.886)
  tube(body,black,-2.352,.245,.65,.067,.54).rotation.z=half
  if(!wreck){
    const num=artwork(256,192,g=>{
      g.translate(124,99);g.transform(1,0,-.12,1,0,0)
      g.font='900 179px sans-serif';g.textBaseline='middle';g.textAlign='center'
      g.strokeStyle='#141312';g.lineWidth=17;g.strokeText('27',0,5,225)
      g.fillStyle='#eee4c9';g.fillText('27',0,5,225)
    })
    const decal=mat(0xffffff,num);decal.alphaTest=.5
    const roof=mesh(body,new T.PlaneGeometry(1.06,.87),decal,-.218,1.55,0)
    roof.rotation.set(-half,-half,0,'YXZ')
    for(const k of [-1,1])mesh(body,new T.PlaneGeometry(.93,.64),decal,0,.689,k*1.02).rotation.y=k<0?Math.PI:0
    const tag=artwork(256,72,g=>{
      g.fillStyle='#d4a743';g.fillRect(0,0,256,72);g.fillStyle='#151618';g.font='bold 56px monospace';g.fillText('BDK  27',9,55,238)
    })
    mesh(body,new T.PlaneGeometry(.55,.163),mat(0xffffff,tag),-2.5,.66,0).rotation.y=-half
    // Visible cross brace on the rear glass.
    for(const k of [-1,1])quad(body,black,[-1.52,1.055,-.6*k],[-1.52,1.055,-.54*k],[-.88,h+.005,.6*k],[-.88,h+.005,.54*k])
  }else{
    box(body,rim,-.1,h+.05,0,.083,.02,1.55).rotation.y=.36
    box(body,paint,1.73,1.01,0,1.25,.061,1.68).rotation.z=-.19
    wheels[1].rotation.x=.31
  }
  batch(body)
  return c=>{
    root.position.set(c.x,.031,c.y);root.rotation.y=-c.a
    body.rotation.x=c.roll;body.rotation.z=c.pitch
    lamps.emissive.set(c.braking?0xff2815:0x340300)
    if(!wreck)for(const hub of wheels){
      hub.rotation.order='YXZ';hub.rotation.y=hub.position.x>0?-c.steer:0
      hub.rotation.z=-c.wheel
    }
  }
}
