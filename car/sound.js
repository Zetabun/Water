let ctx,volume,motor,skid,rev
export function unlock(){
  if(!ctx){
    try{
      ctx=new (window.AudioContext||window.webkitAudioContext)()
      volume=ctx.createGain();volume.gain.value=0;volume.connect(ctx.destination)
      motor=ctx.createOscillator();motor.type='sawtooth'
      const low=ctx.createBiquadFilter();low.frequency.value=430
      motor.connect(low).connect(volume);motor.start()
      skid=ctx.createGain();skid.gain.value=0;skid.connect(ctx.destination)
      rev=ctx.createOscillator();rev.type='triangle';rev.connect(skid);rev.start()
    }catch{return}
  }
  if(ctx?.state==='suspended')ctx.resume().catch(()=>{})
}
export function tone(hz,duration=.1){
  if(!ctx)return
  const t=ctx.currentTime,o=ctx.createOscillator(),amp=ctx.createGain()
  o.frequency.value=hz;amp.gain.value=.09;amp.gain.exponentialRampToValueAtTime(.001,t+duration)
  o.connect(amp).connect(ctx.destination);o.start();o.stop(t+duration)
}
export function engine(car,gas){
  if(!volume)return
  const t=ctx.currentTime
  volume.gain.setTargetAtTime(car?(gas?.051:.028):0,t,.035)
  if(car){
    const v=car.v
    motor.frequency.setTargetAtTime(43+v*2+(v%13)*4,t,.06)
    rev.frequency.setTargetAtTime(630+v*7+Math.sin(t*75)*55,t,.01)
  }
  skid.gain.setTargetAtTime(car?.slide?.032:car?.braking&&car.v>8?.008:0,t,.035)
}
