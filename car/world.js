import {realistic} from './real.js?v=4'
import {point,track,corners,rail} from './core.js?v=4'
import {drawCar} from './saloon.js?v=4'
const scale=8, ox=152, oy=87, TAU=2*Math.PI
let ground,items=[],seed=27
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const atlas=new Image()
atlas.src='./paddock.webp'
function add(s,d,id,w,h=w){items.push({...point(s,d),id,w,h,s})}
function bake(){
  ground=document.createElement('canvas')
  ground.width=550*scale;ground.height=388*scale
  const g=ground.getContext('2d',{alpha:false})
  // Two repeating textures keep the whole course in one mobile-sized bitmap.
  function texture(base,tones,count){
    const tile=document.createElement('canvas')
    tile.width=tile.height=384
    const t=tile.getContext('2d')
    t.fillStyle=base;t.fillRect(0,0,384,384)
    for(let i=0;i<count;i++){
      t.fillStyle=tones[i%tones.length]
      t.fillRect(rand()*384|0,rand()*384|0,1+(rand()*4|0),1+(rand()*2|0))
    }
    return g.createPattern(tile,'repeat')
  }
  g.fillStyle=texture('#98a94a',['#789c40','#7c9f42','#afc254','#b8ca5e','#a1ae53','#a5ae52','#ddd774'],12500)
  g.fillRect(0,0,ground.width,ground.height)
  const asphalt=texture('#50505b',['#595968','#494c5b','#626171','#545562','#515261'],22000)
  g.translate(ox*scale,oy*scale)
  function line(d,w,color,from=0,to=track,delta=.85){
    g.beginPath()
    for(let s=from;s<to+delta;s+=delta){
      const p=point(Math.min(to,s),d)
      g.lineTo(p.x*scale,p.y*scale)
    }
    g.strokeStyle=color;g.lineWidth=w*scale;g.stroke()
  }
  g.lineJoin='round'
  line(0,19,'#a7ae5c');line(0,17.4,'#b9a576');line(0,16.5,'#434550')
  line(0,15.9,asphalt)
  for(const dir of [-1,1]){
    // Dappled patches and rubber along the racing line.
    for(let s=1;s<track;s+=1.4){
      const p=point(s,dir*(8+rand()*13))
      for(let j=0;j<18;j++){
        g.fillStyle=j%3?'#f5e58880':'#44593270'
        g.fillRect(p.x*scale+rand()*17,p.y*scale+rand()*13,1+rand()*3,1+rand()*2)
      }
    }
    line(dir*1.15,.85,'#1b1f301c')
    line(dir*1.17,.19,'#1b1f3019')
    line(dir*7.58,.21,'#f9f3da')
    line(dir*7.24,.09,'#383d4e')
    line(dir*12,.68,'#536436')
    for(let s=0;s<track;s+=3.7){
      const pos=point(s,dir*12)
      g.fillStyle='#323539';g.fillRect(pos.x*scale-2,pos.y*scale-2,5,5)
    }
    for(const c of corners){
      line(dir*8.12,.92,'#f3e9d6',c.entry-14,c.endS+10)
      for(let s=c.entry-14;s<c.endS+10;s+=4)line(dir*8.12,.92,'#d73b37',s,s+2)
      line(dir*8.55,.12,'#34313770',c.entry-14,c.endS+10)
      for(let j=0;j<15;j++){
        const offset=rand()*8-4
        line(offset,.1+rand()*.19,'#1419351a',c.entry-rand()*48,c.endS+rand()*22)
      }
    }
    for(let s=-32;s<track-32;s+=11){
      if(dir<0&&s>0&&s<38)continue
      const p=point(s,dir*(16+rand()*6))
      if(rand()<.77)add(s,dir*14,rand()<.6?4:6,3.2,2.95)
      if(rand()<.32)add(s+5,dir*13.4,6,2.4,1.84)
      if(rand()<.58){
        const off=dir*(21+rand()*4),prop=[1,2,3,4,5][Math.floor(rand()*5)]
        add(s,off,prop,prop===4?3.4:prop===5?4.1:6.7)
      }
      if(rand()<.075)add(s,dir*18,7,5,7)
      if(rand()<.45)add(s+5,dir*22,s%3?0:8,10,10)
      for(let i=0;i<3;i++){
        const w=9+rand()*9
        add(s+rand()*12,dir*(28+rand()*26),rand()>.28?0:8,w,w*1.12)
      }
      g.fillStyle='#354d3e22'
      g.beginPath();g.arc(p.x*scale,p.y*scale,rand()*36,0,TAU);g.fill()
    }
  }
  // Parked spectators and staff on the home straight.
  add(7,-15,3,5.9);add(14,-17,2,7);add(20,-14,5,4.4);add(3,-16,7,4.3,6.5)
  for(const s of [2,11,17,26,31])add(s,-13.6,4,3.6)
  for(const s of [22,24,28])add(s,-13,6,2.4,1.8)
  for(const s of [3,16,23,32])add(s,-24,0,12,13)
  for(const c of corners){
    for(const n of [100,50]){
      add(c.gate-n,-c.dir*9.9,'board',2.3,1.35)
      items.at(-1).text=String(n)
    }
    for(let s=c.entry+4;s<c.endS;s+=16){
      add(s,-c.dir*10,'sign',3.2,1.55)
      items.at(-1).dir=c.dir
    }
  }
  // Suppress infield objects that would cross the opposite side of a tight turn.
  const route=Array.from({length:Math.ceil(track/2)},(_,i)=>point(i*2))
  items=items.filter(item=>typeof item.id==='string'||!route.some(p=>
    (p.x-item.x)**2+(p.y-item.y)**2<(9+item.w*.72)**2))
  const p=point(0)
  g.save();g.translate(p.x*scale,p.y*scale)
  for(let j=0;j<3;j++)for(let k=-15;k<15;k++){
    g.fillStyle=(j+k)%2?'#fcf8e1':'#1a1926'
    g.fillRect(j*4,k*4,4,4)
  }
  g.restore()
  for(let i=0;i<4;i++){
    const s=8-i*8
    const offset=[-2.3,1.65,-5.55,5.35][i]
    for(const side of [-1,1])line(offset+side*1.45,.13,'#eeeee2',s+1,s+3.2)
    const p=point(s+3.2,offset)
    g.fillStyle='#eeeee2';g.fillRect(p.x*scale,p.y*scale-12,1.2,24)
  }
}
export function map(canvas,race){
  const g=canvas.getContext('2d')
  g.clearRect(0,0,canvas.width,canvas.height)
  g.save();g.scale(canvas.width/440,canvas.height/244);g.translate(88,21)
  g.lineJoin='round';g.beginPath()
  for(let s=0;s<track;s+=2){const p=point(s);g.lineTo(p.x,p.y)}
  g.closePath()
  for(const [w,col] of [[20,'#0b0e19'],[10,'#e0e6ee']]){
    g.strokeStyle=col;g.lineWidth=w;g.stroke()
  }
  const p=point(0)
  g.fillStyle='#ffc822';g.fillRect(p.x-4,-14,8,28)
  if(race)for(const c of [...race.cars].reverse()){
    const p=point(c.s);g.fillStyle=c.i?'#ff6954':'#ffdb18'
    g.beginPath();g.arc(p.x,p.y,c.i?12:17,0,TAU);g.lineWidth=5;g.strokeStyle='#161526';g.fill();g.stroke()
  }
  g.restore()
}
function board(g,item,z){
  const {x,y,w,h,id,text,dir}=item
  const a=Math.max(w*z,id==='board'?24:30),b=a*h/w
  g.save();g.translate(Math.round(x),Math.round(y));g.scale(a/36,b/19)
  g.fillStyle='#28242b';g.fillRect(-12,-6,2,7);g.fillRect(10,-6,2,7)
  g.fillRect(-18,-23,36,20)
  if(id==='board'){
    g.fillStyle='#ffffee';g.fillRect(-17,-22,34,17)
    g.fillStyle='#131724';g.font='bold 15px monospace';g.textAlign='center';g.fillText(text,0,-8)
  }else{
    g.scale(dir,1);g.fillStyle='#ffcc2b';g.fillRect(-18,-23,2,20)
    g.fillStyle='#fff'
    for(const x of [-13,-3,7]){
      g.beginPath();g.moveTo(x,-21);g.lineTo(x+5,-21);g.lineTo(x+10,-13);g.lineTo(x+5,-5);g.lineTo(x,-5);g.lineTo(x+5,-13);g.fill()
    }
  }
  g.restore()
}
// The ground and trackside objects share a pinhole projection. Rotate one
// small texture under the camera and sample it in strips for the road plane.
const plane=document.createElement('canvas')
plane.width=944;plane.height=1152
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
const surface=plane.getContext('2d',{alpha:false})
surface.imageSmoothingEnabled=false
function roadway(g,w,h,base,angle,z,cx,cy,tilt,k){
  const mid=plane.width/2,origin=820
  surface.setTransform(1,0,0,1,mid,origin)
  const inverse=y=>(y-cy)*scale/(z*tilt+k*(y-cy))
  // Only sample the patch visible below this camera. Bounding the source
  // also keeps WebKit from shifting the large rotated canvas on portrait.
  const far=-inverse(0),near=inverse(h+8)
  const fov=scale/z*(1+k*far/scale)
  surface.save();surface.beginPath()
  surface.rect(-cx*fov-2,-far-2,w*fov+4,far+near+4);surface.clip()
  surface.rotate(-angle)
  const bx=(base.x+ox)*scale,by=(base.y+oy)*scale
  const radius=Math.ceil(Math.hypot(Math.max(cx,w-cx)*fov,Math.max(far,near)))+6
  const x=Math.max(0,Math.floor(bx-radius)),y=Math.max(0,Math.floor(by-radius))
  const sw=Math.min(radius*2,ground.width-x),sh=Math.min(radius*2,ground.height-y)
  surface.drawImage(ground,x,y,sw,sh,x-bx,y-by,sw,sh)
  surface.restore()
  const inc=Math.max(2,Math.ceil(h/190))
  for(let y=0;y<h;y+=inc){
    const a=inverse(y),b=inverse(y+inc)
    const f=scale/z*(1-k*(a+b)*.5/scale)
    g.drawImage(plane,mid-cx*f,origin+a,w*f,b-a,0,y,w,inc)
  }
}
function drawRails(g,screen,s,w,h){
  for(const side of [-1,1]){
    let last
    for(let d=Math.floor(s/2)*2-64;d<s+104;d+=2){
      const p=screen(point(d,rail*side))
      if(last&&p.x>-110&&p.x<w+110&&p.y>-60&&p.y<h+90&&p.z>0&&last.z>0){
        for(const [height,depth,color] of [[0,.28,'#353536'],[.23,.48,'#686770'],[.29,.09,'#b9b9b8'],[.43,.09,'#303140'],[.56,.09,'#deded5'],[.74,.09,'#fdf7dd']]){
          g.fillStyle=color;g.beginPath()
          g.moveTo(last.x,last.y-last.z*height)
          g.lineTo(p.x,p.y-p.z*height)
          g.lineTo(p.x,p.y-p.z*(height+depth));g.lineTo(last.x,last.y-last.z*(height+depth));g.fill()
        }
        g.fillStyle='#424149';g.fillRect(p.x-.06*p.z,p.y-p.z*.26,.14*p.z,.29*p.z)
      }
      last=p
    }
  }
}
function smoke(g,r,screen){
  const c=r.cars[0],marks=r.marks??=[]
  if(c.skid>.23&&(!marks.length||r.time-marks.at(-1).t>1/40)){
    marks.push({t:r.time,load:c.skid,grass:c.grass,s:c.s,tyres:[-1,1].map(d=>point(c.s-1.78,c.offset+d-1.75*c.yaw))})
  }
  while(marks.length&&r.time-marks[0].t>1.45)marks.shift()
  let last
  for(const m of marks){
    const age=r.time-m.t
    for(let j=0;j<2;j++){
      const p=screen(m.tyres[j])
      if(p.z<0||p.y>g.canvas.height+p.z*3)continue
      if(last&&m.t-last.t<.12){
        const a=screen(last.tyres[j])
        g.strokeStyle=(m.grass?'rgba(97,65,20,':'rgba(18,20,31,')+(.53*m.load*(1-age/1.45))+')'
        g.lineWidth=Math.max(1,p.z*.23)
        g.beginPath();g.moveTo(a.x,a.y);g.lineTo(p.x,p.y);g.stroke()
      }
      if(age<.62){
        const b=p.z*(.25+age*2.2)*m.load
        g.fillStyle=(m.grass?'rgba(193,149,74,':'rgba(231,228,216,')+(.62*m.load*(1-age/.62))+')'
        if(m.grass){
          const dx=Math.cos(m.s*3+j)*age*6*p.z
          g.fillRect(p.x+dx,p.y-4*age*(.68-age)*p.z*3,p.z*.17,p.z*.14)
        }
        g.fillRect(p.x-b*.5+Math.sin(m.s)*b*.55,p.y-b*1.25,b,b*.84)
      }
    }
    last=m
  }
}
function sparks(g,r,screen){
  const hit=r.hit
  if(!hit)return
  const age=r.time-hit.t
  if(age>.68)return
  const p=screen(point(hit.s,rail*hit.side))
  if(p.z<=0)return
  for(let i=0;i<27;i++){
    const elapsed=age-i*.003
    if(elapsed<0||elapsed>.26+.35*(i%7)/6)continue
    const dx=Math.sin(i*117)*elapsed*(4+i%11)
    const dy=-.48-(5+i%7)*elapsed+17*elapsed*elapsed
    g.fillStyle=['#fff9cb','#ffa626','#ff6536','#483d3f'][i%4]
    const size=Math.max(2,p.z*(.07+.05*(i%3)))
    g.fillRect(p.x+dx*p.z,p.y+dy*p.z,size*1.6,size)
  }
}
// Keep the last two physics poses so a frame landing between ticks can
// display the corresponding fraction of both car and camera motion.
export function capturePose(r){
  const prev=r.previous??={camera:{},cars:r.cars.map(()=>({}))}
  Object.assign(prev.camera,r.camera)
  for(const c of r.cars){
    const last=prev.cars[c.i]
    last.s=c.s;last.offset=c.offset;last.yaw=c.yaw
  }
}
export function render(canvas,r,fraction=1){
  if(!r.realistic&&!ground)bake()
  const g=canvas.getContext('2d',{alpha:false}), w=canvas.width,h=canvas.height
  const prev=r.previous||r
  const mix=(a,b)=>a+(b-a)*fraction
  const cam=r.camera,old=prev.camera
  const cars=r.cars.map(c=>{
    const last=prev.cars[c.i]
    return {car:c,s:mix(last.s,c.s),offset:mix(last.offset,c.offset),yaw:mix(last.yaw,c.yaw)}
  })
  if(r.realistic)return realistic(g,r,cars,mix(old.angle,cam.angle),mix(old.offset,cam.offset),mix(old.speed,cam.speed),mix(old.zoom,cam.zoom))
  const me=cars[0],base=point(me.s,mix(old.offset,cam.offset)),portrait=h>w
  const hitAge=r.hit?r.time-r.hit.t:1
  const kick=calm?0:Math.max(0,1-hitAge/.23)**2
  const zoom=1+mix(old.speed,cam.speed)*.002+(calm?0:mix(old.zoom,cam.zoom)*.033)
  const z=Math.max(w/58,h/67,Math.min(w/(portrait?22:31),h/(portrait?44:14.2)))/zoom
  const tilt=portrait?.52:.386,k=portrait?.006:.0105
  const angle=mix(old.angle,cam.angle)+Math.PI/2-(portrait?.34:.65)
  const co=Math.cos(angle),si=Math.sin(angle)
  const cx=w*(portrait?.454:.402)+kick*z*.29*Math.sin(hitAge*117)
  const cy=h*(portrait?.619:.66)+kick*z*.18*Math.cos(hitAge*93)
  function screen(p){
    const dx=p.x-base.x,dy=p.y-base.y
    const d=-dx*si+dy*co
    const factor=1-k*d
    const px=factor>.2?z/factor:-1
    return {x:cx+px*(dx*co+dy*si),y:cy+px*tilt*d,z:px}
  }
  g.imageSmoothingEnabled=false
  roadway(g,w,h,base,angle,z,cx,cy,tilt,k)
  drawRails(g,screen,me.s,w,h)
  const draw=[]
  for(const item of items){
    const p=screen(item)
    if(p.z<0||p.x<-item.w*p.z||p.y<0||p.x>w+item.w*p.z||p.y>h+item.h*p.z)continue
    // Keep the foreground edge clear, with foliage peeking in from the right.
    const foreground=typeof item.id==='number'&&p.y>cy
    if(foreground&&p.x<w*.7&&p.x>w*.1&&p.y-p.z*item.h<cy)continue
    if(typeof item.id==='string'&&Math.abs(me.offset)>5.5&&Math.abs(p.x-cx)<z*4&&Math.abs(p.y-cy)<z*3)continue
    draw.push({...item,...p})
  }
  for(const {car:c,s,offset,yaw} of cars){
    if(c.finish&&c.i)continue
    const p=point(s,offset),pos=screen(p)
    if(pos.z>0&&pos.x>-z*6&&pos.x<w+z*6&&pos.y>-z*3&&pos.y<h+z*6)
      draw.push({...pos,car:c,a:p.a-angle+Math.PI/2+yaw})
  }
  draw.sort((a,b)=>Number(!!a.car)-Number(!!b.car)||a.y-b.y)
  let trails=false
  for(const it of draw){
    const {x,y,id,car,z}=it
    if(car){
      if(!trails){smoke(g,r,screen);trails=true}
      drawCar(g,x,y,it.a,z,car,portrait)
    }else if(typeof id==='string')board(g,it,z)
    else if(atlas.naturalWidth){
      const size=it.w*z
      g.fillStyle='#17244155'
      g.beginPath();g.ellipse(x-size*.15,y,size*.46,size*.09,0,0,TAU);g.fill()
      const cell=atlas.width/3
      g.drawImage(atlas,id%3*cell,Math.floor(id/3)*cell,cell,cell,Math.round(x-size*.5),Math.round(y-it.h*z*.93),Math.round(size),Math.round(it.h*z))
    }
  }
  sparks(g,r,screen)
}
