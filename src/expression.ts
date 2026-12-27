import type {Mark} from './model'
import type {Ctx} from './role'
import {dot,shape} from './paint'

type Point={x:number,y:number}
type Bump=Point&{n:number,at:number}
const phase=(t:number,ms:number)=>Math.max(0,Math.min(1,t/ms))
const size=(b:Bump)=>31+11*b.n
function swell(elapsed:number,motion:number){
 const u=phase(elapsed,460)
 return 1-motion*.45*Math.cos(u*3.3*Math.PI)*(1-u)**2
}
// 红色短线和圆头随脸移动，最长到下巴。每个位置复用同一笔。
function trickle(c:Ctx,x:number,y:number,len:number,dir:number){
 c.save();c.translate(x,y);c.scale(dir,len/42)
 shape(c,'M-4 -3Q7 -6 6 6C3 15 12 21 7 31C5 36 10 44 3 46C-6 47 -2 34 0 29Q2 24 -2 16Q-6 10 -4 -3Z','#d30a28','#780b27',1.7)
 shape(c,'M-2 2Q-3 8 2 15L1 4Z','#ffaf86','',0);dot(c,2,38,1.5,'#ffb096',3)
 c.restore()
}
function lump(c:Ctx,b:Bump,t:number,force:number){
 c.save();c.translate(b.x,b.y);c.rotate((b.x-512)*.00164)
 const r=size(b),v=swell(t-b.at,force)
 c.scale(r/60*(1.16-v*.16),r/60*v)
 const fill=c.createRadialGradient(-17,-36,3,0,-8,66)
 fill.addColorStop(0,'#ffcb7b');fill.addColorStop(.34,'#ff8550')
 fill.addColorStop(.72,['#de5542','#d1324b','#c02656'][b.n-1]);fill.addColorStop(1,'#742039')
 const dome=new Path2D('M-57 17C-63 -25 -49 -58 -6 -61C40 -65 65 -29 57 17Q4 53 -57 17Z')
 c.fillStyle=fill;c.fill(dome);c.strokeStyle='#371128';c.lineWidth=5;c.stroke(dome)
 shape(c,'M-46 -20Q-35 -53 -6 -48Q-30 -39 -37 -20Z','#fff4ba','',0)
 dot(c,-41,-10,4,'#fff9dc')
 shape(c,'M-66 13Q-32 38 28 30Q-18 52 -66 21ZM33 28L68 8Q65 20 33 28Z','#46132b','',0)
 c.rotate(-.38);c.translate(14,0)
 shape(c,'M-7 -20L-3 14M7 -20L11 14M-15 -8L18 -12M-12 6L19 2','#ffffff00','#94223a',4)
 c.restore()
}
export class Expression{
 bumps:Bump[]=[]
 nose=0;private noseAt=-1e5
 lips=[0,0];private lipAt=[-1e5,-1e5]
 onLump(p:Point){
  return this.bumps.find(b=>Math.hypot(p.x-b.x,(p.y-b.y+12)*1.14)<size(b))
 }
 hit(m:Mark,p:Point,t:number,snout:boolean){
  const {x,y}=p
  const strong=(m.power||0)>=.85?2:1
  if(m.part==='hair'||m.part==='forehead'){
   let b=this.bumps.find(b=>Math.hypot(x-b.x,y-b.y)<94)
   if(!b){
    if(this.bumps.length===8)this.bumps.shift()
    b={x,y:Math.min(458,Math.max(97,y)),n:0,at:t}
    this.bumps.push(b)
   }
   b.n=Math.min(3,b.n+strong);b.at=t
  }else if(snout||Math.hypot((x-520)/67,(y-642)/56)<=1){
   this.nose=Math.min(3,this.nose+strong);this.noseAt=t
  }else if(Math.hypot((x-538)/81,(y-728)/39)<=1){
   const side=x<551?0:1
   this.lips[side]=Math.min(3,this.lips[side]+strong);this.lipAt[side]=t
  }else return false
  if(m.item==='slap'||m.item==='shoe')m.unbaked=true
  return true
 }
 draw(c:Ctx,t:number,force:number,cry:number,snout:boolean){
  for(const b of this.bumps)lump(c,b,t,force)
  if(this.nose&&!snout){
   const n=this.nose,age=t-this.noseAt,v=swell(age,force)
   const r=32+10*n
   c.save();c.translate(520,645)
   c.scale(r/55*(1.14-.14*v),r/55*v)
   const red=c.createRadialGradient(-19,-21,2,0,0,55)
   red.addColorStop(0,'#ffad6f');red.addColorStop(.37,'#ff5536');red.addColorStop(.79,'#d21737');red.addColorStop(1,'#741833')
   c.beginPath();c.ellipse(0,1,55,47,0,0,Math.PI*2)
   c.fillStyle=red;c.fill();c.strokeStyle='#521329';c.lineWidth=4;c.stroke()
   shape(c,'M-39 -13Q-28 -41 -3 -32Q-19 -29 -30 -12Z','#fff5d0','',0)
   dot(c,-39,-4,4,'#ffe4ae')
   for(const i of [-1,1])dot(c,25*i,26,10,'#760e28',5)
   c.restore()
   const len=(18+10*n)*(force?.18+.82*phase(age,350):1)
   trickle(c,520+r*.45,645+v*r*.49,len,1)
   if(n===3)trickle(c,520-r*.45,645+v*r*.49,len*.49,-1)
  }
  this.lips.forEach((n,i)=>{
   if(!n)return
   const dir=i?1:-1
   // 原画嘴角不对称，张口后改跟随动画嘴型两端。
   const x=cry>.045?520+dir*(62+9*cry):i?597:510
   const y=cry>.045?728+cry*7:i?717:732
   const a=t-this.lipAt[i],v=swell(a,force)
   c.save();c.translate(x,y);c.scale(dir,1)
   dot(c,-5,1,15+n*5,'#9d143a54',(9+n*4)*v)
   shape(c,'M-15 1Q-6 -7 4 -4Q16 -3 20 4Q11 2 8 9L-3 7Z','#bd1335','#741129',2)
   c.restore()
   trickle(c,x+dir*5,y+3,(24+10*n)*(force?.21+.79*phase(a,275):1),dir)
  })
 }
}
