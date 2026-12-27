import {sole} from './shoe'
import {random,items,creamSpots,type Mark} from './model'
import {local,type Ctx} from './role'
const unit=(x:number)=>Math.max(0,Math.min(1,x))
export function shape(c:Ctx,d:string,color:string,edge='#421432',n=4){
 const p=new Path2D(d);c.fillStyle=color;c.fill(p);if(n){c.strokeStyle=edge;c.lineWidth=n;c.stroke(p)}
}
export function dot(c:Ctx,x:number,y:number,r:number,color:string,h=r){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,h,0,0,2*Math.PI);c.fill()
}
export function icon(c:Ctx,img:HTMLImageElement,i:number,size:number){
 const w=img.width/3
 c.drawImage(img,i%3*w+1,Math.floor(i/3)*w+1,w-2,w-2,-size/2,-size/2,size,size)
}
export function paint(c:Ctx,m:Mark,p:number,img:HTMLImageElement){
 const r=random(m.seed)
 c.save();c.translate(m.u*1024+m.offsetX,m.v*1536+m.offsetY);c.lineJoin='round';c.lineCap='round'
 const {item,dir,part}=m
 const wet=(color:string,outline:string,reach:number)=>{
  c.save();c.scale(.86+.23*r(),.85+.25*r())
  shape(c,'M-49 -13Q-84 -65 -41 -42Q-15 -30 -16 -61Q-14 -78 2 -59Q22 -18 42 -46C73 -73 57 -31 64 -26Q112 -4 51 6Q33 14 44 35Q56 69 23 44Q10 36 -17 45Q-62 54 -49 31Q-35 12 -79 18Q-100 9 -49 -13Z',color,outline,3)
  for(let i=0;i<3;i++){
   const x=i*28-30,h=reach*(.46+r()*.55)*p+24
   c.save();c.translate(x,0)
   shape(c,`M-10 26Q-4 40 -7 ${h}Q0 ${h+21} 7 ${h}Q4 35 15 22`,color,outline,2)
   dot(c,-2,h,2,'#fff9d9',4);c.restore()
  }
  for(let i=0;i<9;i++){const a=r()*6.28,d=62+r()*48;dot(c,Math.cos(a)*d,Math.sin(a)*d,2+r()*6,color)}
  c.restore()
 }
 if(item==='egg'){
  wet('#ffe899de','#a44f2c',part==='glasses'?58:95)
  dot(c,0,5,40,'#9d400d',35);dot(c,0,3,38,'#ff8c00',35);dot(c,-4,-3,33,'#ffcd08',29)
  dot(c,-13,-13,12,'#fffdd2',7);dot(c,-24,0,4,'#fff')
  c.scale(dir,1);shape(c,'M35 31L46 17L52 32L64 23L63 39L77 32Q63 72 35 52Z','#ffefd8','#853520',3)
  shape(c,'M-68 -26Q-75 -57 -38 -63L-35 -45L-48 -50L-49 -36Z','#fff6db','#853520',3)
 }
 if(item==='shoe'){
  c.rotate(dir*.51);c.scale(dir,1);sole(c,180)
 }else if(item==='slap'){
  c.rotate(-dir*.34);c.scale(dir,1)
  const color=part==='robe'||part==='knee'?'#ffeab8bb':'#d41b40a8'
  dot(c,0,15,40,color,37)
  for(let i=0;i<4;i++){c.save();c.translate(i*22-33,-44+(i===3?15:0));c.rotate((i-1.5)*.15);dot(c,0,0,9,color,31-(i===3?8:0));c.restore()}
  c.rotate(-.58);dot(c,-50,-19,12,color,31)
 }else if(item==='leaf'||item==='banana'){
  const leaf=item==='leaf'
  c.rotate(dir*(Math.sin(p*9)*(1-p)*.93+(leaf?1.96:.48)))
  c.translate(0,leaf?-36:42)
  icon(c,img,items.indexOf(item),leaf?(part==='hair'?186:147):183)
  c.strokeStyle=leaf?'#d7ed72':'#ffe38e';c.lineWidth=3
  c.beginPath();c.moveTo(-4,40);c.quadraticCurveTo(1,71,-18,97);c.stroke()
 }else if(item==='tomato'){
  c.scale(p<.23?1.4-p*1.7:1,1)
  wet('#ec3718e8','#981328',part==='hair'?35:85)
  for(let i=0;i<12;i++){
   c.save();c.translate(r()*94-47,r()*76-38);c.rotate(r()*6);dot(c,0,0,6,'#ffda71',3);c.restore()
  }
  shape(c,'M-50 -21Q-9 -72 18 -31L2 -17Q-7 -44 -50 -21','#fa582d','#981327')
  shape(c,'M5 -26L-4 -53L12 -43L43 -57L28 -34L48 -18L21 -24L13 -8Z','#80a21d','#394411',2)
  if(m.combo){dot(c,4,-21,28,'#ffedae');dot(c,3,-38,20,'#da1433');dot(c,-5,-44,6,'#fff')}
 }else if(item==='ink'){
  c.save();c.rotate(m.angle);c.scale(1.15,.86)
  shape(c,'M-79 -24Q-43 -30 -65 -63Q-14 -20 8 -32Q47 -62 28 -27Q76 -38 114 -74Q93 -41 54 -14Q103 -38 126 -25Q57 -6 124 16C77 15 84 5 41 18Q84 47 103 66Q52 38 7 39Q-22 68 -41 27Q-99 44 -64 7L-108 13Q-48 -11 -79 -24Z','#191327','#0b0921',3)
  for(let i=0;i<15;i++){
   const a=r()*2-1,d=78+r()*60
   dot(c,d*Math.cos(a),d*Math.sin(a),2+5*r(),'#170c25')
  }
  shape(c,'M-66 -18Q-36 -13 75 -30Q18 -17 -66 -18M-57 -12L20 -20L-18 -12Z','#fff3bf99','#fff',0)
  c.restore()
  for(let i=0;i<3;i++){
   const x=-36+i*44+r()*14,h=(47+r()*85)*p,w=3+r()*8,k=(r()-.5)*39
   c.save();c.translate(x,3)
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(k,32*p,-k/2,h*.62,k*.6,h)
   c.strokeStyle='#140f21';c.lineWidth=w;c.stroke()
   dot(c,k*.6,h,w*.8,'#140f21',w)
   if(part==='robe'||part==='knee'){
    c.beginPath();c.moveTo(k*.25,h*.48);c.quadraticCurveTo(-12,h*.69,-22,h*.74);c.lineWidth=2.5;c.stroke()
   }
   c.restore()
  }
  if(m.combo){
   c.rotate(.65);shape(c,'M0 75Q-82 -7 0 -94Q86 -12 0 75','#1a371a','#a1d233')
   c.strokeStyle='#c6ee67';c.lineWidth=4;c.beginPath();c.moveTo(0,75);c.lineTo(0,-82)
   for(let j=-38;j<65;j+=22){c.moveTo(-28,j-23);c.lineTo(0,j);c.lineTo(30,j-23)}c.stroke()
  }
 }else if(item==='pie'){
  const cream=creamSpots(m,local)
  if(cream){
   c.translate(-m.u*1024-m.offsetX,-m.v*1536-m.offsetY)
   c.save();c.translate(cream.browX,cream.browY)
   c.rotate(m.u>.5?-.18:.18)
   for(let i=-3;i<=3;i++){
    dot(c,i*20,5,24,'#deb07c',18);dot(c,i*20,1,24,'#fffae0',17)
   }
   c.restore();c.translate(cream.lipX,cream.lipY)
   for(const flip of [-1,1]){
    c.save();c.scale(flip,1)
    shape(c,'M-6 4Q12 -23 51 -6Q81 15 92 -8C95 36 34 34 17 23L8 50Q3 47 0 21Z','#fff7de','#dca668',3)
    dot(c,34,-1,17,'white',7);c.restore()
   }
  }else for(let i=-4;i<=4;i++){
   const y=-19+Math.abs(i)*6
   dot(c,i*18,y,28,'#ecc39a');dot(c,i*18,y-6,27,'#fffbe6');dot(c,i*18,y-22,9,'#fff')
  }
 }else if(item==='flour'){
  if(m.combo){
   wet('#eabb78','#9e582d',56)
   for(let i=0;i<22;i++)dot(c,r()*89-45,r()*86-45,2+r()*7,'#fff1c6')
  }
  for(let i=0;i<96;i++){const a=r()*6.28,d=r()*110;dot(c,d*Math.cos(a),d*Math.sin(a),1+r()*(part==='hair'?13:8),'#fff9e2bc')}
  if(p<1){c.globalAlpha=(1-p)*.8;for(let i=0;i<15;i++)dot(c,r()*240-120,r()*180-78-p*130,35+r()*39,'#fff7de')}
 }else if(item==='stamp'){
  c.rotate(-dir*(.16+r()*.21));c.scale(.83+.17*p,.83+.17*p)
  c.fillStyle='#ffffdbc9';c.fillRect(-60,-38,120,76)
  c.strokeStyle='#ab0e23';c.lineWidth=8;c.strokeRect(-59,-37,118,74)
  c.fillStyle='#bb1228';c.font='1000 48px "PingFang SC",sans-serif';c.textAlign='center';c.fillText(m.stamp||'嘴硬',0,16,100)
  for(let i=0;i<38;i++)dot(c,r()*121-60,r()*79-39,r()*2.5,'#ffedae94')
  if(p<.37){c.translate(0,-49-p*45);c.rotate(-.34);icon(c,img,8,169)}
 }
 c.restore()
}
export function burst(c:Ctx,m:Mark,t:number){
 const r=random(m.seed)
 c.save();c.translate(m.u*1024+m.offsetX,m.v*1536+m.offsetY);c.globalAlpha=Math.max(0,1-t)
 if(m.combo||m.item==='slap'||m.item==='shoe'||m.item==='kick'||m.item==='stamp'){
  for(let j=0;j<8;j++){
   const angle=j*.7854+r()*.22
   const radius=62+(110+r()*58)*t
   c.save();c.rotate(angle);c.translate(radius,0)
   c.scale((m.combo?1.3:.94)*(1-t*.68),.7)
   shape(c,'M0 0L63 -12L44 0L58 11Z',j%2?'#ffbb19':'#fff9b0','#661135',3)
   c.restore()
  }
 }
 for(let i=0;i<12;i++){
  const a=i*2.4,v=(75+135*r())*t
  c.save();c.translate(Math.cos(a)*v,Math.sin(a)*v+100*t*t);c.rotate(a+t*3)
  if(m.item==='egg'&&i%3===0)shape(c,'M-15 -7L-3 -15L10 -4L12 10L-9 7Z','#fff9d1','#8c4411',2)
  else dot(c,0,0,3+r()*8,['#ffda2d','#fff6b7','#a7e435','#ff4d18','#241343','#fffcd8','#fffde6','#ffe974','#e63327','#ffb82e','#66eeff'][items.indexOf(m.item)])
  c.restore()
 }
 c.restore()
}

