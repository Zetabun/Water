import test from 'node:test'
import assert from 'node:assert/strict'
import {angle,create,step,dt,resetCar,road,nearest,length,levels,severity,retire,standings} from './yard-physics.js'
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
  const s=create(false),p=s.player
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
    const s=create(false)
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
    const s=create(false)
    run(s,260,{gas:true});run(s,40,{gas:true,turn:.8})
    run(s,60,{gas:true,turn:.8,hand})
    return s.player
  }
  const a=drive(false),b=drive(true)
  assert.ok(b.slip>.85&&b.w>a.w*1.55&&b.forward<a.forward)
})
test('straight-line overshoot strikes tyres and stays inside the circuit',()=>{
  const s=create(false)
  let max=0
  for(let i=0;i<1800;i++){
    step(s,{gas:true})
    max=Math.max(max,Math.abs(s.d))
  }
  assert.ok(s.contacts>0&&max>9&&max<11.15)
  assert.ok(s.hit.force>2.5)
})
test('a glancing impact spins the rival and crushes opposite ends of both cars',()=>{
  const s=create(),c=s.player,b=s.cars[1]
  s.cars=[c,b]
  c.vx=24
  Object.assign(b,road(6,-.5),{s:6,d:-.5,progress:6})
  for(let i=0;i<30&&!c.revision;i++)step(s,{gas:true})
  assert.ok(s.hit.car&&b.vx>10&&Math.abs(b.w)>.2)
  assert.equal(c.lastHit.zone,1)
  assert.equal(b.lastHit.zone,6)
  assert.ok(c.damage[0]>c.damage[2]&&b.damage[7]>b.damage[5])
  assert.equal(c.damage[6]+b.damage[1],0)
  assert.equal(levels[severity(c.damage[1])],'Critical')
  const damage=[...c.damage],progress=c.progress
  assert.ok(resetCar(s))
  assert.equal(c.progress,progress)
  assert.deepEqual(c.damage,damage)
  assert.ok(create().player.damage.every(v=>v===0))
})
test('door impact uses the correct side, shallow contact is harmless',()=>{
  for(const sign of [-1,1]){
    for(const speed of [.8,17]){
      const s=create(),c=s.player,b=s.cars[1]
      s.cars=[c,b]
      Object.assign(b,road(0,3.51*sign),{a:-sign*Math.PI/2,s:0,progress:0,vy:-speed*sign})
      run(s,4,{})
      if(speed<1)assert.equal(c.revision,0)
      else{
        assert.equal(c.lastHit.zone,sign===1?4:3)
        assert.equal(c.damage[sign===1?3:4],0)
      }
    }
  }
  assert.deepEqual([0,.01,.21,.47,.76,1].map(severity),[0,1,2,3,4,4])
})
test('all four opponents race from the grid and finish even with an idle player or a pile-up',()=>{
  for(const gas of [false,true]){
    const s=create(),rivals=s.cars.slice(1)
    assert.equal(s.rank,3)
    run(s,240,{gas})
    assert.ok(rivals.every(c=>c.forward>5&&c.progress>4))
    for(let i=0;i<100/dt&&!rivals.every(c=>c.finish);i++)step(s,{gas})
    assert.ok(rivals.every(c=>c.finish>50&&c.progress>=3*length))
    assert.equal(s.rank,5)
    if(gas)assert.ok(s.contacts>0)
  }
})
test('three competitive laps establish the correct finishing order and freeze the result',()=>{
  const s=create()
  for(let i=0;i<3;i++)lap(s,19)
  assert.ok(s.player.finish>60&&s.player.finish<=s.time)
  assert.equal(s.rank,1)
  const then=s.time
  run(s,1000,{gas:true})
  assert.equal(s.time,then)
  assert.equal(s.laps.length,3)
})
test('braking on gravel takes longer than braking on tarmac',()=>{
  const stop=d=>{
    const s=create(false);s.d=d
    Object.assign(s.player,road(0,d),{vx:13})
    run(s,90,{brake:true})
    return s.player.forward
  }
  assert.ok(stop(9.45)>stop(0))
})
test('two full laps without contacts, no rewards for reversing across the line',()=>{
  const sim=create(false)
  run(sim,65,{brake:true});run(sim,120,{gas:true})
  assert.equal(sim.laps.length,0)
  const time=lap(sim,16)
  assert.ok(time>20&&time<40)
  lap(sim,17)
  assert.equal(sim.contacts,0)
  assert.ok(sim.laps[0]>sim.laps[1])
})
test('recovery stops motion and invalidates the interrupted lap',()=>{
  const sim=create(false)
  run(sim,260,{gas:true,turn:.1})
  resetCar(sim)
  assert.equal(sim.player.vx,0)
  assert.ok(sim.invalid)
  assert.equal(sim.d,0)
  const elapsed=lap(sim,17)
  assert.ok(elapsed>46&&sim.laps[0]<30&&!sim.invalid)
})
test('repeatable crash simulation keeps finite values and bounded position',()=>{
  const s=create(false)
  for(let i=0;i<7200;i++){
    step(s,{turn:Math.sin(i/177),gas:true,hand:i%390<50,brake:i%760>690})
    assert.ok(Math.abs(s.d)<11.2)
    for(const c of s.cars)assert.ok(Number.isFinite(c.a+c.vx+c.vy+c.w))
  }
})
test('recovery uses the open lane between two cars without changing race distance',()=>{
  const s=create(),p=s.player
  s.cars.length=3
  for(const [i,d] of [[1,-3.5],[2,3.5]])Object.assign(s.cars[i],road(0,d),{s:0,d,progress:0})
  p.a=1
  assert.ok(resetCar(s))
  assert.equal(p.progress,0)
  assert.equal(p.d,0)
  assert.equal(p.a,0)
})

