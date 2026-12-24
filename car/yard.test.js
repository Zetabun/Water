import test from 'node:test'
import assert from 'node:assert/strict'
import {angle,create,step,dt,resetCar,road,nearest,length} from './yard-physics.js'
function run(s,n,inputs){for(let i=0;i<n;i++)step(s,inputs)}
function lap(s,v){
  const start=s.laps.length,time=s.time,p=s.player
  for(let i=0;i<60/dt&&s.laps.length===start;i++){
    const target=road(s.s+11)
    const turn=3*angle(Math.atan2(target.y-p.y,target.x-p.x)-p.a)
    step(s,{turn,gas:p.forward<v})
  }
  assert.equal(s.laps.length,start+1)
  return s.time-time
}
test('road projection is continuous through both directions at the line',()=>{
  for(let i=0;i<length;i+=.51){
    for(const d of [-10,0,10]){
      const p=road(i,d),q=nearest(p.x,p.y)
      assert.ok(Math.abs(q.d-d)<.008)
      assert.ok(Math.min(Math.abs(q.s-i),length-Math.abs(q.s-i))<.22)
    }
  }
})
test('clock waits for motion, acceleration, coasting, brakes and reverse',()=>{
  const s=create(),p=s.player
  run(s,300,{})
  assert.equal(s.time,0)
  run(s,180,{gas:true});const v=p.forward
  run(s,60,{});assert.ok(v>p.forward&&p.forward>9)
  run(s,60,{brake:true});assert.ok(p.forward>0&&p.forward<7)
  run(s,240,{brake:true});assert.ok(p.forward< -1)
  assert.equal(s.laps.length,0)
})
test('steering is manual, proportional and symmetric, reverse flips yaw',()=>{
  function turn(t,reverse=false){
    const s=create()
    run(s,168,{gas:!reverse,brake:reverse})
    run(s,60,{turn:t,gas:!reverse,brake:reverse})
    return s.player.a
  }
  assert.equal(turn(0),0)
  assert.ok(turn(1)>.1&&turn(.26)<turn(1))
  assert.ok(Math.abs(turn(1)+turn(-1))<.0001)
  assert.ok(turn(1,true)<0)
})
test('rear lock breaks grip and increases yaw',()=>{
  function drive(hand){
    const s=create()
    run(s,260,{gas:true});run(s,40,{gas:true,turn:.8})
    run(s,60,{gas:true,turn:.8,hand})
    return s.player
  }
  const a=drive(false),b=drive(true)
  assert.ok(b.slip>.85&&b.w>a.w*1.55&&b.forward<a.forward)
})
test('straight-line overshoot strikes tyres and stays inside the circuit',()=>{
  const s=create()
  let max=0
  for(let i=0;i<1800;i++){
    step(s,{gas:true})
    max=Math.max(max,Math.abs(s.d))
  }
  assert.ok(s.contacts>0&&max>9&&max<11.15)
  assert.ok(s.hit.force>2.5)
})
test('a glancing blow shoves and rotates a stationary wreck',()=>{
  const s=create(),c=s.player,b=s.cars[1],x=b.x
  Object.assign(c,road(26,-5.9),{vx:24})
  run(s,92,{gas:true})
  assert.ok(s.hit.car&&s.hit.force>3&&b.x>x+1&&Math.abs(b.w)>.2)
  assert.ok(c.forward<20)
})
test('braking on gravel takes longer than braking on tarmac',()=>{
  const stop=d=>{
    const s=create();s.d=d
    Object.assign(s.player,road(0,d),{vx:13})
    run(s,90,{brake:true})
    return s.player.forward
  }
  assert.ok(stop(9.45)>stop(0))
})
test('two full laps without contacts, no rewards for reversing across the line',()=>{
  const sim=create()
  run(sim,65,{brake:true});run(sim,120,{gas:true})
  assert.equal(sim.laps.length,0)
  const time=lap(sim,16)
  assert.ok(time>20&&time<40)
  lap(sim,17)
  assert.equal(sim.contacts,0)
  assert.ok(sim.laps[0]>sim.laps[1])
})
test('recovery stops motion and invalidates the interrupted lap',()=>{
  const sim=create()
  run(sim,260,{gas:true,turn:.1})
  resetCar(sim)
  assert.equal(sim.player.vx,0)
  assert.ok(sim.invalid)
  assert.equal(sim.d,0)
  const elapsed=lap(sim,17)
  assert.ok(elapsed>46&&sim.laps[0]<30&&!sim.invalid)
})
test('repeatable crash simulation keeps finite values and bounded position',()=>{
  const s=create()
  for(let i=0;i<7200;i++){
    step(s,{turn:Math.sin(i/177),gas:true,hand:i%390<50,brake:i%760>690})
    assert.ok(Math.abs(s.d)<11.2)
    for(const c of s.cars)assert.ok(Number.isFinite(c.a+c.vx+c.vy+c.w))
  }
})
