import {local,surface,type Ctx} from './role'
import {Pig} from './pig'
import {Expression} from './expression'
import type {Mark} from './model'
import {dot,shape} from './paint'

type Point={x:number,y:number}
const clamp=(n:number)=>Math.min(1,Math.max(0,n))
const eyes=local?[[418,554,1],[616,551,.97]]:[[336,521,1.86],[668,518,1.74]]
const tint=['#c75045','#9f3152','#652154']
const dots=new Path2D()
for(let y=-48;y<=84;y+=7)for(let x=-92;x<90;x+=7){
 const p=x+(y%2?3.5:0),r=1+y*.008
 dots.moveTo(p+r,y);dots.arc(p,y,r,0,Math.PI*2)
}
function lid(c:Ctx,i:number,n:number,pulse:number){
 const [x,y,w]=eyes[i]
 c.save();c.translate(x,y);c.rotate(i?-.09:.075)
 c.scale((i?-1:1)*w*(.99+n*.054),w*(1+n*.19+pulse*.24))
 const pad=c.createRadialGradient(-3,1,18,0,3,76)
 pad.addColorStop(0,'#210f2c');pad.addColorStop(.65,['#9f4036','#562041','#24142c'][n-1])
 pad.addColorStop(.83,tint[n-1]+'dd');pad.addColorStop(1,'#96223700')
 c.save();c.scale(1,.65);c.fillStyle=pad;c.fillRect(-80,-76,160,158);c.restore()
 const skin=c.createLinearGradient(0,-22,0,30)
 const colors=[['#80322e','#ff9560','#c44742','#ff9a67','#902936'],['#4c1d38','#f57a6b','#aa3054','#e35960','#6e2544'],['#150f21','#754669','#380f34','#6e355c','#1a1029']][n-1]
 colors.forEach((color,j)=>skin.addColorStop([0,.29,.49,.68,1][j],color))
 const dome=new Path2D('M-56 0C-55 -18 -31 -23 -7 -20C20 -21 48 -14 53 1C50 20 31 29 -3 29C-35 29 -51 17 -56 0Z')
 c.fillStyle=skin;c.fill(dome)
 c.lineWidth=2.6;c.strokeStyle='#4f1928';c.stroke(dome)
 c.save();c.clip(dome);c.fillStyle='#45091f2c';c.fill(dots);c.restore()
 shape(c,'M-64 -8L-48 -3Q-8 12 49 -4L43 0L54 1Q2 19 -53 3L-63 6L-54 0Z','#210e20','',0)
 shape(c,'M-54 11Q-23 33 31 23Q-20 40 -54 11Z','#441128','',0)
 shape(c,'M-42 -10Q-28 -20 -5 -16Q-20 -15 -36 -9Z','#ffdfb1','',0)
 dot(c,-16,15,10,'#ffd7b597',2.3);dot(c,-2,15,3,'#ffe7bbbf',2)
 c.restore()
}
// 以耳根和下颌为固定点。左右曲线绕向相同，和头部轮廓并集后同时用于判定与墨迹裁切。
function cheek(out:Ctx,c:Ctx,side:number,n:number,stretch:number,head:Path2D,jaw:boolean){
 const x=319-stretch*28,y=663+stretch*4
 const p=[314,586,x-20,604,x-38,y+13,x-2,y+58,x+40,y+116,374,780,467,813]
 const a=side?p.map((v,i)=>i%2?v:1032-v):p
 const arc=new Path2D()
 if(side){
  arc.moveTo(a[12],a[13]);arc.bezierCurveTo(a[10],a[11],a[8],a[9],a[6],a[7])
  arc.bezierCurveTo(a[4],a[5],a[2],a[3],a[0],a[1])
 }else{
  arc.moveTo(a[0],a[1]);arc.bezierCurveTo(a[2],a[3],a[4],a[5],a[6],a[7])
  arc.bezierCurveTo(a[8],a[9],a[10],a[11],a[12],a[13])
 }
 const mask=new Path2D(arc)
 if(side)mask.bezierCurveTo(548,562,527,730,565,813)
 else mask.bezierCurveTo(505,730,484,562,314,586)
 mask.closePath();head.addPath(mask)
 c.clearRect(0,0,c.canvas.width,c.canvas.height)
 c.save();c.translate(-122,-564)
 const shadeBase=c.createLinearGradient(0,580,0,814)
 shadeBase.addColorStop(0,'#e1734b');shadeBase.addColorStop(.34,'#ff9661');shadeBase.addColorStop(.7,'#e86549');shadeBase.addColorStop(1,'#903237')
 c.fillStyle=shadeBase;c.fillRect(120,550,370,285)
 const shade=c.createLinearGradient(x-33,0,420,0)
 shade.addColorStop(0,'#ca3a3b');shade.addColorStop(.13,'#fe8655')
 shade.addColorStop(.51,'#ff9863');shade.addColorStop(.71,'#f47b54a8');shade.addColorStop(1,'#f4825800')
 c.fillStyle=shade;c.fillRect(120,560,380,270)
 const hue=c.createRadialGradient(x+68,y,5,x+70,y+7,89+10*n)
 hue.addColorStop(0,['#ff8760','#fb6044','#eb3946'][n-1]);hue.addColorStop(.58,'#e4404187')
 hue.addColorStop(.83,'#8f293e81');hue.addColorStop(1,'#671c2200')
 c.fillStyle=hue;c.fillRect(120,560,380,270)
 const lower=c.createLinearGradient(357,700,313,775)
 lower.addColorStop(0,'#7d173200');lower.addColorStop(.62,'#9e26345e');lower.addColorStop(1,'#58152bba')
 c.fillStyle=lower;c.fillRect(120,560,380,270)
 c.translate(x+65,y)
 c.save();c.rotate(-.46);c.scale(1.06,.84)
 c.fillStyle='#76173340';c.fill(dots)
 shape(c,'M-68 -26Q-53 -69 -4 -60Q-39 -55 -56 -28Z','#ffe9a7','',0)
 dot(c,-54,-17,5,'#fff6dc',4);dot(c,-20,-44,9,'#ffcea8',4)
 c.restore()
 shape(c,'M-68 20Q-48 83 59 91Q-46 98 -68 20Z','#9a24359c','',0)
 for(let j=0;j<n+1;j++)shape(c,`M${-40+j*14} 22l14 -27l-7 25Z`,'#a31737af','',0)
 c.restore()
 c.save();c.translate(-122,-564)
 const fade=c.createLinearGradient(347,718,434,688)
 fade.addColorStop(0,'#fff');fade.addColorStop(.24,'#ffffffef');fade.addColorStop(1,'#fff0')
 c.globalCompositeOperation='destination-in';c.fillStyle=fade;c.fillRect(120,550,380,285);c.restore()
 out.save();out.clip(mask)
 if(side){out.translate(1032,0);out.scale(-1,1)}
 out.drawImage(c.canvas,122,564);out.restore()
 out.save()
 const edge=out.createLinearGradient(0,586,0,816)
 edge.addColorStop(0,'#2c102200');edge.addColorStop(.09,'#2c1022')
 edge.addColorStop(jaw?.64:.928,'#2c1022');edge.addColorStop(jaw?.906:1,'#2c102200')
 out.lineWidth=8;out.strokeStyle=edge;out.stroke(arc);out.restore()
}

