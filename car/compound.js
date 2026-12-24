// The yard is a static illustrated map. Redraw only when a player edits it.
export const plots=[[192,135],[519,135],[192,332],[519,332]]
export function drawYard(canvas,profile,accent){
  const g=canvas.getContext('2d')
  g.scale(2,2)
  let seed=488
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  function rect(col,x,y,w,h){g.fillStyle=col;g.fillRect(x,y,w,h)}
  function line(col,w,...pts){
    g.beginPath();g.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1])
    g.strokeStyle=col;g.lineWidth=w;g.stroke()
  }
  function poly(col,...pts){
    g.beginPath();g.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1])
    g.closePath();g.fillStyle=col;g.fill()
  }
  function oval(col,x,y,rx,ry){
    g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*Math.PI);g.fill()
  }
  function block(x,y,w,h,d,front,top,side='#363432'){
    rect(front,x,y-h,w,h)
    poly(side,x+w,y,x+w+d,y-d*.58,x+w+d,y-h-d*.58,x+w,y-h)
    poly(top,x,y-h,x+d,y-h-d*.58,x+w+d,y-h-d*.58,x+w,y-h)
    line('#fff3',1.4,x,y-h,x+w,y-h,x+w+d,y-h-d*.58)
  }
  function tyres(x,y,n){
    oval('#17171488',x+6,y+1,18,6)
    for(let i=0;i<n;i++){
      oval('#121719',x,y,11,5);y-=5
      oval('#373738',x,y,11,5);oval('#101313',x,y,5,2.6)
    }
  }
  function container(x,y,w,col){
    block(x,y,w,27,19,col,'#b59872')
    for(let j=x+3;j<x+w;j+=6)rect('#160f0c55',j,y-26,2,25)
    rect('#ffffff91',x+w-15,y-23,9,4)
  }
  function car(x,y,col){
    oval('#171514aa',x+3,y+1,39,9)
    block(x-31,y,59,11,15,col,col)
    block(x-19,y-10,30,10,11,'#283237',col)
    rect('#87969a',x-17,y-19,26,5)
    for(const side of [-1,1]){
      oval('#111416',x+18*side,y,7,7)
      oval('#706c5e',x+18*side,y,3,3)
    }
    rect('#fff1ad',x+23,y-9,5,4)
  }
  const dirt=g.createLinearGradient(0,0,0,456)
  dirt.addColorStop(0,'#a48a68');dirt.addColorStop(1,'#655544')
  rect(dirt,0,0,720,456)
  for(let i=0;i<6200;i++){
    const x=rand()*720,y=rand()*456
    rect(rand()>.48?'#fff5c220':'#27201a30',x,y,rand()*6,rand()*2)
  }
  for(let i=0;i<14;i++){
    const x=328+rand()*85
    line('#271a141d',4,x-20,456,x+15,244,x-28,0)
    line('#34251b22',4,0,236+rand()*36,720,238+rand()*36)
  }
  for(let j=0;j<720;j+=53)container(j-20,26,52,['#863f26','#515658','#876042'][j%3])
  for(let x=4;x<720;x+=28){
    rect('#332820',x,12,3,32);rect('#ab9c83',x,11,3,3)
  }
  for(let i=0;i<4;i++)line('#282420',1,0,15+6*i,720,15+6*i)
  for(let i=0;i<36;i++){
    const x=i%2?rand()*51:670+rand()*50,y=40+i*11
    block(x,y,22+rand()*28,13,13,['#775339','#464341','#6f3928'][i%3],'#82766a')
    tyres(x+7,y,1+Math.floor(rand()*4))
  }
  for(const y of [242,439])for(let x=87;x<660;x+=36)rect('#e0c67b80',x,y,16,2)
  for(const [slot,[x,y]] of plots.entries()){
    const kind=profile.order[slot],level=profile.buildings[kind]
    g.save();g.translate(x,y)
    poly('#37291f66',-119,29,-57,-50,165,-50,115,31)
    poly('#827665',-124,24,-64,-59,151,-59,109,24)
    line('#d6bc7f',2,-119,20,-62,-56,145,-56,104,20,-119,20)
    for(let i=-111;i<103;i+=14)line('#312b26',5,i,17,i+5,11)
    poly('#221b1a91',-86,6,15,-62,160,-63,103,6)
    if(level>0)container(53,-24,49,'#904a2d')
    if(kind===1){
      // A working hydraulic press, with an articulated crane at higher tiers.
      block(-76,6,126,20,39,'#52352a','#b78445')
      block(-73,-15,115,6,31,'#14191b','#565452')
      car(-24,-22,'#b74529')
      for(const j of [-77,32]){
        block(j,2,15,79,24,accent,'#e8cf9e')
        rect('#352d29',j+4,-64,6,30)
      }
      block(-80,-65,132,14,22,'#4a4e4d','#a7a69a')
      for(const j of [-42,-1])block(j,-47,11,19,6,'#dad9c6','#afa794')
      block(-58,-40,89,8,21,accent,'#555148')
      for(let i=0;i<level+1;i++)block(56,-i*12,37,11,18,'#863f2a','#af6e47')
      if(level>1){
        line('#262721',14,91,-24,77,-98,10,-102)
        line(accent,9,91,-24,77,-98,10,-102)
        line('#242526',2,12,-101,12,-84)
        oval('#2b2e2f',12,-83,10,4)
      }
    }else{
      const w=kind===2?111:148,h=49+level*6
      const left=-86,top=-h,roof=kind===2?'#b89777':kind===3?'#89948d':'#a68a69'
      block(left,4,w,h,53,'#5e5950',roof)
      for(let i=left+3;i<left+w;i+=6)rect('#1c191829',i,top+6,2,h-2)
      for(let i=left+2;i<left+w;i+=8)line('#382d2655',2,i,top+3,i+53,top-28)
      rect(accent,left,top+4,w,7)
      if(kind===2){
        rect('#242426',-77,-36,24,39)
        for(let i=0;i<3;i++){
          rect('#151717',-46+21*i,-34,19,22)
          rect('#f7cf89',-44+21*i,-32,15,15)
        }
        line('#292929',3,-40,top-12,-40,-102)
        poly(accent,-40,-102,-2,-96,-40,-87)
        container(30,6,54,'#813c28')
      }else{
        for(let i=0;i<2;i++){
          const dx=-77+i*68
          rect('#15181a',dx,-34,60,38)
          rect('#969487',dx,-34,60,i?25:9)
          for(let j=-33;j<(i?-10:-25);j+=4)rect('#333737',dx,j,60,1)
          rect('#efc67c',dx+11,-40,36,3)
        }
        if(kind===0)car(-52,5,accent)
        else{
          block(-75,0,40,17,8,'#a83d25','#b4ad91')
          for(let j=1;j<4;j++)rect('#4b2820',-73,-j*4,36,1)
          tyres(-20,1,5)
        }
      }
      if(level>=1)block(-48,top-6,30,15,19,'#53544f','#dad0b9')
      if(level>=2)for(const i of [0,1,2]){
        const x=-5+i*22
        poly('#283f50',x,top-3,x+27,top-19,x+46,top-19,x+19,top-3)
        line('#a9c8d2',1,x+10,top-3,x+37,top-19)
      }
      if(level===3)block(-34,top+5,27,22,5,accent,'#f7d9a3')
    }
    tyres(-98,12,2+level);tyres(93,12,3)
    if(level===3)for(let j=0;j<3;j++)rect('#ffe5a6',-113+96*j,11,20,3)
    g.restore()
  }
  car(354,247,accent)
  for(const x of [81,625]){
    rect('#201b15',x,204,4,65);rect('#34383b',x-12,197,30,11)
    rect('#fff2b1',x-9,199,24,5)
  }
  const shade=g.createRadialGradient(360,215,125,360,215,425)
  shade.addColorStop(0,'#100d0a00');shade.addColorStop(1,'#100e0a99')
  rect(shade,0,0,720,456)
}

