// Perspective chase view. Both renderers consume the same interpolated poses.
import {point,track,corners,rail,clamp,bend,wrap} from './core.js?v=4'
const TAU=2*Math.PI, calm=matchMedia('(prefers-reduced-motion: reduce)').matches
const assets={},paint=[],props=[],signs=[]
let ready=false,loading,terrain,detail,shadow,seed=492
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
function surface(w,h){
  const el=document.createElement('canvas')
  el.width=w;el.height=h
  return el.getContext('2d')
}
export function prepare(){
  if(loading)return loading
  loading=Promise.all(['touring','park','sky','asphalt'].map(async key=>{
    const img=new Image()
    img.src='./'+key+'.webp'
    await img.decode()
    assets[key]=img
  })).then(()=>{
    liveries()
    circuit()
    ready=true
    return true
  }).catch(()=>{loading=null;return false})
  return loading
}
export const loaded=()=>ready
function liveries(){
  paint[0]=assets.touring
  for(const [index,rgb] of [[1,[1,.07,.045]],[2,[.06,.37,1]],[3,[.04,.96,.75]]]){
    const g=surface(1152,768)
    g.drawImage(assets.touring,0,0,1152,768)
    const buf=g.getImageData(0,0,1152,768),p=buf.data
    for(let i=0;i<p.length;i+=4){
      const r=p[i],green=p[i+1],b=p[i+2]
      if(!p[i+3]||r<=b+9||green<=b+.29*(r-b)||green>r*1.06)continue
      for(let k=0;k<3;k++)p[i+k]=b+(r-b)*rgb[k]*(.65+.5*green/r)
    }
    g.putImageData(buf,0,0);paint[index]=g.canvas
  }
}
function fade(col,mid){
  const g=surface(128,128),gr=g.createRadialGradient(64,64,0,64,64,64)
  gr.addColorStop(0,col);gr.addColorStop(.48,mid);gr.addColorStop(1,'rgba(0,0,0,0)')
  g.fillStyle=gr;g.fillRect(0,0,128,128)
  return g.canvas
}
const scale=3.5,ox=154,oy=90
const foliage=[[0,0,552,512],[575,0,389,524],[996,0,540,525],[0,600,505,346],[511,600,535,350],[1052,566,482,391]]
const thumbs=foliage.map(crop=>crop.map(n=>n*.5))
function circuit(){
  props.length=signs.length=0;seed=492
  shadow=fade('#060b12ee','#0a1020a8')
  assets.dust=fade('#c9ad80d9','#c5a57c96')
  assets.smoke=fade('#e7efffff','#c6cad798')
  assets.glow=fade('#ffbf72ff','#ff150952')
  const g=surface(550*scale,388*scale)
  terrain=g.canvas
  const small=surface(768,512)
  small.drawImage(assets.park,0,0,768,512)
  assets.small=small.canvas
  const grass=surface(320,320)
  grass.fillStyle='#849345';grass.fillRect(0,0,320,320)
  for(let i=0;i<13000;i++){
    grass.fillStyle=['#35432161','#acac5460','#d8c67880','#4e7137a8'][i%4]
    grass.fillRect(random()*320,random()*320,random()*5,random()*4)
  }
  g.fillStyle=g.createPattern(grass.canvas,'repeat');g.fillRect(0,0,terrain.width,terrain.height)
  for(let i=0;i<terrain.height;i+=40){
    g.fillStyle='#27362119';g.fillRect(0,i,terrain.width,20)
  }
  g.scale(scale,scale);g.translate(ox,oy)
  function line(offset,width,col,start=0,end=track){
    g.beginPath()
    for(let s=start;s<end+.8;s+=.8){
      const p=point(Math.min(s,end),offset)
      g.lineTo(p.x,p.y)
    }
    g.strokeStyle=col;g.lineWidth=width;g.stroke()
  }
  g.lineJoin='round'
  line(0,19.7,'#a69b6b77');line(0,17.3,'#b19a6f')
  line(0,16.45,'#403e3a');line(0,16.12,'#57585b')
  const path=Array.from({length:Math.ceil(track/3)},(_,i)=>point(i*3))
  function add(s,d,id,w,h){
    const pt=point(s,d)
    if(path.some(p=>(p.x-pt.x)**2+(p.y-pt.y)**2<(10.5+w*.39)**2))return
    props.push({...pt,id,w,h,flip:random()<.5})
    if(id<3){
      g.drawImage(shadow,pt.x-w*.8,pt.y-h*.2,w*2,h*.88)
    }
  }
  for(const side of [-1,1]){
    line(11.9*side,.9,'#252721aa')
    for(let i=0;i<45;i++)line(side*(random()*7),random()*.24,'#14172009')
    for(let s=1;s<track;s+=6.5){
      const size=10+random()*12
      add(s,side*(28+random()*24),Math.floor(random()*3),size*.92,size)
      if(random()<.5)add(s,side*(17+random()*6),3,7,2.9)
      if(random()<.35)add(s,side*(20+random()*4),0,12,13)
      if(random()<.28)add(s,side*14.8,4,5,2.3)
      else if(random()<.12)add(s,side*13.8,5,2.6,2)
    }
    for(const c of corners){
      const from=c.entry-14,to=c.endS+10
      for(let j=0;j<55;j++){
        const d=(random()-.5)*7+side*.9
        line(d,.05+random()*.22,'#17181b0c',from-random()*25,to+random()*16)
      }
      if(side!==-c.dir)continue
      for(const n of [100,50])signs.push({...point(c.gate-n,side*9.9),label:n})
      for(let s=c.entry+3;s<c.endS;s+=14)signs.push({...point(s,side*10.35),dir:c.dir})
    }
  }
  // Project afternoon tree shadows into the course texture once.
  // Break up the shaded margins with small patches of light between leaves.
  g.save()
  for(const item of props){
    if(item.id>2)continue
    const size=item.h*.57
    g.globalAlpha=.28
    g.drawImage(shadow,item.x-size*.15,item.y-size*.3,size*2,size*1.5)
    for(let n=0;n<80;n++){
      const a=random()*TAU,d=random()*.67
      g.globalAlpha=.14
      g.drawImage(shadow,item.x+size*(.67+d*Math.cos(a)),item.y+size*(.25+d*Math.sin(a)),size*.4,size*.31)
    }
  }
  g.restore()
  for(let j=0;j<3;j++)for(let k=-15;k<15;k++){
    g.fillStyle=(j+k)%2?'#ede9da':'#191917';g.fillRect(54+j*.5,k*.5,.5,.5)
  }
  for(const [i,d] of [-2.3,1.65,-5.55,5.35].entries()){
    const x=65-i*8
    g.fillStyle='#e1dfd7'
    g.fillRect(x,d-1.35,.105,2.7)
    for(const side of [-1,1])g.fillRect(x-1.8,d+side*1.35,1.91,.125)
  }
  // Horizontal strips sample the rotated ground and fine asphalt independently.
  const tile=surface(512,512)
  tile.drawImage(assets.asphalt,0,0,512,512)
  detail=surface(1536,1024)
  detail.fillStyle=detail.createPattern(tile.canvas,'repeat');detail.fillRect(0,0,1536,1024)
}
let patch
function ground(g,v){
  const {w,h,angle,cx,horizon,f,height,eye,s}=v
  // Clouds and hills move with the camera heading, independent of translation.
  const skyH=Math.max(horizon*1.36,w*.41),skyW=skyH*3
  const start=cx-wrap(angle*skyW/Math.PI+skyW*.44,2*skyW)
  for(let i=-1;i<3;i++){
    const x=start+i*skyW
    if(x>w||x+skyW<0)continue
    g.save();g.translate(x+(i%2?skyW:0),horizon-skyH*.73)
    if(i%2)g.scale(-1,1)
    g.drawImage(assets.sky,0,0,skyW+1,skyH);g.restore()
  }
  const k=height*f,top=Math.ceil(horizon+k/156)
  g.fillStyle='#79914b';g.fillRect(0,top,w,h-top)
  patch??=surface(768,560)
  const mid=384
  patch.setTransform(1,0,0,1,mid,560)
  patch.fillStyle='#748041'
  patch.fillRect(-mid,-560,768,560)
  patch.rotate(-angle-Math.PI/2)
  patch.drawImage(terrain,-(eye.x+ox)*scale,-(eye.y+oy)*scale)
  const inc=Math.ceil((h-top)/(v.economy?91:131))
  for(let y=top;y<h;y+=inc){
    const a=k/(y-horizon),b=k/(y+inc-horizon),unit=(a+b)*.5*scale/f
    g.drawImage(patch.canvas,mid-cx*unit,560-a*scale,w*unit,(a-b)*scale,0,y,w,inc)
  }
  edges(g,v)
  for(let y=Math.ceil(horizon+k/32);y<h;y+=inc){
    const a=k/(y-horizon),b=k/(y+inc-horizon),unit=(a+b)*19/f
    const dy=wrap(-(s+a)*38,512)
    g.globalAlpha=.37*clamp((32-a)/12,0,1)
    g.drawImage(detail.canvas,768-cx*unit,dy,w*unit,(a-b)*38,0,y,w,inc)
  }
  g.globalAlpha=1
  const mist=g.createLinearGradient(0,top,0,h)
  mist.addColorStop(0,'#fdf2df9c');mist.addColorStop(.12,'#ffecd139');mist.addColorStop(.54,'#ffffeb00');mist.addColorStop(1,'#080f1d42')
  g.fillStyle=mist;g.fillRect(0,top,w,h-top)
}
// Project the painted edges and kerbs directly. This avoids raster steps
// as a narrow white line converges towards the vanishing point.
const edgePoints=Array.from({length:Math.ceil(track/2)},(_,index)=>{
  const s=index*track/Math.ceil(track/2)
  const turn=corners.find(c=>s>c.entry-14&&s<c.endS+9)
  return {s,kerb:!!turn,sides:[-1,1].map(side=>[7.47,7.68,8.79].map(d=>point(s,d*side)))}
})
function edges(g,v){
  const n=edgePoints.length
  const start=Math.floor(v.s*n/track)
  for(let side=0;side<2;side++){
    let a,b,c
    for(let j=start+69;j>=start-11;j--){
      const {sides,kerb}=edgePoints[wrap(j,n)]
      const [inner,outer,far]=sides[side]
      const d=v.screen(inner),e=v.screen(outer),f=kerb?v.screen(far):null
      if(a&&b&&d&&e&&!(a.x<0&&d.x<0&&b.x<0&&e.x<0||a.x>v.w&&d.x>v.w&&b.x>v.w&&e.x>v.w||a.y>v.h&&d.y>v.h)){
        g.fillStyle='#f2f1e7'
        g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.lineTo(e.x,e.y);g.lineTo(d.x,d.y);g.fill()
        if(c&&f){
          g.fillStyle=j%2?'#c52e25':'#dad9cd'
          g.beginPath();g.moveTo(b.x,b.y);g.lineTo(c.x,c.y);g.lineTo(f.x,f.y);g.lineTo(e.x,e.y);g.fill()
          g.lineWidth=.065*e.z;g.strokeStyle='#30232088'
          g.beginPath();g.moveTo(c.x,c.y);g.lineTo(f.x,f.y);g.lineTo(e.x,e.y);g.stroke()
        }
      }
      a=d;b=e;c=f
    }
  }
}
function barrier(g,v){
  const {s,screen,w,h}=v
  const bands=[[.14,.78,'#3e4042'],[.25,.76,'#8a8983'],[.7,.77,'#ece6d7'],[.47,.56,'#434449'],[.34,.4,'#dad9cf']]
  for(const side of [-1,1]){
    let a
    for(let d=Math.floor(s/3)*3+138;d>s-27;d-=3){
      const b=screen(point(d,side*rail))
      if(a&&b&&!(a.x<0&&b.x<0||a.x>w&&b.x>w||a.y-a.z>h&&b.y-b.z>h)){
        g.fillStyle='#474748';g.fillRect(b.x-b.z*.055,b.y-b.z*.7,b.z*.11,b.z*.7)
        for(const [lo,hi,color] of bands){
          g.beginPath();g.moveTo(a.x,a.y-lo*a.z);g.lineTo(b.x,b.y-lo*b.z)
          g.lineTo(b.x,b.y-hi*b.z);g.lineTo(a.x,a.y-hi*a.z)
          g.closePath();g.fillStyle=color;g.fill()
        }
      }
      a=b
    }
  }
}
function board(g,p,item){
  const m=item.label?2.1:3
  const width=Math.max(13,m*p.z),height=width*(item.label?.73:.48)
  g.save();g.translate(p.x,p.y);g.scale(width/60,height/30)
  g.fillStyle='#443d36';g.fillRect(-22,-11,2,11);g.fillRect(20,-11,2,11)
  g.fillStyle='#252526';g.fillRect(-30,-38,60,30)
  if(item.label){
    g.fillStyle='#f9f4e3';g.fillRect(-29,-37,58,28)
    g.fillStyle='#1b1c1d';g.font='900 24px Arial';g.textAlign='center';g.fillText(item.label,0,-14)
  }else{
    g.scale(item.dir,1);g.fillStyle='#ffcc37'
    for(const x of [-28,-9,10]){
      g.beginPath();g.moveTo(x,-36);g.lineTo(x+8,-36);g.lineTo(x+17,-23)
      g.lineTo(x+8,-10);g.lineTo(x,-10);g.lineTo(x+9,-23);g.fill()
    }
  }
  g.restore()
}
function scenery(g,v){
  const {screen,w,h}=v,draw=[]
  for(const item of props){
    const p=screen(item)
    if(!p||p.y>h||p.depth>119||p.x+item.w*p.z*.5<0||p.x-item.w*p.z*.5>w||p.depth<6)continue
    draw.push({p,item})
  }
  draw.sort((a,b)=>b.p.depth-a.p.depth)
  for(const {p,item} of draw){
    const width=item.w*p.z,height=item.h*p.z
    g.globalAlpha=clamp(1-(p.depth-34)/210,.36,1)
    if(p.depth<51)g.drawImage(shadow,p.x-width*.57,p.y-height*.13,width*1.14,height*.22)
    g.save();g.translate(p.x,p.y);if(item.flip)g.scale(-1,1)
    if(width<245)g.drawImage(assets.small,...thumbs[item.id],-width*.5,-height,width,height)
    else g.drawImage(assets.park,...foliage[item.id],-width*.5,-height,width,height)
    g.restore()
  }
  g.globalAlpha=1
  barrier(g,v)
  for(const item of signs){
    const p=screen(item)
    if(p&&p.depth>4&&p.depth<110&&!(Math.abs(p.x-v.cx)<p.z*2.6&&p.depth<18)&&p.x>-2*p.z&&p.x<w+2*p.z&&p.y<h+2*p.z)board(g,p,item)
  }
}
// Rear view crops, physical widths, lights and door number centres.
const views=[
  [0,45,92,418,365,2.21,116,385,305],
  [12,548,91,418,361,2.45,603,847,300],
  [25,1031,89,472,360,3.04,1082,1308,298,1456,272,11],
  [40,18,619,474,319,3.63,61,252,796,431,775,15],
  [58,526,619,481,309,4.22,557,709,791,924,779,19],
  [78,1033,638,500,277,4.57,1053,1128,792,1393,791,32]
]
function vehicle(g,v,c,p){
  const a=bend(p.angle+c.yaw-v.angle-Math.atan2(p.x-v.cx,v.f))
  const deg=Math.min(85,Math.abs(a)*180/Math.PI)
  const best=views.reduce((b,u)=>Math.abs(u[0]-deg)<Math.abs(b[0]-deg)?u:b)
  const car=c.car
  if(!car.view||Math.abs(car.view[0]-deg)>Math.abs(best[0]-deg)+4)car.view=best
  const [heading,sx,sy,sw,sh,span,l,r,ly,nx,ny,nw]=car.view
  const w=span*p.z,h=p.z*(1.91-.004*heading),x=p.x,y=p.y+p.z*.53
  const img=paint[car.paint],q=img.width/1536
  g.drawImage(shadow,x-w*.73,y-h*.4,w*1.58,h*.58)
  g.drawImage(shadow,x-w*.64,y-h*.26,w*1.28,h*.37)
  g.save();g.translate(x,y-h*.48)
  g.rotate(clamp(car.steer*.031,-.035,.035))
  g.scale((heading&&a<0?-1:1)*w/sw,h/sh)
  g.transform(1,0,-.006*(deg-heading),1,0,0)
  g.translate(-sx-sw*.5,-sy-sh*.52)
  g.drawImage(img,sx*q,sy*q,sw*q,sh*q,sx,sy,sw,sh)
  if(nx){
    g.save();g.translate(nx,ny);g.transform(a<0?-1:1,a<0?.19:-.19,0,1,0,0)
    g.fillStyle='#13141c';g.font='900 50px Arial';g.textAlign='center';g.fillText(car.num,0,19,nw);g.restore()
  }
  if(car.braking){
    g.globalCompositeOperation='lighter'
    for(const lamp of [l,r]){
      g.drawImage(assets.glow,lamp-86,ly-64,172,128)
      g.fillStyle='#ff5020cc';g.fillRect(lamp-21,ly-7,42,15)
    }
  }
  g.restore()
}
function traces(g,v,r,me){
  const marks=r.traces??=[],c=me.car
  if(c.skid>.23&&(!marks.length||r.time-marks.at(-1).t>.021)){
    marks.push({t:r.time,load:c.skid,grass:c.grass,tyres:[-1,1].map(d=>point(me.s-1.82,me.offset+d*.86-1.8*me.yaw))})
  }
  while(marks.length&&r.time-marks[0].t>1.45)marks.shift()
  let last
  for(const m of marks){
    const age=r.time-m.t
    for(let i=0;i<2;i++){
      const p=v.screen(m.tyres[i])
      if(!p||p.y>v.h+4*p.z)continue
      if(last&&m.t-last.t<.11){
        const b=v.screen(last.tyres[i])
        if(b){
          g.globalAlpha=.5*m.load*(1-age/1.45)
          g.strokeStyle=m.grass?'#533d21':'#161721';g.lineWidth=.23*p.z
          g.beginPath();g.moveTo(p.x,p.y);g.lineTo(b.x,b.y);g.stroke()
        }
      }
      const phase=m.t*197+i*53
      const x=p.x+Math.sin(phase)*p.z*age*2.6,y=p.y-age*p.z*(.7+.5*Math.cos(phase*2))
      const size=p.z*(.55+age*3.5)
      g.globalAlpha=(1-age/1.45)*(.19+.44*m.load)
      g.drawImage(m.grass?assets.dust:assets.smoke,x-size*.5,y-size*.6,size,size)
      if(m.grass&&age<.48){
        g.fillStyle='#694327'
        g.fillRect(x,y+p.z*age*(7*age-3),p.z*.08,p.z*.07)
      }
    }
    last=m
  }
  g.globalAlpha=1
}
function impact(g,v,r){
  const hit=r.hit,age=hit?r.time-hit.t:1
  if(age>.7)return
  const p=v.screen(point(hit.s,rail*hit.side))
  if(!p)return
  g.globalCompositeOperation='lighter'
  for(let i=0;i<46;i++){
    const t=age-.002*i
    if(t<0||t>.23+i%13*.032)continue
    const dx=Math.sin(i*403)*(4+i%9),dy=3+i%9
    const x=p.x+dx*t*p.z,y=p.y-p.z*(.5+t*(dy-15*t))
    g.strokeStyle=i%3?'#ff8d2c':'#ffef90';g.lineWidth=Math.max(1,p.z*.026)
    g.beginPath();g.moveTo(x,y);g.lineTo(x-dx*.025*p.z,y+(dy-30*t)*.025*p.z);g.stroke()
    g.drawImage(assets.glow,x-p.z*.17,y-p.z*.17,p.z*.34,p.z*.34)
  }
  g.globalCompositeOperation='source-over'
}
export function realistic(g,r,cars,angle,offset,speed,zoom){
  const {width:w,height:h}=g.canvas,me=cars[0],s=me.s
  const kick=calm||!r.hit?0:Math.max(0,1-(r.time-r.hit.t)/.26)**2
  const distance=14+speed*.014
  const f=Math.max(w*.83,h*.9)/(1+speed*.00145+(calm?0:zoom*.032))
  const horizon=h*(w<h?.282:.263)+kick*h*.018*Math.sin(r.time*105)
  const cx=w*(.5+kick*.014*Math.cos(r.time*92))
  const height=(h*.605-horizon)*distance/f
  const target=point(s,me.offset*.54+offset*.46)
  // Aim partway into each bend, keeping the driver's braking horizon in view.
  angle+=clamp(bend(point(s+12).a-angle)*.38,-.175,.175)
  const co=Math.cos(angle),si=Math.sin(angle)
  const eye={x:target.x-co*distance,y:target.y-si*distance}
  function screen(p){
    const dx=p.x-eye.x,dy=p.y-eye.y,depth=dx*co+dy*si
    if(depth<1||depth>155)return null
    const z=f/depth
    return {x:cx+z*(dy*co-dx*si),y:horizon+height*z,z,depth,angle:p.a}
  }
  const v={screen,eye,s,angle,height,f,horizon,w,h,cx,economy:r.economy}
  g.imageSmoothingEnabled=true
  ground(g,v)
  scenery(g,v)
  traces(g,v,r,me)
  const visible=[]
  for(const c of cars){
    const p=screen(point(c.s,c.offset))
    if(!p||c.car.i&&c.car.finish||p.y>h+2*p.z||p.x<-3*p.z||p.x>w+3*p.z)continue
    visible.push({c,p})
  }
  visible.sort((a,b)=>b.p.depth-a.p.depth)
  for(const {p,c} of visible)vehicle(g,v,c,p)
  impact(g,v,r)
  const light=g.createRadialGradient(cx,h*.42,h*.17,cx,h*.42,Math.hypot(w,h)*.58)
  light.addColorStop(0,'#ffedcb00');light.addColorStop(1,'#08152855')
  g.fillStyle=light;g.fillRect(0,0,w,h)
}