// Drive another car into a chosen wheel arch on the straight.
function strike(s,zone,speed){
  const c=s.player,b=s.cars[1],x=zone<3?1.52:-1.52,side=zone===0||zone===5?-1:1
  s.cars.length=2
  Object.assign(c,road(0),{vx:0,vy:0,w:0})
  Object.assign(b,road(x,3.51*side),{a:-side*Math.PI/2,vx:0,vy:-speed*side,w:0,s:x,progress:x})
  step(s)
}
test('a hard wheel strike tears off only that corner and the loose tyre bounces and settles',()=>{
  for(const zone of [0,2,5,7]){
    const s=create(),c=s.player
    strike(s,zone,23)
    assert.equal(c.failure.zone,zone)
    assert.equal(c.suspension[zone],1)
    assert.equal(c.lost,1)
    assert.equal(s.debris.length,1)
    const w=s.debris[0],start=w.h
    s.cars=[c]
    run(s,24,{})
    assert.ok(w.h>start&&w.spin>0)
    assert.ok(resetCar(s))
    assert.equal(c.suspension[zone],1)
    run(s,1200,{})
    assert.ok(w.rest&&w.h<.18&&Number.isFinite(w.x+w.y))
  }
})
test('bent suspension accumulates wear, weak hits never detach and one wheel cannot detach twice',()=>{
  const s=create(),c=s.player
  strike(s,2,11)
  assert.ok(c.suspension[2]>.32&&c.suspension[2]<1)
  for(const v of [8,8,8,8]){
    run(s,24,{})
    strike(s,2,v)
    assert.equal(c.lost,0)
  }
  for(const v of [11,25]){
    run(s,24,{})
    strike(s,2,v)
    assert.equal(c.lost,1)
    assert.equal(s.debris.length,1)
  }
})
test('front damage reduces acceleration, suspension loss pulls towards the damaged side',()=>{
  const drive=(front,zone)=>{
    const s=create(false),c=s.player
    c.damage[1]=front
    if(zone!==null){c.suspension[zone]=1;c.lost=1}
    run(s,240,{gas:true})
    return c
  }
  const stock=drive(0,null),motor=drive(1,null),left=drive(0,0),right=drive(0,2)
  assert.ok(motor.forward<stock.forward*.8&&motor.forward>0)
  assert.ok(left.forward<stock.forward&&left.forward>0)
  assert.ok(left.a<0&&right.a>0&&Math.abs(left.a+right.a)<1e-6)
})
test('two wheel failures disable drive and recovery while leaving a wreck on the circuit',()=>{
  const s=create(),c=s.player
  strike(s,0,23);run(s,24,{})
  s.cars[1]=create().cars[1]
  strike(s,7,23)
  assert.equal(c.lost,2)
  assert.equal(resetCar(s),false)
  // A full-speed ram can now write off both cars. Check the remaining active driver.
  const running=create().cars[2]
  s.cars.push(running)
  assert.equal(standings(s)[0],running)
  assert.ok(c.wrecked)
  s.cars=[c]
  run(s,600,{gas:true})
  assert.ok(Math.hypot(c.vx,c.vy)<.1)
  assert.equal(c.finish,0)
  const restart=create()
  assert.equal(restart.player.lost+restart.debris.length,0)
})
test('retirement freezes an unfinished race without inventing a finish time or a place',()=>{
  const s=create()
  run(s,200,{gas:true})
  const before=s.time
  assert.equal(retire(s),true)
  assert.equal(retire(s),false)
  run(s,500,{gas:true})
  assert.equal(s.time,before)
  assert.equal(s.player.finish,0)
  assert.equal(s.rank,null)
  assert.equal(standings(s).at(-1),s.player)
  assert.equal(resetCar(s),false)
  assert.equal(retire(create(false)),false)
  const finished=create()
  finished.player.finish=80
  assert.equal(retire(finished),false)
})