// 纸托从前景剥落。接触瞬间仍与飞行末帧同大，挤压后才受重力下坠。
export function pieFall(c:Ctx,m:Mark,ms:number,tools:HTMLImageElement){
 const u=unit(ms/485)
 c.save();c.translate(m.u*1024,m.v*1536+630*u*u)
 c.rotate(m.dir*u*u*1.36);c.scale(1+.15*Math.sin(u*Math.PI),Math.max(.26,1-3.1*u))
 c.globalAlpha=unit((1-u)*3.7)
 if(u<.32)icon(c,tools,5,212)
 else {
  shape(c,'M-92 -46Q-7 -14 91 -45L64 53Q11 80 -60 53Z','#9aabcc','#291533',7)
  for(let x=-68;x<=68;x+=17){c.strokeStyle='#536088';c.lineWidth=5;c.beginPath();c.moveTo(x,-19);c.lineTo(x*.77,39);c.stroke()}
  dot(c,0,-46,93,'#ffefc8',25)
 }
 c.restore()
}

// 两枚漫画鸡蛋先挤紧，再沿同一锯齿断面崩开。蛋壳旋转，蛋黄滞后下坠。
export function crackEggs(c:Ctx,x:number,y:number,t:number){
 const pop=unit(t/.19),v=unit((t-.14)/.86)
 c.save();c.translate(x,y);c.globalAlpha=unit((1-t)*3.6)
 c.lineJoin='round'
 const s=.62+.38*pop+.16*Math.sin(pop*Math.PI)
 c.scale(s,s)
 c.save();c.scale(1-v*.4,1-v*.4)
 shape(c,'M-122 -82L-58 -62L-48 -104L-5 -71L45 -111L57 -61L128 -78L98 -31L159 -8L102 11L133 64L66 53L58 102L13 75L-23 103L-50 58L-129 72L-95 18L-154 -5L-95 -25Z','#fa4a22','#43112b',8)
 shape(c,'M-99 -56L-38 -31L-14 -71L12 -39L81 -66L62 -23L116 0L64 17L92 54L32 35L-10 76L-34 38L-92 57L-69 13L-116 -2L-68 -16Z','#ffdb35','#fff18b',4)
 c.restore()
 for(const d of [-1,1]){
  c.save();c.scale(d,1)
  c.translate(40+v*91,134*v*v-58*v);c.rotate(.17+.54*v)
  c.save();c.translate(11*v,-(115+14*d)*v+69*v*v);c.rotate(v*(1.9+d*.35))
  shape(c,'M-35 -4Q-28 -58 0 -58Q25 -58 35 -4L16 -14L6 2L-9 -15L-21 -3Z','#fff9de','#4e1a30',5)
  shape(c,'M-31 -8Q-27 -40 -9 -51Q-21 -36 -21 -13L-26 -7Z','#f5cc8e','',0)
  dot(c,10,-35,6,'#fff',9)
  c.restore()
  c.save();c.translate(0,74*v*v+18*v);c.rotate(-.93*v)
  shape(c,'M-35 -4L-21 -3L-9 -15L6 2L16 -14L35 -4C44 65 -46 60 -35 -4Z','#ffecb6','#4e1a30',5)
  shape(c,'M-30 15Q0 31 31 10Q11 56 -16 34Z','#efb362','',0)
  c.restore()
  if(v>0){
   c.translate(-24*v,(190+d*21)*v*v-8*v)
   dot(c,0,-4,24,'#6e2520',22);dot(c,0,-4,20,'#eb6507',18);dot(c,-2,-8,17,'#ffbc0b',13)
   dot(c,-6,-12,7,'#fffbd9',5);dot(c,5,-8,3,'#fffbd9')
   for(let j=0;j<3;j++)dot(c,(42+30*j)*v,-15-(32+54*j)*v,6-j,'#fff8b5')
  }
  c.restore()
 }
 c.restore()
}
