import {pigEar} from './ears'
import {jackpot} from './jackpot'
import {dot,shape} from './paint'
import type {Mark,PigCue} from './model'
import type {Ctx} from './role'
type Point={x:number,y:number}
const unit=(x:number)=>Math.max(0,Math.min(1,x))
const pulse=(ms:number,span:number)=>Math.sin(Math.PI*unit(ms/span))**2
const unlocks:PigCue[]=['ears','snout','puff','ready']

export class Pig{
 level=0;lit=0
 private alternating=0;private side=-1;private cheekAt=-1e5
 goldAt=-1e5;sneezeAt=-1e5
 tapped=-1e5
 private stageAt=-1e5;private pumps=0
 private earTimes=[-1e5,-1e5]
 private paths=[new Path2D(),new Path2D()]
 private origin={x:520,y:645}
 private muzzle=new Path2D()
 earAt(c:Ctx,p:Point){
  return this.level?this.paths.findIndex(path=>c.isPointInPath(path,p.x,p.y)):-1
 }
 noseAt(c:Ctx,p:Point){
  return this.level>=2&&c.isPointInPath(this.muzzle,p.x,p.y)
 }
 interrupt(){this.pumps=this.alternating=0}
 // 只在落地时推进一次。耳环允许分开点，喷嚏需要连续命中。
 hit(m:Mark,ear:number,nose:boolean,t:number,face:DOMMatrix,cheek:number){
  if(!nose||t-this.tapped>1500)this.pumps=0
  // 每组独立计数。换部位只打断这一组，不回退已获得的形态。
  if(cheek<0)this.alternating=0
  else if(this.level<unlocks.length){
   this.alternating=cheek!==this.side&&t-this.cheekAt<=1500?this.alternating+1:1
   this.side=cheek;this.cheekAt=t
   if(this.alternating===4){
    this.alternating=0;m.pig=unlocks[this.level++];this.stageAt=t
   }
  }
  if(ear!==-1){
   m.unbaked=true;this.earTimes[ear]=t
   if(this.level===4&&!(this.lit&(1<<ear))){
    this.lit|=1<<ear
    m.pig=this.lit===3?'bank':'other'
   }
  }
  if(!nose)return
  this.tapped=t
  if(this.lit===3){
   this.goldAt=t;this.origin=face.transformPoint({x:520,y:645})
   this.lit=this.pumps=0;m.pig='gold'
  }else if(++this.pumps===3){
   this.sneezeAt=t;this.pumps=0;m.pig='sneeze'
  }else m.toot=this.pumps
 }
 // 双下巴从原下颌后面鼓起，衣襟和石台不跟着膨胀。
 jaw(c:Ctx,t:number,force:number,head:Path2D){
  if(this.level<2)return
  const r=this.level,drop=826+16*r+force*10*pulse(t-this.stageAt,295)
  const path=new Path2D()
  path.moveTo(286,663);path.bezierCurveTo(225,788,379,drop,514,drop)
  path.bezierCurveTo(656,drop,799,785,748,663);path.closePath()
  head.addPath(path)
  const skin=c.createLinearGradient(0,740,0,drop)
  skin.addColorStop(0,'#e76451');skin.addColorStop(.47,'#a1323d');skin.addColorStop(.76,'#f57856');skin.addColorStop(1,'#a72f43')
  c.fillStyle=skin;c.fill(path);c.strokeStyle='#2e1027';c.lineWidth=9;c.stroke(path)
  c.save();c.translate(515,drop)
  shape(c,'M-93 -48Q-22 -21 110 -50Q17 -13 -93 -48Z','#8b203895','',0)
  dot(c,-54,-20,21,'#ffd1a0a8',3);dot(c,-24,-18,5,'#ffdfafae',3)
  c.restore()
 }
 ears(c:Ctx,t:number,force:number,face:DOMMatrix){
  if(!this.level)return
  for(let i=0;i<2;i++){
   const age=t-Math.max(this.earTimes[i],this.stageAt,this.sneezeAt+150,this.goldAt)
   const swing=age<0?0:Math.sin(age*.026)*unit(1-age/800)**2
   this.paths[i]=pigEar(c,i,this.level,force*swing,!!(this.lit&(1<<i)),face)
  }
 }
 snout(c:Ctx,t:number,force:number,red:number){
  if(this.level<2)return
  const age=t-Math.max(this.tapped,this.stageAt)
  const squash=force*(pulse(age,121)*.22-.12*pulse(age-121,266))
  const inflate=this.pumps*.075*unit((1500-t+this.tapped)/280)
  const w=(.68+(this.level-2)*.157+inflate+red*.018)
  const sx=w*(1+squash),sy=w*(1-squash)
  const x=520,y=646+force*9*pulse(t-this.sneezeAt-140,285)
  this.muzzle=new Path2D()
  this.muzzle.ellipse(x,y,93*sx,55*sy,0,0,Math.PI*2)
  c.save();c.translate(x,y);c.scale(sx,sy)
  dot(c,1,12,99,'#64102769',54)
  const outer=new Path2D('M-94 4C-94 -36 -47 -58 -4 -58C56 -58 94 -32 94 3C94 40 52 53 0 53C-52 53 -94 38 -94 4Z')
  const skin=c.createLinearGradient(0,-58,0,53)
  skin.addColorStop(0,'#ffffb8');skin.addColorStop(.13,'#ff9d7f');skin.addColorStop(.52,'#fa536b')
  skin.addColorStop(.87,'#c32e50');skin.addColorStop(1,'#7d1a40')
  c.fillStyle=skin;c.fill(outer);c.strokeStyle='#41102b';c.lineWidth=6;c.stroke(outer)
  const plane=c.createRadialGradient(-25,-14,5,0,1,80)
  plane.addColorStop(0,'#ffd7a4');plane.addColorStop(.46,['#ff9e95','#ff8568','#ff694a','#ff5536'][red]);plane.addColorStop(1,['#f96680','#ec3651','#dd2041','#c61031'][red])
  c.save();c.scale(1,.53);c.beginPath();c.arc(0,-8,82,0,Math.PI*2)
  c.fillStyle=plane;c.fill();c.lineWidth=5;c.strokeStyle='#ad2847';c.stroke();c.restore()
  for(const i of [-1,1]){
   c.save();c.translate(i*34,-1);c.rotate(i*.12)
   c.scale(1+.24*force*pulse(t-this.sneezeAt,252),1)
   dot(c,0,4,18,'#ffbe97',28);dot(c,0,0,18,'#9b2340',27)
   dot(c,0,2,14,'#310d2a',22);dot(c,0,15,8,'#631333',6)
   c.restore()
  }
  shape(c,'M-67 -26Q-45 -49 2 -42Q-27 -39 -53 -26Z','#fff8c2','',0)
  dot(c,-68,-16,5,'#fff4c8',4);dot(c,48,29,12,'#ffb68a',3)
  if(red)for(const i of red===3?[-1,1]:[1]){
   c.save();c.translate(i*34,16);c.scale(i,.78+.11*red)
   shape(c,'M-4 0C-6 15 5 20 0 33Q-6 49 6 48Q15 45 9 32C10 24 5 10 5 1Z','#c90c32','#7e0b2a',2)
   dot(c,4,40,2,'#ffc0a3',4);c.restore()
  }
  if(this.lit===3){
   c.lineWidth=6;c.strokeStyle='#ffdf42';c.stroke(outer)
   shape(c,'M75 -65L82 -45L105 -40L84 -32L79 -10L71 -30L52 -37L69 -44Z','#fff5a6','#ad5520',3)
  }
  c.restore()
 }
 sneeze(c:Ctx,t:number,force:number){
  const u=force?(t-this.sneezeAt-135)/580:.42
  if(t-this.sneezeAt>800||u<0||u>=1)return
  c.save();c.translate(520,655)
  for(const i of [-1,1]){
   c.save();c.scale(i,1)
   for(let j=0;j<3;j++){
    const p=unit(u*1.46-.19*j)
    if(p===0||p>=1)continue
    c.save();c.translate(37+291*p,11+p*(207-j*73)-82*p*p)
    c.rotate(.53-j*.23);c.globalAlpha=unit((1-p)*2.4)
    const s=Math.sin(p*Math.PI)**.55*(1-j*.13);c.scale(s,s)
    shape(c,'M-98 0L-21 -16Q-9 -53 20 -35C48 -59 84 -25 65 3Q72 43 33 32Q5 62 -17 22Z','#dcffff','#463666',5)
    shape(c,'M-38 -1Q-4 -16 19 -25L42 -16L26 -7L37 6Z','#fff','',0)
    dot(c,76,-28,9,'#81efff');dot(c,83,17,6,'#fff')
    c.restore()
   }
   c.restore()
  }
  c.restore()
 }
 reward(c:Ctx,t:number,force:number){
  const age=t-this.goldAt
  if(age>=0&&age<1850)jackpot(c,this.origin.x,this.origin.y,age,!!force)
 }
}
