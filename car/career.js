// Career state lives independently of settings, practice and the touring game.
export const careerKey='projectApex.breakers.career.v1'
export const facilities=['Workshop','Crusher','Office','Tuning shop']
export const parts=['V8 engine','Race tyres','Armour','Brakes']
export const paints=['#ffbd22','#fa6741','#54d4ca','#96baff']
const mounts=[0,2,5,7]
const zero=()=>Array(8).fill(0)
const sum=a=>a.reduce((t,v)=>t+v,0)
const integer=(n,max=1e9,fallback=0)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:fallback
export const yardName=s=>typeof s==='string'?s.replace(/[^\p{L}\p{N} &’'.-]/gu,'').trim().slice(0,20):''
export function restore(raw){
  let d
  try{d=JSON.parse(raw)}catch{}
  if(!d||typeof d!=='object')d={}
  const levels=k=>facilities.map((_,i)=>integer(d[k]?.[i],3))
  const values=k=>zero().map((_,i)=>{
    const n=d[k]?.[i]
    return Number.isFinite(n)&&n>=0&&n<=1?n:0
  })
  const order=Array.isArray(d.order)&&d.order.slice().sort().join('')==='0123'&&
    d.order.length===4&&d.order.every(Number.isInteger)?d.order:[0,1,2,3]
  const stock=Array.isArray(d.stock)?d.stock.filter(n=>[1,2,3,4].includes(n)):[]
  const suspension=values('suspension').map((v,i)=>mounts.includes(i)?v:0)
  return {cash:integer(d.cash,1e9,200),scrap:integer(d.scrap,1e9,20),
    name:yardName(d.name)||'Breaker’s Yard',colour:integer(d.colour,3),order,
    buildings:levels('buildings'),parts:levels('parts'),damage:values('damage'),suspension,
    loads:integer(d.loads,1e9,1),starts:integer(d.starts),wins:integer(d.wins),finishes:integer(d.finishes),stock}
}
export const lost=p=>p.suspension.filter(v=>v===1).length
export const condition=p=>Math.max(0,Math.ceil(100-20*sum(p.damage)))
export const offRoad=p=>lost(p)>=2||sum(p.damage)>=5
export const affordable=(p,cost)=>p.cash>=cost[0]&&p.scrap>=cost[1]
function spend(p,cost){
  if(!affordable(p,cost))return false
  p.cash-=cost[0];p.scrap-=cost[1]
  return true
}
export function quote(p,group,i){
  const tier=p[group][i]
  if(tier===3)return null
  if(group==='buildings')return [[110,10],[230,21],[425,38]][tier]
  const cost=[[85,8],[190,19],[375,35]][tier]
  return p.buildings[3]===3?cost.map(v=>Math.ceil(v*.8)):cost
}
export const development=p=>sum(p.buildings)
export const ranks=['Back lot','Breakers','Salvage depot','Industrial yard','Scrap empire']
export const rank=p=>Math.floor(development(p)/3)
export function upgrade(p,group,i){
  if(!['buildings','parts'].includes(group)||!Number.isInteger(i)||i<0||i>3)return false
  if(group==='parts'&&p[group][i]>p.buildings[3])return false
  const cost=quote(p,group,i)
  if(!cost||!spend(p,cost))return false
  const previous=rank(p)
  p[group][i]++
  if(rank(p)>previous){p.cash+=100;p.scrap+=10}
  return true
}
export function repairCost(p,zone=-1){
  const wear=p.damage.reduce((total,d,i)=>total+(zone===-1||zone===i?d+p.suspension[i]*.55:0),0)
  const rate=wear*(1-.15*p.buildings[0])
  return [Math.ceil(rate*28),Math.ceil(rate*2.3)]
}
export function repair(p,zone=-1){
  if(!Number.isInteger(zone)||zone< -1||zone>7)return false
  const cost=repairCost(p,zone)
  if(!cost[0]||!spend(p,cost))return false
  for(let i=0;i<8;i++)if(zone===-1||zone===i)p.damage[i]=p.suspension[i]=0
  return true
}
// A broke driver must still be able to enter a race and earn a proper repair.
export function patch(p){
  if(!offRoad(p)||affordable(p,repairCost(p)))return false
  p.damage=p.damage.map(v=>Math.min(.43,v))
  p.suspension=p.suspension.map(v=>Math.min(.4,v))
  return true
}
export function equip(p,sim){
  if(!sim.racing)return
  const c=sim.player
  c.damage=p.damage.slice();c.suspension=p.suspension.slice()
  c.lost=lost(p);c.revision=1
  const missing=c.suspension.indexOf(1)
  if(missing>=0)c.failure={zone:missing,time:-10}
  c.mods=p.parts.slice()
  sim.damageDealt=0;sim.recovered=0;sim.savedRevision=c.revision
}
export function checkpoint(p,sim){
  if(!sim.racing||sim.payout||sim.savedRevision===sim.player.revision)return false
  p.damage=sim.player.damage.slice()
  p.suspension=sim.player.suspension.slice()
  sim.savedRevision=sim.player.revision
  return true
}
export const wreckYield=p=>10+4*p.buildings[1]
export function strip(p,sim,c){
  if(!sim.racing||sim.payout||c===sim.player||!sim.cars.includes(c)||!c.wrecked||c.stripped)return 0
  c.stripped=true
  const amount=wreckYield(p)
  sim.recovered+=amount;p.scrap+=amount
  return amount
}
export function dismantle(p,i){
  if(!Number.isInteger(i)||i<0||i>=p.stock.length)return 0
  p.stock.splice(i,1)
  const amount=wreckYield(p)
  p.scrap+=amount
  return amount
}
export const impactCash=sim=>Math.round((sim.damageDealt||0)*42)
export function settle(p,sim){
  const c=sim.player
  if(!sim.racing||sim.payout||(!c.finish&&!c.retired))return false
  checkpoint(p,sim)
  const prize=c.finish?Math.round([240,185,145,110,85][sim.rank-1]*(1+.12*p.buildings[2])):0
  const bonus=impactCash(sim),scrap=c.finish?9+2*p.buildings[1]:0
  const stock=sim.cars.filter(o=>o!==c&&o.wrecked&&!o.stripped).map(o=>o.index)
  p.stock.push(...stock)
  p.cash+=prize+bonus;p.scrap+=scrap;p.starts++
  if(c.finish){p.finishes++;p.loads++}
  if(c.finish&&sim.rank===1)p.wins++
  sim.payout={prize,bonus,scrap,wrecks:stock.length}
  return true
}
// The crane processes the oldest waiting wreck first, then delivered metal.
// Only a successful drop consumes a job. Empty yards allow unpaid practice.
export const craneYield=p=>(p.stock.length?wreckYield(p):0)+(p.stock.length||p.loads?5+p.buildings[1]:0)
export function crushLoad(p){
  const amount=craneYield(p)
  if(!amount)return 0
  if(p.stock.length)p.stock.shift()
  else p.loads--
  p.scrap+=amount
  return amount
}
