import {prepare,loaded} from './real.js?v=4'
import {grades,corners,parts,costs,stat,colours,rivals,restore,defaults,upgrade,trade,createRace,guide,tick,award,step,mph,track,clamp} from './core.js?v=4'
import {render,map,capturePose} from './world.js?v=4'
import {cornerSound,impactSound,engine,unlock,tone,testSound,stopSound} from './sound.js?v=4'
import {connectPedals} from './pedals.js?v=4'

const $=s=>document.querySelector(s),home=$('#home'),panel=$('#panel'),canvas=$('#world')
const key='projectApex.park.v1'
let p=defaults(),race=null,mode='garage',remaining=0,lag=0,last=0,choice=-1
try{p=restore(localStorage.getItem(key))}catch{$('#warning').hidden=false}
function save(){try{localStorage.setItem(key,JSON.stringify(p))}catch{$('#warning').hidden=false}}
const paths={
  settings:'M9 3h6l1 3 3-1 3 5-2 2 2 2-3 5-3-1-1 3H9l-1-3-3 1-3-5 2-2-2-2 3-5 3 1z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  paint:'M5 14 16 3l5 5-11 11H5z M5 19l-2 2 M13 6l5 5',
  close:'M5 5l14 14M5 19 19 5',arrow:'M5 5l7 7-7 7m8-14 7 7-7 7',
  parts:'M2 8h20v12H2zM8 8V4h8v4M2 13h20m-12 0v2h4v-2',
  0:'M5 7h11v3h3l2-2v11h-3l-2-3h-2v3H8l-3-3zM2 9v8M9 4h6m-3 0v3',
  1:'M5 4v16m7-16v16m7-16v8H5 M3 4h4m3 0h4m3 0h4',
  2:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 6v12M6 12h12',
  3:'M21 13a9 9 0 1 1-10-10M15 2v6l3 3h4a10 10 0 0 0-7-9M15 13a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  4:'M12 2v3M6 5h12L6 9l12 3-12 4 12 3H6m6 0v3'
}
const icon=id=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`
const btn=(action,label,style='',attr='')=>`<button class="${style}" data-go="${action}" ${attr}>${label}</button>`
function fmt(t){
  if(!t)return '–:––.––'
  const cs=Math.round(t*100)
  return Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0')
}
const money=n=>'£'+n.toLocaleString('en-GB')
const value=(i,l)=>stat(i,l)+' '+parts[i][2]
const box=(name,info)=>`<div><b>${name}</b><p>${info}</p></div>`
const level=l=>'<div class="level">'+[1,2,3,4].map(x=>'<i class="'+(x<=l?'filled':'')+'"></i>').join('')+'</div>'
const arcade=new Image(),bay=new Image()
arcade.onload=bay.onload=paintGarage
arcade.src='./garage.webp'
function loadGraphics(){
  if(!bay.src||bay.complete&&!bay.naturalWidth)bay.src='./bay.webp'
  return prepare()
}
function paintGarage(){
  const photo=p.realistic&&bay.naturalWidth?bay:arcade
  const el=$('#photo')
  if(!photo.naturalWidth||!el)return
  const g=el.getContext('2d'),w=el.width,h=el.height
  g.drawImage(photo,0,0,w,h)
  // Palette swaps are confined to the car silhouette.
  if(p.paint){
    const pixels=g.getImageData(0,0,w,h),d=pixels.data
    const rgb=[[1,1,1],[1,.23,.19],[.19,.47,1],[.26,.88,.73]][p.paint]
    for(let y=151;y<470;y++)for(let x=137;x<816;x++){
      const roof=photo===bay?252-(x-324)*.69:255-(x-280)*.32
      if(x<440&&y<roof||x>648&&y<151+(x-648)*.53||y>479-(x-350)*.21)continue
      const i=(y*w+x)*4,r=d[i],green=d[i+1],b=d[i+2]
      if(r>b*1.6&&green>b*1.4&&green>r*.48&&green<r*.95){
        const brightness=(green+r*.45)/1.23
        for(let k=0;k<3;k++)d[i+k]=b+(brightness-b)*rgb[k]
      }
    }
    g.putImageData(pixels,0,0)
  }
  if(p.number!==27){
    g.save();g.transform(1,-.22,0,1,611,289)
    g.fillStyle='#efeff6';g.fillRect(-2,-4,39,65)
    g.fillStyle='#11111e';g.font='900 50px sans-serif';g.textAlign='center';g.fillText(p.number,17,48,34);g.restore()
  }
  if(p.levels[2]>1){
    for(const [x,y,rx,ry] of [[532,391,27,47],[777,329,16,37]]){
      g.strokeStyle='#ffca3c';g.lineWidth=4;g.beginPath();g.ellipse(x,y,rx,ry,.09,0,Math.PI*2);g.stroke()
    }
  }
  if(p.wins){
    g.save();g.translate(67,195);g.fillStyle='#191723';g.fillRect(-23,29,46,11)
    g.fillStyle='#d39423';g.fillRect(-5,11,10,18);g.fillRect(-13,26,26,4)
    g.strokeStyle='#ffdb69';g.lineWidth=4;g.strokeRect(-21,-9,42,15)
    g.fillStyle='#e4a529';g.fillRect(-14,-15,28,25);g.fillRect(-10,9,20,6)
    g.fillStyle='#fff1a3';g.fillRect(-14,-15,28,4);g.fillRect(-10,-9,5,15);g.restore()
  }
  if(p.levels.some(x=>x>1)){
    g.fillStyle='#1a1d28';g.fillRect(15,132,112,38)
    g.fillStyle='#f9c821';g.font='bold 18px monospace';g.fillText('SPEC '+String(p.levels.reduce((a,b)=>a+b,0)-4).padStart(2,'0'),30,157)
  }
}
function garage(){
  mode='garage';race=null;panel.close();stopSound();release()
  $('#race').hidden=true;home.hidden=false
  home.innerHTML=`<header><div class="brand"><small>PROJECT</small>AP<span>EX</span></div><div class="row"><div class="cash">${money(p.cash)}</div>${btn('options',icon('settings'),'','aria-label="Settings"')}</div></header>
  <div class="hero ${p.realistic?'realistic':''}"><div class="record"><b>GARAGE</b><span>${p.races} RACES &nbsp; / &nbsp; ${p.wins} WINS</span></div><canvas id="photo" width="960" height="540" role="img" aria-label="Your touring car in the garage"></canvas><div class="plate">BAY 01 &nbsp; / &nbsp; #${p.number}</div>${btn('livery',icon('paint')+' Livery')}</div>
  <div class="menu"><div class="line"><div><span class="eyebrow">Club touring &nbsp; / &nbsp; 1997</span><h1>Falcon RS</h1></div><div><sub>Top speed</sub><b>${value(0,p.levels[0])}</b></div></div>
  <div class="stats">${parts.map(([name],i)=>btn('focus-'+i,icon(i)+name+level(p.levels[i]))).join('')}</div>
  <div class="actions">${btn('upgrades','Upgrades '+(p.levels.some(l=>costs[l-1]<=p.cash)?'<span class="badge">↑</span>':''))}${btn('loot',icon('parts')+' Parts <span class="badge">'+p.loot.length+'</span>')}</div>
  <div class="event"><div class="line"><canvas id="route" width="264" height="146"></canvas><div><h3>Rookie Park</h3><p>2 laps · 4 cars</p></div><aside><sub>Best lap</sub><b>${fmt(p.best)}</b></aside></div>
  ${btn('grid','Race '+icon('arrow'),'primary')}</div></div>`
  if(p.realistic)loadGraphics()
  paintGarage();map($('#route'));window.scrollTo(0,0)
}
function show(title,html,back='home',compact=false){
  panel.innerHTML=`<header><h2>${title}</h2>${btn(back,icon('close'),'square','aria-label="Close"')}</header><div class="content ${compact?'compact':''}">${html}</div>`
  if(!panel.open)panel.showModal()
  panel.scrollTop=0
}
function options(){
  show('Settings',`<div><b>Graphics</b>
    <div class="actions modes" role="group" aria-label="Graphics mode">${['Pixel art','Realistic'].map((name,i)=>btn('graphics-'+i,name,+p.realistic===i?'chosen':'','aria-pressed="'+(+p.realistic===i)+'"')).join('')}</div>
    <p>${p.realistic?'Chase camera, detailed cars and track, smoke and sparks.':'Classic pixel art with an elevated camera.'}</p></div><div>${[['auto','One-pedal mode','Accelerate automatically. Hold Brake to slow down.'],['mute','Sound','Engine, tyres and race signals.'],['vibrate','Haptics','Braking cues on supported devices.']].map(([id,title,info])=>'<div class="line">'+box(title,info)+btn(id,(id==='mute'?!p.mute:p[id])?'On':'Off',(id==='mute'?!p.mute:p[id])?'good':'')+'</div>').join('')}</div>${btn('test','Test sound')}<p role="status" id="testState"></p><p>${p.races} races · ${p.wins} wins · v0.4</p>${btn('confirm','Reset career','danger')}`)
}
function workshop(){
  show('Upgrades',`<div class="line"><b>Fitted parts</b><span class="cash">${money(p.cash)}</span></div>
  <div>${parts.map(([name,label],i)=>{
    const l=p.levels[i],price=costs[l-1]
    return `<div class="part ${choice===i?'selected':''}">${icon(i)}<div><b>${name} · Lv ${l}</b><p>${label}<br>${value(i,l)} ${price?'<span class="good"> → '+value(i,l+1)+'</span>':''}</p></div>${btn('buy-'+i,price?money(price):'MAX','yellow',p.cash>=price?'':'disabled')}</div>`
  }).join('')}</div><p>Tap a price to upgrade the fitted part. Better stability shortens slides and reduces speed loss.</p>${btn('loot','View parts ('+p.loot.length+')')}`)
}
function inventory(){
  show('Parts',`<div class="line"><b>Spare parts · ${p.loot.length}</b><span class="cash">${money(p.cash)}</span></div>
    ${p.loot.length?p.loot.map(({slot:i,level:l,rare},n)=>`<div><span class="eyebrow">${rare?'Uncommon':'Common'}</span><h3>${parts[i][0]} · Lv ${l}</h3><p>${parts[i][1]} &nbsp; ${value(i,p.levels[i])} → ${value(i,l)}</p><div class="actions" style="margin-top:8px">${btn('equip-'+n,'Fit part','good',l<=p.levels[i]?'disabled':'')}${btn('sell-'+n,'Sell £'+(rare?65:30))}</div></div>`).join(''):'<p>Finish a race for a chance to find a part. Fit an improvement for free or sell it for cash.</p>'}
    ${btn('upgrades','View fitted parts')}`)
}
function grid(){
  show('Rookie Park',`<div><span class="eyebrow">2 laps · 1.10 km per lap</span><div class="line"><canvas class="gridmap" width="264" height="146"></canvas><div><sub>Best lap</sub><b>${fmt(p.best)}</b></div></div>
  <p>1 &nbsp; M. Hunt &nbsp; · &nbsp; <b class="yellow">2 &nbsp; You</b><br>3 &nbsp; R. Shaw &nbsp; · &nbsp; 4 &nbsp; J. Reed</p></div>
  <div><h3>Auto steering</h3><p>${p.auto?'Gas is automatic. Hold Brake on red, then release to accelerate.':'Hold Gas to accelerate. Brake on red and release the brake when it clears.'} Miss the turn and you can hit the barrier.</p></div>
  <div class="actions">${btn('records','Corner records')}${btn('pedal',p.auto?'1 pedal':'2 pedals')}${btn('start','Start '+icon('arrow'),'primary')}</div>`,'home',true)
  map($('.gridmap'))
}
const seconds=t=>t.toFixed(2)+'s'
function delta(a){
  if(a.delta===null)return a.pb?'First PB':'No best yet'
  if(Math.abs(a.delta)<.005)return 'Even'
  return (a.delta<0?'−':'+')+seconds(Math.abs(a.delta))
}
function records(){
  show('Corner records',`<div class="line"><b>Best perfect streak</b><b class="yellow">${p.bestStreak} / 12</b></div>
    <div>${corners.map((c,i)=>`<div class="line"><b>${i+1} &nbsp; ${c.name}</b><span class="cash">${p.records[i]?seconds(p.records[i]):'—'}</span></div>`).join('')}</div>
    <p>Each split starts on the approach and ends just past the exit. Good, Great and Perfect runs can set records. Finish the race to save them.</p>
    ${btn('grid','Back to grid','primary')}`,'grid')
}
function review(lap){
  const list=race.splits.slice((lap-1)*6,lap*6)
  show('Corner review',`<div class="actions">${[1,2].map(n=>btn('review-'+n,'Lap '+n,n===lap?'chosen':'')).join('')}</div>
    <div class="review">${list.map((a,i)=>`<div class="split grade${a.grade}">
      <div><b>${corners[i].name}</b><strong>${grades[a.grade]}</strong></div>
      <div><span>${seconds(a.seconds)} · ${delta(a)}${a.pb&&a.delta!==null?' PB':''}</span><span>${Math.round(a.entry*mph)} → ${Math.round(a.exit*mph)} mph</span></div>
      <small>${a.tip}</small></div>`).join('')}</div>
    <p>Times compare with your previous corner best. Speeds show entry and exit.</p>${btn('summary','Back to results')}`,'summary')
}
function finish(){
  mode='results';release();engine()
  race.result=award(race,p)
  if(!race.result)return
  save();beep(880,.42);stopSound(550);buzz([40,70,50])
  summary()
}
function summary(){
  const {prize,item,pb}=race.result,me=race.cars[0]
  const perfect=race.splits.filter(a=>a.grade===0).length
  show('Chequered flag',`<div><div class="position">${['1st','2nd','3rd','4th'][race.position-1]}</div>
  <b>${fmt(me.finish)} · ${race.clean}/12 clean</b><div class="line"><div><sub>Lap 1</sub>${fmt(me.lapTimes[0])}</div><div><sub>Lap 2</sub>${fmt(me.lapTimes[1])}</div></div></div>
  <div><div class="tag">${pb?'Personal best':'Best lap this race'} · ${fmt(race.result.lap)}</div><div class="line"><h3>Prize</h3><b class="cash">+${money(prize)}</b></div>
  <p>${item?(item.rare?'Uncommon':'Common')+' '+parts[item.slot][0]+' · Lv '+item.level+' added to Parts':money(p.cash)+' in the garage'}</p></div>
  <button data-go="review-1" class="summary"><span><b>Corner review</b><br><small>${perfect} perfect · Best streak ${race.longest} · ${race.impacts} hit${race.impacts===1?'':'s'}</small></span>${icon('arrow')}</button>
  <div class="actions">${btn('home','Garage')}${btn('start','Retry '+icon('arrow'),'primary')}</div>`,'home',true)
}
function audioStart(){if(!p.mute)unlock()}
const {release,held}=connectPedals(()=>mode==='play',audioStart,pause)
function buzz(n){try{if(p.vibrate)navigator.vibrate?.(n)}catch{}}
function beep(h,d){if(!p.mute)tone(h,d)}
function pause(){
  if(mode!=='play')return
  mode='paused';release();stopSound()
  show('Race paused',`<div class="btnstack">${btn('resume','Resume','primary')}${btn('start','Restart race')}${btn('sound',p.mute?'Enable sound':'Mute sound')}${btn('home','Return to garage')}</div>`,'resume')
}
window.addEventListener('blur',pause)
window.addEventListener('pagehide',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
panel.oncancel=e=>{e.preventDefault();panel.querySelector('header button').click()}
function livery(){
  show('Livery',`<p>Team colour</p><div class="row">${colours.map((c,i)=>btn('paint-'+i,'','chip '+(i===p.paint?'chosen':''),'aria-label="'+['Yellow','Red','Blue','Mint'][i]+'" style="background:'+c+'"')).join('')}</div>
    <label class="line">Race number <input id="number" type="number" inputmode="numeric" min="1" max="99" value="${p.number}"></label>${btn('apply','Apply livery','primary')}`)
}
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-go]')
  if(!button)return
  const [action,id]=button.dataset.go.split('-'),i=Number(id)
  switch(action){
    case 'home':garage();break
    case 'options':options();break
    case 'graphics':p.realistic=!!i;save();if(p.realistic)loadGraphics();paintGarage();options();break
    case 'confirm':show('Reset career?',`<p>This clears Project Apex progress, parts and times on this device.</p>${btn('options','Keep career')}${btn('reset','Delete progress','danger')}`,'options');break
    case 'reset':p=defaults();save();garage();break
    case 'test':testSound($('#testState'));break
    case 'mute':p.mute=!p.mute;save();options();if(p.mute)stopSound();else testSound($('#testState'));break
    case 'vibrate':case 'auto':p[action]=!p[action];save();options();break
    case 'sound':p.mute=!p.mute;save();if(p.mute)stopSound();else{audioStart();beep(700);stopSound(400)}button.textContent=p.mute?'Enable sound':'Mute sound';break
    case 'livery':livery();break
    case 'paint':panel.querySelector('.chosen').classList.remove('chosen');button.classList.add('chosen');break
    case 'apply':p.paint=+panel.querySelector('.chosen').dataset.go.split('-')[1];p.number=clamp(Math.round(+$('#number').value)||27,1,99);save();garage();break
    case 'focus':case 'upgrades':choice=i;workshop();break
    case 'buy':if(upgrade(p,i)){save();choice=i;workshop();buzz(20)}break
    case 'loot':inventory();break
    case 'sell':case 'equip':trade(p,i,action==='sell');save();inventory();break
    case 'records':records();break
    case 'summary':summary();break
    case 'review':review(i);break
    case 'grid':grid();break
    case 'pedal':p.auto=!p.auto;save();grid();break
    case 'start':startRace();break
    case 'pause':pause();break
    case 'resume':panel.close();mode='play';last=performance.now();audioStart();animate();break
  }
})
function sizeRace(){
  const limit=race?.economy?760:1024
  const f=Math.min(1.5,limit/Math.max(innerWidth,innerHeight))
  canvas.width=Math.round(innerWidth*f);canvas.height=Math.round(innerHeight*f)
}
function resize(){
  sizeRace()
  if(race)render(canvas,race,lag/step)
}
window.addEventListener('resize',resize)
let raf,brakeAlert=false
function startRace(){
  audioStart()
  if(p.realistic&&!loaded()){
    show('Rookie Park','<p role="status">Loading realistic graphics…</p>','grid')
    const current=panel.firstChild
    loadGraphics().then(ok=>{
      if(!panel.open||panel.firstChild!==current)return
      if(ok)startRace()
      else show('Graphics unavailable',`<p>Some race graphics could not load. Retry or choose Pixel art in Settings.</p>${btn('start','Retry','primary')}${btn('options','Settings')}`,'grid')
    })
    return
  }
  release();panel.close();home.hidden=true;$('#race').hidden=false
  mode='play';race=createRace(p);race.realistic=p.realistic
  canvas.classList.toggle('realistic',p.realistic)
  remaining=3;lag=0;brakeAlert=false
  $('#gas').hidden=p.auto;$('#pedals').classList.toggle('auto',p.auto)
  $('#grade').hidden=true;$('#sectors').innerHTML=''
  updateGrades();resize();beep(440);last=performance.now();animate()
}
const pos=$('#pos'),lap=$('#lap'),clock=$('#clock'),lights=$('#lights'),hint=$('#hint'),speed=$('#speed strong'),bar=$('#speed i')
function updateGrades(){
  const lap=Math.min(1,race.cars[0].lapTimes.length)
  const el=$('#grade'),n=race.splits.length
  if(race.announced!==n||race.displayLap!==lap){
    $('#sectors').innerHTML=corners.map((_,i)=>{
      const a=race.splits[lap*6+i]
      return '<i class="'+(a?'grade'+a.grade:i===n-lap*6?'next':'')+'"></i>'
    }).join('')
    race.displayLap=lap
  }
  if(race.announced!==n&&n){
    const a=race.splits[n-1]
    const streak=a.streak>1?' ×'+a.streak:''
    el.className='grade'+a.grade
    el.innerHTML=`<small>${corners[a.index%6].name}</small><b>${grades[a.grade]}${streak}</b><span>${a.delta===null?seconds(a.seconds):delta(a)}${a.pb?' PB':''}</span>`
    el.hidden=false
    if(!p.mute)cornerSound(a.grade,a.streak)
    if(a.grade===0)buzz(18)
  }
  race.announced=n
  if(n&&race.time-race.splits[n-1].at>1.72)el.hidden=true
  if(race.hit&&race.hit!==race.seenHit){
    race.seenHit=race.hit
    if(!p.mute)impactSound()
    buzz([60,30,50])
  }
}
function hud(){
  const me=race.cars[0],g=guide(me)
  updateGrades()
  pos.textContent='P'+race.position+'/4'
  lap.textContent='LAP '+Math.min(2,1+me.lapTimes.length)+'/2'
  clock.textContent=race.time?fmt(me.finish||race.time):'0:00.00'
  lights.textContent=remaining>0?Math.ceil(remaining):race.time<.62?'GO!':''
  speed.textContent=Math.round(me.v*mph);bar.style.width=(100*me.v/me.top)+'%'
  let msg='',cls=''
  const target=Math.round(g.speed*mph)
  if(remaining>0||me.v<1&&race.time<6)msg=p.auto?'AUTO GAS · HOLD TO BRAKE':'HOLD GAS TO GO'
  else if(me.impact>0||me.grass){msg=me.impact>0?'BARRIER HIT':'OFF TRACK';cls='warn'}
  else if(p.auto&&held('brake')&&!g.brake){msg='RELEASE BRAKE';cls='green'}
  else if(g.brake){
    msg='BRAKE · '+target+' MPH';cls='red'
    if(!brakeAlert)buzz(30)
  }else if(race.until>race.time){msg=race.feedback.toUpperCase();cls='warn'}
  else if(me.skid>.43){msg='LOSING GRIP';cls='warn'}
  else if(g.dist<115&&me.s+g.dist<track*2){
    const arrow=g.turn.dir>0?'↱':'↰'
    msg=arrow+' '+g.turn.name.toUpperCase()+' · '+target+' MPH'
    if(g.dist<10&&me.v<=g.speed+me.brake*.14){msg=p.auto?'AUTO GAS':'GAS';cls='green'}
  }
  brakeAlert=cls==='red'
  if(hint.textContent!==msg)hint.textContent=msg
  if(hint.className!==cls)hint.className=cls
  map($('#mini'),race)
}
function animate(){
  cancelAnimationFrame(raf)
  raf=requestAnimationFrame(frame)
}
function frame(now){
  if(mode!=='play')return
  const elapsed=Math.max(0,(now-last)/1000);last=now
  if(document.hidden){pause();return}
  // Drop the internal resolution once if the phone consistently falls
  // behind. HUD, physics, input and corner timing keep their original rates.
  if(race.realistic&&!race.economy&&elapsed>0&&elapsed<.12){
    race.history=(race.history??.017)*.94+elapsed*.06
    if(race.history>.033){
      race.economy=true
      sizeRace()
    }
  }
  // A slow foreground frame must not strand the car or fast-forward a bend.
  lag+=Math.min(elapsed,.35)
  const input={gas:race.auto||held('gas'),brake:held('brake')}
  while(lag>=step){
    lag-=step
    if(remaining>0){
      const old=Math.ceil(remaining)
      remaining=Math.max(0,remaining-step)
      if(Math.ceil(remaining)!==old)beep(remaining?440:880,remaining?.12:.3)
    }else{
      if(lag<step)capturePose(race)
      tick(race,input)
    }
  }
  render(canvas,race,lag/step);hud()
  if(race.cars[0].finish){finish();return}
  if(!p.mute)engine(race.cars[0],remaining<=0&&input.gas&&!input.brake)
  raf=requestAnimationFrame(frame)
}
garage()
