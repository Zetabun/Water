// SI units. X points along the grid and positive angles turn right.
export const dt=1/120, tau=2*Math.PI, width=8.6
export const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
export const wrap=(x,n)=>(x%n+n)%n
export const angle=x=>wrap(x+Math.PI,tau)-Math.PI
const {cos,sin,hypot,abs,sign}=Math
const knots=[[0,-40],[52,-40],[70,-40,84,-25,84,-6],[84,9],[84,30,70,43,51,43],
  [12,43,-1,23,-25,23],[-57,23],[-75,23,-87,10,-87,-8],[-87,-26,-73,-40,-54,-40],[0,-40]]
const path=[{x:0,y:-40,s:0}]
let total=0
for(const k of knots.slice(1)){
  const {x,y}=path.at(-1)
  for(let j=1;j<=120;j++){
    const t=j/120,u=1-t
    const dim=(v,i)=>k.length===2?v*u+k[i]*t:v*u**3+3*k[i]*u*u*t+3*k[i+2]*u*t*t+k[i+4]*t**3
    const p={x:dim(x,0),y:dim(y,1)},prev=path.at(-1)
    total+=hypot(p.x-prev.x,p.y-prev.y)
    path.push({...p,s:total})
  }
}
export const length=total
const count=Math.ceil(total/.6),ds=total/count
let cursor=1
const samples=Array.from({length:count},(_,i)=>{
  const s=i*ds
  while(path[cursor].s<s)cursor++
  const a=path[cursor-1],b=path[cursor],t=(s-a.s)/(b.s-a.s)
  return {x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)}
})
for(let i=0;i<count;i++){
  const f=samples[(i+1)%count],b=samples.at(i-1)
  samples[i].a=Math.atan2(f.y-b.y,f.x-b.x)
}
export function road(s,d=0){
  const u=wrap(s,total)/ds,i=Math.floor(u),t=u-i
  const p=samples[i],q=samples[(i+1)%count]
  const a=p.a+t*angle(q.a-p.a)
  return {x:p.x+(q.x-p.x)*t-sin(a)*d,y:p.y+(q.y-p.y)*t+cos(a)*d,a}
}
export function nearest(x,y){
  let best=Infinity,n=0
  for(let i=0;i<count;i++){
    const p=samples[i],q=(p.x-x)**2+(p.y-y)**2
    if(q<best){best=q;n=i}
  }
  const p=samples[n],dx=x-p.x,dy=y-p.y
  return {s:wrap(n*ds+dx*cos(p.a)+dy*sin(p.a),total),d:dy*cos(p.a)-dx*sin(p.a),a:p.a}
}
export const tyres=[]
for(const side of [-1,1]){
  let last
  for(let s=0;s<total;s+=.14){
    const p=road(s,side*12.3)
    if(last&&hypot(p.x-last.x,p.y-last.y)<1.02)continue
    last=p
    tyres.push({...p,side,s,r:.57})
  }
}
// Tangent straights connect two opposing circular arcs. Each point of the
// crossover has two route coordinates. Always project from the last one.
function figureEight(){
  const radius=30,centre=48,theta=Math.asin(radius/centre)
  const straight=centre*cos(theta),arc=(Math.PI+2*theta)*radius
  const half=straight*2+arc,length=2*half,start=24
  function road(s,d=0){
    const t=wrap(s-start+straight,length),right=t<half
    const u=right?t:t-half,dir=right?1:-1
    let x,y,a
    if(u<2*straight){
      x=(u-straight)*cos(theta)*dir
      y=(u-straight)*sin(theta)
      a=right?theta:Math.PI-theta
    }else{
      a=theta-(u-2*straight)/radius
      x=dir*(centre-radius*sin(a))
      y=radius*cos(a)
      if(!right)a=Math.PI-a
    }
    return {x:x-sin(a)*d,y:y+cos(a)*d,a:angle(a)}
  }
  function nearest(x,y,previous){
    // A wrong turn leaves this branch's corridor. Freeze route progress
    // until the car returns to the junction or the driver recovers.
    const last=road(previous),dist=hypot(x-last.x,y-last.y)
    if(dist>12.5)return {s:previous,d:dist,a:last.a}
    let s=previous
    for(let i=0;i<4;i++){
      const p=road(s)
      const move=(x-p.x)*cos(p.a)+(y-p.y)*sin(p.a)
      if(abs(move)<.00001)break
      s+=clamp(move,-1,1)
    }
    const p=road(s)
    return {s:wrap(s,length),d:(y-p.y)*cos(p.a)-(x-p.x)*sin(p.a),a:p.a}
  }
  const crossings=[start,half+start],tyres=[]
  // Exclude items that would block the intersecting carriageway.
  function clearance(s,d){
    const p=road(s,d)
    if(abs(p.x)>30||abs(p.y)>30)return Infinity
    const opposite=wrap(s-start+half/2,length)<half?1:-1
    return abs(p.y*cos(theta)+opposite*p.x*sin(theta))
  }
  for(const side of [-1,1]){
    let last
    for(let s=0;s<length;s+=.14){
      const p=road(s,side*12.3)
      if(clearance(s,side*12.3)<12.25||last&&hypot(p.x-last.x,p.y-last.y)<1.02)continue
      last=p
      tyres.push({...p,side,s,r:.57})
    }
  }
  return {id:'eight',name:'Figure of Eight',length,road,nearest,tyres,clearance,crossings,
    bends:[[start+straight,'Long left'],[start+half+straight,'Long right']]}
}
export const tracks={
  yard:{id:'yard',name:'Breaker’s Yard',road,nearest,tyres,length,crossings:[],
    bends:[[52,'Right'],[119,'Right'],[172,'Right'],[212,'Left'],[284,'Hairpin R']]},
  eight:figureEight()
}
export const conditions={
  dry:{label:'Clear',grip:1},
  haze:{label:'Mist',grip:.97},
  rain:{label:'Rain',grip:.83}
}
export function forecast(mode,roll=Math.random()){
  return Object.hasOwn(conditions,mode)?mode:roll<.5?'dry':roll<.72?'haze':'rain'
}
export const laps=3
export const drivers=['You','J. Webb','R. Moss','T. Quinn','B. Lewis']
export const numbers=[27,16,52,8,93]
export const zones=['Front left','Front','Front right','Left side','Right side','Rear left','Rear','Rear right']
export const severity=damage=>damage>=.76?4:damage>=.47?3:damage>=.21?2:damage>0?1:0
export const levels=['Intact','Light','Moderate','Heavy','Critical']
// Grid positions, preferred lane, straight speed and corner speed.
const grid=[[0,0],[9,-3.4,-1.6,21.5,16.7],[6.5,3.4,2.7,19.7,14.9],
  [-4.5,-4,-3.4,22.9,17.3],[-7,3.7,.35,20.5,15.6]]
