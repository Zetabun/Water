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
  return {cash:50,best:0,races:0,wins:0,paint:0,number:27,levels:[1,1,1,1,1],loot:[],records:corners.map(()=>0),bestStreak:0,realistic:false,auto:false,mute:false,vibrate:true}
}
export function restore(raw){
  const p=defaults()
  try{
    const d=JSON.parse(raw)
    for(const k of ['cash','wins','races','paint','number'])
      if(Number.isSafeInteger(d[k])&&d[k]>=0)p[k]=d[k]
    p.paint%=4;p.number=clamp(p.number,1,99)
    if(Number.isFinite(d.best)&&d.best>0)p.best=d.best
    for(const k of ['mute','vibrate','auto','realistic']) if(typeof d[k]==='boolean')p[k]=d[k]
    if(Array.isArray(d.records))p.records=p.records.map((_,i)=>Number.isFinite(d.records[i])&&d.records[i]>0?d.records[i]:0)
    if(Number.isInteger(d.bestStreak))p.bestStreak=clamp(d.bestStreak,0,12)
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
  return {i,s:[0,8,-8,-16][i],v:0,lane:[1.65,-2.3,-5.55,5.35][i],offset:0,lateral:0,
    num:i?ai[1]:p.number,paint:(i+p.paint)%4,top:top/mph*(ai?.[2]??1),accel:accel*(ai?.[2]??1),
    grip:grip/100,brake,stability:susp/100,gate:0,lapTimes:[],finish:0,braking:false,yaw:0,skid:0,heading:0,steer:0,grass:false,impact:0}
}
export const grades=['Perfect','Great','Good','Poor','Lost grip']
export const rail=12
const contact=rail-1.45, verge=8.05
const smooth=x=>x*x*(3-2*x)
const laps=2
export function createRace(p){
  const cars=[0,1,2,3].map(i=>makeCar(i,p))
  cars.forEach(c=>c.offset=c.lane)
  return {cars,auto:!!p.auto,time:0,clean:0,position:2,paid:false,
    records:p.records.slice(),splits:[],active:null,streak:0,longest:0,
    impacts:0,hit:null,feedback:'',until:0,exitPulse:0,
    camera:{angle:0,offset:1.33,speed:0,zoom:0}}
}
function sector(index){
  const turn=corners[index%corners.length],base=Math.floor(index/corners.length)*track
  return {turn,base}
}
export function guide(c){
  const {turn,base}=sector(c.gate)
  const dist=turn.gate+base-c.s
  const speed=Math.sqrt(turn.r*15.8)*c.grip
  const need=(c.v*c.v-speed*speed)/(2*c.brake)
  const braking=dist<need+c.v*.335&&c.v>speed
  const release=c.v<=speed+c.brake*.14&&dist<9.5
  return {turn,dist,speed,need,brake:c.gate<laps*corners.length&&braking&&!release}
}
// Times use two fixed track locations, including the braking approach.
// Interpolate line crossings between ticks so display refresh cannot move a PB.
function timeAt(r,c,from,line){
  return r.time-step*clamp((c.s-line)/Math.max(.000001,c.s-from),0,1)
}
function measure(r,c,from,g){
  if(r.splits.length>=laps*corners.length)return
  const index=r.splits.length,{turn,base}=sector(index)
  const startLine=base+turn.gate-64,endLine=base+turn.endS+3
  if(!r.active&&c.s>=startLine){
    r.active={index,started:timeAt(r,c,from,startLine),brakeAt:null,entry:null,skid:0,grass:false,crash:false}
  }
  const a=r.active
  if(!a)return
  if(a.entry===null){
    if(c.braking&&a.brakeAt===null)a.brakeAt=(g.dist-g.need)/Math.max(8,c.v)
    if(c.s>=base+turn.gate){a.entry=c.v;a.target=g.speed}
  }
  a.skid=Math.max(a.skid,c.skid)
  a.grass||=c.grass
  if(c.s<endLine)return
  a.exit=c.v
  a.seconds=timeAt(r,c,from,endLine)-a.started
  const slot=index%corners.length
  const previous=r.records[slot]
  a.delta=previous?(Math.round(a.seconds*100)-Math.round(previous*100))/100:null
  // Expected exit speed follows the same engine drag curve as drive().
  const vmax2=c.top*c.top/.54
  const ideal=Math.sqrt(vmax2-(vmax2-a.target**2)*Math.exp(-2*c.accel*(turn.endS+3-turn.gate)/vmax2))
  const entry=a.entry-a.target
  const timing=a.brakeAt===null?(entry>0?.36:.65):Math.abs(a.brakeAt-.11)
  const exitLoss=Math.max(0,ideal-a.exit)
  const error=Math.abs(entry)*.65+timing*3.6+exitLoss*.50
  a.grade=a.crash||a.grass||a.skid>.62?4:entry>2.25||error>6?3:error>3.4?2:error>1.7?1:0
  a.tip=a.crash?'Barrier hit · Brake earlier':a.grass?'Off track · Brake earlier':entry>2.25||a.grade===4?'Brake earlier':
    a.grade===0?'On target':entry>1.2||a.brakeAt<0?'Brake earlier':exitLoss>3?'Accelerate sooner':entry< -1?'Release earlier':'Brake a little later'
  a.pb=a.grade<3&&(!previous||a.delta<0)
  if(a.pb)r.records[slot]=a.seconds
  if(a.grade<3)r.clean++
  r.streak=a.grade===0?r.streak+1:0
  r.longest=Math.max(r.longest,r.streak)
  a.streak=r.streak
  a.at=r.time
  r.splits.push(a);r.active=null
  if(a.grade<=1)r.exitPulse=1
}
function curvature(s){
  const d=wrap(s+start,track)-start
  const turn=corners.find(t=>d>=t.entry&&d<t.endS)
  return turn?turn.dir/turn.r:0
}
function feedback(r,msg,seconds){
  r.feedback=msg;r.until=r.time+seconds
}
function collide(c,r,side){
  c.offset=side*contact
  if(c.impact>0)return
  // Deflect the velocity away from the rail. A head-on hit dissipates
  // more forward speed than a shallow scrape, with no position reset.
  const normal=Math.abs(Math.sin(c.heading))
  r.hit={s:c.s,t:r.time,side,speed:c.v,angle:c.heading}
  r.impacts++;if(r.active)r.active.crash=true
  c.impact=.72
  c.v=Math.max(5,c.v*clamp(.58-normal*.64,.18,.52))
  c.heading=-side*(.16+normal*.24)
  c.steer=0
  feedback(r,'Barrier hit',1.12)
}
// Integrate speed, heading and cross-track displacement in the road's local
// frame. The steering controller can ask for more force than the tyres have.
function steer(c,r,dv){
  const v=c.v, k=curvature(c.s)
  const rate=v*Math.cos(c.heading)/Math.max(.55,1-k*c.offset)
  const future=point(c.s+Math.max(2,v*.18))
  const current=point(c.s)
  const look=bend(future.a-current.a)/Math.max(2,v*.18)
  const roadRate=rate*k
  const target=1.65
  const correcting=clamp((target-c.offset)*.057,-.48,.48)
  const request=rate*look+3.65*(correcting-c.heading)
  const grip=15.8*c.grip**2
  // Gradually feed power back in on exit as the effective line opens.
  const prev=c.gate?sector(c.gate-1):null
  const after=prev?c.s-prev.base-prev.turn.gate:0
  const exit=prev&&after>0&&after<prev.turn.len?after*2*c.accel/prev.turn.r:0
  const surface=c.grass?.51:1
  const limit=(grip*1.10+exit)*surface
  const maxTurn=Math.min(limit/Math.max(v,1),v*.095)
  const desired=clamp(request,-maxTurn,maxTurn)
  c.steer+=(desired-c.steer)*(1-Math.exp(-step*12*c.stability))
  const lost=clamp((Math.abs(roadRate)*v-limit)/grip-.16,0,1)
  c.skid+=(Math.max(lost,c.grass?.55:0)-c.skid)*(1-Math.exp(-step*9))
  const prior=c.heading
  c.heading=clamp(c.heading+(c.steer-roadRate)*step,-1.15,1.15)
  c.yaw+=(c.heading-c.yaw)*(1-Math.exp(-step*13))
  const lateral=v*Math.sin((c.heading+prior)*.5)
  c.offset+=lateral*step
  c.s+=Math.max(0,rate)*step
  if(Math.abs(c.offset)>=contact)collide(c,r,Math.sign(c.offset))
  const grass=Math.abs(c.offset)>verge
  if(grass&&!c.grass)feedback(r,'Off track',.9)
  c.grass=grass
  c.impact=Math.max(0,c.impact-step)
  const floor=(r.auto||grass||c.impact>0)?Math.min(7,c.v+c.accel*step*.65):0
  const drag=(grass?4.2+.006*c.v*c.v:0)+c.skid*(6.8+10*Math.max(0,1-Math.abs(c.heading)*2.9))/c.stability
  const power=c.impact>0?.14:grass?.38:1-.75*c.skid
  c.v=clamp(c.v+step*(Math.min(dv,0)+Math.max(dv,0)*power-drag),floor,c.top)
}
const bendDistance=x=>wrap(x+track/2,track)-track/2
function drive(c,r,input){
  if(c.finish)return
  const g=guide(c),{turn,dist,speed}=g
  let gas=input.gas||r.auto, brake=input.brake
  if(c.i){
    const target=speed*(rivals[c.i-1][3]+.012*Math.sin(c.gate*5+c.i))
    const limit=Math.sqrt(target*target+2*c.brake*Math.max(0,dist-1.5))
    brake=c.v>limit
    gas=c.v<limit-.12
  }
  c.braking=!!brake
  const dv=brake?-c.brake:gas?c.accel*(1-.54*(c.v/c.top)**2):-1.4-c.v*.029
  const before=c.s
  if(c.i){
    // Plan a passing line ahead of a recovering car. Blend back towards
    // the grid lane only when clear, limiting lateral acceleration.
    const me=r.cars[0],ahead=bendDistance(me.s-c.s)
    const gate=smooth(clamp((32-Math.abs(ahead))/23,0,1))
    const predicted=me.offset+Math.sin(me.heading)*me.v*clamp(ahead/42,0,.43)
    const line=clamp(predicted,-6,6)
    let dest=c.lane
    if(Math.abs(ahead)>10||c.pass==null){
      c.pass=line<-2.9?1:line>3?-1:Math.sign(c.lane-line)
    }
    if(c.pass===1)dest=Math.max(c.lane,line+3.5)
    else dest=Math.min(c.lane,line-3.5)
    if(c.i===2&&c.pass===1)dest=Math.max(dest,.3)
    if(c.i===1&&c.pass===1)dest=Math.max(dest,3.55)
    const aim=c.lane+gate*(clamp(dest,-6.15,6.15)-c.lane)
    c.lateral+=clamp(29*(aim-c.offset)-10*c.lateral,-18,18)*step
    c.offset+=c.lateral*step
    c.yaw=Math.atan2(c.lateral,Math.max(9,c.v))*.65
    c.v=clamp(c.v+dv*step,0,c.top)
    c.s+=c.v*step
  }else{
    steer(c,r,dv)
    measure(r,c,before,g)
  }
  if(c.s-before>=dist)c.gate++
  const line=(c.lapTimes.length+1)*track
  if(c.s>=line){
    const crossing=timeAt(r,c,before,line)
    c.lapTimes.push(crossing-(c.lapTimes[0]||0))
    if(c.lapTimes.length===laps)c.finish=crossing
  }
}
export function tick(r,input){
  const me=r.cars[0]
  if(me.finish)return
  r.time+=step
  for(const car of r.cars)drive(car,r,input)
  r.position=1+r.cars.slice(1).filter(c=>me.finish?c.finish&&c.finish<me.finish:c.finish||c.s>me.s).length
  const cam=r.camera
  const now=point(me.s).a
  let angle=0
  for(let d=-11;d<=17;d+=4)angle+=bend(point(me.s+d).a-now)/8
  cam.angle+=bend(now+angle-cam.angle)*(1-Math.exp(-step*13))
  cam.offset+=(me.offset*.81-cam.offset)*(1-Math.exp(-step*10))
  cam.speed+=(me.v-cam.speed)*(1-Math.exp(-step*3.8))
  cam.zoom+=(r.exitPulse-cam.zoom)*(1-Math.exp(-step*10))
  r.exitPulse*=Math.exp(-step*3.5)
}
export function award(r,p,random=Math.random){
  const me=r.cars[0]
  if(!me.finish||r.paid)return
  r.paid=true
  const prize=prizes[r.position-1], lap=Math.min(...me.lapTimes),pb=!p.best||lap<p.best
  if(pb)p.best=lap
  p.records=r.records.slice()
  p.bestStreak=Math.max(p.bestStreak,r.longest)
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