export class Reaction{
 eyes=[0,0];cheeks=[0,0]
 readonly pig=new Pig()
 readonly expression=new Expression()
 private skin=surface(388,266)
 private since=[-1e5,-1e5];private lids=[-1e5,-1e5]
 private taught=false;private previous=-1;private streak=0;private last=-1e5
 dizzyAt=-1e5;direction=1
 steamAt=-1e5;private vent=0
 head:Path2D;clear=new Path2D()
 constructor(private base:Path2D){this.head=base;this.mask()}
 private mask(){
  const path=new Path2D();path.rect(-1024,-1536,3072,4608)
  for(const [i,[x,y,w]] of eyes.entries()){
   const n=this.eyes[i],rx=w*(n?59+n*4:53),ry=w*(n?29+n*6:20)
   path.moveTo(x+rx,y);path.ellipse(x,y,rx,ry,0,0,Math.PI*2)
  }
  this.clear=path
 }
 contact(m:Mark,p:Point,pane:boolean,t:number,ear:number,nose:boolean){
  if(ear!==-1){this.streak=0;return false}
  const i=p.x<512?0:1,[x,y,w]=eyes[i]
  const eye=pane||m.layer!=='coat'&&Math.hypot((p.x-x)/(61*w),(p.y-y)/(25*w))<=1
  const face=m.part==='left'||m.part==='right'
  const special=local&&!eye&&m.layer!=='coat'&&this.expression.hit(m,p,t,nose)
  const puff=local&&face&&!eye&&!special&&p.y>578&&p.y<787&&Math.abs(p.x-515)>50
  if(eye){
   this.eyes[i]=Math.min(3,this.eyes[i]+1);this.lids[i]=t;this.mask()
  }
  if(puff){
   this.cheeks[i]=Math.min(3,this.cheeks[i]+((m.power||0)>=.85?2:1));this.since[i]=t
   if(this.cheeks[i]===3&&t-this.steamAt>840){this.vent=i;this.steamAt=t}
  }
  if((m.item==='slap'||m.item==='shoe')&&(face||eye)){
   this.streak=t-this.last<=1500&&i!==this.previous?this.streak+1:1
   this.last=t;this.previous=i
   if(this.streak===3){
    this.streak=0;this.direction=m.dir;this.dizzyAt=t;m.dizzy=true
   }else if(!this.taught){m.hint=true;this.taught=true}
  }else this.streak=0
  return puff
 }
 outline(c:Ctx,t:number,motion:number){
  if(!this.pig.level&&!this.cheeks.some(Boolean))return
  this.head=new Path2D(this.base)
  this.pig.jaw(c,t,motion,this.head)
 }
 draw(c:Ctx,t:number,motion:number){
  const stage=this.pig.level
  if(stage||this.cheeks.some(Boolean)){
   this.cheeks.forEach((n,i)=>{
    if(!n&&!stage)return
    const u=t-this.since[i]
    const bounce=motion*(u<38?-.68: -Math.cos((u-38)*.024)*.68*clamp(1-(u-38)/455)**2)
    const swell=stage?[0,.24,.56,1.24,1.86][stage]:0
    cheek(c,this.skin,i,Math.max(n,Math.ceil(stage*.75)),n+swell+bounce,this.head,stage>=2)
   })
  }
  if(stage>=2){
   // 遮住原图下巴边缘夹带的衣领，弧形暗部接到两侧鼓腮。
   c.save();c.clip(this.head)
   c.save();c.translate(510,819);c.scale(1,.34)
   const chin=c.createRadialGradient(0,0,40,0,0,184)
   chin.addColorStop(0,'#912939');chin.addColorStop(.32,'#a5303af2')
   chin.addColorStop(.74,'#c9423f70');chin.addColorStop(1,'#d8503e00')
   c.fillStyle=chin;c.fillRect(-185,-185,370,370);c.restore()
   shape(c,'M412 789Q492 840 615 789Q508 858 412 789Z','#58112bb0','',0)
   c.restore()
  }
  this.eyes.forEach((n,i)=>{
   if(n)lid(c,i,n,motion*Math.sin(clamp((t-this.lids[i])/230)*Math.PI))
  })
 }
 steam(c:Ctx,t:number){
  c.save();c.translate(this.vent?769:252,539);c.scale(this.vent?-1:1,1)
  for(let j=0;j<2;j++){
   const u=clamp((t-this.steamAt-90-147*j)/465)
   if(!u||u>=1)continue
   c.save();c.translate(-151*u-8,-32*u-103*u*u);c.rotate(.43+.12*j)
   const k=Math.sin(u*Math.PI)**.57*(1.07-.22*j)
   c.scale(k,k);c.globalAlpha=clamp((1-u)*3)
   shape(c,'M67 7Q37 -5 23 -29Q11 -60 -19 -40C-43 -65 -77 -30 -57 -9C-81 7 -58 43 -34 30C-20 50 9 36 14 24Q22 8 67 7Z','#fff3ce','#512043',5)
   shape(c,'M-54 -11Q-56 -34 -31 -35Q-46 -30 -54 -11M-10 -27Q14 -34 14 -7Q8 -23 -10 -27','#fff','',0)
   shape(c,'M-56 11Q-38 26 -30 13Q-12 35 6 10Q1 33 -29 24Q-50 31 -56 11','#e3a694','',0)
   c.restore()
  }
  c.restore()
 }
 stars(c:Ctx,age:number,front:boolean,motion:number){
  if(age>1410)return
  const strength=motion?clamp(age/115)*clamp((1410-age)/260):1
  c.save();c.translate(510,188);c.rotate(-.13);c.globalAlpha=strength
  const tau=Math.PI*2
  for(let j=0;j<5;j++){
   const a=j*tau/5+.37+this.direction*age*.008*motion
   if((Math.sin(a)>0)!==front)continue
   c.save();c.beginPath();c.ellipse(0,0,320,87,0,a-this.direction*.83,a,this.direction<0)
   c.lineWidth=6;c.strokeStyle='#ffd338b0';c.stroke()
   c.translate(Math.cos(a)*320,Math.sin(a)*87);c.rotate(a*1.4)
   const k=(1+Math.sin(a)*.23)*strength;c.scale(k,k);c.lineJoin='round'
   shape(c,'M0 -40L11 -14L40 -12L18 7L25 35L0 20L-25 35L-18 7L-40 -12L-11 -14Z','#ffba11','#461637',6)
   shape(c,'M0 -33L5 -5L30 -9L13 3L-6 0L-30 -9L-8 -9Z','#fff69e','',0)
   c.restore()
  }
  c.restore()
 }
}
