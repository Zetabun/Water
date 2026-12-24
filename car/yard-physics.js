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
function body(s,d,yaw,mass){
  const p=road(s,d)
  return {x:p.x,y:p.y,a:p.a+yaw,vx:0,vy:0,w:0,mass,inertia:mass*2.22,
    wheel:0,steer:0,slip:0,roll:0,pitch:0,forward:0,braking:false}
}
export function create(){
  const player=body(0,0,0,1)
  return {player,cars:[player,body(36,-5.9,.25,1.45),body(115,6,-.48,1.8),body(201,-5.6,.17,1.35),body(298,6,.52,1.65)],
    time:0,lapStart:0,laps:[],progress:0,s:0,d:0,hit:null,contacts:0,invalid:false}
}
export function resetCar(sim){
  const {player:c,s}=sim,p=road(s)
  let d=0
  for(const offset of [0,4,-4]){
    const q=road(s,offset)
    if(sim.cars.slice(1).every(o=>hypot(o.x-q.x,o.y-q.y)>5)){d=offset;break}
  }
  Object.assign(c,body(s,d,0,1))
  sim.d=d;sim.invalid=sim.time>0;sim.hit=null
}
const approach=(a,b,v)=>a+clamp(b-a,-v,v)
function drive(c,u,d){
  const co=cos(c.a),si=sin(c.a)
  let f=c.vx*co+c.vy*si,l=-c.vx*si+c.vy*co
  const speed=abs(f),loose=clamp((abs(d)-width+.65)/1.2,0,1)
  const gas=!!u.gas,brake=!!u.brake,hand=!!u.hand
  // Speed sensitive steering rack. Separate front/rear slip angles saturate
  // independently under braking, acceleration and rear wheel lock.
  const target=clamp(u.turn||0,-1,1)*(.075+.51/(1+(speed/11)**1.7))
  c.steer=approach(c.steer,target,dt*(target*c.steer<=0?3.55:2.05))
  const grip=1-.49*loose
  const stopping=brake&&f>0||gas&&f<0
  const drive=brake?(f>0?-12.5:-4.3):gas?(f<0?10:7.9*(1-(speed/42)**2)):0
  const acc=drive*grip
  const front=clamp(.535-acc*.018,.4,.7)
  const steer=c.steer*sign(f)
  const slipF=steer-Math.atan2(l+1.39*c.w,Math.max(speed,3.6))
  const slipR=-Math.atan2(l-1.39*c.w,Math.max(speed,3.6))
  const fy=front*grip*12.6*Math.tanh(slipF*9)*(stopping?.84:1)
  const ry=(1-front)*grip*13.3*Math.tanh(slipR*10)*(hand?.16:gas?.97:1)
  const damping=clamp((5-speed)/5,0,1)
  const lateral=fy+ry
  // Blend to rolling geometry at parking speed to avoid oscillating slip.
  const yaw=(fy-ry)*1.39/2.32-c.w*(hand?.31:.66)
  c.w=clamp(c.w+yaw*dt,-3.6,3.6)
  c.w+=(f*Math.tan(c.steer)/2.78-c.w)*damping*11*dt
  l=(l+dt*lateral)*Math.exp(-dt*(damping*12+loose*1.65+.1))
  f=clamp(f+acc*dt,-8.3,43)
  f=approach(f,0,dt*(.37+.00135*f*f+loose*(2.3+.015*f*f)+(hand?5.9:0)+abs(fy*sin(c.steer))))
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
  for(let i=0;i<sim.cars.length;i++){
    const a=sim.cars[i]
    if(i&&a.vx===0&&a.vy===0&&a.w===0)continue
    const aa=hull(a)
    let hit
    for(const t of tyres){
      if(abs(a.x-t.x)>3.3||abs(a.y-t.y)>3.3)continue
      for(const A of aa)hit=contact(A,t,radius+t.r,hit)
    }
    resolve(sim,a,null,hit)
    for(let j=i+1;j<sim.cars.length;j++){
      const b=sim.cars[j]
      if(abs(a.x-b.x)>5.2||abs(a.y-b.y)>5.2)continue
      hit=null
      for(const B of hull(b))for(const A of aa)hit=contact(A,B,2*radius,hit)
      resolve(sim,a,b,hit)
    }
  }
}
export function step(sim,u={}){
  const c=sim.player
  if(!sim.time&&!u.gas&&!u.brake)return
  sim.time+=dt
  drive(c,u,sim.d)
  for(const car of sim.cars){
    if(car!==c){
      const slow=1.4*dt
      car.vx=approach(car.vx,0,slow)*.996;car.vy=approach(car.vy,0,slow)*.996
      car.w=approach(car.w,0,.72*dt)*.992
    }
    car.x+=dt*car.vx;car.y+=dt*car.vy;car.a+=dt*car.w
  }
  collide(sim)
  const p=nearest(c.x,c.y)
  const diff=wrap(p.s-sim.s+total/2,total)-total/2
  sim.progress+=diff;sim.s=p.s;sim.d=p.d
  if(sim.progress>=total-.000001){
    const crossing=sim.time-dt*(sim.progress-total)/Math.max(.0001,diff)
    if(!sim.invalid)sim.laps.push(crossing-sim.lapStart)
    sim.lapStart=crossing;sim.progress-=total;sim.invalid=false
  }
}
