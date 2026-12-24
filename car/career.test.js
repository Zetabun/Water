import {test} from 'node:test'
import assert from 'node:assert/strict'
import {create,step,retire,road,resetCar} from './yard-physics.js'
import {restore,upgrade,quote,equip,checkpoint,settle,strip,dismantle,repair,patch,repairCost,offRoad,rank} from './career.js'

function impact(){
  const p=restore(),s=create(),target=s.cars[1]
  equip(p,s)
  s.player.vx=24
  Object.assign(target,road(5),{s:5,progress:5})
  step(s)
  return {p,s,target}
}
test('legacy or invalid data produces a usable profile without displacing valid fields',()=>{
  assert.deepEqual(restore('{'),restore())
  const p=restore(JSON.stringify({cash:-45,scrap:2,colour:99,parts:[-1,4,2,3],stock:[2,'1',5],order:[1,1,2,3],name:'<b>Yard</b>',damage:[3,null,.7]}))
  assert.equal(p.cash,200);assert.equal(p.scrap,2);assert.equal(p.colour,0)
  assert.deepEqual(p.parts,[0,0,2,3]);assert.deepEqual(p.order,[0,1,2,3])
  assert.deepEqual(p.stock,[2]);assert.equal(p.name.includes('<'),false)
  assert.deepEqual(p.damage.slice(0,3),[0,0,.7])
})
test('new rival damage pays once, wrecks can only be stripped once on track',()=>{
  const {s,p,target}=impact()
  assert.ok(target.wrecked&&s.damageDealt>1)
  assert.equal(settle(p,s),false)
  assert.equal(strip(p,s,s.player),0)
  assert.equal(strip(p,s,target),10)
  assert.equal(strip(p,s,target),0)
  assert.ok(retire(s));assert.ok(settle(p,s))
  assert.equal(s.payout.prize,0)
  assert.equal(p.cash,200+s.payout.bonus)
  assert.ok(s.payout.bonus>0)
  assert.deepEqual(p.stock,[])
  assert.equal(p.scrap,30)
  assert.equal(settle(p,s),false)
})
test('finish pays position, office, damage and crusher rewards exactly once and stores unclaimed wrecks',()=>{
  const {s,p,target}=impact()
  p.buildings[1]=2;p.buildings[2]=1
  s.player.finish=80;s.rank=1
  assert.ok(settle(p,s))
  assert.equal(p.wins,1);assert.equal(p.finishes,1);assert.equal(s.payout.prize,269)
  assert.equal(p.scrap,33)
  assert.equal(strip(p,s,target),0)
  const saved=JSON.stringify(p)
  assert.equal(settle(p,s),false);assert.equal(JSON.stringify(p),saved)
  const loaded=restore(saved)
  assert.deepEqual(loaded.stock,[1])
  assert.equal(dismantle(loaded,0),18);assert.equal(dismantle(loaded,0),0)
  assert.equal(loaded.scrap,51)
})
test('wall and AI contact give no attack bonus and solo practice cannot affect the career',()=>{
  const p=restore(),initial=JSON.stringify(p),s=create(false)
  equip(p,s)
  for(let i=0;i<680;i++)step(s,{gas:true})
  assert.ok(s.player.revision>0)
  assert.equal(s.damageDealt,0);assert.equal(checkpoint(p,s),false)
  assert.equal(settle(p,s),false)
  assert.equal(JSON.stringify(p),initial)
  const ai=create()
  equip(p,ai)
  for(let i=0;i<1200;i++)step(ai)
  assert.equal(ai.damageDealt,0)
})
test('damage persists across restart, recovery and reload until a repair is paid for',()=>{
  const {p,s}=impact()
  assert.ok(checkpoint(p,s))
  assert.equal(checkpoint(p,s),false)
  const next=create()
  equip(restore(JSON.stringify(p)),next)
  assert.deepEqual(s.player.damage,next.player.damage)
  resetCar(next);assert.deepEqual(p.damage,next.player.damage)
  const original=repairCost(p)
  p.buildings[0]=2
  assert.ok(repairCost(p)[0]<original[0])
  assert.ok(repair(p,1));assert.equal(p.damage[1],0);assert.ok(p.damage[0]>0)
  assert.ok(repair(p));assert.equal(repair(p),false)
  assert.deepEqual(repairCost(p),[0,0])
})
test('a broke player can patch a write-off but the car stays worn',()=>{
  const p=restore()
  p.damage.fill(.9);p.suspension[2]=p.suspension[5]=1
  p.cash=p.scrap=0
  assert.equal(repair(p),false);assert.ok(offRoad(p))
  assert.ok(patch(p));assert.ok(!offRoad(p))
  assert.ok(p.damage[0]>0&&p.suspension[5]>0)
  assert.equal(patch(p),false)
})
test('part unlocks, level limits, milestone rewards and costs are enforced',()=>{
  const p=restore()
  assert.ok(upgrade(p,'parts',0));assert.equal(upgrade(p,'parts',0),false)
  assert.equal(p.cash,115);assert.equal(p.scrap,12)
  assert.ok(upgrade(p,'buildings',3))
  assert.equal(upgrade(p,'parts',0),false)
  p.cash=p.scrap=3000
  assert.ok(upgrade(p,'parts',0));assert.ok(upgrade(p,'buildings',3))
  const before=p.cash
  assert.ok(upgrade(p,'buildings',3));assert.equal(rank(p),1)
  assert.equal(p.cash,before-425+100)
  assert.deepEqual(quote(p,'parts',0),[300,28])
  assert.ok(upgrade(p,'parts',0));assert.equal(upgrade(p,'parts',0),false)
  assert.equal(upgrade(p,'buildings',3),false)
  assert.deepEqual(restore(JSON.stringify(p)),p)
})
test('car upgrades change the racing simulation while practice remains stock',()=>{
  const p=restore();p.parts=[3,3,3,3]
  const boosted=create(),stock=create(false)
  equip(p,boosted);equip(p,stock)
  for(let t=0;t<120;t++){step(boosted,{gas:true});step(stock,{gas:true})}
  assert.ok(boosted.player.forward>stock.player.forward)
  assert.deepEqual(stock.player.mods,[0,0,0,0])
})
