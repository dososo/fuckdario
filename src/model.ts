export const items = ['egg','slap','leaf','tomato','ink','pie','flour','banana','stamp','shoe','kick'] as const
export type Item=typeof items[number]
export type Part='glasses'|'left'|'right'|'forehead'|'hair'|'robe'|'knee'|'base'|'miss'
export type Layer='face'|'lens'|'coat'
export const maxStep=66
// 浮点时钟累加可能比目标时刻少一个尾数，容差小于一纳秒。
export const arrived=(clock:number,start:number,duration:number)=>clock+1e-7>=start+duration
export const travel:Record<Item,number>={egg:147,slap:58,leaf:262,tomato:160,ink:102,pie:188,flour:206,banana:240,stamp:111,shoe:118,kick:140}
export type PigCue='ears'|'snout'|'puff'|'ready'|'other'|'bank'|'gold'|'sneeze'
export type Mark={pig?:PigCue,toot?:number,id:number,seed:number,item:Item,part:Part,layer:Layer,u:number,v:number,dir:number,angle:number,combo:string,offsetX:number,offsetY:number,used?:boolean,stamp?:string,low?:boolean,dizzy?:boolean,hint?:boolean,unbaked?:boolean,power?:number}
export const level=(n:number)=>n>=20?3:n>=10?2:n>=4?1:0
export function random(seed:number){
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
export const recipes:Partial<Record<Item,[Item,string]>>={flour:['egg','paste'],ink:['leaf','print'],tomato:['pie','dessert']}
export function creamSpots(m:Mark,local:boolean){
 if(m.layer==='coat'||m.v<=.25||m.v>=.53)return
 return {browX:m.u>.5?(local?625:690):(local?420:320),browY:local?499:423,lipX:local?535:515,lipY:local?706:653}
}
function touches(a:Mark,m:Mark,tilt:number,local:boolean){
 if((a.layer==='coat')!==(m.layer==='coat'))return false
 // 把本次命中换到材料的坐标系。镜片绕鼻梁旋转，袍子与头部分开判定。
 let x=m.u*1024,y=m.v*1536
 if(a.layer!==m.layer){
  const angle=m.layer==='lens'?tilt:-tilt,c=Math.cos(angle),s=Math.sin(angle)
  const dx=x-520,dy=y-544
  x=520+c*dx-s*dy;y=544+s*dx+c*dy
 }
 const near=(cx:number,cy:number,w:number,h:number)=>Math.hypot((x-cx)/w,(y-cy)/h)<=1
 const ax=a.u*1024+a.offsetX,ay=a.v*1536+a.offsetY
 if(a.item==='leaf'){
  const angle=a.dir*1.96
  return near(ax+36*Math.sin(angle),ay-36*Math.cos(angle),106,106)
 }
 if(a.item==='egg')return near(ax,ay+24,105,a.part==='glasses'?105:132)
 const cream=creamSpots(a,local)
 return cream?near(cream.browX,cream.browY,115,56)||near(cream.lipX,cream.lipY,119,72):near(ax,ay-13,122,68)
}
export function combine(m:Mark,marks:Mark[],tilt:number,local=true){
 if(m.item==='banana'&&tilt&&m.layer!=='coat'&&Math.abs(tilt)<.099)return 'tilt'
 const pair=recipes[m.item]
 if(!pair)return ''
 const other=marks.findLast(a=>a.item===pair[0]&&!a.used&&touches(a,m,tilt,local))
 if(!other)return ''
 other.used=true
 return pair[1]
}
export class Score{
 last=-Infinity;chain=0;points=0;count=0
 private roundStart=0
 hit(t:number,bonus:boolean){
  this.chain=t-this.last<=1500?this.chain+1:1
  this.last=t;this.count++
  this.points+=10*this.factor+(bonus?50:0)
 }
 // 连击跨模式保留，挑战倍率和五连任务只看本轮内的连续命中。
 startRound(){this.points=0;this.roundStart=this.count}
 endRound(){this.points=this.roundStart=0}
 get roundChain(){return Math.min(this.chain,this.count-this.roundStart)}
 get factor(){return Math.min(5,1+Math.floor(this.roundChain/5))}
}
const goals=[0,1,2,3,4,5]
export class Challenge{
 ends=0;cards:{name:number,done:boolean}[]=[]
 private recent:Item[]=[];private glasses=0;private cheek=''
 start(now:number,rng=Math.random){
  this.ends=now+30000;this.glasses=0;this.recent=[];this.cheek=''
  const bag=goals.slice()
  this.cards=Array.from({length:3},()=>({name:bag.splice(Math.floor(rng()*bag.length),1)[0],done:false}))
 }
 check(m:Mark,score:Score){
  if(!this.ends)return
  this.recent=[...this.recent.slice(-2),m.item]
  if(m.part==='glasses')this.glasses++
  const cheek=m.part==='left'||m.part==='right'?m.part:''
  const conditions=[!!cheek&&!!this.cheek&&this.cheek!==cheek,new Set(this.recent).size===3,this.glasses>=2,m.part==='knee',m.item==='stamp',score.roundChain>=5]
  this.cheek=cheek
  for(const card of this.cards)if(!card.done&&conditions[card.name]){card.done=true;score.points+=100}
 }
}
