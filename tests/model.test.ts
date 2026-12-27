import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Challenge,Score,arrived,combine,level,random,type Mark,type Item,type Layer} from '../src/model.ts'
test('连击边界、五倍上限与组合加分独立，重开保留累计命中',()=>{
 const s=new Score()
 s.hit(0,false);s.hit(1500,false);assert.equal(s.chain,2)
 s.hit(3001,false);assert.equal(s.chain,1)
 for(let i=1;i<=20;i++)s.hit(3001+i*33,false)
 assert.equal(s.factor,5);const p=s.points;s.hit(3701,true);assert.equal(s.points-p,100)
 s.startRound();assert.equal(s.chain,22);assert.equal(s.count,24);assert.equal(s.points,0);assert.equal(level(s.count),3)
 assert.deepEqual([0,3,4,9,10,19,20].map(level),[0,0,1,1,2,2,3])
})
test('第 103 击结算后继续，开始和重开只重算本轮得分与任务',()=>{
 const s=new Score(),c=new Challenge()
 s.startRound()
 for(let i=0;i<103;i++)s.hit(147+292*i,false)
 s.endRound()
 assert.deepEqual([s.chain,s.last,s.points,s.factor],[103,29931,0,5])
 s.hit(30223,false);assert.equal(s.chain,104)
 c.start(30300,()=>.99);s.startRound()
 const five=c.cards.find(card=>card.name===5)!
 const hit=(t:number)=>{s.hit(t,false);c.check(mark('egg',420,550),s)}
 for(let i=1;i<=4;i++)hit(30300+100*i)
 assert.deepEqual([s.chain,s.points,s.factor,five.done],[108,40,1,false])
 hit(30800)
 assert.deepEqual([s.chain,s.points,s.factor,five.done],[109,160,2,true])
 c.start(30900,()=>.99);s.startRound();hit(31000)
 assert.deepEqual([s.chain,s.points,s.factor,c.cards[0].done],[110,10,1,false])
 hit(32501)
 assert.deepEqual([s.chain,s.roundChain,s.factor],[1,1,1])
})
test('长连击不截断，倍率只影响得分',()=>{
 const s=new Score()
 for(let i=1;i<=1_000_000;i++){
  s.hit(i*200,false)
  if([99,100,103,104,999,1000,10000,100000,1000000].includes(i))assert.equal(s.chain,i)
 }
 assert.equal(s.factor,5)
})
function mark(item:Item,x:number,y:number,layer:Layer='face'):Mark{
 return {item,layer,u:x/1024,v:y/1536,offsetX:0,offsetY:0,dir:x>512?-1:1,angle:0,part:layer==='coat'?'robe':layer==='lens'?'glasses':'left',id:1,seed:73,combo:''}
}
test('组合保留原材料，远处不触发，重复同一份不加分',()=>{
 for(const [a,b] of [['egg','flour'],['leaf','ink'],['pie','tomato']] as const){
  const old=mark(a,405,505),newer=mark(b,890,505)
  assert.equal(combine(newer,[old],0),'');newer.u=434/1024
  assert.ok(combine(newer,[old],0));assert.equal(combine(newer,[old],0),'');assert.equal(old.item,a)
 }
 const m={item:'banana',layer:'lens'} as Mark
 assert.equal(combine(m,[],0),'');assert.ok(combine(m,[],.07));assert.equal(combine(m,[],.132),'')
})
test('三卡不重复、30 秒、每卡只结一次',()=>{
 const c=new Challenge(),s=new Score()
 for(let i=1;i<=50;i++){
  c.start(44,random(i));assert.equal(new Set(c.cards.map(x=>x.name)).size,3);assert.equal(c.ends,30044)
  for(let n=1;n<=6;n++)s.hit(i*100+n,false)
  s.points=0
  for(let n=0;n<2;n++)for(const [item,part] of [['stamp','left'],['egg','right'],['ink','knee'],['slap','glasses'],['pie','glasses']])c.check({item,part} as Mark,s)
  assert.equal(s.points,300)
 }
})

test('菜叶在腰带成形，原肩膀不触发，命中叶片只加一次',()=>{
 const leaf={...mark('leaf',315,706,'coat'),offsetY:237}
 assert.equal(combine(mark('ink',315,706,'coat'),[leaf],0),'')
 const hit=mark('ink',353,956,'coat')
 assert.equal(combine(hit,[leaf],0),'print')
 assert.equal(combine(hit,[leaf],0),'')
})
test('蛋液按痕迹偏移判定，衣袍不能借下巴的蛋液得分',()=>{
 const egg=mark('egg',509,810)
 assert.equal(combine(mark('flour',509,982,'coat'),[egg],0),'')
 assert.equal(combine(mark('flour',590,810),[egg],0),'paste')
 const drift={...mark('egg',390,400),offsetX:90}
 assert.equal(combine(mark('flour',306,400),[drift],0),'')
 assert.equal(combine(mark('flour',524,451),[drift],0),'paste')
})
test('奶油落在眉毛和胡须，两处共享一次组合，兼容两种角色',()=>{
 const pie=mark('pie',680,655)
 assert.equal(combine(mark('tomato',680,655),[pie],0),'')
 assert.equal(combine(mark('tomato',474,719),[pie],0),'dessert')
 assert.equal(combine(mark('tomato',625,499),[pie],0),'')
 assert.equal(combine(mark('tomato',690,423),[mark('pie',680,655)],0,false),'dessert')
 assert.equal(combine(mark('tomato',425,860,'coat'),[mark('pie',425,860,'coat')],0),'dessert')
})
test('旋转镜片上的材料可从脸部局部坐标命中',()=>{
 const leaf={...mark('leaf',645,560,'lens'),offsetX:38}
 assert.equal(combine(mark('ink',655,684),[leaf],0),'')
 assert.equal(combine(mark('ink',655,684),[leaf],.132),'print')
})
test('小数帧时不会把恰好到达的命中延后，也不提前一微秒',()=>{
 const start=17.01,contact=start+110+1
 assert(contact-start<111)
 assert(arrived(contact,start,111))
 assert(!arrived(contact-.001,start,111))
})
