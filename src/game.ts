import Phaser from 'phaser'
import {Reaction} from './reaction'
import {boot} from './boot'
import {shoe} from './shoe'
import {Glass} from './glass'
import {audio} from './audio'
import {combine,travel,arrived,maxStep,level,items,Score,type Mark,type Item,type Part,type Layer} from './model'
import {surface,rig,loadImage,artwork,lens,panes,faceAct,local,type Ctx} from './role'
import {paint,burst,icon,dot,shape,pieFall,crackEggs} from './paint'
type Point={x:number,y:number}
type Flight=Point&{beforeRestore?:[Part,Layer,Point],power:number,result?:(kind:'miss'|'first'|'hit',flight:number)=>void,start:number,duration:number,item:Item,dir:number,angle:number}
type Contact={mark:Mark,at:number}
const unit=(x:number)=>Math.max(0,Math.min(1,x))
const id=()=>new DOMMatrix()
const coord=(matrix:DOMMatrix,p:Point)=>matrix.inverse().transformPoint(p)
const layers:Layer[]=['coat','face','lens']
const hangs=(m:Mark)=>m.item==='leaf'||m.item==='banana'
const split=(m:Mark)=>m.layer!=='coat'&&!hangs(m)&&Math.abs(m.v*1536-546)<165
export async function play(score:Score,onHit:(m:Mark,restored?:boolean)=>void,reduced:()=>boolean,stamp:()=>string){
 const [actor,tools]=await Promise.all([loadImage(artwork+'actor.webp'),loadImage('/art/tools.webp')])
 const role=rig(actor),measure=surface(1,1)
 let reaction=new Reaction(role.head),pig=reaction.pig
 const imprints:(Mark|undefined)[]=[]
 const glass=panes.map((_,i)=>new Glass(i))
 const filled=new Set<Layer>()
 const ink={face:surface(1024,880),coat:surface(1024,1200),lens:surface(1024,880)}
 const pose={face:id(),coat:id(),lens:id()}
 let clock=0,tilt=0,press:Point|null=null,target:Point|null=null,manual=false,seed=0
 let winceAt=-1e5,burstAt=-1e5,spot:Point={x:0,y:0}
 let idle=3500,dirty=true,flash=0,levelNow=0
 const heat=new Map<number,number>()
 let charging:number|undefined
 const charge=(active:boolean)=>{charging=active?performance.now():undefined;dirty=true}
 const power=()=>charging===undefined?0:unit((performance.now()-charging-100)/620)
 const shots:Flight[]=[], marks:Mark[]=[], active:Contact[]=[]
 const spring={turn:0,nod:0,sway:0,spin:0}
 let previous={...spring},last:Mark|undefined,contact=-1e5
 const rand=()=>seed?((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296):Math.random()
 const inside=(path:Path2D,p:Point)=>measure.isPointInPath(path,p.x,p.y)
 function locate(p:Point):[Part,Layer,Point]{
  const glasses=coord(pose.lens,p),head=coord(pose.face,p),torso=coord(pose.coat,p)
  if(pig.earAt(measure,head)!==-1)return [head.x<512?'left':'right','face',head]
  if(inside(lens,glasses))return ['glasses','lens',glasses]
  if(local&&head.y<510&&reaction.expression.onLump(head))return [head.y<264?'hair':'forehead','face',head]
  if(inside(reaction.head,head)){
   const {x,y}=head
   if(local&&y<490&&role.skull.getContext('2d')!.getImageData(Math.floor(x),Math.floor(y),1,1).data[3]<60)return ['miss','face',p]
   return [y<264||y<475&&(x<309||x>713)?'hair':y<502?'forehead':x<512?'left':'right','face',head]
  }
  if(inside(role.coat,torso))return [torso.y>997?'knee':'robe','coat',torso]
  return [inside(role.base,p)?'base':'miss','coat',p]
 }
 const snapshots:Partial<Record<Layer,ImageData>>={},tails:Record<Layer,Mark[]>={face:[],lens:[],coat:[]}
 function stroke(c:Ctx,m:Mark,progress:number){
  c.save()
  const layer=m.layer
  if(layer==='coat')c.clip(role.coat)
  else if(layer==='face'&&!hangs(m)){
   c.clip(reaction.head)
   if(split(m)){const outside=new Path2D(lens);outside.rect(0,0,1024,1536);c.clip(outside,'evenodd')}
  }else if(!hangs(m))c.clip(lens)
  paint(c,m,progress,tools);c.restore()
 }
 function bake(m:Mark){
  const c=ink[m.layer];stroke(c,m,1);filled.add(m.layer)
  const tail=tails[m.layer];tail.push(m)
  if(tail.length>=64){snapshots[m.layer]=c.getImageData(0,0,c.canvas.width,c.canvas.height);tail.length=0}
 }
 function project(m:Mark):Mark[]{
  if(!split(m))return [m]
  const layer=m.layer==='face'?'lens':'face'
  const p=coord(pose[layer],pose[m.layer].transformPoint({x:m.u*1024,y:m.v*1536}))
  return [m,{...m,layer,u:p.x/1024,v:p.y/1536}]
 }
 function recover(){
  for(const layer of layers){
   const c=ink[layer],s=snapshots[layer];c.clearRect(0,0,1024,1536)
   if(s)c.putImageData(s,0,0)
   tails[layer].forEach(m=>stroke(c,m,1))
  }
  dirty=true
 }
 for(const c of Object.values(ink))c.canvas.addEventListener('contextrestored',recover)
 function impact(f:Flight){
  let [part,layer,pos]=f.beforeRestore||locate(f)
  if(f.beforeRestore){
   // 已出手的道具仍按原飞行时间结算，不把旧画面或提示带回新一轮。
   if(part==='miss'||part==='base'){f.result?.('miss',Math.round(clock-f.start));return}
   score.hit(clock,false)
   onHit({item:f.item,part,layer,u:pos.x/1024,v:pos.y/1536,dir:f.dir,angle:f.angle,seed:0,id:0,offsetX:0,offsetY:0,combo:''},true)
   f.result?.(score.chain===1?'first':'hit',Math.round(clock-f.start))
   return
  }
  if(f.item==='banana'&&layer==='face'){pos=coord(pose.lens,f);layer='lens'}
  const side=pos.x<512?0:1
  const pane=part==='glasses'&&inside(panes[side],pos)
  const shattered=pane&&glass[side].hit(pos,clock,pose.lens)
  // 衣袍局部坐标，落点决定反馈。保留原来的膝部计分和挑战判定。
  const low=part==='knee'&&Math.hypot((pos.x-512)/56,(pos.y-1048)/50)<=1
  if(low){
   if(clock-winceAt>=1450)winceAt=clock
   if(clock-burstAt>=480){spot=pos;burstAt=clock}
  }
  if(part==='miss'||part==='base'){pig.interrupt();audio.hit(f.item,part,f.x/1024,levelNow);f.result?.('miss',Math.round(clock-f.start));flash=clock;dust={x:f.x,y:part==='base'?f.y:Math.min(1460,Math.max(1230,f.y))};return}
  const cell=Math.round(pos.x/64)+24*Math.round(pos.y/64)
  const density=heat.get(cell)||0;heat.set(cell,density+1)
  const spread=Math.min(92,Math.sqrt(density)*21)
  let offsetX=Math.cos(density*2.4)*spread,offsetY=Math.sin(density*2.4)*spread
  const dir=pos.x<512?-1:1
  if(f.item==='banana'&&layer!=='coat'){
   offsetX=512+dir*(local?202:335)-pos.x;offsetY=524-pos.y
  }
  if(f.item==='leaf'){
   if(layer==='lens'){offsetX=512+dir*(local?171:306)-pos.x;offsetY=560-pos.y}
   if(layer==='coat'&&part==='robe')offsetY=943-pos.y
  }
  if(f.item==='stamp'&&part==='glasses')offsetY=74
  if(f.item==='egg'&&part==='glasses'&&density===0)offsetY=-22
  const m:Mark={offsetX,offsetY,low,item:f.item,part,layer,u:pos.x/1024,v:pos.y/1536,dir:f.dir,angle:f.angle,seed:Math.floor(rand()*4294967295),id:marks.length+1,combo:''}
  if(m.item==='kick'){m.power=f.power;m.unbaked=true;m.offsetX=m.offsetY=0}
  const face=coord(pose.face,f)
  const ear=pig.earAt(measure,face),nose=part!=='glasses'&&pig.noseAt(measure,face)
  const puff=reaction.contact(m,face,pane,clock,ear,nose)
  if(local)pig.hit(m,ear,nose,clock,pose.face,puff?(face.x<512?0:1):-1)
  audio.hit(f.item,part,f.x/1024,levelNow,shattered,low,f.power,m.pig,m.toot)
  if(m.item==='shoe'){m.offsetX=0;m.offsetY=0}
  if((puff||pane)&&(m.item==='slap'||m.item==='shoe')){
   // 同一侧只留最新一枚掌印或鞋印，防止连击把脸涂成实色。
   m.unbaked=true;m.offsetX=0;m.offsetY=0
   if(puff)imprints[face.x<512?0:1]=m
  }
  if(m.item==='stamp')m.stamp=stamp()
  m.combo=combine(m,marks,tilt,local)
  score.hit(clock,!!m.combo);levelNow=level(marks.length+1)
  marks.push(m);for(const hit of project(m))active.push({mark:hit,at:clock});contact=clock;previous={...spring};last=m
  if(marks.length===10&&!tilt)tilt=.058*m.dir
  if((f.item==='slap'||f.item==='shoe')&&layer!=='coat')tilt=(f.item==='shoe'?.094:.078)*m.dir
  if(f.item==='banana'&&m.combo)tilt=Math.sign(tilt)*.132
  onHit(m)
  f.result?.(score.chain===1?'first':'hit',Math.round(clock-f.start))
 }
 function destination(s:Flight){
  if(s.item!=='banana'&&s.item!=='leaf')return s
  const [zone,layer,where]=locate(s)
  if(zone==='miss'||zone==='base')return s
  const side=where.x<512?-1:1
  if(s.item==='banana'&&layer!=='coat')return pose.lens.transformPoint({x:512+side*(local?202:335),y:566})
  if(s.item==='leaf'&&layer==='lens')return pose.lens.transformPoint({x:512+side*(local?171:306),y:571})
  if(s.item==='leaf'&&zone==='robe')return pose.coat.transformPoint({x:where.x,y:951})
  return s
 }
 let dust:Point|null=null
 function draw(c:Ctx,dt:number){
  clock+=dt
  if(clock>idle+480){idle=clock+3000+rand()*2500-levelNow*360;dirty=true}
  if(!dirty&&!shots.length&&!active.length&&!dust&&clock<idle&&clock-contact>830&&clock-winceAt>1460&&clock-reaction.dizzyAt>1460&&clock-pig.goldAt>1890&&clock-pig.sneezeAt>1030&&clock-pig.tapped>1540&&!press)return
  dirty=false
  for(let i=0;i<shots.length;){
   const s=shots[i]
   if(arrived(clock,s.start,s.duration)){shots.splice(i,1);impact(s)}else i++
  }
  while(active.length&&clock-active[0].at>=570){
   const m=active.shift()!.mark
   if(!m.unbaked)bake(m)
  }
  const t=clock-contact,rest=clock-idle
  const force=reduced()?0:1
  const curve=t<34?0:t<111?Math.sin((t-34)/77*Math.PI/2):t<269?1-1.26*Math.sin((t-111)/158*Math.PI/2):t<450?-.26+.31*unit((t-269)/181):.05*unit(1-(t-450)/190)
  const carry=1-unit((t-30)/125),k=curve*force
  const d=last?.dir||1
  const action=last?.item,zone=last?.part
  const sweep=action==='shoe'||action==='slap'
  const kick=action==='kick',body=last?.layer==='coat',boost=last?.power||0
  const twist=kick?(body?.75:1.22)+boost*(body?.67:1.26):action==='shoe'?2.33:action==='slap'?1.95:action==='banana'?1.32:action==='stamp'?.2:action==='ink'?1.18:.78
  const weight=(kick?.95+.72*boost:action==='stamp'?1.9:action==='pie'?1.44:action==='leaf'?.58:1)*(1+levelNow*.09)
  const recoil=(zone==='robe'||zone==='knee')?.57:zone==='hair'?1.28:1
  const sneeze=action==='flour'?Math.sin(unit((t-210)/186)*Math.PI)*force:0
  spring.turn=previous.turn*carry+d*k*.086*twist*recoil
  const thrust=kick?(body?42+boost*36:zone==='forehead'||zone==='hair'?-14-boost*19:-22-boost*28):29*weight
  spring.nod=previous.nod*carry+k*thrust+sneeze*26-(press?6:0)*force
  spring.sway=previous.sway*carry+k*d*18*twist
  spring.spin=previous.spin*carry+d*(t>39?Math.sin((t-39)/43)*unit(1-(t-39)/405)*.073:0)*force
  // 先倒吸气，再以膝盖为支点蜷身。闷哼时再收紧一次，避免连点把头部位移不断累加。
  const hurt=clock-winceAt
  const pulse=(at:number,span:number)=>hurt>at&&hurt<at+span?Math.sin(Math.PI*(hurt-at)/span)**2:0
  const fold=force*(unit((hurt-87)/155)*unit((1160-hurt)/590)+.28*pulse(647,400))
  const cry=force*Math.max(pulse(0,610),.65*pulse(667,502))
  const age=clock-reaction.dizzyAt
  const wobble=force*reaction.direction*unit((age-85)/190)*unit((1410-age)/920)*Math.sin((age-180)/93)
  const turn=spring.turn+wobble*.094,spin=spring.spin
  const shoulder=(sweep||kick)&&!body?force*d*unit((t-63)/97)*unit((515-t)/355)*Math.sin((t-63)/96):0
  const sniff=clock-pig.sneezeAt
  const blast=force*Math.sin(Math.PI*unit((sniff-128)/350))**2
  const nod=spring.nod+98*fold-force*47*pulse(0,175)+blast*65-force*29*Math.sin(Math.PI*unit(sniff/175))**2
  const sway=spring.sway+wobble*33+fold*(8*Math.sin(hurt*.061)-20)
  const brace=kick&&body&&!last?.low?k*(.045+.073*boost):0
  pose.coat=id().translate(512,1155).rotate(turn*12+shoulder*3.15+wobble*1.5+brace*d*24).scale(1+brace*.43,1-nod*.00066-.105*fold-brace).translate(-512,-1155)
  pose.face=id().translate(512+sway,762+nod).rotate(turn*57.3-fold*7).scale(1-Math.abs(turn)*.27,1).translate(-512,-762)
  pose.lens=pose.face.translate(520,544-47*blast).rotate(57.3*(tilt+spin)).translate(-520,-544)
  // 菜叶与香蕉先眯一眼，粉袋在回弹前换气，原画的视线保持不动。
  const flinch=action==='leaf'||action==='banana'
  const blink=force*Math.max(2*cry,1.65*fold,sneeze,blast*2,unit(1-Math.abs(t-90)/(action==='egg'?153:flinch?123:93))*(flinch?.82:1.8),rest>0?unit(1-Math.abs(rest-70)/70):0)
  const peek=local?0:force*Math.max(unit(1-Math.abs(t-(flinch?333:466)+levelNow*17)/145),rest>155?unit(1-Math.abs(rest-303)/137):0)
  const mouth=Math.max(cry,blast,kick?Math.abs(k)*(.53+.43*boost):sweep&&!body?Math.abs(k)*.74:0)
  const scale=c.canvas.width/1024
  c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,1024,1536)
  dot(c,504,local?1264:1370,390,'#20092288',72);c.drawImage(role.stone,0,0)
  function orbit(front:boolean){
   if(age>1410)return
   c.save();c.transform(pose.face.a,pose.face.b,pose.face.c,pose.face.d,pose.face.e,pose.face.f)
   reaction.stars(c,age,front,force);c.restore()
  }
  orbit(false)
  for(const key of layers){
   c.save()
   const mat=pose[key]
   c.setTransform(scale*mat.a,scale*mat.b,scale*mat.c,scale*mat.d,scale*mat.e,scale*mat.f)
   if(key==='coat')c.drawImage(role.body,0,0)
   if(key==='face'){
    reaction.outline(c,clock,force)
    c.drawImage(role.skull,0,0)
    if(Math.abs(turn)>.001||Math.abs(spin)>.003){
     c.save();c.translate(505,173);c.rotate(-turn*.25-spin*.18);c.translate(-505,-173+nod*.09)
     c.drawImage(role.fringe,0,0);c.restore()
    }
    reaction.draw(c,clock,force)
    faceAct(c,Math.min(1,blink),peek,Math.max(sneeze*1.27,Math.abs(k)*weight*(flinch?.45:1)),Math.max(0,levelNow-1),flinch&&t<320?d:0,mouth,reaction.eyes)
   }
   if(key==='lens'){
    c.drawImage(role.rim,0,0)
    if(force&&last&&t>113&&t<331&&(last.part==='glasses'||sweep)){
     const progress=(t-113)/218
     c.save()
     c.translate(512+(last.u<.5?-1:1)*(local?177:337),local?512:441)
     c.rotate(progress*1.4);const size=Math.sin(Math.PI*progress)
     c.scale(size,size)
     shape(c,'M0 -40Q5 -4 35 0Q5 4 0 40Q-5 4 -35 0Q-5 -4 0 -40Z','#fffce4','#ffc131',3)
     c.restore()
    }
   }
   if(key!=='coat'){
    const mat=pose.face
    c.save();c.setTransform(scale*mat.a,scale*mat.b,scale*mat.c,scale*mat.d,scale*mat.e,scale*mat.f)
    c.clip(reaction.clear,'evenodd')
    const attach=pose[key];c.setTransform(scale*attach.a,scale*attach.b,scale*attach.c,scale*attach.d,scale*attach.e,scale*attach.f)
    if(key==='lens')for(const piece of glass)piece.clipHole(c)
    c.globalAlpha=levelNow===3?.8:.94
   }
   if(filled.has(key))c.drawImage(ink[key].canvas,0,0)
   if(key==='face')for(const stamp of imprints)if(stamp)stroke(c,stamp,1)
   for(const {mark,at} of active)if(mark.layer===key){
    const u=(clock-at)/570;if(!mark.unbaked)stroke(c,mark,force?1-Math.pow(1-u,2):1)
    if(!reduced()&&u<.54&&force&&marks[mark.id-1].layer===key)burst(c,mark,u/.54)
   }
   if(key!=='coat')c.restore()
   if(key==='face'){
    pig.ears(c,clock,force,pose.face)
    reaction.expression.draw(c,clock,force,mouth,pig.level>=2)
    pig.snout(c,clock,force,reaction.expression.nose)
    pig.sneeze(c,clock,force)
   }
   if(key==='lens')for(const piece of glass)piece.draw(c,clock,!!force)
   c.restore()
  }
  if(force&&clock-reaction.steamAt<720){
   c.save();c.transform(pose.face.a,pose.face.b,pose.face.c,pose.face.d,pose.face.e,pose.face.f)
   reaction.steam(c,clock);c.restore()
  }
  orbit(true)
  pig.reward(c,clock,force)
  if(clock-burstAt<650){
   const p=pose.coat.transformPoint(spot)
   crackEggs(c,p.x,p.y,force?(clock-burstAt)/650:.4)
  }
  if(force)for(const piece of glass)piece.fall(c,clock)
  for(const {mark,at} of active){
   const elapsed=clock-at
   if(force&&elapsed<485&&marks[mark.id-1].layer===mark.layer){
    const mat=pose[mark.layer]
    if(mark.item==='pie'){
     c.setTransform(scale*mat.a,scale*mat.b,scale*mat.c,scale*mat.d,scale*mat.e,scale*mat.f)
     pieFall(c,mark,elapsed,tools)
    }else if(mark.item==='kick'&&elapsed<275){
     const p=mat.transformPoint({x:mark.u*1024,y:mark.v*1536}),u=unit((elapsed-42)/233)
     const hit=Math.sin(unit(elapsed/95)*Math.PI),size=235+54*(mark.power||0)
     c.save();c.setTransform(scale,0,0,scale,0,0);c.translate(p.x,p.y)
     if(elapsed<185){
      const j=elapsed/185
      c.globalAlpha=1-j;c.strokeStyle='#fff5a6';c.lineWidth=16*(1-j)
      c.beginPath();c.ellipse(0,0,(68+169*j)*size/244,68+130*j,0,0,Math.PI*2);c.stroke()
     }
     c.translate(-mark.dir*176*u*u,size*.22+655*u*u);c.rotate(mark.dir*(.21+.33*u))
     c.scale(mark.dir*(1+.08*hit),1-.13*hit);c.globalAlpha=1-u*u
     boot(c,size*(1+.35*u),1-.57*u);c.restore()
    }else if(mark.item==='shoe'&&elapsed<224){
     const p=mat.transformPoint({x:mark.u*1024,y:mark.v*1536}),u=unit((elapsed-34)/190)
     const compression=Math.sin(unit(elapsed/84)*Math.PI)
     c.save();c.setTransform(scale,0,0,scale,0,0)
     c.translate(p.x-mark.dir*296*u*u,p.y+186*u*u-52*Math.sin(u*Math.PI))
     c.rotate(mark.dir*(.51+.13*compression-1.44*u))
     c.scale(mark.dir*(1+.17*compression),1-.14*compression)
     c.globalAlpha=1-u*u;shoe(c,248,1-u);c.restore()
    }else if(mark.item==='slap'&&elapsed<136){
     // 掌根压住接触点，头部开始偏转时回收手腕。
     const p=mat.transformPoint({x:mark.u*1024,y:mark.v*1536}),u=unit((elapsed-34)/102)
     const press=Math.sin(unit(elapsed/69)*Math.PI)
     c.save();c.setTransform(scale,0,0,scale,0,0)
     c.translate(p.x-mark.dir*235*u*u,p.y+98*u*u)
     c.rotate(mark.dir*(.13*press-.66*u));c.scale(mark.dir*(1-.19*press),1+.045*press)
     c.globalAlpha=1-u*u;icon(c,tools,1,258);c.restore()
    }
   }
  }
  c.setTransform(scale,0,0,scale,0,0)
  if(dust){
   const u=(clock-flash)/340
   if(u>=1)dust=null
   else for(let i=0;i<7;i++)dot(c,dust.x+(i-3)*25*u,dust.y-(60+i%3*22)*Math.sin(u*Math.PI),16*(1-u),'#f2e2ffd0')
  }
  for(const s of shots){
   if(s.beforeRestore)continue
   const p=(clock-s.start)/s.duration
   const palm=s.item==='slap',leaf=s.item==='leaf',stamp=s.item==='stamp',ink=s.item==='ink'
   const q=leaf||s.item==='banana'||s.item==='pie'?1-(1-p)**2:p
   const dest=destination(s)
   c.save()
   if(s.item==='kick'){
    const u=(1-p)**1.22,size=235+54*s.power
    c.translate(s.x-s.dir*194*u,s.y+size*.22+606*u);c.rotate(s.dir*(.21+.36*u))
    c.scale(s.dir,1);boot(c,size*(1+.48*u),1-.74*u);c.restore();continue
   }
   if(s.item==='shoe'){
    const u=1-p
    c.translate(s.x-410*s.dir*u**1.55,s.y+145*u*u-86*Math.sin(p*Math.PI))
    c.scale(s.dir,1)
    if(p>.23){
     c.globalAlpha=Math.sin(p*Math.PI)
     shape(c,'M-50 -72Q-180 -66 -275 18Q-150 -46 -51 -53M-60 -28L-218 38L-61 -4M-55 23L-167 74L-39 50','#fff7ae','#e46126',3)
     c.globalAlpha=1
    }
    c.rotate(.51-1.53*u);shoe(c,248+76*u,unit(p*1.26));c.restore();continue
   }
   if(palm){c.translate(s.x-360*s.dir*(1-p)**2,s.y+80*(1-p)**2);c.scale(s.dir,1)}
   else if(stamp)c.translate(s.x,s.y-60-230*(1-p))
   else if(ink){c.translate(s.x,s.y);c.rotate(s.angle);c.translate((p-1)*335,0);shape(c,'M0 0L-210 -61L-60 2L-160 68Z','#151227')}
   else c.translate(dest.x+(512-dest.x)*(1-q)*.48+(leaf?Math.sin(p*9)*55*(1-p):0),dest.y+(1380-dest.y)*(1-q)-Math.sin(q*Math.PI)*240)
   c.rotate(stamp?-.34:leaf?s.dir*q*1.96+Math.sin(p*9)*.75*(1-p):s.item==='banana'?s.dir*(.48+(p-1)*7):palm?(p-1)*.8:s.dir*(p-1)*2.5)
   icon(c,tools,items.indexOf(s.item),palm?258:stamp?169:leaf?147:s.item==='banana'?183:s.item==='pie'?212:180-60*p);c.restore()
  }
  if(press||target){
   const pt=press||target!;c.save();c.translate(pt.x,pt.y);c.strokeStyle='#ffef80';c.shadowColor='#330c21';c.shadowBlur=5;c.lineWidth=7
   c.beginPath();c.arc(0,0,49,0,Math.PI*2);c.stroke()
   if(charging!==undefined){
    const v=power()
    c.beginPath();c.arc(0,0,70,0,Math.PI*2);c.lineWidth=16;c.strokeStyle='#2e183f';c.stroke()
    c.beginPath();c.arc(0,0,70,-Math.PI/2,Math.PI*(2*v-.5));c.strokeStyle=v>=.85?'#ff5735':'#fff093';c.lineWidth=11;c.stroke()
   }
   c.restore()
  }
 }
 function restore(){
  for(const shot of shots)shot.beforeRestore??=locate(shot)
  audio.stop()
  reaction=new Reaction(role.head);pig=reaction.pig
  panes.forEach((_,i)=>glass[i]=new Glass(i))
  for(const layer of layers){
   delete snapshots[layer];tails[layer].length=0
  }
  filled.clear();heat.clear()
  marks.length=active.length=imprints.length=0
  last=charging=undefined;target=press=dust=null
  tilt=levelNow=0;contact=winceAt=burstAt=-1e5;idle=clock+3500
  recover()
  draw(ctx,0)
 }
 let ctx:Ctx
 const stage=document.querySelector<HTMLElement>('#game')!
 const width=()=>import.meta.env.DEV?1024:Math.min(1024,Math.max(512,2*Math.ceil(stage.clientWidth*devicePixelRatio/2)))
 const game=new Phaser.Game({type:Phaser.CANVAS,clearBeforeRender:false,parent:'game',width:width(),height:width()*1.5,transparent:true,banner:false,audio:{noAudio:true},input:{keyboard:false,mouse:false,touch:false},scene:{
  create(this:Phaser.Scene){
   ctx=this.game.canvas.getContext('2d')!
   const observer=new ResizeObserver(()=>{
    if(ctx.canvas.width!==width()){this.scale.resize(width(),width()*1.5);dirty=true}
   })
   observer.observe(stage)
   this.events.once('shutdown',()=>observer.disconnect())
   this.game.canvas.addEventListener('contextrestored',recover)
   draw(ctx,0);document.querySelector('#game')!.setAttribute('data-ready','1')
  },
  update(_:number,dt:number){if(!manual)draw(ctx,Math.min(maxStep,dt))}
 }})
 const fire=(p:Point,item:Item,dx=0,dy=0,result?:Flight['result'])=>{
  shots.push({...p,item,result,power:item==='kick'?power():0,dir:Math.abs(dx)>24?Math.sign(dx):p.x>512?-1:1,angle:dx||dy?Math.atan2(dy,dx):0,start:clock,duration:reduced()?1:travel[item]})
  charging=undefined;press=null;dirty=true
 }
 if(import.meta.env.DEV)Object.assign(window,{__arcade:{fire,charge,freeze(value=true,s=73){manual=value;seed=s},step(ms:number){dirty=true;draw(ctx,ms)},recover,restore,marks,score,get reaction(){return reaction},get pose(){return pose},ink,active,canvas:()=>ctx.canvas.toDataURL(),clock:()=>clock,source:()=>ctx.canvas}})
 return {fire,charge,restore,aim(p:Point|null,hold=false){if(hold)press=p;else target=p;dirty=true},canvas:()=>game.canvas,time:()=>clock}
}