// A tappable truck appears in the lane when a delivery is ready. Its load
// uses the colour of the next salvage job and disappears when the lot clears.
export const wreckPaint=['#ef9733','#d55338','#3889cf','#6b747f','#3c9e88']
export function deliveryTruck(p){
  if(!p.loads&&!p.stock.length)return ''
  const colour=wreckPaint[p.stock[0]||0]
  return `<button class="tow" data-hq="crane" aria-label="Process delivery with the crane">
    <svg viewBox="0 0 180 92" aria-hidden="true" stroke="none">
      <ellipse fill="#140e0a99" cx="91" cy="75" rx="85" ry="10"/>
      <path fill="#191d22" d="M5 57h163v15H5z"/>
      <path fill="var(--accent)" d="M117 24h34l10 25 13 3v16h-57z"/>
      <path fill="#1f2a33" d="M121 29h27l8 19h-35z"/>
      <path fill="#738793" d="M123 30h22l5 6h-27z"/>
      <path fill="#fff19a" d="M166 55h8v7h-8z"/>
      <path fill="#9d8266" d="M5 54h114v7H5z"/>
      <path fill="${colour}" d="M13 48V35l20-5 13-14h24l19 15 18 4v13z"/>
      <path fill="#22282b" d="M37 30l12-11h19l13 12z"/>
      ${[[31,48,9],[87,48,9],[27,71,11],[53,71,11],[143,71,11]].map(([x,y,r])=>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="#13161b"/><circle cx="${x}" cy="${y}" r="4" fill="#968d84"/>`).join('')}
      <rect x="122" y="17" width="14" height="7" fill="#ff9900"/><circle class="beacon" cx="129" cy="20" r="11" fill="#ffe376aa"/>
    </svg></button>`
}
