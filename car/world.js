import {point,track,corners,clamp,wrap,bend,guide} from './core.js'
import {drawCar} from './saloon.js'
const scale=8, ox=152, oy=87, TAU=2*Math.PI
let ground,items=[],seed=27
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const atlas=new Image()
atlas.src='./paddock.webp'
function add(s,d,id,w,h=w){items.push({...point(s,d),id,w,h,s})}
function bake(){
  ground=document.createElement('canvas')
  ground.width=550*scale;ground.height=388*scale
  const g=ground.getContext('2d',{alpha:false})
  // Two repeating textures keep the whole course in one mobile-sized bitmap.
  function texture(base,tones,count){
    const tile=document.createElement('canvas')
    tile.width=tile.height=384
    const t=tile.getContext('2d')
    t.fillStyle=base;t.fillRect(0,0,384,384)
    for(let i=0;i<count;i++){
      t.fillStyle=tones[i%tones.length]
      t.fillRect(rand()*384|0,rand()*384|0,1+(rand()*4|0),1+(rand()*2|0))
    }
    return g.createPattern(tile,'repeat')
  }
  g.fillStyle=texture('#90ae48',['#789c40','#7c9f42','#afc254','#b8ca5e','#94b84b','#96b149','#ddd774'],12500)
  g.fillRect(0,0,ground.width,ground.height)
  const asphalt=texture('#535462',['#595968','#494c5b','#626171','#545562','#515261'],16000)
  g.translate(ox*scale,oy*scale)
  function line(d,w,color,from=0,to=track,delta=.85){
    g.beginPath()
    for(let s=from;s<to+delta;s+=delta){
      const p=point(Math.min(to,s),d)
      g.lineTo(p.x*scale,p.y*scale)
    }
    g.strokeStyle=color;g.lineWidth=w*scale;g.stroke()
  }
  g.lineJoin='round'
  line(0,19,'#a7ae5c');line(0,17.4,'#b9a576');line(0,16.5,'#434550')
  line(0,15.9,asphalt)
  for(const dir of [-1,1]){
    line(dir*7.58,.21,'#f9f3da')
    line(dir*7.24,.09,'#383d4e')
    line(dir*12,.68,'#536436')
    for(let s=0;s<track;s+=3.7){
      const pos=point(s,dir*12)
      g.fillStyle='#323539';g.fillRect(pos.x*scale-2,pos.y*scale-2,5,5)
    }
    for(const c of corners){
      line(dir*8.12,.92,'#f3e9d6',c.entry-14,c.endS+10)
      for(let s=c.entry-14;s<c.endS+10;s+=4)line(dir*8.12,.92,'#d73b37',s,s+2)
      line(dir*8.55,.12,'#34313770',c.entry-14,c.endS+10)
      for(let j=0;j<15;j++){
        const offset=rand()*8-4
        line(offset,.1+rand()*.19,'#1419351a',c.entry-rand()*48,c.endS+rand()*22)
      }
    }
    for(let s=-32;s<track-32;s+=11){
      if(dir<0&&s>0&&s<38)continue
      const p=point(s,dir*(16+rand()*6))
      if(rand()<.46)add(s,dir*15.3,rand()<.6?4:6,4.2)
      if(rand()<.58)add(s,dir*(21+rand()*4),[1,2,3,4,5][Math.floor(rand()*5)],6.7)
      if(rand()<.22)add(s,dir*18,7,6.5,9)
      if(rand()<.25)add(s,dir*22,8,11,12)
      for(let i=0;i<3;i++){
        const w=9+rand()*9
        add(s+rand()*12,dir*(28+rand()*26),rand()>.28?0:8,w,w*1.12)
      }
      g.fillStyle='#354d3e22'
      g.beginPath();g.arc(p.x*scale,p.y*scale,rand()*36,0,TAU);g.fill()
    }
  }
  // Parked spectators and staff on the home straight.
  add(12,-17,3,7.3);add(21,-18,2,8);add(32,-16,5,5.6);add(5,-18,7,7,9)
  for(const c of corners){
    for(const n of [100,50]){
      add(c.gate-n,-c.dir*9.9,'board',3.15,2.15)
      items.at(-1).text=String(n)
    }
    for(let s=c.entry+4;s<c.endS;s+=16){
      add(s,-c.dir*10,'sign',4,2)
      items.at(-1).dir=c.dir
    }
  }
  // Suppress infield objects that would cross the opposite side of a tight turn.
  const route=Array.from({length:Math.ceil(track/2)},(_,i)=>point(i*2))
  items=items.filter(item=>typeof item.id==='string'||!route.some(p=>
    (p.x-item.x)**2+(p.y-item.y)**2<(9+item.w*.72)**2))
  const p=point(0)
  g.save();g.translate(p.x*scale,p.y*scale)
  for(let j=0;j<3;j++)for(let k=-15;k<15;k++){
    g.fillStyle=(j+k)%2?'#fcf8e1':'#1a1926'
    g.fillRect(j*4,k*4,4,4)
  }
  g.restore()
  for(let i=0;i<4;i++){
    const s=8-i*8
    const offset=[-1.65,1.65,-4.95,4.95][i]
    for(const side of [-1,1])line(offset+side*1.45,.13,'#eeeee2',s+1,s+3.2)
    const p=point(s+3.2,offset)
    g.fillStyle='#eeeee2';g.fillRect(p.x*scale,p.y*scale-12,1.2,24)
  }
}
export function map(canvas,race){
  const g=canvas.getContext('2d')
  g.clearRect(0,0,canvas.width,canvas.height)
  g.save();g.scale(canvas.width/440,canvas.height/244);g.translate(88,21)
  g.lineJoin='round';g.beginPath()
  for(let s=0;s<track;s+=2){const p=point(s);g.lineTo(p.x,p.y)}
  g.closePath()
  for(const [w,col] of [[20,'#0b0e19'],[10,'#e0e6ee']]){
    g.strokeStyle=col;g.lineWidth=w;g.stroke()
  }
  const p=point(0)
  g.fillStyle='#ffc822';g.fillRect(p.x-4,-14,8,28)
  if(race)for(const c of [...race.cars].reverse()){
    const p=point(c.s);g.fillStyle=c.i?'#ff6954':'#ffdb18'
    g.beginPath();g.arc(p.x,p.y,c.i?12:17,0,TAU);g.lineWidth=5;g.strokeStyle='#161526';g.fill();g.stroke()
  }
  g.restore()
}
function board(g,item,z){
  const {x,y,w,h,id,text,dir}=item
  const a=Math.max(w*z,id==='board'?24:30),b=a*h/w
  g.save();g.translate(Math.round(x),Math.round(y));g.scale(a/36,b/19)
  g.fillStyle='#28242b';g.fillRect(-12,-6,2,7);g.fillRect(10,-6,2,7)
  g.fillRect(-18,-23,36,20)
  if(id==='board'){
    g.fillStyle='#ffffee';g.fillRect(-17,-22,34,17)
    g.fillStyle='#131724';g.font='bold 15px monospace';g.textAlign='center';g.fillText(text,0,-8)
  }else{
    g.scale(dir,1);g.fillStyle='#ffcc2b';g.fillRect(-18,-23,2,20)
    g.fillStyle='#fff'
    for(const x of [-13,-3,7]){
      g.beginPath();g.moveTo(x,-21);g.lineTo(x+5,-21);g.lineTo(x+10,-13);g.lineTo(x+5,-5);g.lineTo(x,-5);g.lineTo(x+5,-13);g.fill()
    }
  }
  g.restore()
}
export function render(canvas,r,profile){
  if(!ground)bake()
  const g=canvas.getContext('2d',{alpha:false}), w=canvas.width,h=canvas.height
  const me=r.cars[0],base=point(me.s), portrait=h>w
  const z=Math.min(w/(portrait?30:42),h/(portrait?48:22))/(1+me.v*.0028)
  const tilt=portrait?.78:.61
  const angle=base.a+bend(point(me.s+14).a-base.a)*.5+Math.PI/2-(portrait?.22:.66)
  const co=Math.cos(angle),si=Math.sin(angle)
  const cx=w*(portrait?.46:.36),cy=h*(portrait?.62:.63)
  function screen(p){
    const dx=p.x-base.x,dy=p.y-base.y
    return {x:cx+z*(dx*co+dy*si),y:cy+z*tilt*(-dx*si+dy*co)}
  }
  g.imageSmoothingEnabled=false
  g.save();g.translate(cx,cy);g.scale(z/scale,z*tilt/scale);g.rotate(-angle)
  g.drawImage(ground,-(base.x+ox)*scale,-(base.y+oy)*scale)
  g.restore()
  let draw=[]
  for(const item of items){
    const p=screen(item)
    if(p.x<-item.w*z||p.y<0||p.x>w+item.w*z||p.y>h+item.h*z)continue
    draw.push({...item,...p})
  }
  // Armco has screen-space height even on the hairpin.
  for(const side of [-1,1]){
    let last
    for(let s=Math.floor(me.s/2)*2-72;s<=me.s+102;s+=2){
      const p=screen(point(s,12*side))
      if(last&&p.x>-60&&p.x<w+60&&p.y>-30&&p.y<h+50){
        g.lineWidth=Math.max(1,z*.24)
        for(const [height,color] of [[.06,'#3c493d'],[.24,'#343847'],[.38,'#a5acb2'],[.58,'#595d66'],[.75,'#d7d7ca']]){
          g.strokeStyle=color;g.beginPath();g.moveTo(last.x,last.y-z*height);g.lineTo(p.x,p.y-z*height);g.stroke()
        }
      }
      last=p
    }
  }
  for(const c of r.cars){
    const p=point(c.s,c.offset)
    const pos=screen(p)
    if(c.finish&&c.i)continue
    draw.push({...pos,car:c,a:p.a-angle+Math.PI/2})
  }
  draw.sort((a,b)=>Number(!!a.car)-Number(!!b.car)||a.y-b.y)
  for(const it of draw){
    const {x,y,id,car}=it
    if(car) drawCar(g,x,y,it.a,z,tilt,car,r.time,profile)
    else if(typeof id==='string')board(g,it,z)
    else if(atlas.naturalWidth){
      const size=it.w*z
      g.fillStyle='#17244155'
      g.beginPath();g.ellipse(x-size*.15,y,size*.46,size*.155,0,0,TAU);g.fill()
      const cell=atlas.width/3
      g.drawImage(atlas,id%3*cell,Math.floor(id/3)*cell,cell,cell,Math.round(x-size*.5),Math.round(y-it.h*z*.93),Math.round(size),Math.round(it.h*z))
    }
  }
}
