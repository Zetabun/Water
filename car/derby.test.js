import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tracks,create,step,angle,renderPose,forecast,resetCar,dt,wrap} from './yard-physics.js'
import {restore,craneYield,crushLoad,settle,dismantle} from './career.js'

const track=tracks.eight
test('both diagonals are open and have distinct headings at the same point',()=>{
  const [a,b]=track.crossings.map(s=>track.road(s))
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.001)
  assert.ok(Math.abs(angle(a.a-b.a))>1.5)
  for(const tyre of track.tyres)assert.ok(track.clearance(tyre.s,tyre.side*12.3)>=12.25)
})
test('both loops project to the correct branch, forwards, backwards and off centre',()=>{
  const L=track.length
  for(const dir of [-1,1])for(const d of [-8,0,8]){
    let prev=0
    for(let i=0;i<=2500;i++){
      const s=i*dir*.2,p=track.road(s,d),q=track.nearest(p.x,p.y,prev)
      assert.ok(Math.abs(wrap(q.s-s+L/2,L)-L/2)<.002)
      assert.ok(Math.abs(q.d-d)<.002)
      prev=q.s
    }
  }
})
test('leaving by the other arm cannot award a half lap, recovery returns to the junction',()=>{
  const sim=create(false,'eight'),c=sim.player
  const [start,other]=track.crossings
  c.progress=c.s=start
  for(let i=0;i<100;i++){
    const p=track.road(other+i*.4)
    Object.assign(c,p)
    step(sim,{gas:true})
    assert.ok(Math.abs(c.progress-start)<5)
  }
  assert.ok(c.d>13&&resetCar(sim))
  assert.ok(c.d===0&&sim.invalid&&!c.previous)
})
test('opposite routes collide in world coordinates without swapping progress',()=>{
  const sim=create(true,'eight'),[p,o]=sim.cars
  for(const [i,c] of [p,o].entries()){
    const s=track.crossings[i]-3.1,q=track.road(s)
    Object.assign(c,q,{s,progress:s,d:0,forward:18,vx:18*Math.cos(q.a),vy:18*Math.sin(q.a)})
  }
  for(let i=0;i<22;i++)step(sim,{gas:true})
  assert.ok(p.lastHit&&o.lastHit&&sim.contacts)
  assert.ok(o.progress-p.progress>track.length*.46)
  assert.equal(sim.lap,1)
})
test('clear, mist and wet eight races stay driveable with rivals attacking and finishing',()=>{
  for(const w of ['dry','rain','haze']){
    const sim=create(true,'eight',w),c=sim.player
    const attacks=new Set()
    for(let i=0;i<100/dt&&!c.finish;i++){
      const q=track.road(c.s+11)
      step(sim,{gas:c.forward<17,turn:angle(Math.atan2(q.y-c.y,q.x-c.x)-c.a)*3})
      for(const o of sim.cars)if(o.attack)attacks.add(o.index)
    }
    assert.ok(c.finish&&sim.laps.length===3)
    assert.ok(sim.cars.slice(1).filter(o=>o.finish).length>=2)
    assert.ok(attacks.size&&[...attacks].every(i=>i===1||i===4))
  }
})
test('interpolating across the start line keeps the shortest path without mutating the sim',()=>{
  const sim=create(true,'eight'),c=sim.player
  step(sim,{gas:true})
  c.previous.s=track.length-.2;c.s=.2
  const mid=renderPose(c,.5,track.length)
  assert.ok(Math.abs(mid.s)<1e-8)
  assert.ok(Math.abs(mid.x-(c.x+c.previous.x)*.5)<1e-8)
  assert.equal(c.s,.2)
  assert.notEqual(c,mid)
})
test('random weather is rolled per session, manual choices persist and wet braking takes longer',()=>{
  assert.deepEqual([0,.51,.8].map(r=>forecast('random',r)),['dry','haze','rain'])
  function brake(mode){
    const sim=create(false,'yard',mode)
    sim.player.vx=18
    for(let i=0;i<120;i++)step(sim,{brake:true})
    assert.equal(sim.weather,mode)
    return sim.player.vx
  }
  assert.ok(brake('rain')>brake('dry'))
})
test('legacy profiles get one crane delivery, practice earns nothing, finishes add one job each',()=>{
  const p=restore('{"scrap":1}'),s=create()
  assert.equal(crushLoad(p),5)
  assert.equal(crushLoad(p),0)
  assert.equal(p.scrap,6)
  assert.equal(restore(JSON.stringify(p)).loads,0)
  s.player.finish=79
  assert.ok(settle(p,s))
  assert.equal(settle(p,s),false)
  assert.equal(p.loads,1)
})
test('a crane bonus uses the same wreck as salvage and respects the crusher upgrade',()=>{
  const p=restore('{"stock":[4],"loads":1,"buildings":[0,2,0,0]}')
  assert.equal(craneYield(p),25)
  assert.equal(crushLoad(p),25)
  assert.equal(dismantle(p,0),0)
  assert.equal(crushLoad(p),7)
  assert.equal(p.scrap,52)
  assert.equal(craneYield(p),0)
})
