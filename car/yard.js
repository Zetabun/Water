import {careerKey,restore,offRoad,condition,equip,checkpoint,strip,wreckYield,settle,impactCash} from './career.js?v=9'
import {setupHQ} from './hq.js?v=9'
import {tau,create,step,dt,resetCar,tracks,conditions,wrap,clamp,angle,laps,standings,numbers,drivers,zones,levels,severity,retire} from './yard-physics.js?v=9'
import {unlock,engine,stopSound,impactSound} from './sound.js?v=4'
const $=q=>document.querySelector(q)
const ui={panel:$('#panel'),play:$('#play'),title:$('#title'),screen:$('#screen'),map:$('#map')}
let profile=restore()
try{profile=restore(localStorage.getItem(careerKey))}catch{}
function saveCareer(){
  try{localStorage.setItem(careerKey,JSON.stringify(profile));return true}
  catch{return false}
}
const showHQ=setupHQ($('#hq'),profile,saveCareer,home,()=>{
  opts.solo=false;save();start()
})
function headquarters(tab=0){
  cancelAnimationFrame(raf);release();stopSound();ui.panel.close()
  state='hq';ui.title.hidden=true;ui.play.hidden=true
  showHQ(tab)
}
const key='projectApex.yard.v5',opts={sound:true,auto:false,fixed:false,solo:false,best:0,eightBest:0,course:'eight',weather:'random'}
try{
  const old=JSON.parse(localStorage.getItem(key))
  for(const k in opts)if(typeof old?.[k]===typeof opts[k])opts[k]=old[k]
}catch{}
if(!Object.hasOwn(tracks,opts.course))opts.course='eight'
const weatherModes=['random','dry','rain','haze']
if(!weatherModes.includes(opts.weather))opts.weather='random'
const bestKey=()=>opts.course==='eight'?'eightBest':'best'
function save(){try{localStorage.setItem(key,JSON.stringify(opts))}catch{}}
function fmt(t){
  const n=Math.round(t*100)
  return Math.floor(n/6000)+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0')
}
let state='title',race,view,countdown,last=0,lag=0,raf=0,popup='',expires=0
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
  if(k==='Escape'||k==='KeyP'){e.preventDefault();if(!e.repeat)pause();return}
  if(k==='KeyR'&&!e.repeat){recover();return}
  if(k.startsWith('Arrow')||k==='Space'){
    e.preventDefault()
    if(!e.repeat){keys.add(k);sync()}
  }
})
window.addEventListener('keyup',e=>{if(keys.delete(aliases[e.code]||e.code))sync()})
function home(){
  state='title';$('#hq').hidden=true;ui.panel.close();cancelAnimationFrame(raf);release();stopSound()
  ui.play.hidden=true;ui.title.hidden=false
  $('#drive').disabled=false
  eventLabel()
}
function eventLabel(){
  $('#wallet').textContent='£'+profile.cash+' · '+profile.scrap+' scrap'
  $('#mode').textContent=opts.solo?'Free drive':'Race'
  $('#event').textContent=tracks[opts.course].name+' ▾'
  $('#pb').textContent=opts[bestKey()]?fmt(opts[bestKey()]):'—'
  $('#drive').firstChild.textContent=opts.solo?'Drive now ':offRoad(profile)?'Repair car ':'Start race '
}
const button=(id,label,primary=false)=>'<button data-act="'+id+'" class="'+(primary?'yellow':'')+'">'+label+'</button>'
function modal(title,body,back){
  ui.panel.innerHTML='<h2>'+title+'</h2>'+body
  ui.panel.classList.toggle('compact',title==='Drive paused'||state==='results'&&back==='home')
  ui.panel.dataset.back=back
  if(!ui.panel.open)ui.panel.showModal()
  ui.panel.scrollTop=0
}
function courses(){
  const cards=Object.values(tracks).reverse().map(t=>{
    const pts=[]
    for(let s=0;s<t.length;s+=3){
      const p=t.road(s)
      pts.push(Math.round(p.x)+','+Math.round(p.y))
    }
    return '<button class="course" aria-pressed="'+(opts.course===t.id)+'" data-act="'+t.id+'"><svg viewBox="-100 -52 200 104"><polygon points="'+pts.join(' ')+'"/></svg>'+t.name+'<small>'+Math.round(t.length)+' m</small></button>'
  }).join('')
  modal('Race setup','<div class="circuits">'+cards+'</div><p>'+
    (opts.course==='eight'?'Stay straight through both crossings. Watch for traffic from the other loop.':'A fast opening straight, tight turns and a final hairpin.')+
    '</p><div class="line">Weather'+button('weather',conditions[opts.weather]?.label||'Random')+'</div><small>'+
    ({random:'Conditions change between sessions.',dry:'Clear skies and full grip.',rain:'Reduced grip. Brake earlier on wet turns.',haze:'Low visibility. Watch the turn markers.'}[opts.weather])+
    '</small>'+button('back',opts.solo?'Done · Free drive':'Done · 3 laps · 5 cars',true),'back')
}
function options(){
  const lines=[['auto','Auto gas','On','Off'],['fixed','Camera','Fixed','Follow'],['sound','Sound','On','Off']]
  if(state==='title')lines.unshift(['solo','Event','Free drive','Race'])
  modal('Drive settings',lines.map(([k,title,a,b])=>'<div class="line">'+title+'<button aria-pressed="'+opts[k]+'" data-act="'+k+'">'+(opts[k]?a:b)+'</button></div>').join('')+
    (state==='title'?button('courses','Track &amp; weather'):'')+'<p>Auto gas accelerates until you brake. Fixed camera keeps the same viewing angle as you steer.</p>'+button('back','Done',true),'back')
}
function help(){
  modal('How to drive','<p><b>Steer</b> with your left thumb. Press either side or drag the wheel. Release to straighten up.</p><p><b>Gas</b> accelerates. Hold <b>Brake</b> through a stop to reverse. Tap the <b>Handbrake</b> while turning to swing the rear out.</p><p>Race four rivals over three laps. Tap the track name on the main screen to change circuit or weather. Drive straight across the junction and brake early in the rain. Tap the car diagram to pause and check damage. Recover keeps damage and voids the lap time. Race damage carries over. Earn cash for position and damage dealt, then upgrade your Scrapyard HQ. Tap a wreck to strip it or collect it from Salvage after the race. Free drive uses a stock car and pays no rewards.</p><p>A severe corner hit can tear off a wheel. Two missing wheels disable the car. Pause to retire with a DNF or restart. Choose Free drive in the main settings for solo practice.</p><p>Keyboard &nbsp; WASD or arrows · Space for handbrake · R to recover · P to pause.</p>'+button('back','Got it',true),'back')
}
function pause(){
  if(state!=='play'&&state!=='pause')return
  state='pause';cancelAnimationFrame(raf);stopSound();release()
  const disabled=race.player.wrecked
  const recoverButton=disabled?'':button('recover','Recover car')
  const retireButton=race.racing?button('retire','Retire from race'):''
  modal('Drive paused',button('resume','Resume',true)+button('damage','Damage report')+
    recoverButton+button('options','Settings')+button('help','How to drive')+
    button('restart','Restart session')+button('home','Exit to menu')+retireButton,'resume')
}
// Mobile browser chrome can resize the viewport mid-corner. Preserve
// active inputs. Pointer cancellation, keyup and pause still release them.
window.addEventListener('resize',()=>{if(state==='play')sync()})
// Mobile browser chrome and overlays can steal focus while the game
// remains visible. Release stale keys, retaining captured touch pointers.
// Only actual page hiding should automatically open the pause dialog.
window.addEventListener('blur',()=>{
  if(state==='play'&&keys.size){keys.clear();sync()}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()})