function body(index,track){
  const {road,length:total}=track
  const [s,d,lane,pace,corner]=grid[index],p=road(s,d)
  return {...p,index,previous:null,attackUntil:0,cooldown:0,s:wrap(s,total),d,progress:s,lane,pace,corner,aim:d,stuck:0,reverse:0,
    retired:false,wrecked:false,stripped:false,mods:[0,0,0,0],lost:0,suspension:Array(8).fill(0),failure:null,
    finish:0,vx:0,vy:0,w:0,mass:1,inertia:2.22,damage:Array(8).fill(0),revision:0,lastHit:null,
    wheel:0,steer:0,slip:0,roll:0,pitch:0,forward:0,braking:false}
}
export function create(racing=true,course='yard',weather='dry'){
  const track=tracks[course],player=body(0,track)
  weather=forecast(weather)
  return {player,racing,track,weather,damageDealt:0,recovered:0,debris:[],cars:racing?[player,...[1,2,3,4].map(i=>body(i,track))]:[player],rank:racing?3:1,
    time:0,lapStart:0,laps:[],lap:1,progress:0,s:0,d:0,hit:null,contacts:0,invalid:false}
}
// Rejoin at the same distance, retaining both damage and race progress.
function straighten(sim,c){
  for(const offset of [0,3,-3,5,-5,7,-7,1,-1,2,-2,4,-4,6,-6]){
    const q=sim.track.road(c.s,offset)
    const target=hull(q)
    // Test actual panel clearance so side-by-side traffic can still rejoin.
    if(sim.cars.every(o=>o===c||o.finish||hull(o).every(a=>
      target.every(b=>hypot(a.x-b.x,a.y-b.y)>2*radius+.24)))){
      Object.assign(c,q,{previous:null,attackUntil:0,d:offset,aim:offset,vx:0,vy:0,w:0,roll:0,pitch:0,forward:0,slip:0,steer:0,stuck:0,reverse:0})
      return true
    }
  }
  return false
}
export function resetCar(sim){
  if(sim.player.finish||sim.player.retired||sim.player.wrecked||!straighten(sim,sim.player))return false
  sim.d=sim.player.d;sim.invalid=sim.time>0;sim.hit=null
  return true
}
export const wheelZones=[0,2,5,7]
export function retire(sim){
  const c=sim.player
  if(!sim.racing||c.finish||c.retired)return false
  c.retired=true
  sim.rank=null
  return true
}

