import test from 'node:test'
import assert from 'node:assert/strict'
import {step,defaults,createRace,tick,restore,guide,award,upgrade,trade,point,track,corners,wrap} from './core.js'
function run(fps=60,delay=.25,p=defaults()){
  const r=createRace(p),car=r.cars[0]
  const queue=new Array(Math.max(0,Math.round(delay*fps))).fill(false)
  while(!car.finish&&r.time<110){
    queue.push(delay>=0&&guide(car).brake)
    const brake=queue.shift()
    for(let i=0;i<Math.round(1/step/fps);i++)tick(r,{gas:true,brake})
    for(const a of r.cars) for(const b of r.cars){
      if(a.i>=b.i||a.finish||b.finish)continue
      const gap=Math.abs(wrap(a.s-b.s+track/2,track)-track/2)
      if(gap<6)assert.ok(Math.abs(a.offset-b.offset)>3)
    }
  }
  assert.ok(car.finish)
  return r
}
test('track is continuous, including across start line',()=>{
  for(const s of [0,track,...corners.flatMap(c=>[c.entry,c.endS])]){
    const a=point(s-.001),b=point(s+.001)
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.0021)
  }
})
test('brake beats throttle, release coasts, no reverse',()=>{
  const r=createRace(defaults()),me=r.cars[0]
  for(let i=0;i<240;i++)tick(r,{gas:true})
  const top=me.v
  tick(r,{});const coast=me.v
  tick(r,{gas:true,brake:true})
  assert.ok(coast<top&&coast-me.v>top-coast)
  for(let i=0;i<240;i++)tick(r,{brake:true})
  assert.equal(me.v,0)
})
test('30 and 60 Hz give identical full-throttle finishes',()=>{
  const a=run(30,-1),b=run(60,-1)
  assert.equal(a.time,b.time)
  const c=run(30,-1)
  assert.equal(a.time,c.time)
})
test('clean entry beats late braking with stock car',()=>{
  const r=run(60,.2),late=run(60,.4)
  assert.ok(r.position<=2&&r.clean>=10)
  assert.ok(r.time<late.time&&r.time>50&&r.time<90)
  assert.equal(r.cars[0].lapTimes.length,2)
  assert.equal(r.cars[0].gate,12)
  const p=defaults();p.levels.fill(4)
  assert.ok(run(60,.2,p).time<r.time)
})
test('race state and reward are distinct, only pay once',()=>{
  const p=defaults(),r=run(),before=JSON.stringify(p)
  assert.equal(award(createRace(p),p),undefined)
  assert.equal(JSON.stringify(p),before)
  const earned=award(r,p,()=>.01)
  assert.equal(p.cash,50+earned.prize);assert.ok(p.best>0)
  assert.equal(award(r,p),undefined);assert.equal(p.races,1)
  assert.deepEqual(restore(JSON.stringify(p)),p)
  trade(p,0,false);assert.equal(p.levels[0],3)
  p.loot.push(earned.item);trade(p,0,false);assert.equal(p.loot.length,1)
  trade(p,0,true);assert.equal(p.cash,115+earned.prize)
})
test('upgrade limits and corrupt save recovery',()=>{
  const p=restore('bad')
  assert.deepEqual(p,defaults());assert.ok(!upgrade(p,0))
  p.cash=3500
  for(let i=0;i<5;i++){
    for(let j=0;j<3;j++)assert.ok(upgrade(p,i))
    assert.equal(upgrade(p,i),false)
  }
  assert.equal(p.cash,0)
})

test('one pedal starts, rolls under sustained braking and accelerates on release',()=>{
  const r=createRace({...defaults(),auto:true}),c=r.cars[0]
  for(let i=0;i<480;i++)tick(r,{brake:true})
  assert.equal(c.v,7)
  for(let i=0;i<240;i++)tick(r,{})
  assert.ok(c.v>20)
  for(let i=0;i<480;i++)tick(r,{brake:true})
  assert.equal(c.v,7)
  for(let i=0;i<120;i++)tick(r,{})
  assert.ok(c.v>14)
})
test('hot entry loses speed gradually and runs to the outside before settling',()=>{
  for(const [i,turn] of corners.entries()){
    const r=createRace(defaults()),me=r.cars[0]
    me.s=turn.gate-0.1;me.gate=i;me.v=46
    tick(r,{gas:true})
    assert.ok(me.v>45&&me.slide>0)
    let peak=0
    for(let j=0;j<240;j++){
      const v=me.v,offset=me.offset
      tick(r,{gas:true})
      assert.ok(Math.abs(me.v-v)<.5)
      assert.ok(Math.abs(me.offset-offset)<.16)
      assert.ok(me.runout*turn.dir<=0)
      peak=Math.max(peak,Math.abs(me.runout))
    }
    assert.ok(peak>3&&me.v<35)
    assert.equal(me.slide,0);assert.equal(Math.abs(me.runout),0)
    assert.ok(Math.abs(me.yaw)<.001)
  }
})
test('clean entries preserve speed without a skid, full throttle still costs time',()=>{
  const r=createRace(defaults()),me=r.cars[0]
  me.s=corners[0].gate-.1;me.v=guide(me).speed
  tick(r,{gas:true})
  assert.ok(r.clean===1&&me.skid===0&&me.slide===0)
  const slow=run(60,-1),fast=run(60,.2)
  assert.ok(slow.time>fast.time+4)
})
