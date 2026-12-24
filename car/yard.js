import {tau,create,step,dt,resetCar,road,length,clamp,angle} from './yard-physics.js'
import {unlock,engine,stopSound,impactSound} from './sound.js?v=4'
const $=q=>document.querySelector(q)
const ui={panel:$('#panel'),play:$('#play'),title:$('#title'),screen:$('#screen'),map:$('#map')}
const key='projectApex.yard.v5',opts={sound:true,auto:false,fixed:false,best:0}
try{
  const old=JSON.parse(localStorage.getItem(key))
  for(const k in opts)if(typeof old?.[k]===typeof opts[k])opts[k]=old[k]
}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(opts))}catch{}}
function fmt(t){
  const n=Math.round(t*100)
  return Math.floor(n/6000)+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0')
}
let state='title',race,view,last=0,lag=0,raf=0,popup='',expires=0
const input={gas:false,hand:false,brake:false,turn:0}
const keys=new Set(),touches=new Map()
function sync(){
  for(const [id,code] of [['gas','ArrowUp'],['brake','ArrowDown'],['hand','Space']]){
    input[id]=keys.has(code)||[...touches.values()].some(p=>p.id===id)
    $('#'+id).classList.toggle('on',input[id])
  }
  input.turn=[...touches.values()].find(t=>t.id==='steer')?.turn??(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))
  const s=$('#steer'),k=$('#knob')
  k.style.left='calc(50% + '+input.turn*(s.clientWidth-k.offsetWidth-12)/2+'px)'
  k.firstElementChild.style.transform='rotate('+(input.turn*115)+'deg)'
  s.setAttribute('aria-valuenow',Math.round(input.turn*100))
}
function release(){keys.clear();touches.clear();sync()}
function touch(e){
  const el=e.currentTarget
  if(state!=='play')return
  e.preventDefault()
  if(e.type==='pointerdown'){
    if(e.button!==0)return
    el.setPointerCapture(e.pointerId)
    touches.set(e.pointerId,{id:el.id})
  }
  const finger=touches.get(e.pointerId)
  if(!finger)return
  if(e.type!=='pointerdown'&&e.type!=='pointermove')touches.delete(e.pointerId)
  else{
    const rect=el.getBoundingClientRect()
    if(el.id==='steer'){
      const v=(e.clientX-rect.left-rect.width/2)/(rect.width*.35)
      finger.turn=clamp(Math.sign(v)*Math.max(0,(Math.abs(v)-.065)/.935),-1,1)
    }else if(e.clientX<rect.left-10||e.clientX>rect.right+10||e.clientY<rect.top-12||e.clientY>rect.bottom+12)touches.delete(e.pointerId)
  }
  sync()
}
for(const el of document.querySelectorAll('#steer,#pedals button')){
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,touch)
  el.addEventListener('contextmenu',e=>e.preventDefault())
}
const aliases={KeyA:'ArrowLeft',KeyD:'ArrowRight',KeyW:'ArrowUp',KeyS:'ArrowDown'}
window.addEventListener('keydown',e=>{
  if(state!=='play')return
  const k=aliases[e.code]||e.code
  if(k==='Escape'||k==='KeyP'){e.preventDefault();pause();return}
  if(k==='KeyR'&&!e.repeat){recover();return}
  if(k.startsWith('Arrow')||k==='Space'){
    e.preventDefault()
    if(!e.repeat){keys.add(k);sync()}
  }
})
window.addEventListener('keyup',e=>{if(keys.delete(aliases[e.code]||e.code))sync()})
function home(){
  state='title';ui.panel.close();cancelAnimationFrame(raf);release();stopSound()
  ui.play.hidden=true;ui.title.hidden=false
  $('#pb').textContent=opts.best?fmt(opts.best):'—'
  $('#drive').disabled=false;$('#drive').firstChild.textContent='Drive now '
}
const button=(id,label,primary=false)=>'<button data-act="'+id+'" class="'+(primary?'yellow':'')+'">'+label+'</button>'
function modal(title,body,back){
  ui.panel.innerHTML='<h2>'+title+'</h2>'+body
  ui.panel.dataset.back=back
  if(!ui.panel.open)ui.panel.showModal()
  ui.panel.scrollTop=0
}
function options(){
  const lines=[['auto','Auto gas','On','Off'],['fixed','Camera','Fixed','Follow'],['sound','Sound','On','Off']]
  modal('Drive settings',lines.map(([k,title,a,b])=>'<div class="line">'+title+'<button aria-pressed="'+opts[k]+'" data-act="'+k+'">'+(opts[k]?a:b)+'</button></div>').join('')+
    '<p>Auto gas accelerates until you brake. Fixed camera keeps the same viewing angle as you steer.</p>'+button('back','Done',true),'back')
}
function help(){
  modal('How to drive','<p><b>Steer</b> with your left thumb. Press either side or drag the wheel. Release to straighten up.</p><p><b>Gas</b> accelerates. Hold <b>Brake</b> through a stop to reverse. Tap the <b>Handbrake</b> while turning to swing the rear out.</p><p>Follow the arrows and beat your best lap. You can push the four wrecks out of the way. Recovery cancels your current lap.</p><p>Keyboard &nbsp; WASD or arrows · Space for handbrake · R to recover · P to pause.</p>'+button('back','Got it',true),'back')
}
function pause(){
  if(state!=='play'&&state!=='pause')return
  state='pause';cancelAnimationFrame(raf);stopSound();release()
  modal('Drive paused',button('resume','Resume',true)+button('recover','Recover car')+button('options','Settings')+button('help','How to drive')+button('restart','Restart session')+button('home','Exit to menu'),'resume')
}
window.addEventListener('resize',release)
window.addEventListener('blur',()=>{if(state==='play')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()})
window.addEventListener('pagehide',()=>{if(state==='play')pause()})
ui.screen.addEventListener('webglcontextlost',e=>{
  e.preventDefault();pause()
  modal('Graphics interrupted','<p>Reload to restart the session. Your best lap is saved.</p>'+button('reload','Reload',true),'reload')
})
function recover(){
  resetCar(race);release();view(race,0,opts.fixed,true)
  notify(race.invalid?'Recovered · lap void':'Ready',1.6)
}
function notify(msg,sec){popup=msg;expires=race.time+sec}
async function start(){
  if(state==='loading')return
  if(opts.sound)unlock()
  if(!view){
    state='loading';$('#drive').disabled=true;$('#drive').firstChild.textContent='Loading… '
    try{
      const module=await import('./yard-view.js?v=5')
      view=await module.build(ui.screen)
    }catch(error){
      console.error(error);home()
      modal('Circuit unavailable','<p>Check your connection and WebGL 2 support, then reload. Touring cars is also available in this browser.</p>'+button('reload','Reload',true)+'<a class="line" href="./touring.html">Touring cars ↗</a>'+button('back','Back'),'back')
      return
    }
  }
  race=create();popup='';expires=0;lag=0
  ui.title.hidden=true;ui.play.hidden=false
  view(race,0,opts.fixed,true);hud();resume()
}
function resume(){
  state='play';ui.panel.close();release();if(opts.sound)unlock()
  if(document.hidden){pause();return}
  last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)
}
function action(id){
  if(state==='loading')return
  switch(id){
    case 'drive':case 'restart':start();break
    case 'reload':location.reload();break
    case 'home':home();break
    case 'resume':resume();break
    case 'pause':pause();break
    case 'back':state==='pause'?pause():ui.panel.close();break
    case 'recover':recover();resume();break
    case 'options':options();break
    case 'help':help();break
    case 'auto':case 'sound':case 'fixed':
      opts[id]=!opts[id];save();options()
      if(state==='pause'&&id==='fixed')view(race,0,opts.fixed,true)
      break
  }
}
ui.panel.oncancel=e=>{e.preventDefault();action(ui.panel.dataset.back)}
document.addEventListener('click',e=>action(e.target.closest('[data-act]')?.dataset.act))
const ctx=ui.map.getContext('2d'),route=new Path2D()
for(let s=0;s<length;s+=1){const p=road(s);route.lineTo(p.x,p.y)}
route.closePath()
function map(){
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,300,168)
  ctx.setTransform(1.46,0,0,1.46,151,82)
  ctx.strokeStyle='#dadcd8';ctx.lineWidth=4;ctx.stroke(route)
  ctx.fillStyle='#ffb525';ctx.fillRect(-1,-47,3,14)
  for(const o of race.cars.slice(1)){
    ctx.fillStyle='#f47853';ctx.beginPath();ctx.arc(o.x,o.y,3.7,0,tau);ctx.fill()
  }
  const c=race.player
  ctx.translate(c.x,c.y);ctx.rotate(c.a)
  ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(-8,8);ctx.lineTo(-5,0);ctx.lineTo(-8,-8);ctx.closePath()
  ctx.fillStyle='#ffcb28';ctx.strokeStyle='#131415';ctx.lineWidth=2.5;ctx.stroke();ctx.fill()
}
function hud(){
  const c=race.player
  $('#mph').textContent=Math.round(Math.hypot(c.vx,c.vy)*2.23694)
  $('#gear').textContent=c.forward<-.25?'R':c.forward<.25?'N':'D'
  $('#speed i').style.width=clamp(Math.abs(c.forward)/38*100,0,100)+'%'
  $('#lap').textContent='LAP '+String(race.laps.length+1).padStart(2,'0')
  $('#clock').textContent=race.invalid?'VOID':fmt(race.time-race.lapStart)
  $('#best').textContent=opts.best?fmt(opts.best):'—'
  const bad=Math.abs(angle(c.a-road(race.s).a))>1.92&&c.forward>2
  const msg=expires>race.time?popup:bad?'Wrong way':!race.time?'Hold gas to start':''
  $('#message').hidden=!msg;$('#message').textContent=msg
  map()
}
function frame(now){
  if(state!=='play')return
  const delta=Math.min(.15,Math.max(0,(now-last)/1000));last=now;lag+=delta
  const u={...input,gas:input.gas||opts.auto&&!input.brake&&!input.hand}
  const hit=race.hit,n=race.laps.length
  while(lag>=dt){step(race,u);lag-=dt}
  if(hit!==race.hit&&opts.sound)impactSound()
  if(n<race.laps.length){
    const lap=race.laps.at(-1),pb=!opts.best||lap<opts.best
    if(pb){opts.best=lap;save()}
    notify((pb?'New best · ':'Lap · ')+fmt(lap),2.2)
  }
  if(opts.sound&&race.time){
    const c=race.player
    engine({v:Math.abs(c.forward),braking:c.braking,skid:c.slip},u.gas&&!u.brake)
  }
  view(race,delta,opts.fixed);hud()
  raf=requestAnimationFrame(frame)
}
home()