// A corner hit loads the upright. Crushing a bumper or scoring a door
// can crease the wing without actually tearing a wheel off.
function strikeWheel(sim,c,zone,force,nose){
  if(force<5||c.suspension[zone]===1)return
  const load=(force-5)*(.076-.021*nose)
  const stress=c.suspension[zone]+load
  const broken=stress>=1&&force>=10&&c.damage[zone]>=.85
  c.suspension[zone]=broken?1:Math.min(.97,stress)
  if(!broken)return
  const side=zone===0||zone===5?-1:1
  const x=zone<3?1.51:-1.51,z=side*1.1
  const co=cos(c.a),si=sin(c.a),dx=x*co-z*si,dy=x*si+z*co
  const kick=side*clamp(force*.26,3,7)
  const vx=c.vx*.76-c.w*dy-si*kick,vy=c.vy*.76+c.w*dx+co*kick
  sim.debris.push({x:c.x+dx,y:c.y+dy,h:.42,vx,vy,vh:clamp(force*.21,2,5.8),
    a:Math.atan2(vy,vx),spin:c.wheel,lean:0,side,age:0,rest:false})
  c.lost++
  c.failure={zone,time:sim.time}
}

// Loose wheels keep their own momentum. Bounce off the ground and tyre
// wall, bleed rolling speed, then fall flat. Debris cannot damage racers.
function rollDebris(w,tyres){
  if(w.rest)return
  w.age+=dt
  w.vh-=9.81*dt;w.h+=w.vh*dt
  w.x+=w.vx*dt;w.y+=w.vy*dt
  const speed=hypot(w.vx,w.vy)
  w.spin+=speed*dt/.382
  if(speed<3.8||w.age>3.1)w.lean=Math.min(Math.PI/2,w.lean+dt*(1.1+2*w.lean))
  const floor=.036+.382*cos(w.lean)+.128*sin(w.lean)
  if(w.h<floor){
    w.h=floor
    w.vh=w.vh<-.8?-w.vh*.44:0
    const factor=Math.max(0,1-dt*(.25+(w.lean>1?2.8:0)+1.7/Math.max(.1,speed)))
    w.vx*=factor;w.vy*=factor
    if(w.lean>=Math.PI/2&&speed<.12)w.rest=true
  }
  for(const t of tyres){
    if(abs(w.x-t.x)>1||abs(w.y-t.y)>1)continue
    const dist=hypot(w.x-t.x,w.y-t.y)
    if(dist>=t.r+.36||dist===0)continue
    const nx=(w.x-t.x)/dist,ny=(w.y-t.y)/dist
    w.x=t.x+nx*(t.r+.36);w.y=t.y+ny*(t.r+.36)
    const toward=Math.min(0,w.vx*nx+w.vy*ny)
    w.vx-=1.42*nx*toward;w.vy-=1.42*ny*toward
    w.a=Math.atan2(w.vy,w.vx)
  }
}

