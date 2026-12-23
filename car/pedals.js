// Keep native touch identifiers separate from the parallel Pointer Events
// stream. Only one owns a given contact, even if iOS cancels pointer capture.
export function connectPedals(active,unlock,pause){
  const controls=['gas','brake'].map(id=>document.getElementById(id))
  const down=new Map()
  const touchEvents='ontouchstart' in window
  function held(id){return [...down.values()].includes(id)}
  function refresh(){
    for(const el of controls)el.classList.toggle('down',held(el.id))
  }
  function reset(){down.clear();refresh()}
  function lift(key){if(down.delete(key))refresh()}
  function press(key,id){down.set(key,id);refresh()}
  function check(key,x,y){
    const id=down.get(key)
    if(!id)return
    const rect=document.getElementById(id).getBoundingClientRect()
    if(x<rect.left-5||x>rect.right+5||y<rect.top-5||y>rect.bottom+5)lift(key)
  }
  const block=e=>{if(e.cancelable)e.preventDefault()}
  const race=document.getElementById('race')
  for(const type of ['contextmenu','selectstart','dragstart','gesturestart']){
    race.addEventListener(type,e=>{if(active())block(e)},{passive:false})
  }
  for(const el of controls){
    const g=el.querySelector('canvas').getContext('2d')
    g.font='900 48px monospace';g.textAlign='center'
    g.fillStyle='#0005';g.fillText(el.id.toUpperCase(),120,49)
    g.fillStyle='#fff';g.fillText(el.id.toUpperCase(),120,45)
    if(touchEvents)el.addEventListener('touchstart',e=>{
      if(!active())return
      block(e)
      for(const t of e.changedTouches)press('t'+t.identifier,el.id)
      unlock()
    },{passive:false})
    el.onpointerdown=e=>{
      if(!active()||e.button!==0||(e.pointerType==='touch'&&touchEvents))return
      block(e)
      try{el.setPointerCapture(e.pointerId)}catch{}
      press(e.pointerId,el.id);unlock()
    }
    el.onlostpointercapture=e=>lift(e.pointerId)
  }
  // Reconcile against the actual contacts, including touchend delivered
  // elsewhere and system cancellations with an empty changedTouches list.
  function touches(e){
    const live=new Set()
    for(const t of e.touches){
      const key='t'+t.identifier
      live.add(key);check(key,t.clientX,t.clientY)
    }
    for(const key of down.keys())if(typeof key==='string'&&key.startsWith('t')&&!live.has(key))lift(key)
    if(active()&&controls.includes(e.target)){
      block(e)
      if(e.type==='touchend')unlock()
    }
  }
  if(touchEvents)for(const type of ['touchstart','touchmove','touchend','touchcancel']){
    window.addEventListener(type,touches,{capture:true,passive:false})
  }
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>lift(e.pointerId),true)
  window.addEventListener('pointermove',e=>{
    if(!e.buttons)lift(e.pointerId)
    else check(e.pointerId,e.clientX,e.clientY)
  },true)
  const keys={ArrowUp:'gas',KeyW:'gas',Space:'gas',ArrowDown:'brake',KeyS:'brake'}
  window.onkeydown=e=>{
    if(!active())return
    if(e.code==='Escape'||e.code==='KeyP'){block(e);pause();return}
    if(keys[e.code]){block(e);if(!e.repeat){press(e.code,keys[e.code]);unlock()}}
  }
  window.onkeyup=e=>lift(e.code)
  return {held,release:reset}
}
