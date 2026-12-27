import {local,panes,type Ctx} from './role'
import {random} from './model'

type Point={x:number,y:number}
const unit=(v:number)=>Math.min(1,Math.max(0,v))
function path(...points:Point[]){
 const p=new Path2D()
 for(const q of points)p.lineTo(q.x,q.y)
 return p
}
function seam(c:Ctx,p:Path2D,w:number){
 c.strokeStyle='#122240e0';c.lineWidth=w+2.4;c.stroke(p)
 c.strokeStyle='#e1ffff';c.lineWidth=w;c.stroke(p)
}

// 同一个断面用来长裂纹、切掉中间的玻璃和生成脱落碎片。
function fracture(side:number,hit:Point){
 const rand=random(Math.round(hit.x*1536+hit.y))
 const [cx,cy,w,h]=local?(side?[633,562,71,45]:[415,570,72,44]):(side?[710,530,132,92]:[317,535,130,95])
 const point=(x:number,y:number)=>({x:cx+x*w,y:cy+(side?-1:1)*.09*x*w+y*h})
 const focus={x:cx+(hit.x-cx)*.48,y:cy+(hit.y-cy)*.48}
 const lines=[new Path2D(),new Path2D(),new Path2D()]
 const rim=new Path2D()
 const rays=Array.from({length:13},(_,i)=>{
  const a=(i+rand()*.68)*Math.PI*2/13,x=Math.cos(a),y=Math.sin(a)
  // 断面顶点留在镜框内，只有离框后的碎片才越过镜沿。
  const k=.56+rand()*.33
  const tip=point(x*k,y*k),end=point(1.6*x+.29*rand(),1.62*y)
  const r=.32+rand()*.34
  const bend={x:focus.x+(tip.x-focus.x)*r,y:focus.y+(tip.y-focus.y)*r}
  const joint={x:(hit.x+bend.x)/2+rand()*9-4.5,y:(hit.y+bend.y)/2+rand()*7-3.5}
  if(i%2===0){
   lines[0].addPath(path(hit,joint,bend))
   lines[1].addPath(path(bend,tip,end))
   lines[1].addPath(path(bend,{x:bend.x+x*9-y*10,y:bend.y+y*6+x*6}))
  }else lines[2].addPath(path(bend,tip,end))
  rim.addPath(path(tip,end))
  return {tip,bend}
 })
 const hole=path(...rays.map(r=>r.tip));hole.closePath()
 const mask=new Path2D(hole);mask.rect(-1024,-1536,3072,4608)
 const pieces=rays.flatMap(({tip,bend},i)=>{
  const next=rays[(i+1)%rays.length]
  lines[2].addPath(path(tip,next.tip))
  lines[2].addPath(path(bend,next.bend))
  const chunks=[[bend,tip,next.tip,next.bend]]
  if(i===rays.length-1)chunks.push([focus,bend,next.bend])
  else if(i%2===0)chunks.push([focus,bend,next.bend,rays[i+2].bend])
  return chunks.map(points=>{
   const shard=path(...points);shard.closePath()
   const x=points.reduce((v,p)=>v+p.x,0)/points.length,y=points.reduce((v,p)=>v+p.y,0)/points.length
   return {shard,x,y,dx:(x-cx)*3.4+rand()*124-62,dy:rand()*320-254,spin:(rand()-.5)*14}
  })
 })
 return {lines,hole,mask,rim,pieces}
}

export class Glass {
 private mesh?:ReturnType<typeof fracture>
 private hits:{at:number,p:Point}[]=[]
 private release?:DOMMatrix
 constructor(private side:number){}
 hit(p:Point,at:number,pose:DOMMatrix){
  if(this.release)return false
  this.mesh??=fracture(this.side,p)
  const n=this.hits.length
  if((n===1||n===2)&&Math.hypot(p.x-this.hits[0].p.x,p.y-this.hits[0].p.y)>14){
   for(let i=0;i<3;i++){
    const a=i*2.1+p.y,x=Math.cos(a),y=Math.sin(a)
    this.mesh.lines[n].addPath(path(p,{x:p.x+8*x,y:p.y+8*y},{x:p.x+18*x-4*y,y:p.y+14*y+4*x}))
   }
  }
  this.hits.push({at,p})
  if(this.hits.length===4){
   this.release=pose
   for(const f of this.mesh.pieces){f.dx+=1.8*(f.x-p.x);f.dy+=1.4*(f.y-p.y)}
   return true
  }
  return false
 }
 // 碎掉的部分不再承载蛋液或墨迹。
 clipHole(c:Ctx){
  if(!this.release)return
  c.clip(this.mesh!.mask,'evenodd')
 }
 draw(c:Ctx,now:number,motion:boolean){
  if(!this.mesh)return
  const {lines,hole,rim,pieces}=this.mesh
  const last=this.hits.at(-1)!
  const t=motion?now-last.at:1000
  c.save();c.clip(panes[this.side]);c.lineJoin='round'
  c.fillStyle=['#8beaff18','#89e3ff3a','#72cef866','#80deffad'][this.hits.length-1]
  if(this.release){
   this.clipHole(c);c.fill(panes[this.side])
   seam(c,rim,2);seam(c,hole,3.4)
  }else{
   c.fill(panes[this.side])
   if(this.hits.length===3)for(const [i,f] of pieces.entries()){
    c.globalAlpha=unit(t/125)
    c.fillStyle=['#73f7ff36','#e9ffff84','#1a418d51'][i%3];c.fill(f.shard)
   }
   c.globalAlpha=1
   for(const [i,{at}] of this.hits.entries()){
    const u=motion?unit((now-at)/180):1
    c.setLineDash(u<1?[3+u*(i===0?60:135),350]:[])
    seam(c,lines[i],[2.15,1.85,1.4][i])
   }
   c.setLineDash([])
  }
  if(t<160){
   c.globalAlpha=1-t/160;c.fillStyle='#efffff'
   c.beginPath();c.arc(last.p.x,last.p.y,6+t*.19,0,Math.PI*2);c.fill()
  }
  c.restore()
 }
 // 离开镜框后按撞击时的姿态飞出，重力始终朝屏幕下方。
 fall(c:Ctx,now:number){
  if(!this.release)return
  const t=now-this.hits[3].at
  if(t>700)return
  const m=this.release
  for(const [i,f] of this.mesh!.pieces.entries()){
   const u=unit((t-i*3)/630)
   c.save();c.translate(f.dx*u,f.dy*u+655*u*u)
   c.transform(m.a,m.b,m.c,m.d,m.e,m.f)
   c.translate(f.x,f.y);c.rotate(f.spin*u);c.scale(Math.cos((6+i*.67)*u),1);c.translate(-f.x,-f.y)
   c.globalAlpha=unit((1-u)*4)
   c.fillStyle=['#77d7ffd4','#ebffffee','#619bdfcd'][i%3];c.fill(f.shard)
   c.lineJoin='round';seam(c,f.shard,1.65)
   c.clip(f.shard);c.fillStyle='#f1ffffb0'
   c.translate(f.x,f.y);c.rotate(.48);c.fillRect(-14+u*40,-120,5,240)
   c.restore()
  }
 }
}