window.addEventListener('pagehide',()=>{if(state==='play')pause()})
ui.screen.addEventListener('webglcontextlost',e=>{
  e.preventDefault();pause()
  modal('Graphics interrupted','<p>Reload to restart the session. Your best lap is saved.</p>'+button('reload','Reload',true),'reload')
})
function recover(){
  if(race.player.wrecked)return
  if(!resetCar(race)){notify('Track blocked',1);return}
  release();view(race,0,opts.fixed,true)
  notify(race.invalid?'Recovered · time void':'Ready',1.6)
  hud()
}
function notify(msg,sec){popup=msg;expires=race.time+sec}
async function start(){
  if(state==='loading')return
  if(!opts.solo&&offRoad(profile)){headquarters(1);return}
  if(state==='hq'&&!view){ui.title.hidden=false;eventLabel()}
  $('#hq').hidden=true
  if(opts.sound)unlock()
  if(!view){
    state='loading';$('#drive').disabled=true;$('#drive').firstChild.textContent='Loading… '
    try{
      const module=await import('./yard-view.js?v=9')
      view=await module.build(ui.screen)
    }catch(error){
      console.error(error);home()
      modal('Circuit unavailable','<p>Check your connection and WebGL 2 support, then reload. Touring cars is also available in this browser.</p>'+button('reload','Reload',true)+'<a class="line" href="./touring.html">Touring cars ↗</a>'+button('back','Back'),'back')
      return
    }
  }
  race=create(!opts.solo,opts.course,opts.weather);countdown=race.racing?Math.round(3/dt):0;popup='';expires=0;lag=0
  $('#weather').textContent=conditions[race.weather].label
  equip(profile,race)
  $('#pickups').replaceChildren()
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
    case 'hq':headquarters();break
    case 'garage':headquarters(1);break
    case 'salvage':headquarters(2);break
    case 'resume':resume();break
    case 'pause':pause();break
    case 'damage':report();break
    case 'results':results();break
    case 'retire':
      if(state==='pause'&&race.racing)modal('Retire from race?',
        '<p>Your result will be <b>DNF</b>. You can still inspect the car and keep your saved best lap.</p>'+
        button('back','Cancel',true)+button('confirm-retire','Confirm retirement'),'back')
      break
    case 'confirm-retire':
      if(state==='pause'&&retire(race))complete()
      break
    case 'courses':courses();break
    case 'eight':case 'yard':case 'weather':
      if(state!=='title')return
      if(id==='weather')opts.weather=weatherModes[(weatherModes.indexOf(opts.weather)+1)%weatherModes.length]
      else opts.course=id
      save();eventLabel();courses();break
    case 'solo':opts.solo=!opts.solo;save();eventLabel();options();break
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
const ctx=ui.map.getContext('2d')
const routes={}
for(const track of Object.values(tracks)){
  const route=new Path2D()
  for(let s=0;s<track.length;s++){const p=track.road(s);route.lineTo(p.x,p.y)}
  route.closePath();routes[track.id]=route
}
function map(){
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,300,168)
  ctx.setTransform(1.46,0,0,1.46,151,82)
  ctx.strokeStyle='#dadcd8';ctx.lineWidth=4;ctx.stroke(routes[race.track.id])
  const start=race.track.road(0)
  ctx.save();ctx.translate(start.x,start.y);ctx.rotate(start.a)
  ctx.fillStyle='#ffb525';ctx.fillRect(-1,-7,3,14);ctx.restore()
  for(const o of race.cars.slice(1)){
    if(o.finish)continue
    ctx.fillStyle=o.wrecked?'#888':'#f47853';ctx.beginPath();ctx.arc(o.x,o.y,3.7,0,tau);ctx.fill()
  }
  const c=race.player
  ctx.translate(c.x,c.y);ctx.rotate(c.a)
  ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(-8,8);ctx.lineTo(-5,0);ctx.lineTo(-8,-8);ctx.closePath()
  ctx.fillStyle='#ffcb28';ctx.strokeStyle='#131415';ctx.lineWidth=2.5;ctx.stroke();ctx.fill()
}
const colours=['#69dfa2','#f5dc50','#ff962e','#ff5041','#e02268']
const panels=[...document.querySelectorAll('[data-zone]')]
const shortNames=['F left','Front','F right','L side','R side','R left','Rear','R right']
const lostMarks=[...document.querySelectorAll('[data-lost]')]
function damageLabel(c,i){
  if(c.suspension[i]===1)return 'Wheel off'
  if(c.suspension[i]>.32)return 'Bent hub'
  if(i===1&&c.damage[i]>.47)return 'Power loss'
  return levels[severity(c.damage[i])]
}
let lastCar,lastRevision,lastRecent
function damageHUD(c){
  const recent=c.lastHit&&race.time-c.lastHit.time<1.65
  if(lastCar===c&&lastRevision===c.revision&&lastRecent===recent)return
  lastCar=c;lastRevision=c.revision;lastRecent=recent
  const zone=recent?c.lastHit.zone:c.failure?.zone??c.damage.indexOf(Math.max(...c.damage))
  const level=severity(c.damage[zone])
  panels.forEach((path,i)=>{
    path.style.fill=colours[severity(c.damage[i])]
    path.classList.toggle('impact',!!recent&&i===zone)
  })
  $('#area').textContent=level?shortNames[zone]:'Body'
  for(const mark of lostMarks)mark.classList.toggle('missing',c.suspension[mark.dataset.lost]===1)
  $('#condition').textContent=damageLabel(c,zone)
  $('#condition').style.color=colours[level]
  $('#damage').ariaLabel='Damage report · '+(level?zones[zone]+' · ':'')+damageLabel(c,zone)
}
function report(){
  const back=state==='results'?'results':state==='pause'?'back':'resume'
  if(state==='play')pause()
  const rows=race.player.damage.map((d,i)=>{
    const l=severity(d)
    return '<button class="part" data-zone-index="'+i+'"><span>'+zones[i]+'</span><b style="color:'+colours[l]+'">'+damageLabel(race.player,i)+'</b><strong>'+(d>0?Math.max(1,Math.round(d*100)):0)+'%</strong></button>'
  })
  modal('Damage report','<div class="inspection"><div><canvas id="closeup" width="636" height="390"></canvas><small id="inspect-status"></small></div><div class="parts">'+rows.join('')+'</div></div>'+button(back,back==='resume'?'Resume':'Back',true),back)
  const c=race.player
  const select=i=>{
    for(const row of ui.panel.querySelectorAll('.part'))row.setAttribute('aria-pressed',Number(row.dataset.zoneIndex)===i)
    view.inspect(c,$('#closeup'),i)
    const status=damageLabel(c,i),level=levels[severity(c.damage[i])]
    $('#closeup').ariaLabel=zones[i]+' · '+level+' · '+status
    $('#inspect-status').textContent=status===level?'Tap a part to inspect':level+' · '+status
  }
  for(const row of ui.panel.querySelectorAll('.part'))row.onclick=()=>select(Number(row.dataset.zoneIndex))
  select(c.failure?.zone??c.damage.indexOf(Math.max(...c.damage)))
}
function complete(){
  if(settle(profile,race))race.unsaved=!saveCareer()
  results()
}
function results(){
  state='results';release();stopSound()
  const rows=standings(race).map((c,i)=>{
    const out=c.retired||c.wrecked
    const result=out?'DNF':c.finish?fmt(c.finish):'Racing'
    return '<div class="placing '+(c===race.player?'mine':'')+'"><b>'+(out?'—':i+1)+'</b><span>#'+numbers[c.index]+' &nbsp; '+drivers[c.index]+'</span><time>'+result+'</time></div>'
  })
  const title=race.player.retired?'Retired · DNF':'Finished '+['1st','2nd','3rd','4th','5th'][race.rank-1]
  const {prize,bonus,scrap,wrecks}=race.payout
  const breakdown='<div class="earnings"><span>Place <b>£'+prize+'</b></span><span>Damage <b>£'+bonus+'</b></span><span>Scrap <b>+'+(scrap+race.recovered)+'</b></span></div>'
  const lot=wrecks?button('salvage','Strip '+wrecks+' wreck'+(wrecks===1?'':'s')):''
  modal(title,breakdown+rows.join('')+
    (race.unsaved?'<p>Storage unavailable · session only</p>':'')+
    (race.player.finish?'<small class="delivery">+1 crane load delivered to HQ</small>':'')+
    button('garage','Scrapyard HQ · '+(offRoad(profile)?'Rebuild':condition(profile)+'% body'),true)+
    lot+button('restart',offRoad(profile)?'Repair car':'Race again')+
    button('damage','Damage report')+button('home','Exit to menu'),'home')
}
function pickups(){
  for(const c of race.cars){
    if(c===race.player||!c.wrecked||c.stripped)continue
    if(!c.pickup){
      const el=document.createElement('button')
      el.className='strip-car';el.textContent='+'+wreckYield(profile)+' scrap'
      el.ariaLabel='Strip car '+numbers[c.index]+' for scrap'
      el.onclick=()=>{
        if(state!=='play')return
        const n=strip(profile,race,c)
        if(n){el.remove();notify(saveCareer()?'+'+n+' scrap':'Session only',1.5)}
      }
      $('#pickups').append(el);c.pickup=el
    }
    const xy=view.anchor(c)
    c.pickup.hidden=!xy
    if(xy){c.pickup.style.left=xy[0]+'%';c.pickup.style.top=xy[1]+'%'}
  }
}
function direction(){
  const {crossings,length,bends}=race.track
  if(Math.abs(race.player.d)>13)return 'Off track · Recover'
  for(const s of crossings){
    const distance=wrap(s-race.s+5,length)-5
    if(distance>38)continue
    const other=crossings.find(t=>t!==s)
    const traffic=race.cars.slice(1).some(o=>!o.finish&&wrap(other-o.s+6,length)<35)
    if(traffic)return 'Cross traffic!'
    return distance<10?'Straight through':'Crossing · '+Math.ceil(distance/5)*5+' m'
  }
  for(const [s,label] of bends){
    const distance=s-race.s
    if(distance>=-5&&distance<58)return label+(distance<4?'':' · '+Math.ceil(distance/5)*5+' m')
  }
  return ''
}
function hud(){
  const c=race.player
  $('#mph').textContent=Math.round(Math.hypot(c.vx,c.vy)*2.23694)
  $('#gear').textContent=c.forward<-.25?'R':c.forward<.25?'N':'D'
  $('#speed i').style.width=clamp(Math.abs(c.forward)/38*100,0,100)+'%'
  $('#rank').textContent=c.wrecked?'OUT':race.racing?'P'+race.rank+'/'+race.cars.length:''
  $('#lap').textContent='LAP '+(race.racing?Math.min(laps,race.lap)+'/'+laps:race.lap)
  damageHUD(c)
  $('#clock').textContent=race.invalid?'VOID':fmt(race.time-race.lapStart)
  $('#best').textContent=opts[bestKey()]?'PB '+fmt(opts[bestKey()]):''
  const bad=Math.abs(angle(c.a-race.track.road(race.s).a))>1.92&&c.forward>2
  const launch=race.racing&&(countdown>0||race.time<.75)
  $('#message').classList.toggle('launch',launch)
  const failed=c.failure&&race.time-c.failure.time<2.25
  const stopped=race.racing?'Disabled · Pause to retire':'Disabled · Pause to restart'
  const msg=c.wrecked?stopped:failed?shortNames[c.failure.zone]+' wheel off':launch?(countdown?Math.ceil(countdown*dt):'Go!'):expires>race.time?popup:bad?'Wrong way':!race.time?'Hold gas to start':direction()
  $('#message').hidden=!msg;$('#message').textContent=msg
  map();pickups()
}
function frame(now){
  if(state!=='play')return
  const delta=Math.min(.15,Math.max(0,(now-last)/1000));last=now;lag+=delta
  const u={...input,gas:input.gas||opts.auto&&!input.brake&&!input.hand}
  const hit=race.hit,n=race.laps.length,before=impactCash(race)
  while(lag>=dt){if(countdown>0)countdown--;else step(race,u);lag-=dt}
  if(checkpoint(profile,race)&&!saveCareer())notify('Session only',1.8)
  const earned=impactCash(race)-before
  if(earned>0)notify('Damage +£'+earned,1)
  if(hit!==race.hit&&opts.sound)impactSound()
  if(n<race.laps.length){
    const lap=race.laps.at(-1),pb=!opts[bestKey()]||lap<opts[bestKey()]
    if(pb){opts[bestKey()]=lap;save()}
    notify((pb?'New best · ':'Lap · ')+fmt(lap),2.2)
  }
  if(opts.sound&&race.time){
    const c=race.player
    engine({v:Math.abs(c.forward),braking:c.braking,skid:c.slip},u.gas&&!u.brake)
  }
  view(race,delta,opts.fixed,false,lag/dt);hud()
  if(race.player.finish)complete()
  else raf=requestAnimationFrame(frame)
}
home()
