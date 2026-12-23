// Six rear-to-side views of the Falcon RS. Paint once per livery, then blit.
const sheet=new Image()
sheet.src='./falcon.webp'
const views=[
  // heading, crop, door panel centre, panel width, slope, light centres
  [0,128,144,257,254,0,0,0,0,49,209,166],
  [16,615,144,298,254,265,125,11,-1,42,200,165],
  [35,1087,144,374,254,311,120,24,-.61,39,190,165],
  [50,52,655,410,254,329,126,31,-.48,36,175,165],
  [68,535,655,447,254,336,133,41,-.29,36,150,157],
  [88,1034,662,479,240,317,145,50,-.06,28,75,143]
]
const palettes=[[1,.78,.08],[1,.16,.12],[.10,.40,1],[.09,.89,.70]]
const cache=[]
function livery(paint){
  if(cache[paint])return cache[paint]
  if(!sheet.naturalWidth)return
  const c=document.createElement('canvas')
  c.width=768;c.height=512
  const ctx=c.getContext('2d')
  ctx.drawImage(sheet,0,0,c.width,c.height)
  const pixels=ctx.getImageData(0,0,c.width,c.height),d=pixels.data
  for(let i=0;i<d.length;i+=4){
    if(d[i+3]<125){d[i+3]=0;continue}
    const r=d[i],g=d[i+1],b=d[i+2]
    if(paint&&r>b*1.25&&g>b*1.15&&g>r*.34&&r>g){
      for(let k=0;k<3;k++)d[i+k]=b+(r-b)*palettes[paint][k]*(.55+.58*g/r)
    }
  }
  ctx.putImageData(pixels,0,0)
  cache[paint]=c
  return c
}
sheet.onload=()=>palettes.forEach((_,i)=>livery(i))
export function drawCar(g,x,y,angle,z,c,portrait){
  const sprite=livery(c.paint)
  if(!sprite){
    g.fillStyle=['#ffd024','#f33','#347dff','#48ddbb'][c.paint]
    g.fillRect(x-z,y-z*1.4,z*2,z*2)
    return
  }
  const a=Math.atan2(Math.sin(angle),Math.cos(angle))
  const degrees=Math.abs(a)*180/Math.PI
  // Keep the same facing near a boundary instead of flickering between frames.
  const nearest=views.reduce((v,n)=>Math.abs(n[0]-degrees)<Math.abs(v[0]-degrees)?n:v)
  if(!c.facing||Math.abs(c.facing[0]-degrees)>Math.abs(nearest[0]-degrees)+5)c.facing=nearest
  const view=c.facing
  const [yaw,sx,sy,w,h,dx,dy,dw,slope,left,right,ly]=view
  const sc=z*.0114,flip=a<0?-1:1
  const width=w*sc,height=h*sc
  // Soft contact shadow and a longer afternoon shadow.
  g.fillStyle='#111a32a0'
  g.beginPath();g.ellipse(x-z*.76,y+z*.34,width*.56,z*.82,-.20*flip,0,2*Math.PI);g.fill()
  g.fillStyle='#101522c0'
  g.beginPath();g.ellipse(x,y+z*.22,width*.48,z*.65,-.25*flip,0,2*Math.PI);g.fill()
  g.save();g.translate(x,y-.52*z);g.scale(flip*sc,sc)
  g.rotate(Math.max(-.102,Math.min(.102,(degrees-yaw)*.006)))
  g.translate(-w/2,-h/2)
  g.drawImage(sprite,sx/2,sy/2,w/2,h/2,0,0,w,h)
  if(dw>13){
    g.save();g.translate(dx,dy);g.transform(flip,slope*flip,0,1,0,0)
    g.fillStyle='#101625';g.font='900 44px Arial';g.textAlign='center'
    g.fillText(String(c.num),0,16,dw*.94);g.restore()
  }
  if(c.braking&&degrees<85){
    for(const lamp of [left,right]){
      g.fillStyle='#ff331b66';g.fillRect(lamp-30,ly-18,60,36)
      g.fillStyle='#ff542a';g.fillRect(lamp-21,ly-10,42,20)
      g.fillStyle='#ffef99';g.fillRect(lamp-14,ly-6,28,12)
    }
  }
  g.restore()
  if(!c.i){
    const top=y-z*.52-height*.55-4
    for(const [size,col] of [[.55,'#111423'],[.41,'#fffef2']]){
      const r=Math.max(14,z)*size
      g.fillStyle=col;g.beginPath();g.moveTo(x-r,top-r);g.lineTo(x+r,top-r);g.lineTo(x,top);g.fill()
    }
  }
}
