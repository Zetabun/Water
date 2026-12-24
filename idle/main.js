import * as M from './model.js?v=101'
import {draw,splash,sprite} from './art.js'
const $=id=>document.getElementById(id)
const icon=n=>`<img src="${sprite(n)}" alt="">`
const coin=icon('coin'),star=icon('star')
const fmt=n=>{
 if(n>=1e30)return n.toExponential(2).replace('e+','E')
 let i=Math.max(0,Math.floor(Math.log10(Math.max(1,n))/3))
 let v=n/1000**i
 return (i?Math.floor(v*100)/100:Math.floor(n))+['','K','M','B','T','Qa','Qi','Sx','Sp','Oc'][i]
}
const num=n=>n&&n<100?String(Math.floor(n*10)/10):fmt(n)
const dur=n=>{n=Math.ceil(n);return n>=3600?Math.floor(n/3600)+'h '+Math.floor(n/60%60)+'m':Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
const btn=(label,action,cls='',disabled=false)=>`<button data-act="${action}" class="${cls}" ${disabled?'disabled':''}>${label}</button>`
const meter=(a,b)=>`<div class="track"><i style="width:${Math.min(100,100*a/b)}%"></i></div>`
const row=(img,name,desc,control='')=>`<div class="row">${icon(img)}<div class="grow"><h3>${name}</h3><div class="sub">${desc}</div></div>${control}</div>`
const bar=(name,options='')=>`<div class="bar"><h3>${name}</h3>${options}</div>`
const price=(cost,act)=>btn(coin+fmt(cost),act,'buy',s.gold<cost)
const panel=(title,desc,extra='')=>`<div class="callout"><h3 class="gold">${title}</h3><p>${desc}</p>${extra}</div>`
const key='tidekeep.save.1', modal=$('modal')
let s=M.fresh(),tab='Fleet',bulk=1,destination=-1,mode=0,logTab='Records',held=null,last=Date.now(),toastTimer,failed=false,unreadable=false,dirty=true,suspended=false
let activeGuide=-1,prev='',lastDraw=0,readFile=null
s.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
function save(){
 if(suspended||unreadable)return
 try{localStorage.setItem(key,JSON.stringify(s));failed=false}
 catch{if(!failed)toast('Saving unavailable. Export a backup in Settings.');failed=true}
}
function toast(message,delay=3400){
 $('toast').textContent=message;clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>$('toast').textContent='',delay)
}
function sheet(title,html){
 stop()
 $('sheet').innerHTML=`<div class="split"><h2>${title}</h2>${btn('✕','close','close')}</div>`+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function reward(title,desc,img='star'){
 sheet(title,`<div style="text-align:center"><img style="width:80px;height:80px" alt="" src="${sprite(img)}"><p>${desc}</p></div>`+btn('Continue','close','primary'))
 sound(1)
}
const sounds=[new Audio('./haul.mp3'),new Audio('./find.mp3')]
function sound(i){
 if(!s.sound)return
 const a=sounds[i];a.volume=i?.44:.3;a.currentTime=0;a.play().catch(()=>{})
}
function load(){
 try{
 let data=localStorage.getItem(key)
 if(data){
 let state=M.migrate(JSON.parse(data))
 if(!M.valid(state))throw Error()
 s=state
 }else s.stamp=Date.now()
 }catch{unreadable=true}
 last=s.stamp;mode=s.mode;tick(true)
 if(unreadable)sheet('Save unavailable','<p>This browser blocked storage or the save is damaged. You can play and export your progress. The original will stay untouched until you import a valid backup.</p>'+btn('Play','close','primary'))
}
function tick(away=false){
 if(suspended)return
 let now=Date.now(),dt=Math.max(0,(now-last)/1000),z=M.zone(s),oldLevels=M.levels(s),before=s.gold,v=M.advance(s,dt)
 s.stamp=last=now
 if(away||dt>30){
 save()
 if(dt>=45&&v>0)sheet('Welcome back',panel('+'+fmt(v)+' gold earned',`Your crew worked for ${dur(Math.min(M.cap(s),dt))}. Your offline limit is ${M.cap(s)/3600} hours.${M.levels(s)>oldLevels?' The harbourmaster spent '+fmt(Math.max(0,before+v-s.gold))+' gold on '+(M.levels(s)-oldLevels)+' levels.':''}${s.voyage?.left===0?' A voyage is ready to collect.':''}`)+btn('Back to sea','close','primary'))
 }else if(M.zone(s)>z)discovery()
}
function discovery(){
 const a=M.seas[M.zone(s)]
 toast('New waters · '+a[0]+' · Tap the map for the story',4600);sound(1)
}
function medalCheck(){
 M.badges.forEach(([name,,test],i)=>{
 if(!s.medals.includes(i)&&test(s)){s.medals.push(i);if(!modal.open&&!$('toast').textContent)toast(name+' · +3% permanent income')}
 })
}
function mark(id,value){if($(id).textContent!==value)$(id).textContent=value}
function html(id,value){if($(id)._html!==value){$(id).innerHTML=value;$(id)._html=value}}
function top(){
 const multi=s.rush?3:1,amt=M.haul(s)*multi
 mark('gold',fmt(s.gold));mark('rate',num(M.rate(s)*multi)+'/s')
 html('location',icon('map')+M.seas[M.zone(s)][0]+' ›')
 $('sweep').hidden=s.total<420000
 $('sweep').disabled=!!s.sonar
 if(s.total>=420000)html('sweep',icon('radar')+(s.sonar?dur(s.sonar):'Sonar'))
 if($('back').classList.contains('show'))html('back','<span>↑ Harbour</span><span>'+coin+' '+fmt(s.gold)+'</span><span class="mint">+'+num(M.rate(s)*multi)+'/s</span>')
 $('cargo').hidden=s.drift>0||s.total<100
 $('haul').disabled=!amt
 $('haul').classList.toggle('hot',!!s.rush)
 mark('amount',amt?'+'+num(amt)+' gold per haul':'Silent sea · Crew only')
 mark('hint',s.rush?'×3 · '+Math.ceil(s.rush)+'s':s.total<180?'Tap or hold':amt?'Rush '+s.charge+'/60':'')
 $('rush').style.width=(s.rush?s.rush/(s.gear[4]?25:15):s.charge/60)*100+'%'
 document.body.classList.toggle('reduce',s.reduce)
 const audio=document.querySelector('header [data-act=sound]')
 if(audio._state!==s.sound){audio._state=s.sound;audio.innerHTML=icon(s.sound?'sound':'mute');audio.setAttribute('aria-pressed',s.sound)}
}
const lessons=[
 [0,'Welcome aboard!', 'Hold Haul salvage to earn 12 gold. I’m Kit, your harbour guide.',()=>s.total<12&&!s.cycle],
 [1,'Hire your first deckhand','Tap the Deckhand price to earn gold automatically, even while you’re away.',()=>!M.levels(s)&&!s.cycle,'Fleet'],
 [2,'A working harbour','Your crew earns while you’re away for up to 8 hours. Buy more crew or upgrade the winch for stronger hauls.',()=>!s.winch&&s.total<95&&!s.cycle],
 [3,'Launch a skiff','Buy a Net skiff for 95 gold. Each fleet unit doubles its own output every 10 levels.',()=>!s.cycle&&s.total>=95&&!s.lv[1]&&s.total<600,'Fleet'],
 [4,'Gold rush','Haul 60 times to triple haul and fleet income for 15 seconds. Hold to keep hauling.',()=>s.total>=180&&!s.rushes&&M.haul(s)],
 [5,'Fit out your fleet','The Works tab sells upgrades for this tide. Steel cable doubles your hauls.',()=>s.total>=260&&!s.gear.some(Boolean)&&s.mode!==1,'Works'],
 [6,'Follow the chart','Lifetime gold this tide opens new seas, even after you spend it. Tap the location above to see the chart.',()=>M.zone(s)>=1&&M.zone(s)<4],
 [7,'Drifting treasure','Tap the floating chest in the water for bonus gold. A new one drifts in every minute or two.',()=>!s.drift&&!s.crates],
 [8,'Your first voyage','Choose a coast and a route in Voyages. Your ship explores in the background while the fleet keeps earning.',()=>s.total>=2600&&!s.voyage&&!s.trips,'Voyages'],
 [9,'Bring it home','Collect your returning voyage for gold and a relic. Each unique relic adds 6% to income forever.',()=>s.voyage?.left===0&&!s.trips,'Voyages'],
 [10,'The keeper’s log','Open the book above to see relics, records and medals. Each medal is worth 3% extra income forever.',()=>s.trips>0],
 [14,'A signal under the ice','Tap Sonar on the water. Follow directional clues to recover a wreck in four pings for bonus gold.',()=>s.total>=420000&&!s.wrecks&&!s.sonar],
 [11,'A new tide','Prestige is ready. Start again for stars and permanent bonuses, or sail further for more stars.',()=>M.prestige(s)>0&&!s.cycle,'Tides'],
 [12,'Spend your stars','Buy permanent ranks in Tides. Inheritance gives starting gold on your next reset.',()=>s.cycle&&s.stars,'Tides'],
 [13,'Bring them home','Save up for the beacon at Dawn’s End. Lighting it permanently multiplies your income by 1.5.',()=>M.zone(s)===7,'Tides']
]
function guide(){
 let tip=s.guide&&lessons.find(([id,,,when])=>when()&&!s.seen.includes(id))
 activeGuide=tip?tip[0]:-1
 let body
 if(tip){
 const [id,name,desc,,link]=tip
 body=icon('captain')+`<div><b>${name}</b><p>${desc}</p></div>`+(id<2?'':btn(link&&tab!==link?'Show':'Got it',link&&tab!==link?'tab:'+link:'next'))
 }else{
 let z=M.zone(s),next=M.seas[z+1],value=next?s.total:s.gold,goal=next?next[1]:M.lamp(s)
 body=icon(next?'map':'light')+`<div><b>${next?'Next · '+next[0]:'Beacon '+(s.beacons+1)}</b>${meter(value,goal)}<p>${fmt(value)} / ${fmt(goal)} gold ${next?'earned this tide':'in reserve'}</p></div>`+btn(next?'Map':'View',next?'chart':'tab:Tides')
 }
 html('guide',body)
}
function fleetList(){
 let content=bar('Shipyard',M.levels(s)?[1,10,Infinity].map(n=>btn(n===Infinity?'Max':'×'+n,'bulk:'+n,bulk===n?'selected':'')).join(''):'')
 if(s.auto)content+=row('captain','Auto hiring','The harbourmaster is on duty.',btn('Stop','auto'))
 if(!M.levels(s))content+='<p class="note">Hire crew to bring in gold automatically.</p>'
 const next=M.fleet.find(f=>s.total<f[3])
 if(M.haul(s)&&M.levels(s)){
 let val=2**(s.winch+1)*M.multiplier(s)*(s.gear[0]?2:1)*(1+.4*s.rank[3])
 content+=row('hook','Winch <span>Lv '+(s.winch+1)+'</span>','+'+num(val)+' gold per haul',s.winch>=40?'Max':price(M.winchCost(s),'winch'))
 }
 for(let i=M.fleet.length-1;i>=0;i--){
 let [name,,,gate,img]=M.fleet[i]
 if(s.total<gate)continue
 let l=s.lv[i],{q,cost}=M.quote(s,i,bulk),gain=(M.power(s,i,l+q)-M.power(s,i,l))*M.boost(s)
 let details=`<span class="mint">+${num(gain)}/s</span>${q>1?' for '+q:''}${l?' · '+num(M.power(s,i)*M.boost(s))+'/s owned':''}`
 if(l>0&&l<250)details+=meter(l%10,10)+'<span class="sub">×2 at Lv '+(l-l%10+10)+'</span>'
 content+=row(img,name+' <span>Lv '+l+'</span>',details,q?price(cost,'buy:'+i):'Max')
 }
 if(next)content+=panel('Next · '+next[0],`Earn ${fmt(next[3])} gold this tide to unlock. Spending is safe.`,meter(s.total,next[3])+`<small>${fmt(s.total)} / ${fmt(next[3])}</small>`)
 if(s.total<420)content+=row('light','The lost fleet',M.seas[0][2])
 return content
}
function works(){
 let result=bar('Workshop')+'<p class="note">One-off upgrades that last until prestige.</p>',owned=''
 M.tech.forEach(([name,cost,desc,img],i)=>{
 if(s.gear[i])owned+=row(img,name,desc,'✓')
 else if(cost<=s.total*6)result+=row(img,name,desc,price(cost,'tech:'+i))
 })
 const next=M.tech.find(t=>t[1]>s.total*6)
 if(next)result+=panel('Next blueprint',next[0]+' appears at '+fmt(Math.ceil(next[1]/6))+' gold earned.')
 return result+(owned?bar('Installed')+owned:'')
}
const itemName=id=>M.seas[Math.floor(id/3)][3+id%3]
function voyages(){
 let v=s.voyage
 if(v)return bar('Expedition')+panel(M.seas[v.z][0]+' · '+M.routes[v.i][0],v.left?'Underway · '+dur(v.left)+' remaining':'Cargo ready for unloading',meter(v.time-v.left,v.time)+btn(v.left?'At sea':'Collect cargo','dock','primary',!!v.left))+'<p>Voyages continue offline. Your crew stays at work.</p>'
 let z=destination<0?M.zone(s):destination
 return bar('Choose a coast')+`<div class="mini">${M.seas.slice(0,M.zone(s)+1).map(([name],i)=>btn(name,'dest:'+i,i===z?'selected':'')).join('')}</div><p class="note">Each route finds one unique relic per coast. Repeat it for 50% more gold. Rewards use your fleet rate when collected.</p>`+
 M.routes.map(([name,,seconds,img],i)=>{
 let id=z*3+i,done=s.items.includes(id)
 return i>=M.zone(s)?row(img,name,'Opens in '+M.seas[i+1][0]):row(img,name+' <span>'+dur(M.duration(s,i))+'</span>',(done?'✓ '+itemName(id):'New relic')+' · '+num(seconds*(done?1.5:1))+'s of income',btn('Sail','sail:'+i,'buy'))
 }).join('')+btn('View relic collection','relics')
}
function tides(){
 let gain=M.prestige(s),out=bar('Tide '+(s.cycle+1)+' · '+M.modes[s.mode][0],star+' '+s.stars)
 if(M.zone(s)===7&&s.beacons<40)out+=panel('The first lighthouse','Spend '+fmt(M.lamp(s))+' gold to light beacon '+(s.beacons+1)+' and multiply income by 1.5 forever.',btn('Light beacon','beacon','primary',s.gold<M.lamp(s)))
 out+=panel('Prestige · '+(gain?'+'+gain+' stars':'Lantern Sound'),gain?'Sail on for more stars, or begin a new tide with +25% permanent income per prestige.':'Earn 16M gold this tide to prestige again.',btn('Review prestige','review','primary',!gain))
 if(s.cycle)out+=panel('Harbourmaster','Every 30 seconds, buy one fleet level with the fastest payback costing up to 15% of your balance. Works offline. Switch off to save for a beacon.',btn(s.auto?'Auto hiring on · Stop':'Enable auto hiring','auto',s.auto?'buy':''))
 out+='<h3>Permanent upgrades</h3><p class="note">Ranks survive every tide.</p>'
 return out+M.legacy.map(([name,desc,cost,max,img],i)=>{
 let n=s.rank[i],p=cost+n
 return row(img,name+' <span>'+n+'/'+max+'</span>',desc,n<max?btn(star+p,'rank:'+i,'buy',s.stars<p):'Max')
 }).join('')
}
function render(){
 medalCheck();top();guide()
 let tabs=['Fleet']
 if(s.total>=260)tabs.push('Works')
 if(s.total>=2600)tabs.push('Voyages')
 if(s.cycle||M.prestige(s))tabs.push('Tides')
 let dot={Works:M.tech.some((a,i)=>!s.gear[i]&&s.gold>=a[1]),Voyages:s.voyage?.left===0,Tides:s.stars>0&&M.legacy.some((a,i)=>s.rank[i]<a[3]&&s.stars>=a[2]+s.rank[i])}
 html('tabs',tabs.map(t=>btn(t,'tab:'+t,tab===t?'current':dot[t]?'dot':'')).join(''))
 let list={Fleet:fleetList,Works:works,Voyages:voyages,Tides:tides}[tab]()
 // Keep active buttons intact when only a live counter or progress changes.
 if(prev!==list){
 const old=$('list'),temp=document.createElement('div');temp.innerHTML=list
 let focused=document.activeElement.closest('button')?.dataset.act
 if(old.childElementCount!==temp.childElementCount)old.replaceChildren(...temp.children)
 else Array.from(temp.children).forEach((el,i)=>{
 let before=old.children[i]
 if(!before.isEqualNode(el))before.replaceWith(el)
 })
 if(focused&&document.activeElement===document.body)old.querySelector('[data-act="'+focused+'"]')?.focus({preventScroll:true})
 prev=list
 }
 dirty=false
}
function chart(){
 let z=M.zone(s)
 sheet('Sea chart','<p>Spend freely. Each coast opens automatically as your total earnings grow this tide.</p>'+M.seas.map(([name,goal,story],i)=>i<=z?
 panel((z===i?'Here · ':'✓ ')+name,story):row('map',name,fmt(goal)+' gold earned',i===z+1?fmt(s.total):'')).join('')+btn('Back to port','close','primary'))
}
function log(){
 let out='<div class="mini">'+['Records','Relics','Medals'].map(n=>btn(n,'log:'+n,logTab===n?'selected':'')).join('')+'</div>'
 if(logTab==='Records'){
 let entries=[['Tide',s.cycle+1],['Rules',M.modes[s.mode][0]],['Gold earned this tide',fmt(s.total)],['Lifetime gold',fmt(s.life)],['Hauls',fmt(s.hauls)],['Gold rushes',s.rushes],['Crates opened',s.crates],['Voyages completed',s.trips],['Wrecks found',s.wrecks],['Fleet levels',M.levels(s)],['Beacons lit',s.beacons],['Time at sea',dur(s.seconds)],['Prestige bonus','+'+s.cycle*25+'%'],['Relic bonus','+'+s.items.length*6+'%'],['Medal bonus','+'+s.medals.length*3+'%']]
 out+=entries.map(([k,v])=>`<p class="split">${k}<b class="gold">${v}</b></p>`).join('')+btn('Sea chart','chart','primary')
 }else if(logTab==='Relics'){
 out+=`<p>${s.items.length}/24 · Each relic adds 6% permanent income. Find them on voyages from 2,600 gold.</p>`
 M.seas.forEach(([name],i)=>{out+='<h3>'+name+'</h3><div class="relics">'+M.routes.map(([route],j)=>{
 let id=i*3+j,has=s.items.includes(id)
 return `<div class="relic">${icon(has?'item'+id:'chest')}${has?itemName(id):route}</div>`
 }).join('')+'</div>'})
 }else out+=`<p>${s.medals.length}/12 · Each medal adds 3% permanent income.</p>`+M.badges.map(([title,desc],i)=>row(s.medals.includes(i)?'star':'gear',title,desc,s.medals.includes(i)?'✓':'')).join('')
 sheet('Keeper’s log',out)
}
function review(){
 sheet('Turn the tide',panel('+'+M.prestige(s)+' stars  ·  +25% income','You keep stars, permanent ranks, relics, medals, beacons and records. Gold, fleet, winch, Works, map progress and any voyage reset.')+
 '<h3>Choose the next tide</h3>'+M.modes.map(([name,desc],i)=>row(['sail','moon','light'][i],name,desc,btn(mode===i?'✓':'Pick','mode:'+i,mode===i?'buy':''))).join('')+
 btn('Prestige now','reset','primary')+btn('Keep sailing','close'))
}
function settings(){
 sheet('Settings',`<div class="flex">${btn('Sound '+(s.sound?'on':'off'),'sound')+btn(s.reduce?'Motion reduced':'Motion full','motion')+btn(s.guide?'Tips on':'Tips off','guide')}</div>
 <h3>Captain Kit</h3><p>Read how to play, or let Kit explain each feature as it arrives.</p>
 <div class="flex">${btn('How to play','help')+btn('Replay tips','replay')}</div>
 <h3>Save game</h3><p>${unreadable||failed?'Autosave unavailable. Export your save before leaving.':'Saved automatically in this browser. Export a copy before changing devices or clearing site data.'}</p>
 <div class="flex">${btn('Export save','export')+btn('Import save','import')}</div><p id="message"></p>
 <small>Tidekeep 1.0.2 · ${M.cap(s)/3600}h offline limit</small>`)
}
function help(){
 sheet('How to play',[
 ['Haul salvage','Tap or hold the yellow button, or use Space. Buy your first Deckhand for 12 gold. The winch adds to your manual haul, which also scales with your fleet.'],
 ['Fleet','Tap a price to hire or upgrade. ×10 buys ten levels and Max buys as many as you can afford. Every tenth level doubles that unit’s entire output. Your crew earns at full rate offline for up to '+M.cap(s)/3600+' hours.'],
 ['Sea chart','Total gold earned this tide unlocks coasts and equipment. Spending never slows the chart. Tap your location for the story. Tap drifting chests for bonus gold.'],
 ['Rush & Works','At 180 gold, every 60 hauls triggers triple earnings for 15 seconds. At 260, open Works for special equipment that lasts this tide.'],
 ['Voyages','At 2,600, send one expedition at a time. Choose a coast and route. Collect its cargo to claim gold and a permanent relic. New routes unlock at Coral Crown and Frostglass.'],
 ['Sonar','At Frostglass, search the water for a wreck. Every missed ping gives its exact compass direction. After four pings or a hit the scanner recharges for three minutes.'],
 ['Prestige','At 16M, Tides lets you restart with stars, a permanent income bonus and a choice of sailing rules. Each tenfold increase in earnings adds two base stars. Spend stars on permanent upgrades.'],
 ['Harbourmaster','After your first prestige, enable auto hiring in Tides. The harbourmaster can spend up to 15% of your current gold every 30 seconds, including offline. This setting carries into new tides.'],
 ['The lost fleet','Reach Dawn’s End and save 200T gold to light the beacon. After the ending, complete the log, beat challenge tides or light more beacons.']
 ].map(([title,desc])=>'<h3 class="gold">'+title+'</h3><p>'+desc+'</p>').join('')+btn('Back','settings'))
}
function changeTab(name){
 tab=name;$('list').scrollTop=0;prev=''
 if(matchMedia('(max-width:735px)').matches&&$('shop').getBoundingClientRect().top>innerHeight-190)$('shop').scrollIntoView({block:'start'})
}
function act(cmd){
 if(!cmd||suspended)return
 tick()
 const [k,arg]=cmd.split(':'),i=Number(arg)
 switch(k){
 case 'back':window.scrollTo(0,0);break
 case 'sonar':sonar();break
 case 'ping':{
 let result=M.ping(s,i)
 if(result?.hint)sonar()
 else if(result)reward(result.hit?'Wreck found':'Loose salvage','+'+fmt(result.gold)+' gold · '+result.seconds+' seconds of fleet income.<br>Sonar recharges in 3 minutes.',result.hit?'chest':'coin')
 break
 }
 case 'close':modal.close();break
 case 'help':help();break
 case 'settings':settings();break
 case 'sound':s.sound=!s.sound;if(s.sound)sound(0);if(modal.open)settings();break
 case 'motion':s.reduce=!s.reduce;settings();break
 case 'guide':s.guide=!s.guide;settings();break
 case 'replay':s.guide=true;s.seen=[];modal.close();toast('Kit will explain your current features.');break
 case 'log':logTab=arg||'Records';log();break
 case 'relics':logTab='Relics';log();break
 case 'chart':chart();break
 case 'next':if(activeGuide>=0)s.seen.push(activeGuide);break
 case 'tab':changeTab(arg);break
 case 'bulk':bulk=i;break
 case 'buy':{
 let old=s.lv[i]
 if(M.buy(s,i,bulk)){
 sound(0)
 if(Math.floor(s.lv[i]/10)>Math.floor(old/10))toast(M.fleet[i][0]+' · Output multiplied!')
 else if(!old)toast(M.fleet[i][0]+' at work · '+num(M.rate(s))+' gold/s',1800)
 }
 break
 }
 case 'winch':if(s.gold>=M.winchCost(s)&&s.winch<40){s.gold-=M.winchCost(s);s.winch++;sound(0)}break
 case 'crate':{
 let z=M.zone(s),value=M.crate(s)
 if(value){toast('Cargo recovered · +'+fmt(value)+' gold');sound(1)}
 if(M.zone(s)>z)discovery()
 break
 }
 case 'tech':if(!s.gear[i]&&s.gold>=M.tech[i][1]){s.gear[i]=true;s.gold-=M.tech[i][1];sound(1);toast(M.tech[i][0]+' fitted')}break
 case 'dest':destination=i;break
 case 'sail':if(M.sail(s,i,destination<0?M.zone(s):destination)){toast('Expedition away · Keep hauling!');sound(0)}break
 case 'dock':{
 let v=M.dock(s)
 if(v)reward(v.found?'Relic found':'Cargo landed',`<b class="gold">${itemName(v.item)}</b><br>+${fmt(v.gold)} gold${v.found?'<br>+6% permanent income':' · Repeat route bonus included'}`,'item'+v.item)
 break
 }
 case 'review':mode=0;review();break
 case 'mode':mode=i;review();break
 case 'reset':{
 let next=M.reset(s,mode)
 if(next){
 let gain=next.stars-s.stars
 s=next;destination=-1;bulk=1;changeTab('Tides')
 reward('Tide '+(s.cycle+1),'+'+gain+' stars · '+M.modes[mode][0]+'<br>Spend stars in Tides and enable the harbourmaster for automatic hiring. Head to Fleet to start rebuilding.')
 }
 break
 }
 case 'auto':if(s.cycle){s.auto=!s.auto;s.shift=30;toast(s.auto?'Harbourmaster on duty':'Auto hiring paused')}break
 case 'rank':{
 let p=M.legacy[i][2]+s.rank[i]
 if(s.rank[i]<M.legacy[i][3]&&s.stars>=p){s.rank[i]++;s.stars-=p;sound(1);toast(M.legacy[i][0]+' upgraded')}
 break
 }
 case 'beacon':if(s.gold>=M.lamp(s)&&s.beacons<40){
 s.gold-=M.lamp(s);s.beacons++
 reward('Fleet home',s.beacons===1?'The beam cuts through the fog. One by one, a hundred small lights answer. The Dawn leads them into Gullhaven. Kit rings the bell.<br><br><b class="gold">Story complete · ×1.5 income forever</b><br>Keep sailing for relics, challenge medals and more beacons.':'Beacon '+s.beacons+' lit · ×1.5 income forever','light')
 }break
 case 'export':{
 let link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}))
 link.download='Tidekeep-'+Date.now()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);break
 }
 case 'import':$('file').value='';$('file').click();break
 case 'replace':if(readFile){
 s=readFile;readFile=null;last=s.stamp;unreadable=false;bulk=1;destination=-1;modal.close();changeTab('Fleet');tick(true);toast('Save imported')
 }break
 }
 render();save()
}
$('file').onchange=async()=>{
 let f=$('file').files[0];if(!f)return
 try{
 if(f.size>200000)throw Error()
 let v=M.migrate(JSON.parse(await f.text()))
 if(!M.valid(v))throw Error()
 readFile=v;sheet('Import save',panel('Tide '+(v.cycle+1)+' · '+fmt(v.life)+' lifetime gold','This replaces the current game on this device.')+btn('Replace game','replace','primary')+btn('Cancel','settings'))
 }catch{settings();$('message').textContent='This file is not a valid Tidekeep save. Your progress is unchanged.'}
}
function haul(){
 if(modal.open||suspended||document.hidden)return
 tick()
 let z=M.zone(s),rush=s.rush,v=M.pull(s)
 if(!v)return
 sound(0);splash()
 if(!s.reduce){
 let b=document.createElement('b');b.textContent='+'+num(v);$('pop').append(b);setTimeout(()=>b.remove(),1000)
 }
 if(M.zone(s)>z)discovery()
 else if(!rush&&s.rush)toast('Gold rush · Triple income!',2000)
 top();dirty=true
}
function start(){
 if(held!==null||modal.open||suspended)return
 haul();held=setInterval(haul,300)
}
function stop(){clearInterval(held);held=null}
$('haul').onpointerdown=e=>{
 if(e.button!==0)return
 $('haul').setPointerCapture(e.pointerId);start()
}
for(let event of ['pointerup','pointercancel','lostpointercapture'])$('haul').addEventListener(event,stop)
$('haul').oncontextmenu=e=>e.preventDefault()
document.addEventListener('click',e=>{
 let cmd=e.target.closest('button')?.dataset.act
 if(cmd==='haul'){if(!e.detail&&!e.pointerType)haul();return}
 if(cmd)act(cmd)
})
window.addEventListener('keydown',e=>{
 if(e.code==='Space'&&!modal.open&&(e.target===document.body||e.target===$('haul'))){e.preventDefault();if(!e.repeat)start()}
})
window.addEventListener('keyup',e=>{if(e.code==='Space')stop()})
window.addEventListener('blur',stop)
function sleep(){stop();tick();save()}
window.addEventListener('pagehide',sleep)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)sleep()
 else{tick(true);dirty=true}
})
window.addEventListener('storage',e=>{
 if(e.key!==key||!e.newValue)return
 suspended=true;stop()
 sheet('Another tab','<p>A newer save is open in another tab. Close the other tab before reloading this one.</p><button onclick="location.reload()">Reload game</button>')
 modal.oncancel=e=>e.preventDefault()
})
function frame(t){
 if(t-lastDraw>(s.reduce?450:50)){draw($('sea'),s,t/1000);lastDraw=t}
 requestAnimationFrame(frame)
}
html('cargo',icon('crate'));html('logo',icon('anchor'));html('hook',icon('hook'));html('goldIcon',coin)
for(let [actName,image] of [['log','book'],['settings','gear']])document.querySelector('header [data-act='+actName+']').innerHTML=icon(image)
load();render();requestAnimationFrame(frame)
setInterval(()=>{if(!document.hidden&&!suspended){tick();if(dirty||M.rate(s)||s.rush||s.voyage||s.sonar)render()}},250)
setInterval(()=>{if(!document.hidden)save()},4000)
function sonar(){
 let note=s.pings.length?'The wreck is '+M.bearing(s.pings.at(-1),s.target)+' of your last ping.':'Tap a square to send a ping.'
 let grid=Array.from({length:25},(_,i)=>btn(s.pings.includes(i)?M.bearing(i,s.target):'·','ping:'+i,'',s.pings.includes(i))).join('')
 sheet('Sonar hunt',`<p>Find one hidden wreck in four pings. Every clue points from its square towards the wreck. North is up. A quicker find pays more.</p><b class="gold">${note}</b><div class="sonar">${grid}</div><p>${4-s.pings.length} pings left · 15–120 seconds of fleet income</p>`)
}
function scrollHud(){
 $('back').classList.toggle('show',$('haul').getBoundingClientRect().bottom<0)
}
window.addEventListener('scroll',scrollHud,{passive:true})
scrollHud()
