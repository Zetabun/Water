// Build on the Start / Resume / Test gesture. Audio must never block a race.
let audio,releaseTimer
function session(type){
  try{if(navigator.audioSession)navigator.audioSession.type=type}catch{}
}
function setup(){
  const Context=window.AudioContext||window.webkitAudioContext
  const ctx=new Context()
  function voice(type,freq,dest){
    const osc=ctx.createOscillator()
    osc.type=type;osc.frequency.value=freq;osc.connect(dest);osc.start()
    return osc.frequency
  }
  function gain(){
    const node=ctx.createGain()
    node.gain.value=0;node.connect(ctx.destination);return node
  }
  const volume=gain(),skid=gain(),filter=ctx.createBiquadFilter()
  filter.frequency.value=800;filter.Q.value=.7;filter.connect(volume)
  // A second harmonic keeps the engine audible through a phone speaker.
  const motor=voice('sawtooth',85,filter)
  const overtone=voice('triangle',171,filter)
  const tyres=voice('triangle',650,skid)
  return {ctx,volume,skid,motor,overtone,tyres,filter}
}
export function unlock(){
  clearTimeout(releaseTimer)
  if(audio?.ctx.state==='running'&&audio.active)return
  session('playback')
  try{
    if(!audio||audio.ctx.state==='closed')audio=setup()
    const {ctx}=audio
    audio.active=true
    if(ctx.state!=='running')ctx.resume().catch(()=>{})
    const source=ctx.createBufferSource()
    source.buffer=ctx.createBuffer(1,1,ctx.sampleRate)
    source.connect(ctx.destination);source.start()
  }catch{session('auto')}
}
export function tone(hz,duration=.16,delay=0){
  if(!audio)return
  try{
    const {ctx}=audio,t=ctx.currentTime+delay
    const osc=ctx.createOscillator(),amp=ctx.createGain()
    osc.frequency.value=hz;amp.gain.setValueAtTime(.001,t)
    amp.gain.linearRampToValueAtTime(.23,t+.009)
    amp.gain.exponentialRampToValueAtTime(.001,t+duration)
    osc.connect(amp).connect(ctx.destination);osc.start(t);osc.stop(t+duration)
  }catch{}
}
export function engine(car,gas){
  if(!audio)return
  const {ctx,volume,motor,overtone,skid,tyres,filter}=audio
  if(ctx.state!=='running')return
  const t=ctx.currentTime
  volume.gain.setTargetAtTime(car?(gas?.115:.066):0,t,.038)
  if(car){
    const v=car.v,f=78+v*1.9+(v%13)*6
    motor.setTargetAtTime(f,t,.05)
    overtone.setTargetAtTime(f*2.015,t,.05)
    filter.frequency.setTargetAtTime((gas?900:530)+v*12,t,.08)
    tyres.setTargetAtTime(620+v*6+Math.sin(t*75)*48,t,.01)
  }
  const squeal=car?Math.max(car.skid*.119,car.braking&&car.v>8?.027:0):0
  skid.gain.setTargetAtTime(squeal,t,.035)
}
export function stopSound(delay=120){
  if(!audio)return
  engine()
  clearTimeout(releaseTimer)
  releaseTimer=setTimeout(()=>{
    audio.active=false
    try{audio.ctx.suspend().catch(()=>{})}catch{}
    session('auto')
  },delay)
}
export function testSound(label){
  unlock();tone(550,.32);tone(825,.42,.24)
  stopSound(800)
  label.textContent='Playing two tones…'
  setTimeout(()=>{
    label.textContent=audio?.ctx.state==='running'?'If silent, check your media volume and audio output.':'Audio is blocked. Tap Test sound to retry.'
  },480)
}

export function cornerSound(grade,streak){
  if(grade>2)return
  const pitch=grade===0?784:grade===1?587:440
  tone(pitch,.13)
  if(grade===0){
    tone(988,.16,.07)
    tone(1175+Math.min(streak,6)*32,.26,.14)
  }
}
export function impactSound(){
  if(!audio||audio.ctx.state!=='running')return
  try{
    const {ctx}=audio,t=ctx.currentTime
    const buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.46),ctx.sampleRate)
    const data=buffer.getChannelData(0)
    let rumble=0
    for(let i=0;i<data.length;i++){
      const age=i/ctx.sampleRate,noise=Math.random()*2-1
      rumble=rumble*.87+noise*.13
      data[i]=(noise*.35+rumble*1.75)*Math.exp(-8*age)+.38*Math.sin(520*age)*Math.exp(-20*age)
    }
    const src=ctx.createBufferSource()
    src.buffer=buffer;src.connect(ctx.destination);src.start(t)
  }catch{}
}
