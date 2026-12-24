import {runCrane} from './crane.js?v=9'
import {facilities,parts,paints,development,ranks,rank,condition,offRoad,lost,affordable,quote,upgrade,repairCost,repair,patch,yardName,wreckYield,dismantle} from './career.js?v=9'
import {zones,numbers,drivers} from './yard-physics.js?v=9'
import {drawYard,plots,deliveryTruck} from './compound.js?v=9'

const cost=c=>'£'+c[0]+' · '+c[1]+' scrap'
const btn=(act,label,kind='',disabled=false)=>`<button data-hq="${act}" class="${kind}" ${disabled?'disabled':''}>${label}</button>`
const tier=n=>`<span class="tier">${n?'Lv '+n:'Stock'}</span>`
const box=(title,desc,action)=>`<div class="deal"><div><b>${title}</b><small>${desc}</small></div>${action}</div>`
const tabs=['Yard','Garage','Salvage','Customise']
export function setupHQ(root,p,save,exit,drive){
  let page=0,selected=0,moving=-1,message=''
  const tooExpensive=c=>!affordable(p,c)
  const tip=c=>affordable(p,c)?'': 'Need '+[c[0]>p.cash?'£'+(c[0]-p.cash):'',c[1]>p.scrap?(c[1]-p.scrap)+' scrap':''].filter(Boolean).join(' + ')
  function progress(){
    const n=development(p),r=rank(p)
    return '<div class="progress"><b>'+ranks[r]+'</b><span>'+n+' / 12 upgrades</span>'+
      '<div>'+Array.from({length:12},(_,i)=>'<i class="'+(i<n?'done':'')+'"></i>').join('')+'</div>'+
      '<small>'+(r===4?'All facilities at maximum level.':'Next · '+ranks[r+1]+' &nbsp; +£100 &amp; 10 scrap')+'</small></div>'
  }
  function crane(){
    const n=p.loads+p.stock.length
    return btn('crane','Run crane <span>'+(n?n+' load'+(n>1?'s':''):'Practice')+'</span>','operate')
  }
  function facility(){
    const i=selected,n=p.buildings[i],q=quote(p,'buildings',i)
    const benefit=[
      n?'Repair bills reduced by '+(15*n)+'%':'Standard repair rates',
      wreckYield(p)+' scrap per wreck · '+(9+n*2)+' per finish',
      n?'Race prizes increased by '+(12*n)+'%':'Standard race prizes',
      'Parts unlocked up to level '+Math.min(3,1+n)
    ]
    const extra=['Cut all repair costs by another 15%.','Get 4 extra scrap per wreck and 2 per finish.','Add 12% of the base prize to each finish.',n===2?'Get a 20% discount on all car parts.':'Unlock level '+(n+2)+' car upgrades.']
    return `<div class="facility"><h2>${facilities[i]} ${tier(n)}</h2>
      <strong>${benefit[i]}${i===3&&n===3?' · 20% off parts':''}</strong>
      <p>${q?extra[i]:'Fully upgraded.'}</p>${q?btn('build','Upgrade · '+cost(q),'yellow wide',tooExpensive(q)):''}
      <small>${q?tip(q):''}</small></div>`+
      btn('tab-'+(i===1?2:1),i===1?'View salvage':'Open garage','wide')+progress()
  }
  function garage(){
    const full=repairCost(p),bad=offRoad(p)
    const repairRows=zones.map((name,i)=>{
      const q=repairCost(p,i)
      if(!q[0])return ''
      return box(name,p.suspension[i]===1?'Missing wheel':Math.round(p.damage[i]*100)+'% damage',btn('fix-'+i,cost(q),'',tooExpensive(q)))
    }).join('')
    const tune=parts.map((name,i)=>{
      const n=p.parts[i],q=quote(p,'parts',i),locked=n>p.buildings[3]
      const effect=['+7.5% power','+5.5% corner grip','−8% impact force','+8% braking'][i]
      return box(name+' '+tier(n),q?effect+' per level':'Max level',q?(locked?btn('shop','Tuning shop L'+n):btn('part-'+i,cost(q),'',tooExpensive(q))):'')
    }).join('')
    return `<div class="garage-art"><span>NO. 27</span><h2>Braddock V8</h2></div>
      <div class="meter"><i style="width:${condition(p)}%"></i></div>
      <h3>${bad?'Written off':condition(p)+'% body'} · ${4-lost(p)} wheels</h3>
      ${full[0]?btn('repair','Repair all · '+cost(full),'yellow wide',tooExpensive(full))+'<small>'+tip(full)+'</small>':'<small>Ready to race. No repairs needed.</small>'}
      ${bad&&tooExpensive(full)?btn('patch','Free emergency patch','wide')+'<small>Get back on track with worn parts.</small>':''}
      ${repairRows?'<details><summary>Repair individual areas</summary>'+repairRows+'</details>':''}
      <h3>Car upgrades</h3>${tune}`
  }
  function salvage(){
    return crane()+`<h2>Salvage ${tier(p.buildings[1])}</h2><p>Tap a wreck on the track to strip it. Unclaimed wrecks arrive here after a finish or retirement. Use the crane for bonus scrap. Each finish also delivers one load.</p>
      ${p.stock.length?p.stock.map((i,j)=>box('#'+numbers[i]+' · '+drivers[i],'Written off',btn('strip-'+j,'+'+wreckYield(p)+' scrap','harvest'))).join(''):
      '<div class="empty">No wrecks waiting</div>'}`+btn('crusher','Upgrade crusher','wide')
  }
  function customise(){
    return `<h2>Customise</h2><label for="yardName">Yard name</label>
      <form id="naming"><input id="yardName" maxlength="20" autocomplete="off" value="${p.name}"><button class="yellow">Save</button></form>
      <h3>Site colours</h3><div class="swatches">${paints.map((v,i)=>`<button aria-label="${['Gold','Rust','Teal','Blue'][i]}" aria-pressed="${p.colour===i}" style="background:${v}" data-hq="paint-${i}">${p.colour===i?'✓':''}</button>`).join('')}</div>
      <h3>Move buildings</h3><p>${moving<0?'Tap a building on the map, then tap a second site to swap them.':'Moving the '+facilities[moving]+'. Tap another site or tap again to cancel.'}</p>`
  }
  function draw(keep=false){
    const scroll=keep?root.querySelector('.hq-main')?.scrollTop||0:0
    const theme=paints[p.colour],bay=page===1||page===2
    root.style.setProperty('--accent',theme)
    root.innerHTML=`<div class="hq-bar">${btn('exit','‹','close-hq')}<div class="yard-title"><small>Scrapyard HQ</small><b>${p.name}</b></div><div class="funds"><b>£${p.cash}</b><b>${p.scrap} scrap</b></div></div>
     <div class="hq-main"><div class="hq-content ${bay?'bay':''}">
      <div class="yard-area">
       <div class="yard-plan"><canvas width="1440" height="912" aria-label="Scrapyard layout"></canvas>
       ${page===3?'':deliveryTruck(p)}
       ${p.order.map((id,i)=>`<button data-hq="site-${id}" class="site ${(page===3?moving:selected)===id?'chosen':''}" style="left:${plots[i][0]/7.2}%;top:${(plots[i][1]+46)/4.56}%">${facilities[id]} <em>${p.buildings[id]}</em></button>`).join('')}</div>
       <div class="hq-stat">${p.finishes} finishes · ${p.wins} wins <span>${offRoad(p)?'Written off':condition(p)+'% body'}</span></div>
      </div>
      <div class="hq-pane">${page===0?crane():''}${[facility,garage,salvage,customise][page]()}</div>
     </div></div>
     <div class="hq-footer"><nav>${tabs.map((l,i)=>btn('tab-'+i,l+(i===2&&p.stock.length?' ('+p.stock.length+')':''),page===i?'active':'')).join('')}</nav>${btn('race',offRoad(p)?'Repair':'Race ›','yellow')}</div>
     <output role="status" hidden></output>`
    root.querySelector('.close-hq').ariaLabel='Back to menu'
    drawYard(root.querySelector('canvas'),p,theme)
    root.querySelector('.hq-main').scrollTop=scroll
    if(message){
      const out=root.querySelector('output')
      out.textContent=message;out.hidden=false
      setTimeout(()=>{out.hidden=true},1900)
      message=''
    }
  }
  function update(msg){
    message=save()?msg:'Storage unavailable · session only'
    draw(true)
  }
  root.onsubmit=e=>{
    e.preventDefault()
    const next=yardName(root.querySelector('input').value)
    if(!next){message='Enter a yard name';draw();return}
    p.name=next;update('Yard renamed')
  }
  root.onclick=e=>{
    const key=e.target.closest('[data-hq]')?.dataset.hq
    if(!key)return
    const [action,value]=key.split('-'),i=Number(value)
    switch(action){
      case 'crane':runCrane(root,p,save,()=>draw(true));return
      case 'exit':exit();return
      case 'race':if(offRoad(p)){page=1;draw()}else drive();return
      case 'tab':page=i;moving=-1;break
      case 'shop':case 'crusher':page=0;selected=action==='shop'?3:1;break
      case 'site':
        if(page!==3){page=0;selected=i;break}
        if(moving===-1){moving=i;break}
        if(moving===i){moving=-1;break}
        p.order=p.order.map(n=>n===moving?i:n===i?moving:n)
        moving=-1;update('Buildings swapped');return
      case 'paint':p.colour=i;update('Site colours saved');return
      case 'build':{
        const previous=rank(p)
        if(upgrade(p,'buildings',selected))update(rank(p)>previous?'HQ promoted · +£100 and 10 scrap':facilities[selected]+' upgraded')
        return
      }
      case 'part':if(upgrade(p,'parts',i))update(parts[i]+' upgraded');return
      case 'fix':case 'repair':
        if(repair(p,action==='fix'?i:-1)){
          update('Repair complete')
          if(action==='fix'&&root.querySelector('details'))root.querySelector('details').open=true
        }
        return
      case 'patch':if(patch(p))update('Patched up · ready to race');return
      case 'strip':{
        const gain=dismantle(p,i)
        if(gain)update('Recovered '+gain+' scrap')
        return
      }
    }
    draw()
  }
  return tab=>{page=tab;moving=-1;root.hidden=false;draw()}
}
