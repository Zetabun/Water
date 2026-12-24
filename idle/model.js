// Tidekeep. All times are in seconds except the wall clock save stamp.
export const seas = [
 ['Gullhaven',0,'The last keeper left you a tug and a waterlogged chart. Light the way home for the lost fleet.','Brass whistle','Tern feather','Harbour bell'],
 ['Copper Reach',650,'Green roofs poke above the surf. Far below, a clock still ticks in the flooded town.','Clock key','Verdigris coin','Copper rose'],
 ['Coral Crown',15000,'A reef has grown around a sunken post boat. Every letter is addressed to the same ship.','Pink coral','Wax seal','Letter to Dawn'],
 ['Frostglass',420000,'The wreck in the ice is the Dawn. A trail of tiny lights leads away from her empty decks.','Ice prism','Captain’s pipe','Frost compass'],
 ['Lantern Sound',16e6,'The lights are memories. Carry them through the tide to build a stronger harbour.','Ghost flame','Pearl lantern','Star chart'],
 ['Ember Strait',900e6,'A furnace burns inside the mountain. Its keeper melted every anchor into a single lens.','Cinder egg','Glass anchor','Molten lens'],
 ['Moonfall',75e9,'The lens reveals a channel that only exists in moonlight. A hundred ships are waiting.','Moonstone','Lunar dial','Silver sail'],
 ['Dawn’s End',10e12,'Beyond the fog stands the first lighthouse. Raise its beam and bring the lost fleet home.','Sun shard','Golden sextant','First light']
]
export const fleet = [
 // name, cost, gold/second, gate, sprite
 ['Deckhand',12,1,0,'hand'],['Net skiff',95,6,60,'skiff'],
 ['Salvage tug',520,18,420,'tug'],['Dive crew',3200,48,2600,'diver'],
 ['Dredger',17500,140,15000,'crane'],['Dry dock',120000,580,99000,'shed'],
 ['Icebreaker',650000,2100,420000,'ice'],['Sonar tower',5e6,10700,4e6,'radar'],
 ['Deep sub',25e6,40000,16e6,'sub'],['Foundry',220e6,240000,170e6,'forge'],
 ['Steam carrier',1.6e9,1.3e6,900e6,'carrier'],['Tidal mill',14e9,9e6,12e9,'mill'],
 ['Moon barge',115e9,56e6,75e9,'moon'],['Sky dock',1.3e12,480e6,1e12,'sky'],
 ['Lightship',14e12,4e9,10e12,'light']
]
export const tech=[
 ['Steel cable',260,'Double the gold from each manual haul.','hook'],
 ['Twin shifts',1200,'Double Deckhand, Net skiff and Salvage tug output.','hand'],
 ['Salvage sonar',7500,'Floating cargo pays twice as much gold.','radar'],
 ['Pressure suits',46000,'Double Dive crew, Dredger and Dry dock output.','diver'],
 ['Tide runner',215000,'Extend each gold rush from 15 to 25 seconds.','skiff'],
 ['Polar engines',2e6,'Double Icebreaker and Sonar tower output.','ice'],
 ['Chart room',10e6,'Cut new voyage times by 30%.','map'],
 ['Thermal vents',95e6,'Double Deep sub and Foundry output.','forge'],
 ['Trade winds',600e6,'Increase all fleet output by 50%.','sail'],
 ['Superheater',8e9,'Double Steam carrier and Tidal mill output.','mill'],
 ['Lunar sails',380e9,'Double Moon barge and Sky dock output.','moon'],
 ['Sun engine',40e12,'Triple Lightship output.','light']
]
export const legacy=[
 ['Shipwright','+40% fleet income per rank.',1,10,'tug'],
 ['Inheritance','Start with 100, 2K, 25K, 300K or 4M gold.',1,5,'coin'],
 ['Long watch','+4 hours of offline work per rank.',1,4,'moon'],
 ['Power winch','+40% haul value per rank.',1,6,'hook'],
 ['Cartographer','Voyages take 12% less time per rank.',2,5,'map'],
 ['Guild rates','Fleet prices fall by 5% per rank.',3,6,'hand']
]
export const routes=[
 ['Inshore',60,22,'skiff'],['Shipwreck',200,110,'diver'],['Abyss',510,380,'sub']
]
export const modes=[
 ['Fair winds','Standard sailing.'],
 ['Silent sea','Manual hauls stop once you hire crew. Fleet earns 20% more. +50% stars.'],
 ['Storm season','Fleet costs 60% more. Half-length voyages. Double stars.']
]
export const badges=[
 ['All hands','Own 10 fleet levels',s=>levels(s)>=10],
 ['Sea legs','Haul 100 times',s=>s.hauls>=100],
 ['Lucky catch','Open 5 drifting crates',s=>s.crates>=5],
 ['Trailblazer','Return from 3 voyages',s=>s.trips>=3],
 ['Gold fever','Earn a million in one tide',s=>s.total>=1e6],
 ['Collector','Find 8 relics',s=>s.items.length>=8],
 ['Turn the tide','Prestige once',s=>s.cycle>0],
 ['Dream fleet','Own 200 fleet levels',s=>levels(s)>=200],
 ['Still waters','Prestige from Silent sea',s=>s.wins.includes(1)],
 ['Tempest','Prestige from Storm season',s=>s.wins.includes(2)],
 ['Full cabinet','Find all 24 relics',s=>s.items.length===24],
 ['Safe harbour','Light the first beacon',s=>s.beacons>0]
]
export function fresh(){
 return {version:1,auto:false,shift:30,stamp:Date.now(),gold:0,total:0,life:0,seconds:0,cycle:0,stars:0,mode:0,
 lv:fleet.map(()=>0),gear:tech.map(()=>false),rank:legacy.map(()=>0),winch:0,
 items:[],medals:[],wins:[],sonar:0,target:0,pings:[],wrecks:0,hauls:0,crates:0,trips:0,rushes:0,runHauls:0,
 voyage:null,charge:0,rush:0,drift:38,beacons:0,seen:[],sound:true,reduce:false,guide:true}
}
export const zone=s=>seas.findLastIndex(a=>s.total>=a[1])
export const levels=s=>s.lv.reduce((n,l)=>n+l,0)
export const multiplier=s=>(1+s.cycle*.25)*(1+s.items.length*.06)*(1+s.medals.length*.03)*1.5**s.beacons
export const power=(s,i,lv=s.lv[i])=>{
 let techId=[1,1,1,3,3,3,5,5,7,7,9,9,10,10,11][i]
 return lv*fleet[i][2]*2**Math.floor(lv/10)*(s.gear[techId]?(i===14?3:2):1)
}
export const boost=s=>multiplier(s)*(1+.4*s.rank[0])*(s.mode===1?1.2:1)*(s.gear[8]?1.5:1)
export const rate=s=>s.lv.reduce((n,l,i)=>n+power(s,i,l),0)*boost(s)
export const haul=s=>s.mode===1&&levels(s)?0:(2*2**s.winch*multiplier(s)+rate(s)*.12)*(s.gear[0]?2:1)*(1+.4*s.rank[3])
export const winchCost=s=>Math.ceil(35*4.8**s.winch)
export const cap=s=>3600*(8+4*s.rank[2])
export const price=(s,i,l=s.lv[i])=>Math.ceil(fleet[i][1]*1.18**l*(1-s.rank[5]*.05)*(s.mode===2?1.6:1))
export function quote(s,i,n){
 let cost=0,q=0
 while(q<n && s.lv[i]+q<250){
  const p=price(s,i,s.lv[i]+q)
  if(n===Infinity&&cost+p>s.gold&&q)break
  cost+=p;q++
 }
 return {q,cost}
}
export function buy(s,i,n=1){
 if(!fleet[i]||s.total<fleet[i][3])return false
 const {q,cost}=quote(s,i,n)
 if(!q||cost>s.gold)return false
 s.gold-=cost;s.lv[i]+=q;return true
}
export function earn(s,v){s.gold+=v;s.total+=v;s.life+=v;return v}
export function pull(s){
 let value=haul(s)
 if(!value)return 0
 s.hauls++;s.runHauls++
 if(!s.rush&&s.total>=180&&++s.charge>=60){
  s.charge=0;s.rush=s.gear[4]?25:15;s.rushes++
 }
 return earn(s,value*(s.rush?3:1))
}
// Price each available level by seconds to recover its cost. The 15% ceiling
// applies per purchase, including during offline simulation.
function recruit(s){
 let best=-1,seconds=Infinity
 for(let i=0;i<fleet.length;i++){
  if(s.total<fleet[i][3]||s.lv[i]>=250)continue
  const cost=price(s,i)
  if(cost>s.gold*.15)continue
  const payback=cost/(power(s,i,s.lv[i]+1)-power(s,i))
  if(payback<seconds){best=i;seconds=payback}
 }
 if(best>=0)buy(s,best)
}
export function advance(s,dt){
 dt=Math.max(0,Math.min(dt,cap(s)))
 if(!s.auto||!s.cycle)return elapse(s,dt)
 let gross=0
 while(dt>=s.shift){
  gross+=elapse(s,s.shift)
  dt-=s.shift;s.shift=30
  recruit(s)
 }
 s.shift-=dt
 return gross+elapse(s,dt)
}
function elapse(s,dt){
 dt=Math.max(0,Math.min(dt,cap(s)))
 s.seconds+=dt;s.sonar=Math.max(0,s.sonar-dt)
 const v=earn(s,rate(s)*(dt+2*Math.min(dt,s.rush)))
 s.rush=Math.max(0,s.rush-dt)
 if(s.total>=100)s.drift=Math.max(0,s.drift-dt)
 if(s.voyage)s.voyage.left=Math.max(0,s.voyage.left-dt)
 return v
}
export function crate(s){
 if(s.drift||s.total<100)return 0
 s.crates++;s.drift=65+Math.random()*35
 return earn(s,Math.max(25,rate(s)*20,haul(s)*12)*(s.gear[2]?2:1))
}
export const duration=(s,i)=>Math.round(routes[i][1]*(1-s.rank[4]*.12)*(s.mode===2?.5:1)*(s.gear[6]?.7:1))
export function sail(s,i,z){
 if(s.voyage||s.total<2600||z>zone(s)||z<0||!routes[i]||i>zone(s)-1)return false
 let time=duration(s,i)
 s.voyage={i,z,left:time,time};return true
}
export function dock(s){
 let v=s.voyage
 if(!v||v.left)return false
 let item=v.z*3+v.i,found=!s.items.includes(item)
 let gold=earn(s,Math.max(15,rate(s))*routes[v.i][2]*(found?1:1.5))
 if(found)s.items.push(item)
 s.trips++;s.voyage=null
 return {gold,item,found}
}
export const prestige= s=>s.total<16e6?0:Math.floor((3+2*Math.log10(s.total/16e6))*[1,1.5,2][s.mode])
export const lamp=s=>200e12*8**s.beacons
export function reset(s,mode){
 let gain=prestige(s)
 if(!gain||!modes[mode])return false
 if(!s.wins.includes(s.mode))s.wins.push(s.mode)
 const next=fresh()
 for(let k of ['auto','life','seconds','rank','items','medals','wrecks','hauls','crates','rushes','trips','beacons','seen','sound','reduce','guide','wins'])next[k]=s[k]
 next.stars=s.stars+gain;next.mode=mode;next.cycle=s.cycle+1
 earn(next,[0,100,2000,25000,300000,4e6][s.rank[1]])
 return next
}
export function migrate(s){
 if(s?.version===1&&s.auto===undefined&&s.shift===undefined)return {...s,auto:false,shift:30}
 return s
}
export function valid(s){
 if(!s||s.version!==1)return false
 for(let [k,a] of Object.entries(fresh())){
  const b=s[k]
  if(Array.isArray(a)){
   if(!Array.isArray(b)||a.length&&a.length!==b.length)return false
   if(k==='gear'){if(b.some(x=>typeof x!=='boolean'))return false}
   else if(b.some(x=>!Number.isSafeInteger(x)||x<0))return false
  }else if(typeof a!==typeof b||typeof a==='number'&&(!Number.isFinite(b)||b<0||b>1e100))return false
 }
 const v=s.voyage
 return s.shift>0&&s.shift<=30&&Number.isInteger(s.target)&&s.target<25&&s.pings.length<4&&s.pings.every(x=>x<25)&&modes[s.mode]!==undefined&&Number.isInteger(s.mode)&&s.winch<=40&&s.beacons<=40&&s.cycle<1e6&&
 s.lv.every(x=>x<=250)&&s.rank.every((x,i)=>x<=legacy[i][3])&&s.items.every(x=>x<24)&&
 (v===null||!!v&&Number.isInteger(v.i)&&!!routes[v.i]&&Number.isInteger(v.z)&&!!seas[v.z]&&
 Number.isFinite(v.left)&&v.left>=0&&Number.isFinite(v.time)&&v.time>0)
}
export function bearing(from,to){
 const dx=to%5-from%5,dy=Math.floor(to/5)-Math.floor(from/5)
 return (dy<0?'N':dy>0?'S':'')+(dx<0?'W':dx>0?'E':'')
}
export function ping(s,i){
 if(s.total<420000||s.sonar||!Number.isInteger(i)||i<0||i>24||s.pings.includes(i))return
 if(!s.pings.length)s.target=Math.floor(Math.random()*25)
 s.pings.push(i)
 if(s.target!==i&&s.pings.length<4)return {hint:bearing(i,s.target)}
 let hit=s.target===i,seconds=hit?140-s.pings.length*20:15
 if(hit)s.wrecks++
 let gold=earn(s,Math.max(100,rate(s))*seconds)
 s.sonar=180;s.pings=[]
 return {hit,gold,seconds}
}