// Project the contact and its normal into body coordinates. Neighbouring
// panels share part of a corner impact. Low speed rubbing is harmless.
function dent(sim,c,x,y,nx,ny,force){
  const time=sim.time
  if(force<2.4||c.wrecked)return 0
  force*=1-.08*c.mods[2]
  if(force<2.4)return 0
  const co=cos(c.a),si=sin(c.a),dx=x-c.x,dy=y-c.y
  const u=dx*co+dy*si,v=dy*co-dx*si
  const side=v>0?1:0
  const end=u>0?0:5
  const corner=end+side*2
  const flank=3+side
  const nose=abs(nx*co+ny*si)
  const strength=clamp(.05+(force-2.4)*.046,0,1)
  const primary=abs(u)<1.23?flank:abs(v)<.39&&nose>.73?end+1:corner
  if(c.lastHit&&time-c.lastHit.time<.14&&c.lastHit.zone===primary&&force<c.lastHit.force*1.4)return 0
  let added=0
  const apply=(zone,factor)=>{
    const previous=c.damage[zone]
    c.damage[zone]=Math.min(1,previous+strength*factor)
    added+=c.damage[zone]-previous
  }
  apply(primary,1)
  if(primary===end+1){
    apply(end,.52-v*.52);apply(end+2,.52+v*.52)
  }else if(primary===corner){
    apply(end+1,.19+.52*nose);apply(flank,.38*(1-nose))
  }else if(abs(u)>.55)apply(corner,.32)
  if(primary===corner)strikeWheel(sim,c,corner,force,nose)
  c.lastHit={time,zone:primary,force,x,y}
  c.revision++
  const total=c.damage.reduce((a,b)=>a+b,0)
  c.wrecked=c.lost>=2||total>=(c===sim.player?5:2-.45*c.lost)
  return added
}
// Steer at a point on the road ahead. Drivers share the player's tyre
// model and vary their line to pass a slower car or avoid a blocked lane.
function pilot(sim,c){
  const {road,length:total}=sim.track
  const speed=hypot(c.vx,c.vy),facing=angle(road(c.s).a-c.a)
  if(sim.time<.04*c.index)return {}
  if(!c.check||c.progress-c.check.progress>=5)c.check={progress:c.progress,time:sim.time}
  else if(sim.time-c.check.time>3.1&&straighten(sim,c))c.check=null
  if(c.reverse>0){
    c.reverse-=dt
    return {brake:true,turn:facing>0?-1:1}
  }
  c.stuck=speed<2.3||abs(facing)>1.78?c.stuck+dt:Math.max(0,c.stuck-2*dt)
  if(c.stuck>2.8){straighten(sim,c);return {}}
  if(c.stuck>.83&&c.stuck<1){c.stuck=1;c.reverse=.78;return {brake:true}}
  const here=road(c.s),preview=road(c.s+clamp(7+speed*.84,10,29))
  const turn=angle(preview.a-here.a)
  const curvature=abs(turn)
  let desired=c.lane+.65*sin(c.progress*.033+c.index)+clamp(turn*1.6,-.8,.8)
  let target=c.pace-(c.pace-c.corner)*clamp(curvature*2.9,0,1)
  target*=Math.sqrt(conditions[sim.weather].grip)
  // Webb and Lewis lean on slower traffic. Quinn and Moss prefer a pass.
  // A shove is brief and uses the same steering and power as a normal pass.
  const bully=c.index===1||c.index===4
  if(bully&&sim.time>1.6&&sim.time>c.cooldown&&speed>9&&abs(c.d)<6&&abs(facing)<.55){
    let best=14
    for(const o of sim.cars){
      if(o===c||o.finish||o.wrecked||o.forward<4||abs(o.d)>6)continue
      const gap=wrap(o.s-c.s+total/2,total)-total/2
      if(gap<1||gap>12||abs(o.d-c.d)>5.5||o.forward>c.forward+2)continue
      const score=gap+abs(o.d-c.d)*.65-(o===sim.player?6:0)
      if(score<best){best=score;c.attack=o}
    }
    if(c.attack){
      c.attackUntil=sim.time+1.18
      c.cooldown=sim.time+(c.index===1?4.2:5.6)
    }
  }
  if(sim.time>=c.attackUntil||c.attack?.wrecked||c.attack?.finish)c.attack=null
  for(const o of sim.cars){
    if(c===o||o.finish)continue
    const ahead=wrap(o.s-c.s+total/2,total)-total/2
    if(ahead< -4||ahead>18)continue
    const gap=c.d-o.d
    if(o===c.attack&&ahead>-.6){
      desired=o.d+clamp(gap*.14,-.6,.6)
      target=Math.min(c.pace+1,target+3.5)
      continue
    }
    if(abs(gap)>4&&abs(desired-o.d)>3)continue
    const side=o.d>3.2?-1:o.d< -3.2?1:abs(gap)>.5?sign(gap):sign(c.lane-o.d)||1
    if(ahead<12||o.forward<c.forward-1){
      desired=side>0?Math.max(desired,o.d+3.6):Math.min(desired,o.d-3.6)
      if(ahead>2&&ahead<8&&abs(gap)<2.25)target=Math.min(target,Math.max(6,o.forward-.6))
    }
  }
  if(abs(facing)>.73||abs(c.d)>7)target=10
  if(abs(facing)>1.65)target=5
  c.aim=approach(c.aim,clamp(desired,-6,6),dt*5.8)
  const q=road(c.s+clamp(7+speed*.25,7,13),c.aim)
  const error=angle(Math.atan2(q.y-c.y,q.x-c.x)-c.a)
  return {turn:error*3.4,gas:c.forward<target-.06,brake:c.forward>target+1.3}
}
const approach=(a,b,v)=>a+clamp(b-a,-v,v)
function drive(c,u,d,weather){
  const co=cos(c.a),si=sin(c.a)
  let f=c.vx*co+c.vy*si,l=-c.vx*si+c.vy*co
  const speed=abs(f),loose=clamp((abs(d)-width+.65)/1.2,0,1)
  // A failed upright reduces contact on its own axle. Deflection before
  // failure adds toe pull. Steering can still counter it on three wheels.
  const mount=c.suspension
  const wear=v=>v===1?1:Math.max(0,v-.32)*.46
  const fl=wear(mount[0]),fr=wear(mount[2]),rl=wear(mount[5]),rr=wear(mount[7])
  const frontLoss=fl+fr,rearLoss=rl+rr
  const engineLoss=clamp((c.damage[1]-.47)/.53,0,1)*.28
  const disabled=c.wrecked
  const gas=!disabled&&!!u.gas,brake=!disabled&&!!u.brake,hand=disabled||!!u.hand
  // Speed sensitive steering rack. Separate front/rear slip angles saturate
  // independently under braking, acceleration and rear wheel lock.
  const target=clamp(u.turn||0,-1,1)*(.075+.51/(1+(speed/11)**1.7))
  c.steer=approach(c.steer,target,dt*(target*c.steer<=0?3.55:2.05))
  const grip=(1-.49*loose)*conditions[weather].grip
  const traction=1+.055*c.mods[1]
  const stopping=brake&&f>0||gas&&f<0
  const drive=brake?(f>0?-12.5*(1+.08*c.mods[3]):-4.3):gas?(f<0?10:7.9*(1+.075*c.mods[0])*(1-(speed/(42+c.mods[0]))**2)):0
  const efficiency=stopping?1-.25*frontLoss-.16*rearLoss:(1-engineLoss)*(1-.35*rearLoss)
  const acc=drive*grip*efficiency
  const front=clamp(.535-acc*.018,.4,.7)
  const steer=c.steer*sign(f)
  const slipF=steer-Math.atan2(l+1.39*c.w,Math.max(speed,3.6))
  const slipR=-Math.atan2(l-1.39*c.w,Math.max(speed,3.6))
  const fy=(1-.48*frontLoss)*front*grip*traction*12.6*Math.tanh(slipF*9)*(stopping?.84:1)
  const ry=(1-.41*rearLoss)*(1-front)*grip*traction*13.3*Math.tanh(slipR*10)*(hand?.16:gas?.97:1)
  const damping=clamp((5-speed)/5,0,1)
  const lateral=fy+ry
  // Blend to rolling geometry at parking speed to avoid oscillating slip.
  const pull=(fr-fl+.48*(rr-rl))*sign(f)*clamp(speed/9,0,1)
  const yaw=(fy-ry)*1.39/2.32-c.w*(hand?.31:.66)+pull*(stopping?.85:.35)
  c.w=clamp(c.w+yaw*dt,-3.6,3.6)
  c.w+=(f*Math.tan(c.steer)*(1-.45*frontLoss)/2.78-c.w)*damping*11*dt
  l=(l+dt*lateral)*Math.exp(-dt*(damping*12+loose*1.65+.1))
  f=clamp(f+acc*dt,-8.3,43)
  f=approach(f,0,dt*(.37+.00135*f*f+(frontLoss+rearLoss)*(.8+.009*speed*speed)+loose*(2.3+.015*f*f)+(hand?5.9:0)+abs(fy*sin(c.steer))))
  c.vx=f*co-l*si;c.vy=f*si+l*co
  c.forward=f;c.braking=brake||hand;c.wheel+=f*dt/.365
  c.roll+=(-lateral*.006-c.roll)*dt*8
  c.pitch+=((acc-sign(f)*(hand?5:0))*.005-c.pitch)*dt*6
  const skid=clamp(Math.max(abs(slipF)*3.7,abs(slipR)*3.7,hand?1:0,loose*.84)-.29,0,1)*clamp(speed/8,0,1)
  c.slip+=(skid-c.slip)*dt*14
}
// Collision hulls are chains of overlapping discs. Only the deepest contact
// applies an impulse, including angular velocity at the contact patch.
const offsets=[-1.52,-.76,0,.76,1.52]
const radius=.99
function hull(c){
  const x=cos(c.a),y=sin(c.a)
  return offsets.map(n=>({x:c.x+x*n,y:c.y+y*n}))
}
function resolve(sim,a,b,hit){
  if(!hit)return
  const {x,y,nx,ny,depth}=hit
  const ia=1/a.mass,ib=b?1/b.mass:0
  const ax=x-a.x,ay=y-a.y,bx=b?x-b.x:0,by=b?y-b.y:0
  const ra=ax*ny-ay*nx,rb=bx*ny-by*nx
  const vx=a.vx-ay*a.w-(b?b.vx-by*b.w:0),vy=a.vy+ax*a.w-(b?b.vy+bx*b.w:0)
  const closing=-(vx*nx+vy*ny)
  const fix=(depth+.0002)/(ia+ib)
  a.x+=nx*fix*ia;a.y+=ny*fix*ia
  if(b){b.x-=nx*fix*ib;b.y-=ny*fix*ib}
  if(closing<=0)return
  const active=!a.wrecked
  dent(sim,a,x,y,nx,ny,closing)
  if(b){
    // Credit new damage only when the player contributed to closing speed.
    const added=dent(sim,b,x,y,-nx,-ny,closing)
    const approachSpeed=-((a.vx-ay*a.w)*nx+(a.vy+ax*a.w)*ny)
    if(a===sim.player&&active&&sim.racing&&approachSpeed>1)
      sim.damageDealt+=added*clamp(approachSpeed/closing,0,1)
  }
  const j=closing*(b?1.24:1.34)/(ia+ib+ra*ra/a.inertia+(b?rb*rb/b.inertia:0))
  const tangent=clamp((vy*nx-vx*ny)*.16,-j*.38,j*.38)
  const jx=nx*j+ny*tangent,jy=ny*j-nx*tangent
  a.vx+=jx*ia;a.vy+=jy*ia;a.w=clamp(a.w+(ax*jy-ay*jx)/a.inertia,-4,4)
  if(b){
    b.vx-=jx*ib;b.vy-=jy*ib;b.w=clamp(b.w-(bx*jy-by*jx)/b.inertia,-4,4)
  }
  if(a===sim.player&&closing>2.5&&(!sim.hit||sim.time-sim.hit.time>.17)){
    sim.hit={time:sim.time,x,y,nx,ny,force:closing,car:!!b};sim.contacts++
  }
}
function contact(A,B,r,best){
  const dx=A.x-B.x,dy=A.y-B.y,q=dx*dx+dy*dy
  if(q>=r*r)return best
  const dist=Math.sqrt(q)||.0001,depth=r-dist
  if(best&&depth<=best.depth)return best
  const nx=dx/dist,ny=dy/dist
  return {nx,ny,depth,x:A.x-nx*radius,y:A.y-ny*radius}
}
function collide(sim){
  const {tyres}=sim.track
  for(let i=0;i<sim.cars.length;i++){
    const a=sim.cars[i]
    if(a.finish)continue
    const aa=hull(a)
    let hit
    for(const t of tyres){
      if(abs(a.x-t.x)>3.3||abs(a.y-t.y)>3.3)continue
      for(const A of aa)hit=contact(A,t,radius+t.r,hit)
    }
    resolve(sim,a,null,hit)
    for(let j=i+1;j<sim.cars.length;j++){
      const b=sim.cars[j]
      if(b.finish||abs(a.x-b.x)>5.2||abs(a.y-b.y)>5.2)continue
      hit=null
      for(const B of hull(b))for(const A of aa)hit=contact(A,B,2*radius,hit)
      resolve(sim,a,b,hit)
    }
  }
}
const poseFields=['x','y','a','wheel','steer','pitch','roll','s']
export function renderPose(car,fraction,length,out={}){
  Object.assign(out,car)
  if(!car.previous||car.finish)return out
  for(const k of poseFields){
    let delta=car[k]-car.previous[k]
    if(k==='s')delta=wrap(delta+length/2,length)-length/2
    out[k]=car[k]-(1-fraction)*delta
  }
  return out
}
export function step(sim,u={}){
  if(sim.player.finish||sim.player.retired||(!sim.racing&&!sim.time&&!u.gas&&!u.brake))return
  const {nearest,length:total}=sim.track
  sim.time+=dt
  for(const w of sim.debris)rollDebris(w,sim.track.tyres)
  for(const car of sim.cars){
    if(car.finish)continue
    // Save just the transform at the fixed tick boundary. Neither rendering
    // nor the chase camera should have to step in multiples of 1/120 s.
    const prev=car.previous??={}
    for(const k of poseFields)prev[k]=car[k]
    drive(car,car.wrecked?{}:car===sim.player?u:pilot(sim,car),car.d,sim.weather)
    car.x+=dt*car.vx;car.y+=dt*car.vy;car.a+=dt*car.w
  }
  collide(sim)
  for(const car of sim.cars){
    if(car.finish)continue
    const p=nearest(car.x,car.y,car.s)
    const diff=wrap(p.s-car.s+total/2,total)-total/2
    car.progress+=diff;car.s=p.s;car.d=p.d
    const crossing=(line)=>sim.time-dt*(car.progress-line)/Math.max(.0001,diff)
    if(sim.racing&&!car.wrecked&&!car.finish&&car.progress>=laps*total)car.finish=crossing(laps*total)
    if(car===sim.player){
      sim.s=p.s;sim.d=p.d;sim.progress=car.progress
      if(!car.wrecked&&car.progress>=sim.lap*total){
        const when=crossing(sim.lap*total)
        if(!sim.invalid)sim.laps.push(when-sim.lapStart)
        sim.lapStart=when;sim.lap++;sim.invalid=false
      }
    }
  }
  sim.rank=standings(sim).indexOf(sim.player)+1
}
export function standings(sim){
  const out=c=>Number(c.retired||c.wrecked)
  return [...sim.cars].sort((a,b)=>out(a)-out(b)||
    (a.finish&&b.finish?a.finish-b.finish:a.finish?-1:b.finish?1:b.progress-a.progress))
}
