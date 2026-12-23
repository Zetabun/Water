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
test('a missed braking point carries the car wide, through grass to the barrier and back',()=>{
  const r=createRace(defaults()),c=r.cars[0]
  let wasSliding=false,wasOnGrass=false,rejoined=false,hit
  while(!c.finish&&r.time<100){
    const before={s:c.s,v:c.v,x:c.offset,yaw:c.yaw}
    tick(r,{gas:true})
    assert.ok(c.s>=before.s&&c.s-before.s<.55)
    assert.ok(Math.abs(c.offset-before.x)<=before.v*step+1e-8)
    assert.ok(Math.abs(c.yaw-before.yaw)<(c.impact>0?.12:.03))
    assert.ok(Math.abs(c.offset)<=10.55)
    if(c.skid>.65&&!c.grass&&!r.hit)wasSliding=true
    if(c.grass&&!r.hit){
      assert.ok(wasSliding&&c.offset*corners[0].dir<0)
      wasOnGrass=true
    }
    if(r.hit!==hit&&r.hit){
      assert.ok(wasOnGrass&&c.grass)
      assert.ok(c.v<before.v*.56&&c.heading*r.hit.side<0)
      hit=r.hit
    }else assert.ok(Math.abs(c.v-before.v)<.5)
    if(hit&&!c.grass&&Math.abs(c.offset)<3)rejoined=true
  }
  assert.ok(c.finish&&r.impacts>=1&&rejoined)
  assert.equal(r.splits.length,12)
  assert.ok(r.splits[0].crash&&r.splits[0].grass)
  assert.equal(r.splits[0].grade,4)
  assert.ok(r.splits.every(a=>!a.pb))
  assert.ok(r.time>run(60,.2).time+8)
})
test('late braking can still save the car and all five corner grades are attainable',()=>{
  const ideal=run(60,.2),normal=run(60,.30),late=run(60,.4)
  assert.ok(ideal.splits.every(a=>!a.grass&&a.skid<.23&&a.exit>a.entry))
  assert.ok(late.impacts===0&&late.clean<normal.clean&&late.time>ideal.time)
  assert.deepEqual(new Set([...ideal.splits,...normal.splits,...late.splits].map(a=>a.grade)),new Set([0,1,2,3,4]))
  let streak=0
  for(const a of run(60,.25).splits){
    streak=a.grade===0?streak+1:0
    assert.equal(a.streak,streak)
  }
})
test('old saves migrate and only finished races commit clean splits and streaks',()=>{
  const p=restore(JSON.stringify({cash:423,number:41,auto:true,races:4}))
  assert.equal(p.cash,423);assert.equal(p.number,41)
  assert.deepEqual(p.records,[0,0,0,0,0,0])
  const r=run(60,.30,p)
  assert.ok(p.records.every(t=>t===0))
  for(const a of r.splits.slice(0,6)){
    assert.equal(a.delta,null)
    assert.ok(a.pb&&a.seconds>0)
  }
  award(r,p,()=>.99)
  const best=p.records.slice()
  const improved=run(60,.2,p)
  assert.ok(improved.splits.every(a=>a.delta!==null))
  assert.ok(improved.splits.some(a=>a.delta<0&&a.pb))
  assert.deepEqual(p.records,best)
  award(improved,p,()=>.99)
  assert.equal(p.bestStreak,12)
  assert.ok(p.records.every((t,i)=>t>0&&t<=best[i]))
  const saved=restore(JSON.stringify(p))
  const missed=run(60,-1,saved)
  award(missed,saved,()=>.99)
  assert.deepEqual(saved.records,p.records)
  assert.equal(saved.bestStreak,12)
})
test('severe overspeed reaches the outside rail on both left and right turns',()=>{
  for(const [i,turn] of corners.entries()){
    const r=createRace(defaults()),c=r.cars[0]
    c.s=turn.entry-8;c.v=46;c.gate=i
    r.splits=Array(i).fill(null)
    while(!r.hit&&r.time<4)tick(r,{gas:true})
    assert.equal(r.hit?.side,-turn.dir,turn.name)
    assert.ok(c.grass&&c.impact>0)
  }
})
test('graphics preference is opt-in, survives reload and leaves race results unchanged',()=>{
  assert.equal(restore('{"cash":950}').realistic,false)
  assert.equal(restore('{"realistic":"false"}').realistic,false)
  const p=defaults()
  p.realistic=true
  const saved=restore(JSON.stringify(p))
  assert.equal(saved.realistic,true)
  const a=run(60,.25),b=run(60,.25,saved)
  assert.equal(a.time,b.time)
  assert.deepEqual(a.splits,b.splits)
})
