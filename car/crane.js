import {craneYield,crushLoad,paints} from './career.js?v=9'
import {wreckPaint} from './compound.js?v=9'
import {numbers} from './yard-physics.js?v=9'

// Distances are in the logical 720 × 360 yard. A press stops the trolley
// at its visible location. Only transfer ownership once the press closes.
export function runCrane(root,p,save,done){
  const panel=document.createElement('dialog')
  panel.className='crane'
  panel.innerHTML='<div class="crane-bar"><h2>Magnet crane</h2><b></b><button aria-label="Return to yard">×</button></div>'+
    '<canvas width="1440" height="720" aria-label="Moving overhead crane, wreck on the left, crusher on the right"></canvas>'+
    '<div class="crane-actions"><span role="status"></span><button class="yellow"></button></div>'
  root.append(panel)
  const canvas=panel.querySelector('canvas'),g=canvas.getContext('2d')
  g.scale(2,2)
  const hint=panel.querySelector('span'),go=panel.querySelector('.yellow'),pay=panel.querySelector('b')
  const paint=paints[p.colour],bin=563,range=35+p.buildings[1]*3
  let frame,last,x,direction,phase,step,source,load,model,number,reward
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  function poly(c,...pts){
    g.fillStyle=c;g.beginPath()
    for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1])
    g.closePath();g.fill()
  }
  function disc(x,y,r,c){
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()
  }
  function label(x,y,txt,size,c){
    g.textAlign='center';g.font='italic 800 '+size+'px Grid, sans-serif'
    g.fillStyle=c;g.fillText(txt,x,y)
  }
  function safety(x,y,w){
    rect(x,y,w,14,'#191f22')
    for(let a=x;a<=x+w-24;a+=24)poly(paint,a,y+14,a+10,y,a+22,y,a+12,y+14)
  }
  function shell(x,y,colour,number,scale=1){
    g.save();g.translate(x,y);g.scale(1,scale)
    poly('#252a2c',-63,-6,-64,-28,-36,-34,-18,-53,13,-49,35,-31,60,-27,64,-11,53,-5)
    poly(colour,-61,-9,-62,-26,-34,-32,-15,-50,12,-47,33,-29,58,-26,63,-12,49,-8)
    poly('#1b2931',-26,-32,-14,-46,-4,-45,-4,-32,0,-32,0,-45,11,-44,28,-30)
    poly('#fff5d165',-60,-26,-35,-31,34,-29,58,-26,27,-25,-41,-26)
    poly('#692f22',-58,-11,-53,-19,-39,-13,-22,-21,-15,-9,4,-8)
    rect(53,-23,9,6,'#ffdb93');rect(-62,-24,8,7,'#c5351c')
    for(const a of [-39,38]){
      disc(a,-10,13,'#16181c');disc(a,-10,7,'#655f58');disc(a,-10,4,'#343538')
    }

    if(number){rect(-11,-27,26,18,'#efe2c2');label(2,-12,number,17,'#19191c')}
    g.restore()
  }
  function background(){
    const sky=g.createLinearGradient(0,0,0,240)
    sky.addColorStop(0,'#697f8b');sky.addColorStop(1,'#ffd595')
    rect(0,0,720,360,sky)
    disc(394,165,53,'#ffdf9a');disc(394,165,45,'#fff2cb')
    for(const x of [68,99,302,622]){
      rect(x,70+x%59,16,150,'#796d66');rect(x-3,68+x%59,22,8,'#584f4b')
      rect(x,89+x%59,16,7,'#e6ceac')
    }
    for(let a=0;a<720;a+=82){
      const y=161+(a%37)
      poly('#545354',a,260,a,y,a+82,y-32,a+82,260)
      for(let j=0;j<6;j++)rect(a+6+j*12,y+4,8,13,'#cda478')
    }
    rect(0,226,720,134,'#3b3a38')
    for(let i=0;i<20;i++){
      const y=287-38*Math.floor(i/7)
      shell((i%7)*118+Math.sin(i)*28,y,['#a74e32','#767967','#456271'][i%3],0,.74)
    }
    rect(0,178,720,147,'#181c23a6')
    rect(0,296,720,64,'#524942')
    for(let i=0;i<320;i++)rect(i*197%720,297+i*73%62,i%12+1,2,i%2?'#29272474':'#99867063')
    for(const a of [16,680]){
      rect(a,0,24,328,'#20252b');rect(a,0,6,328,'#675a4c')
      for(let y=34;y<310;y+=38)poly('#51483d',a,y,a+24,y+30,a+24,y+39,a,y+9)
      rect(a-10,308,44,22,'#1c1d1e');safety(a-8,309,40)
    }
    rect(0,0,720,34,'#1b2126');rect(0,6,720,19,paint)
    rect(0,11,720,13,'#16141248')
    for(let a=15;a<720;a+=56)disc(a,15,3,'#342c26')
    rect(bin-115,238,230,94,'#15191e')
    rect(bin-107,248,214,66,'#332e2e')
    for(const s of [-1,1]){
      rect(bin+s*103-11,204,22,116,'#6d6962')
      rect(bin+s*103-8,204,7,110,'#bbb3a2')
    }
    rect(bin-111,303,222,32,'#21262a')
    label(bin,327,'CRUSHER   /   LV '+p.buildings[1],22,'#f4d499')
    return canvasSnapshot()
  }
  function canvasSnapshot(){
    const copy=document.createElement('canvas')
    copy.width=canvas.width;copy.height=canvas.height
    copy.getContext('2d').drawImage(canvas,0,0)
    return copy
  }
  const back=background()
  function set(next,msg,action){
    phase=next;step=0;hint.textContent=msg;go.disabled=!action
    go.textContent=action||'Working…'
    if(action&&panel.open)go.focus({preventScroll:true})
  }
  function begin(){
    reward=craneYield(p);number=numbers[p.stock[0]]||'X'
    model=wreckPaint[p.stock[0]||0]
    pay.textContent=reward?'+'+reward+' scrap':'Practice'
    source=150+Math.random()*134
    x=85;direction=1;load=false
    set('seek','Line up with the wreck on the left.','Lower magnet')
  }
  function act(){
    if(phase==='seek')set('lift','Lowering magnet…')
    else if(phase==='carry')set('fall','Releasing wreck…')
    else if(phase==='done')begin()
  }
  function move(dt){
    step+=dt
    if(phase==='seek'||phase==='carry'){
      x+=direction*dt*(load?159:189)
      if(x>=636||x<=84){x=Math.max(84,Math.min(x,636));direction*=-1}
    }else if(phase==='lift'){
      if(step>=.42)load=Math.abs(x-source)<=43
      if(step>=.84){
        if(load){direction=1;set('carry','Drop it over the striped crusher.','Release')}
        else set('seek','Missed! Wait for the green light.','Try again')
      }
    }else if(phase==='fall'&&step>=.45){
      if(Math.abs(x-bin)<=range)set('press','Crushing…')
      else{load=false;set('seek','Missed the crusher. Try another lift.','Lower magnet')}
    }else if(phase==='press'&&step>=.72){
      const gain=crushLoad(p)
      const msg=gain?'Recovered '+gain+' scrap.'+(save()?'':' Session only.'):'Practice complete! Finish a race for a delivery.'
      set('done',msg,craneYield(p)?'Next load':'Practise')
    }
  }
  function draw(){
    g.drawImage(back,0,0,720,360)
    const down=phase==='lift'?1-Math.abs(1-step/.42):0
    const height=100+down*153
    const press=phase==='press'?Math.min(1,step*2.8):phase==='done'?1:0
    const ready=phase==='seek'?Math.abs(x-source)<=43:phase==='carry'&&Math.abs(x-bin)<=range
    const active=phase==='seek'||phase==='carry',light=ready?'#77ffc3':paint
    rect(source-70,305,140,6,'#13181a')
    if(!load)shell(source,306,model,number)
    else if(phase==='fall')shell(x,153+139*(step/.45)**2,model,number)
    else if(press||phase==='press')shell(bin,292,model,number,1-press*.78)
    else shell(x+(source-x)*down,height+53,model,number)
    // A two-piece hydraulic jaw opens above the receiving bay.
    for(const s of [-1,1]){
      const w=20+press*90,a=bin+(s===1?110-w:-110)
      rect(a,214+press*49,w,20,'#21242a')
      rect(a,215+press*49,w,5,'#857d6a')
    }
    safety(bin-116,291,232)
    if(phase==='press')for(let i=0;i<24;i++){
      const t=step-.24-(i%5)*.03
      if(t>0)rect(bin+Math.sin(i*12)*t*367,274-t*(i%7*39+164)+540*t*t,5,4,'#ffe16e')
    }
    if(active){
      const target=load?bin:source
      rect(target-(load?range:43),238,load?range*2:86,4,light)
      poly(light,target-12,216,target+12,216,target,233)
      g.fillStyle=ready?'#78ffc329':'#ffe59617';g.fillRect(x-16,height,32,239-height)
      for(let y=height;y<230;y+=15)rect(x-1,y,3,8,light)
    }
    for(const d of [-12,12])rect(x+d-2,25,4,height-38,'#1e2223')
    rect(x-43,1,86,42,'#151d23');safety(x-36,20,72)
    for(const d of [-28,28])disc(x+d,11,6,'#746959')
    rect(x-23,height-30,46,21,'#27292a')
    rect(x-40,height-19,80,19,'#191e22');rect(x-36,height-17,72,8,light)
    disc(x,height-28,8,light)
  }
  function tick(now){
    if(!panel.open)return
    const delta=Math.max(0,Math.min(.05,(now-last)/1000))
    last=now;move(delta);draw()
    if(phase!=='done')frame=requestAnimationFrame(tick)
  }
  function press(){
    const stopped=phase==='done'
    act()
    if(stopped){last=performance.now();frame=requestAnimationFrame(tick)}
  }
  go.onclick=press
  canvas.onclick=press
  panel.querySelector('.crane-bar button').onclick=()=>panel.close()
  panel.onclose=()=>{cancelAnimationFrame(frame);panel.remove();done()}
  begin();panel.showModal();go.focus({preventScroll:true})
  last=performance.now();frame=requestAnimationFrame(tick)
}
