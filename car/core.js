// Rookie Park uses metres, seconds, radians. Each vertex has a tangent radius.
export const nodes = [
  [0, 0, 47], [323, 0, 43], [323, 196, 34],
  [206, 196, 33], [148, 112, 29], [-74, 212, 22]
]
export const parts = [
  ['Engine','Top speed','mph',116,6],
  ['Gearbox','Acceleration','m/s²',8,0.7],
  ['Tyres','Corner grip','%',100,5],
  ['Brakes','Deceleration','m/s²',16,1.5],
  ['Suspension','Stability','%',100,12]
]
export const colours=['#ffc414','#f04538','#377dff','#54deba']
export const rivals=[['M. Hunt',5,.975,.978],['R. Shaw',11,.935,.945],['J. Reed',63,.86,.865]]
export const costs=[100,200,400], prizes=[150,110,80,50]
export const mph=2.23694, step=1/120
export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export const wrap=(x,m)=>((x%m)+m)%m
const angle=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0])
const shift=([x,y],a,r)=>[x+r*Math.cos(a),y+r*Math.sin(a)]
export const bend=a=>wrap(a+Math.PI,2*Math.PI)-Math.PI
const arcs=nodes.map((p,i)=>{
  const a=angle(nodes.at(i-1),p), delta=bend(angle(p,nodes[(i+1)%nodes.length])-a)
  const r=p[2], tangent=r*Math.tan(Math.abs(delta)/2)
  const start=shift(p,a,-tangent),end=shift(p,a+delta,tangent)
  return {a,delta,r,start,end,len:Math.abs(delta)*r,dir:Math.sign(delta),name:['Club','Abbey','Orchard','The Esses','Chapel','Hairpin'][i]}
})
export const corners=[...arcs.slice(1),arcs[0]]
let length=0,prev=arcs[0].end
for(const c of corners){
  const line=Math.hypot(c.start[0]-prev[0],c.start[1]-prev[1])
  c.entry=length+line
  c.gate=c.entry+Math.min(9,c.len*.26)
  c.endS=length=c.entry+c.len
  prev=c.end
}
export const track=length, start=54
for(const c of corners) { c.entry-=start; c.gate-=start; c.endS-=start }
export function point(s,offset=0){
  s=wrap(s+start,track)-start
  const c=corners.find(c=>s<=c.endS)||corners.at(-1)
  const t=s-c.entry, a=c.a+Math.max(0,t)*c.dir/c.r
  let [x,y]=t<=0 ? shift(c.start,a,t) :
    [c.start[0]+c.dir*c.r*(Math.sin(a)-Math.sin(c.a)),c.start[1]+c.dir*c.r*(Math.cos(c.a)-Math.cos(a))]
  return {x:x-Math.sin(a)*offset,y:y+Math.cos(a)*offset,a}
}
export function defaults(){
  return {cash:50,best:0,races:0,wins:0,paint:0,number:27,levels:[1,1,1,1,1],loot:[],auto:false,mute:false,vibrate:true}
}
export function restore(raw){
  const p=defaults()
  try{
    const d=JSON.parse(raw)
    for(const k of ['cash','wins','races','paint','number'])
      if(Number.isSafeInteger(d[k])&&d[k]>=0)p[k]=d[k]
    p.paint%=4;p.number=clamp(p.number,1,99)
    if(Number.isFinite(d.best)&&d.best>0)p.best=d.best
    for(const k of ['mute','vibrate','auto']) if(typeof d[k]==='boolean')p[k]=d[k]
    const valid=x=>Number.isInteger(x)&&x>=1&&x<=4
    if(Array.isArray(d.levels)&&d.levels.length===5&&d.levels.every(valid))p.levels=d.levels
    if(Array.isArray(d.loot))p.loot=d.loot.filter(x=>x&&valid(x.level)&&Number.isInteger(x.slot)&&parts[x.slot]&&typeof x.rare==='boolean')
  }catch{}
  return p
}
export const stat=(i,level)=>+(parts[i][3]+parts[i][4]*(level-1)).toFixed(1)
export function upgrade(p,i){
  const cost=costs[p.levels[i]-1]
  if(p.cash>=cost){p.cash-=cost;p.levels[i]++;return true}
  return false
}
export function trade(p,i,sell){
  const item=p.loot[i]
  if(!item)return
  if(sell)p.cash+=item.rare?65:30
  else if(item.level>p.levels[item.slot])p.levels[item.slot]=item.level
  else return
  p.loot.splice(i,1)
}
function makeCar(i,p){
  const level=i?[1,1,1,1,1]:p.levels
  const [top,accel,grip,brake,susp]=level.map((l,i)=>stat(i,l))
  const ai=rivals[i-1]
  return {i,s:[0,8,-8,-16][i],v:0,lane:[1.65,-1.65,-4.95,4.95][i],offset:0,
    num:i?ai[1]:p.number,paint:(i+p.paint)%4,top:top/mph*(ai?.[2]??1),accel:accel*(ai?.[2]??1),
    grip:grip/100,brake,stability:susp/100,gate:0,lapTimes:[],finish:0,slide:0,braking:false,yaw:0,skid:0,runout:0}
}
export function createRace(p){
  const cars=[0,1,2,3].map(i=>makeCar(i,p))
  cars.forEach(c=>c.offset=c.lane)
  return {cars,auto:!!p.auto,time:0,clean:0,position:2,feedback:'',until:0,paid:false}
}
export function guide(c){
  const turn=corners[c.gate%corners.length]
  const dist=turn.gate+Math.floor(c.gate/corners.length)*track-c.s
  const speed=Math.sqrt(turn.r*15.8)*c.grip
  const need=(c.v*c.v-speed*speed)/(2*c.brake)
  const braking=dist<need+c.v*.335&&c.v>speed
  const release=c.v<=speed+c.brake*.14&&dist<9.5
  return {turn,dist,speed,need,brake:braking&&!release}
}
function drive(c,r,input){
  if(c.finish)return
  const {turn,dist,speed}=guide(c)
  let gas=input.gas, brake=input.brake
  if(c.i){
    const target=speed*(rivals[c.i-1][3]+.012*Math.sin(c.gate*5+c.i))
    const limit=Math.sqrt(target*target+2*c.brake*Math.max(0,dist-1.5))
    brake=c.v>limit
    gas=c.v<limit-.12
  }
  else if(r.auto)gas=true
  c.braking=!!brake
  const dv=brake?-c.brake:gas?c.accel*(1-.54*(c.v/c.top)**2):-1.4-c.v*.029
  // In one-pedal mode the brake slows to a crawl, even when held at launch.
  // Approach the floor progressively rather than jumping to it from rest.
  const floor=!c.i&&r.auto?Math.min(7,c.v+c.accel*step*.65):0
  if(c.slide>0){
    // Scrub speed under load. Integrate a smooth, front-loaded tyre force
    // instead of resetting speed on the apex frame. Brake input still works.
    const u=1-c.slide/c.duration
    const drag=12*u*(1-u)**2*c.loss/c.duration
    const force=Math.min(dv,0)-drag+Math.max(dv,0)*u**4
    c.v=clamp(c.v+force*step,floor,c.top)
    c.slide=Math.max(0,c.slide-step)
  }else c.v=clamp(c.v+dv*step,floor,c.top)
  const before=c.s
  c.s+=c.v*step
  if(c.s-before>=dist){
    c.gate++
    const extra=c.v-speed
    if(extra>2.2){
      const excess=extra-2.2
      const load=clamp((c.v*c.v/speed**2-1)*.52,0,1)
      c.severity=load/c.stability
      c.slide=c.duration=(.70+load*.96)/c.stability
      c.wide=-turn.dir
      c.loss=extra+Math.min(speed*.52,excess*.86)/c.stability
      if(!c.i){r.feedback='Running wide';r.until=r.time+Math.min(c.duration,1.15)}
    }else if(!c.i&&extra>-4.5){
      r.clean++;r.feedback='Clean corner';r.until=r.time+.83
    }
  }
  if(c.s>=(c.lapTimes.length+1)*track){
    const crossing=r.time-(c.s-(c.lapTimes.length+1)*track)/Math.max(.01,c.v)
    c.lapTimes.push(crossing-(c.lapTimes[0]||0))
    if(c.lapTimes.length===2)c.finish=crossing
  }
}
export function tick(r,input){
  const me=r.cars[0]
  if(me.finish)return
  r.time+=step
  for(const car of r.cars)drive(car,r,input)
  // Reserve parallel passing lanes as cars converge, including across the lap seam.
  for(const c of r.cars){
    let gap=Infinity
    for(const other of r.cars)if(other!==c)gap=Math.min(gap,Math.abs(wrap(c.s-other.s+track/2,track)-track/2))
    const t=clamp((gap-8)/24,0,1)
    const free=t*t*(3-2*t)
    const u=c.slide?1-c.slide/c.duration:0
    const load=(c.severity||0)*Math.sin(Math.PI*u)**2
    const outside=(c.wide||0)*load
    // Understeer pushes the line outwards. Grip returns as speed falls,
    // then the nose points back into the turn and the chassis settles.
    // A car on the inside cannot block an outward drift. Leave a full
    // lane if a rival is close on the outside, including at the lap seam.
    let room=1
    if(c.slide>0)for(const rival of r.cars){
      if(rival===c||rival.finish||(rival.lane-c.lane)*c.wide<0)continue
      const separation=Math.abs(wrap(c.s-rival.s+track/2,track)-track/2)
      const blend=clamp((separation-8)/14,0,1)
      room=Math.min(room,blend*blend*(3-2*blend))
    }
    c.runout=outside*4.65*room
    c.offset=c.lane*(1-free*.74)+c.runout
    c.yaw=(c.wide||0)*(c.severity||0)*Math.sin(2*Math.PI*u)*Math.sin(Math.PI*u)*.36
    c.skid=load
  }
  r.position=1+r.cars.slice(1).filter(c=>me.finish?c.finish&&c.finish<me.finish:c.finish||c.s>me.s).length
}
export function award(r,p,random=Math.random){
  const me=r.cars[0]
  if(!me.finish||r.paid)return
  r.paid=true
  const prize=prizes[r.position-1], lap=Math.min(...me.lapTimes),pb=!p.best||lap<p.best
  if(pb)p.best=lap
  p.races++;p.cash+=prize
  if(r.position===1)p.wins++
  let item=null
  if(random()<.65-.075*(r.position-1)){
    const slot=Math.floor(random()*5),rare=random()<.25
    item={slot,rare,level:Math.min(4,p.levels[slot]+(rare?2:1))}
    p.loot.unshift(item)
  }
  return {prize,lap,pb,item}
}
