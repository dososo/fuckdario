import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,rankAction,rankName,startRun} from '../edge/rank.ts'

function play() {
 const time=100000,s=startRun('玩家','本次',time+86400000,0,time)
 const send=(t:number,kind:string,args:unknown[],server=t)=>advance(s,JSON.stringify([s.ticket,s.seq+1,t,kind,...args]),time+server)
 const fire=(t:number,server=t)=>send(t,'fire',[0,false],server)
 const land=(t:number,id=s.seq,server=t,flight=150)=>send(t,'land',[id,'hit',flight],server)
 return {s,send,fire,land,time}
}
test('同一出手只能结算一次，遗漏首击、伪造总分、过早落地、跨局和重放均拒绝',()=>{
 const {s,send,fire,land,time}=play()
 assert(!rankAction.safeParse({action:'join',nickname:'小猫',showRegion:true,score:99999}).success)
 assert.equal(advance(s,'{"score":99999}',time),'invalid')
 assert.equal(advance(s,'[',time),'invalid')
 assert.equal(advance(s,'x'.repeat(500),time),'invalid')
 assert.equal(advance(s,JSON.stringify(['另一局',1,0,'save']),time),'invalid')
 assert.equal(advance(s,JSON.stringify([s.ticket,2,0,'save']),time),'invalid')
 assert.equal(land(100),'invalid')
 assert.equal(fire(150),'ok')
 assert.equal(land(152,s.seq,152,2),'invalid')
 assert.equal(fire(280),'ok')
 const n=s.seq
 assert.equal(land(430,n),'ok')
 assert.equal(land(431,n),'invalid')
 assert.equal(send(432,'land',[n,999]),'invalid')
 assert.equal(s.peak,1)
 assert.equal(advance(s,JSON.stringify([s.ticket,s.seq+1,0,'save']),s.expires),'invalid')
})
test('命中以服务器核验的出手为准，允许落点乱序、网络抖动，打空不计，超时重算',()=>{
 const {s,send,fire,land}=play()
 fire(0);fire(98)
 assert.equal(land(248,2,640),'ok')
 assert.equal(land(273,1,640),'ok')
 fire(610,660);send(760,'land',[5,'miss',150])
 assert.equal(s.chain,2)
 fire(1623);land(1773)
 assert.equal(s.chain,3)
 fire(3124);land(3274)
 assert.equal(s.chain,1)
 assert.equal(send(3400,'save',[]),'save')
 assert.equal(s.peak,3)
})
test('持续超速、时钟跳跃和长期机械等间隔被拒，正常千连无上限',()=>{
 const burst=play()
 for(let i=0;i<8;i++)assert.equal(burst.fire(i*4),'ok')
 assert.equal(burst.fire(33),'invalid')
 assert.equal(play().fire(9000,30),'invalid')
 const robot=play()
 for(let i=0;i<42;i++){
  if(robot.fire(i*240)==='invalid'){assert(i>=36);break}
  robot.land(i*240+147)
 }
 assert(robot.s.chain<42)
 const normal=play()
 let t=0
 for(let i=0;i<1010;i++){
  t+=193+13*(i%7)
  assert.equal(normal.fire(t),'ok')
  assert.equal(normal.land(t+150),'ok')
 }
 assert.equal(normal.s.peak,1010)
})
test('榜单昵称拒绝联系方式、危险内容、伪装标记和控制字符',()=>{
 for(const name of ['冲锋鸡蛋53','Moon Egg23','ねこ','لوز','ดาวแมว','雲雀🦊'])assert.equal(rankName(name),name)
 for(const name of ['','\u202e昵称','12345678','admin','一二138****1234','a@b.invalid','www.site','电话1234','微信','138'+'0'.repeat(8),'ＱＱ１２３４５６','<b>x</b>','猫'.repeat(18)])assert.throws(()=>rankName(name))
})
test('空保存不回写，保存指令也受实时帧频控制',()=>{
 const {send}=play()
 assert.equal(send(0,'save',[]),'ok')
 for(let i=1;i<=23;i++)assert.equal(send(i,'save',[]),'ok')
 assert.equal(send(24,'save',[]),'invalid')
})
test('浏览器卡顿后追帧，真实出手相隔 429 和 39 毫秒，模拟飞行仍须完整',()=>{
 const {fire,send,s}=play()
 assert.equal(fire(24337),'ok')
 assert.equal(send(24766,'land',[1,'first',157]),'ok')
 assert.equal(fire(24779),'ok')
 assert.equal(send(24818,'land',[3,'hit',151]),'ok')
 assert.equal(s.peak,2)
 assert.equal(fire(24999),'ok')
 assert.equal(send(25150,'land',[5,'hit',9]),'invalid')
})
test('拖鞋和脚踹保留原九种道具的编号，只按合法飞行时长计一次',()=>{
 const {send,s}=play()
 assert.equal(send(0,'fire',[9,false]),'ok')
 assert.equal(send(118,'land',[1,'first',118]),'ok')
 assert.equal(send(120,'land',[1,'hit',118]),'invalid')
 assert.equal(s.peak,1)
 const early=play()
 assert.equal(early.send(0,'fire',[9,false]),'ok')
 assert.equal(early.send(117,'land',[1,'first',117]),'invalid')
 const kick=play()
 assert.equal(kick.send(0,'fire',[10,false]),'ok')
 assert.equal(kick.send(140,'land',[1,'first',140]),'ok')
 assert.equal(play().send(0,'fire',[11,false]),'invalid')
})
