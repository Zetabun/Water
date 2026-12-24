// All artwork uses integer pixels in a 320 by 176 world.
import {zone,levels} from './model.js'
const ink='#122039', navy='#223752', shadow='#3a5170', steel='#86acbb', snow='#fff4cd', white='#fffcee', red='#e44a39', rust='#983240', orange='#ff883e', gold='#ffc648', pine='#123d46', teal='#23b5a1'
let c,seed
const rnd=n=>{seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)}
function r(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),Math.round(w),Math.round(h))}
function line(x,y,X,Y,col,w=1){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))))
 for(let i=0;i<=n;i++)r(x+(X-x)*i/n,y+(Y-y)*i/n,w,w,col)
}
function oval(x,y,a,b,col){
 for(let i=-b;i<=b;i++){
 let j=Math.round(a*Math.sqrt(1-i*i/(b*b)))
 r(x-j,y+i,j*2+1,1,col)
 }
}
function box(x,y,w,h,col,hi=white){
 r(x,y,w,h,ink);r(x+1,y+1,w-2,h-2,col);r(x+1,y+1,w-2,1,hi)
}
function star(x,y,col=white){r(x-2,y,5,1,col);r(x,y-2,1,5,col)}
const colours=[
 ['#3983cc','#76daf4','#ffdc9c','#fff1c5','#e3a395','#86a9b1','#397d83','#153f56','#51e6ce','#137fac','#103866'],
 ['#564392','#ff926d','#ffdc82','#ffe2ad','#d96869','#b16977','#754870','#392f55','#ffa669','#994771','#34285b'],
 ['#167fa6','#58e7e1','#ffecbd','#fff8dd','#ffada1','#66aeac','#307989','#25435d','#6effcc','#038a9f','#17336c'],
 ['#4973b5','#99cbed','#ffe2ee','#fcffff','#afc4ef','#91abd3','#627ba4','#364971','#c4faff','#518ec5','#1b3464'],
 ['#191747','#643882','#ff9989','#ffcca2','#a05081','#764378','#4a3668','#25264e','#fc949a','#5c4b99','#13274e'],
 ['#3c283e','#cf3943','#ffb142','#ffdf73','#b03b49','#8f354d','#57283c','#301f39','#ffb52c','#bd3445','#431937'],
 ['#0b1243','#35267e','#69d2d8','#9cbbfc','#6658ad','#494b92','#32396e','#171e49','#69dfec','#4748af','#120f41'],
 ['#825abe','#ffb37c','#fff0a0','#fffde3','#ef8b87','#cb8795','#8a5573','#4e335a','#ffe280','#cf657e','#442451']
]
function grad(y,h,a,b){
 let g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);r(0,y,320,h,g)
}
function cloud(x,y,k,p){
 let shapes=[]
 for(let i=0;i<k;i++){
 let a=3+rnd(10),h=rnd(5)+Math.floor(10*Math.sin(i*Math.PI/k))
 shapes.push([x+i*6,y-h,a,a])
 }
 for(let j=0;j<2;j++){
 let col=p[j?3:4]
 for(let [u,v,a,b] of shapes){
 oval(u,v-j*3,a,b,col);r(u-a,v-j*3,a*2,y-v,col)
 }
 r(x-12,y-j*3,k*6+16,2,col)
 }
 for(let i=0;i<10;i++)r(x+rnd(k*7)-10,y+2+rnd(5),2+rnd(12),1,p[3])
}
function tree(x,y,h,a,b){
 r(x,y-h,1,h,a)
 for(let j=0;j<3;j++){
 let w=Math.floor(h*(.11+j*.045))
 for(let i=0;i<=w;i++){
 r(x-i,y-h+2*i+j*w,i*2+1,2,a)
 r(x+i*.25,y-h+2*i+j*w,Math.ceil(i*.8),1,b)
 }
 }
}
function house(x,y,col){
 box(x,y-12,18,13,col,snow);r(x+12,y-17,3,6,ink)
 for(let i=0;i<6;i++){r(x+3-i,y-17+i,12+2*i,2,ink);r(x+4-i,y-17+i,10+2*i,1,i%2?red:orange)}
 box(x+3,y-8,5,9,navy,shadow);box(x+10,y-8,5,5,gold)
}
function lighthouse(x,y){
 for(let j=0;j<40;j++){
 let w=5+Math.floor(j/11)
 r(x-w,y-40+j,w*2+1,1,ink)
 let stripe=(j>6&&j<15)||(j>23&&j<32)
 r(x-w+1,y-40+j,w*2-1,1,stripe?red:snow)
 r(x-w+1,y-40+j,3,1,stripe?rust:'#948fa2')
 r(x+w-2,y-40+j,2,1,stripe?orange:white)
 }
 for(let i=0;i<3;i++)box(x,y-35+i*13,3,5,navy,gold)
 box(x-6,y-51,13,11,navy,red);r(x-4,y-49,9,6,gold);r(x-1,y-49,4,6,white)
 r(x-8,y-42,17,3,ink);r(x-7,y-42,15,1,orange)
 r(x,y-61,1,10,ink);r(x+1,y-60,6,3,red)
 for(let i=0;i<6;i++){r(x-i-1,y-57+i,3+i*2,1,ink);r(x-i+1,y-57+i,i*2,1,red)}
 r(x-7,y-52,15,1,ink)
}
function background(s,z){
 let p=colours[z];seed=773+z*4
 grad(0,56,p[0],p[1]);grad(56,41,p[1],p[2])
 if(z>=4)for(let i=0;i<80;i++)r(rnd(320),rnd(50),1,1,p[3])
 for(let j=5;j>=1;j--){c.globalAlpha=.055;oval(224,49,16+j*5,16+j*5,white)}
 c.globalAlpha=1;oval(224,49,17,17,'#fffcc7')
 if(z===6)oval(217,44,16,16,p[1])
 cloud(6,46,15,p);cloud(93,58,9,p);cloud(268,39,15,p);cloud(251,70,8,p);cloud(158,72,7,p)
 for(let i=0;i<38;i++)r(rnd(320),53+rnd(35),3+rnd(25),1,p[3])
 for(let k=0;k<2;k++){
 let y=70
 for(let x=0;x<320;x++){
 let target=92-Math.pow(Math.abs(x-177)/177,1.4)*(33-k*14)+Math.sin(x/17+k)*5+Math.sin(x/6)*2
 y+=(target-y)*.31+rnd(3)-1
 r(x,y,1,98-y,p[5+k])
 if(z===3&&y<70)r(x,y,1,4,p[3])
 if(k&&rnd(4)===0)tree(x,y+2,4+rnd(7),p[6],p[6])
 }
 }
 grad(95,27,p[8],p[9]);grad(122,54,p[9],p[10]);r(0,95,320,1,p[3])
 for(let j=0;j<370;j++){
 let x=rnd(320),y=96+rnd(80)
 c.globalAlpha=.12+rnd(5)*.054
 r(x,y,1+rnd(13),1,rnd(2)?p[8]:p[10])
 }
 c.globalAlpha=1
 for(let k=0;k<2;k++){
 c.save();if(k){c.translate(320,0);c.scale(-1,1)}
 let width=k?50:86,base=k?100:108
 for(let x=0;x<width;x++){
 let y=Math.floor(base-3-(width-x)*.36-3*Math.sin(x/8)-rnd(3))
 r(x,y,1,base-y,p[7])
 r(x,y-1,1,3,z===3?white:'#65ab62')
 if(rnd(6)===0)r(x,y+3,rnd(5)+1,rnd(base-y-2),p[6])
 if(x<width-10&&rnd(4)===0)tree(x,y,9+rnd(26),p[7],z===3?snow:p[6])
 c.globalAlpha=.33;r(x,base,1,3+rnd(9),p[7]);c.globalAlpha=1
 }
 for(let i=0;i<15;i++)r(rnd(width+4),base+rnd(4),1+rnd(11),1,p[8])
 c.restore()
 }
 lighthouse(43,88);house(54,96,'#cf7743')
 for(let i=0;i<10;i++)tree(rnd(32),98,12+rnd(30),pine,z===3?snow:'#246b59')
 if(s.lv[3])house(269,101,teal)
 if(s.lv[5])house(289,97,steel)
 if(s.lv[7]){line(280,86,280,57,ink,2);line(270,62,288,51,ink,2);r(278,54,5,5,gold)}
 if(s.lv[9]){box(308,62,7,32,rust);r(308,70,7,4,snow)}
 if(s.lv[0]){
 for(let i=0;i<5;i++){box(3+i*18,104,5,22,'#794343',snow);r(5+i*18,109,2,14,'#b05d37')}
 box(0,109,83,7,'#a85b3a','#ffbd62');r(0,112,82,1,'#653847')
 for(let i=0;i<4;i++)box(10+i*13,98,12,11,'#b66531',gold)
 if(s.lv[4]){line(72,107,72,69,ink,5);line(72,71,100,60,ink,5);line(73,71,100,60,gold,2);line(76,85,93,63,ink,2);r(100,63,1,30,ink);box(96,92,9,8,orange)}
 }
}
function boat(x,y,t,s){
 c.save();c.translate(x,y)
 // bow faces left, winch to starboard
 let paint=[red,'#168990','#7653b7',orange][s.cycle%4]
 for(let j=0;j<17;j++){
 let u=j<4?0:Math.floor((j-3)*.9),w=88-u-Math.floor(j*.4)
 r(u,j,w,1,ink);if(j>0&&j<15)r(u+2,j,w-4,1,j<3?snow:j<9?paint:j<12?rust:navy)
 }
 r(4,4,48,1,orange);r(16,11,40,1,'#731e36');r(58,12,19,1,steel)
 for(let i of [18,26,34]){box(i,5,4,4,ink,shadow);r(i+1,6,2,2,steel)}
 for(let i of [45,72]){oval(i,6,5,6,ink);oval(i,6,3,4,shadow);oval(i,6,2,3,ink);r(i,0,1,3,snow)}
 line(8,-1,8,-10,ink,2);line(8,-9,20,-6,ink)
 box(44,-32,10,29,rust,red);r(46,-28,6,6,snow);r(46,-21,5,13,paint);box(42,-34,14,5,navy,shadow)
 box(18,-17,42,17,snow);r(19,-5,40,5,'#df9860')
 box(21,-28,24,13,snow);box(18,-30,29,4,paint,orange)
 for(let i=0;i<3;i++){box(22+i*7,-25,7,9,navy,teal);r(23+i*7,-24,2,5,steel)}
 box(25,-13,9,13,'#ae5b39',gold);box(27,-11,5,5,navy,steel)
 box(37,-13,8,7,navy,steel)
 oval(52,-9,5,5,ink);oval(52,-9,4,4,red);r(48,-10,9,2,white);r(51,-13,2,9,white);oval(52,-9,2,2,ink)
 line(31,-31,31,-49,ink,2);line(25,-38,40,-38,navy,2);line(20,-31,31,-43,ink);r(31,-50,2,2,gold)
 for(let i=0;i<14;i++)r(33+i,-47+Math.round(Math.sin(i*.47+t*4)),1,6-Math.floor(i/4),i<4?white:paint)
 if(s.lv[2]){box(36,-36,5,6,gold);star(38,-36)}
 line(64,-3,64,-20,ink,6);line(66,-20,95,-39,ink,6);line(67,-19,95,-38,gold,3)
 line(67,-8,88,-31,ink,2);line(62,-30,95,-38,ink)
 box(60,-31,6,25,orange,gold);box(58,-11,13,11,navy,steel);oval(64,-6,3,3,gold)
 oval(97,-36,4,4,ink);oval(97,-36,2,2,orange)
 let h=Math.floor(-9+31*Math.max(0,1-Math.abs((t-lastPull)*4-1)))
 r(97,-32,1,h+33,ink);box(93,h-2,9,6,gold);r(96,h+4,2,4,ink);r(96,h+7,6,2,ink);r(100,h+5,2,2,ink)
 if(t-lastPull<.46){box(91,h+8,13,11,'#b26138',gold);r(95,h+9,3,9,gold)}
 c.restore()
}
let bg,key,lastPull=-5,clock=0
export function splash(){lastPull=clock}
export function draw(canvas,s,time){
 c=canvas.getContext('2d')
 let t=clock=s.reduce?0:time,z=zone(s),p=colours[z],k=[z,...s.lv.map(Boolean)].join()
 if(k!==key){
 key=k;bg=document.createElement('canvas');bg.width=320;bg.height=176
 let ctx=c;c=bg.getContext('2d');background(s,z);c=ctx
 }
 c.drawImage(bg,0,0);seed=354
 for(let i=0;i<155;i++){
 let x=(rnd(320)+t*(1+rnd(7)))%320,y=97+rnd(79)
 c.globalAlpha=.15+.12*Math.sin(i+t*2);r(x,y,2+rnd(11),1,p[8]);c.globalAlpha=1
 }
 for(let i=0;i<66;i++){
 let h=rnd(70),x=221+rnd(14+h)-h/2+Math.sin(t*2+i)*4
 c.globalAlpha=.46+.39*Math.sin(i+t*3);r(x,96+h,1+rnd(11),1,p[3]);c.globalAlpha=1
 }
 for(let i=0;i<6;i++){
 let x=(t*5+i*17+82)%330,y=20+Math.sin(i+t*.6)*7+i*3
 for(let d of [-1,1])line(x,y,x+d*3,y-(Math.sin(t*4+i)>0?2:1),p[7])
 }
 if(s.lv[1])for(let j=0;j<(s.lv[2]?2:1);j++){
 let x=(t*6+241+j*126)%390-32,y=104+j*6+Math.sin(t*2)
 r(x,y,23,3,ink);r(x+2,y+3,18,2,rust);r(x+9,y-16,1,17,ink)
 for(let i=0;i<12;i++)r(x+10,y-15+i,i,1,j?orange:snow)
 r(x-10,y+5,25,1,white)
 }
 if(s.lv[0]){
 let x=65+Math.sin(t*.75)*6
 box(x,96,7,12,teal);box(x-1,91,9,7,'#fbae66',gold);r(x-2,91,12,3,gold);r(x+5,95,1,1,ink)
 }
 if(s.lv[11]){
 for(let j=0;j<3;j++){let a=t+j*2.094;line(301,62,301+16*Math.cos(a),62+16*Math.sin(a),white,3)}
 r(301,63,2,20,ink)
 }
 let x=Math.floor(107+3*Math.sin(t*.7)),y=Math.floor(119+1.5*Math.sin(t*2.5))
 for(let i=0;i<8;i++){
 let f=(t*.53+i/8)%1;c.globalAlpha=.63*(1-f)
 oval(x+49+f*23,y-36-23*f,2+Math.floor(f*6),2+Math.floor(f*5),white);c.globalAlpha=1
 }
 for(let i=0;i<26;i++){
 let a=i%5===0?red:ink
 c.globalAlpha=.45*(1-i/28);r(x+10+Math.sin(i*3+t*3)*5+rnd(10),y+16+i,65-rnd(15),1,a)
 }
 c.globalAlpha=1
 boat(x,y,s.reduce?10:t,s)
 for(let i=0;i<26;i++)r(x+4+rnd(80)+Math.sin(i+t*2)*4,y+15+rnd(4),1+rnd(9),1,i%3?p[8]:white)
 for(let i=0;i<9;i++)if(Math.sin(t*2+i*4)>.4)star(rnd(320),124+rnd(48))
 if(s.rush||s.beacons){c.globalAlpha=.23;for(let i=0;i<200;i++)r(46+i,42-i*.14+Math.sin(t)*i*.1,1,2+.28*i,gold);c.globalAlpha=1;star(44,42)}
}
const cache={}
export function sprite(name){
 if(cache[name])return cache[name]
 let a=document.createElement('canvas');a.width=a.height=24;c=a.getContext('2d')
 if(name==='coin'){
 oval(12,12,10,10,ink);oval(12,12,9,9,'#b25a23');oval(12,11,9,9,gold);oval(12,11,7,7,'#d37524');oval(12,12,6,6,'#fca52b')
 r(11,6,2,11,snow);r(9,8,6,7,gold);r(7,3,6,2,white);star(6,6)
 }else if(['captain','hand','diver'].includes(name)){
 let hat=name==='hand'?gold:teal
 box(2,17,20,9,hat);box(5,6,15,14,'#d47045');r(7,8,12,9,'#ffbf79')
 if(name==='diver'){oval(12,11,10,10,orange);oval(12,11,8,8,ink);oval(12,11,6,6,teal);r(8,8,3,3,snow);r(5,18,14,3,gold)}
 else{
 r(5,10,2,7,rust);r(10,10,2,3,ink);r(17,10,2,3,ink);r(13,13,3,2,red)
 if(name==='captain'){r(6,14,6,5,snow);r(8,16,11,5,snow);r(17,15,3,3,snow);r(12,16,5,1,rust);box(3,1,18,6,snow);r(5,6,17,3,navy);r(12,3,3,3,gold)}
 else{box(5,2,14,7,orange,gold);box(4,6,18,4,gold);r(13,15,4,1,rust)}
 }
 }else if(name==='crate'||name==='chest'){
 box(1,5,22,17,'#ae5927',gold);r(3,8,18,10,'#813d29')
 for(let i=0;i<3;i++)r(4+i*6,7,4,12,'#d47a32')
 r(2,11,20,3,ink);box(9,10,6,6,gold);r(11,12,2,2,ink);star(4,5)
 }else if(name==='hook'||name==='anchor'){
 oval(12,5,5,5,ink);oval(12,5,4,4,gold);oval(12,5,2,2,ink)
 for(let w of [4,2]){
 let i=w===4?0:1,col=i?gold:ink
 r(10+i,8,w,13,col)
 for(let d of (name==='hook'?[1]:[-1,1])){
 line(10+i,19+i,10+i+d*7,15+i,col,w);r(10+i+d*7,12,w,5,col)
 r(8+i+d*7,12,7-i*2,w,col)
 }
 if(name==='anchor')r(5+i,8+i,14-i*2,w,col)
 }
 }else if(['map','book'].includes(name)){
 box(1,4,11,17,snow);box(12,3,11,17,'#edbe72',snow);r(3,6,8,12,'#ffd98e');r(13,5,8,12,snow)
 for(let i=0;i<3;i++){r(4,8+i*3,6,1,'#894942');r(14,7+i*3,5,1,'#894942')}
 if(name==='map'){line(14,10,19,15,red,2);line(19,10,14,15,red,2)}
 }else if(['gear','mill','radar'].includes(name)){
 for(let i=0;i<8;i++){let t=i*Math.PI/4;line(10,10,10+9*Math.cos(t),10+9*Math.sin(t),steel,4)}
 oval(12,12,8,8,snow);oval(12,12,5,5,navy);oval(12,12,3,3,name==='gear'?ink:teal)
 }else if(name==='star'||name==='moon'){
 if(name==='moon'){oval(11,12,9,9,'#99aaff');oval(15,9,8,8,navy);star(17,5)}
 else{for(let a=0;a<5;a++){let t=a*1.257-1.57;line(10,10,10+8*Math.cos(t),10+8*Math.sin(t),gold,5)}oval(12,12,5,5,snow)}
 }else if(name==='sound'||name==='mute'){
 r(2,9,5,7,snow);for(let i=0;i<6;i++)r(6+i,9-i,1,7+i*2,snow)
 if(name==='mute'){line(15,9,20,14,red,2);line(20,9,15,14,red,2)}
 else{r(14,9,2,7,gold);r(18,7,2,11,gold);r(16,5,2,2,gold);r(16,18,2,2,gold)}
 }else if(name==='crane'||name==='light'||name==='forge'||name==='shed'){
 box(4,10,16,12,name==='forge'?rust:orange);box(8,13,8,9,navy)
 for(let i=0;i<9;i++)r(10-i,2+i,4+2*i,2,red)
 if(name==='crane'){line(5,6,20,2,gold,3);r(21,4,1,9,gold)}
 if(name==='light')star(12,10)
 if(name==='forge')oval(12,18,3,3,gold)
 }else if(name.startsWith('item')){
 let n=Number(name.slice(4)),col=[gold,teal,'#f799ba',steel,'#ba99ff',orange,'#8c9bff',snow][Math.floor(n/3)]
 if(n%3===0){for(let i=0;i<18;i++){let w=Math.min(i,17-i,6);r(11-w,i+3,2*w+1,1,col);r(11-w,i+3,w*.7,1,white)}}
 if(n%3===1){oval(12,12,9,9,col);oval(12,12,6,6,navy);line(8,16,15,7,col,2);star(12,12)}
 if(n%3===2){box(5,6,14,15,col);box(8,1,8,6,gold);box(8,10,8,8,navy);star(12,14,col)}
 star(6,6)
 }else {
 let h=['tug','skiff','sail','ice','carrier','sub','sky'].indexOf(name)
 if(h===1||h===2){r(10,2,2,15,gold);for(let i=0;i<11;i++)r(12,i+3,i*.7,1,snow)}
 else{box(12,3,5,10,red);box(5,8,11,8,snow);r(7,10,5,3,teal)}
 for(let j=0;j<7;j++)r(1+j,14+j,22-j*2,1,j>3?navy:[red,orange,gold,steel,teal,gold,'#aa8eed'][h]||red)
 r(1,20,22,2,teal);r(5,20,8,1,white)
 }
 return cache[name]=a.toDataURL()
}
