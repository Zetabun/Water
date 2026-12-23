// Draw the touring saloon from its current heading so the roof, glazing and wing
// remain upright through both right and left turns. Coordinates in local metres.
const paints=[
  ['#ffd024','#bd6a05','#ffef83','#78420f'],
  ['#ff4437','#b41c25','#ff9878','#710c26'],
  ['#347dff','#1644b0','#8fcaff','#182468'],
  ['#48ddbb','#118779','#bdfff0','#15445b']
]
export function drawCar(g,x,y,angle,z,tilt,c,t,p){
  if(x<-70||x>g.canvas.width+70||y<-70||y>g.canvas.height+70)return
  const drift=c.slide?Math.sin(Math.min(1,c.slide)*3)*c.wide*.32:0
  const a=angle+drift, co=Math.cos(a),si=Math.sin(a)
  const [body,side,shine,dark]=paints[c.paint],ink='#101322',white='#fffbe2'
  const upgrade=!c.i&&p.levels[2]>1
  const project=([u,v,h=0])=>[Math.round(x+z*(u*co-v*si)),Math.round(y+z*((u*si+v*co)*tilt-h*.85))]
  const poly=(col,...points)=>{
    g.fillStyle=col;g.beginPath()
    for(const point of points)g.lineTo(...project(point))
    g.closePath();g.fill()
  }
  const flat=(col,l,b,r,f,h)=>poly(col,[l,b,h],[r,b,h],[r,f,h],[l,f,h])
  const band=(col,u,v,w,d,h,k)=>poly(col,[u,v,h],[w,d,h],[w,d,k],[u,v,k])
  g.fillStyle='#0d102666'
  g.beginPath();g.ellipse(x-z*.46,y+z*.24,1.68*z,3.05*z*tilt,a,0,Math.PI*2);g.fill()
  flat('#151326d0',-1.3,-2.42,1.22,2.66,0)
  if(c.slide){
    for(let j=0;j<16;j++){
      const f=(j/16+t*2)%1
      const [X,Y]=project([j%2?1:-1,2+f*4,.3+f])
      g.fillStyle='rgba(238,239,241,'+((1-f)*.62)+')'
      g.fillRect(X-z*f*.75,Y-z*f*.6,z*(.5+f),z*(.4+f))
    }
  }
  const s=si>0?1:-1, rear=co>=0, b=rear?2.55:-2.55
  band(ink,1.21*s,-2.55,1.21*s,2.55,.05,1.11)
  band(side,1.22*s,-2.52,1.22*s,2.52,.23,1.13)
  band(shine,1.23*s,-2.48,1.23*s,2.48,.92,1)
  band(dark,1.23*s,-2.46,1.23*s,2.46,.27,.39)
  band(white,1.24*s,-1,1.24*s,.32,.34,1)
  for(const v of [-1.68,1.66]){
    const [X,Y]=project([1.24*s,v,.46])
    for(const [size,col] of [[.55,ink],[.39,upgrade?'#ffcb3a':'#ddddef'],[.28,'#626576'],[.14,white]]){
      g.fillStyle=col;g.beginPath();g.ellipse(X,Y,z*size*Math.max(.22,Math.abs(si)),z*size,0,0,Math.PI*2);g.fill()
    }
  }
  band(ink,-1.2,b,1.2,b,.13,1.11)
  band(side,-1.18,b,1.18,b,.24,.99)
  band(body,-1.17,b,1.17,b,.36,.52)
  band(dark,-1.12,b,1.12,b,.53,.58)
  band(ink,-.26,b,.26,b,.24,1.07)
  band('#f3b424',-.38,b,.38,b,.52,.72)
  if(!rear)band(ink,-.6,b,.6,b,.64,1)
  for(const sign of [-1,1]){
    band(ink,sign*.48,b,sign*1.19,b,.66,1.08)
    band(rear?(c.braking?'#ff3a17':'#b31f27'):white,sign*.53,b,sign*1.14,b,.72,1)
    band(rear?(c.braking?'#fffbb9':'#fc6245'):'#b6dbf6',sign*.58,b,sign*1.1,b,.86,.94)
    if(c.braking&&rear){
      const [X,Y]=project([sign*.82,b,.9])
      g.fillStyle='#ff351d65';g.fillRect(X-z*.46,Y-z*.23,z*.92,z*.51)
    }
  }
  flat(body,-1.2,-2.55,1.2,2.55,1.12)
  flat(shine,-1.2,-2.54,-1.06,2.51,1.13)
  flat(ink,-.25,-2.55,.25,2.55,1.13)
  flat(shine,-1.1,-2.51,1.1,-2.44,1.15)
  const edge=1.1*s,roof=.94*s
  poly(ink,[edge,-1.36,1.13],[roof,-.73,1.92],[roof,.79,1.92],[edge,1.76,1.13])
  poly('#414c6a',[edge,-1.1,1.21],[roof,-.61,1.81],[roof,-.17,1.81],[edge,-.16,1.21])
  poly('#435372',[edge,0,1.21],[roof,0,1.81],[roof,.65,1.81],[edge,1.42,1.21])
  band('#d54329',1.245*s,.35,1.245*s,1.1,.43,.62)
  band('#eee8d6',1.246*s,.35,1.246*s,1.12,.61,.73)
  flat(ink,1.43*s,-1,1.1*s,-.74,1.25)
  const v=rear?1.78:-1.36,q=rear?.8:-.73
  poly(ink,[-1.1,v,1.13],[1.1,v,1.13],[.95,q,1.92],[-.95,q,1.92])
  poly('#364464',[-.97,v,1.19],[.96,v,1.19],[.82,q,1.84],[-.82,q,1.84])
  poly('#627899',[-.8,v,1.19],[-.53,v,1.19],[.12,q,1.84],[-.14,q,1.84])
  flat(body,-.96,-.75,.96,.82,1.93)
  flat(shine,-.96,-.75,-.82,.82,1.94)
  flat(ink,-.25,-.75,.25,.82,1.94)
  flat(shine,-.95,-.75,.95,-.68,1.95)
  const [X,Y]=project([0,0,1.96])
  g.save();g.translate(X,Y);g.rotate(a);g.fillStyle=white;g.fillRect(-z*.57,-z*.42,z*1.14,z*.84)
  g.font='bold '+Math.max(6,Math.round(z*.72))+'px monospace';g.textAlign='center';g.fillStyle=ink
  g.fillText(c.num,0,z*.24);g.restore()
  if(rear){
    for(const u of [-.86,.86])band(ink,u,2.25,u+.1,2.25,1.12,1.62)
    const h=!c.i&&p.levels[4]>1?1.76:1.62
    flat(ink,-1.29,2.03,1.29,2.5,h)
    flat('#52586b',-1.29,2.03,1.29,2.12,h)
    band(ink,-1.29,2.5,1.29,2.5,h-.15,h)
  }
  if(!c.i){
    const Y=y-z*3.38-3
    for(const [size,col] of [[9,ink],[6,white]]){
      g.fillStyle=col;g.beginPath();g.moveTo(x-size,Y-size);g.lineTo(x+size,Y-size);g.lineTo(x,Y+size*.45);g.fill()
    }
  }
}
