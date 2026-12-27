import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { query, PublicError } from '../server/validation.ts'
import { Store, day } from './store.ts'

// 通过内存库推进测试时间和注入回滚故障，运行时绑定另外由本机 Worker 测试覆盖。
function fixture() {
  const db=new DatabaseSync(':memory:')
  const storage={
    transactionSync<T>(fn:()=>T) {
      db.exec('BEGIN')
      try { const result=fn(); db.exec('COMMIT'); return result }
      catch(err) { db.exec('ROLLBACK'); throw err }
    },
    sql:{exec(sql:string,...args:(string|number)[]) {
      if (sql.trimStart().startsWith('CREATE TABLE')) return db.exec(sql)
      const rows=db.prepare(sql).all(...args)
      return {one:()=>rows[0],toArray:()=>rows,rowsWritten:db.prepare('SELECT changes() AS n').get()?.n,
        [Symbol.iterator]:()=>rows[Symbol.iterator]()}
    }}
  }
  const store=new Store(storage as unknown as ConstructorParameters<typeof Store>[0])
  const count=(table:string)=>db.prepare('SELECT COUNT(*) AS n FROM '+table).get()?.n
  return {store,db,count}
}
const value=(text:string,region='')=>({clientId:'测试幂等键',text,nickname:'本地玩家',region})
const limited=(err:unknown)=>err instanceof PublicError && err.status===429

test('管理与公开游标、全站和分区计数、检索、事件缺口',t=>{
  const {store,db}=fixture()
  t.after(()=>db.close())
  const expires=Date.now()+30*day
  for(let i=1;i<=211;i++) store.create('玩家'+i,'请求'+i,value('检索'+i,['@JP','@FR',''][i%3]),expires)
  const first=store.review('queue')
  assert.equal(first.items.length,200)
  assert.equal(first.before,12)
  assert.deepEqual(store.review('queue',first.before!).items.map(r=>r.id),[11,10,9,8,7,6,5,4,3,2,1])
  for(let id=1;id<=211;id++) {
    store.moderate('approve',id)
    store.report('另一位玩家'+id,id,'本地举报')
  }
  assert.equal(store.review('reports',store.review('reports').before!).items.length,11)
  assert.equal(store.review('audit',store.review('audit').before!).items.length,11)
  const page=store.list('玩家204',query.parse({q:'检索2',region:'@JP',limit:'3'}))
  assert.equal(page.total,211)
  assert.equal(page.filtered,7)
  assert.equal(page.unselected,70)
  assert.deepEqual(page.items.map(r=>r.id),[210,207,204])
  assert(page.items[2].mine)
  const next=store.list('',query.parse({q:'检索2',region:'@JP',cursor:String(page.cursor),limit:'3'}))
  assert.equal(next.filtered,7)
  assert.deepEqual(next.items.map(r=>r.id),[201,27,24])
  assert.equal(store.list('',query.parse({region:'-'})).filtered,70)
  assert.equal(store.replay(0).events.length,200)
  assert.equal(store.replay(0).more,true)
  assert.equal(store.replay(200).events.length,11)
  db.exec('DELETE FROM events WHERE seq<10')
  assert.equal(store.replay(0).reset,true)
  assert.equal(store.replay(9).reset,false)
  assert.equal(store.replay(212).reset,true)
})

test('三秒、每分钟十条、重试与规范化重复内容；注入事件失败校验整笔回滚',t=>{
  const {store,db,count}=fixture()
  t.after(()=>db.close())
  const expires=Date.now()+30*day
  const send=(i:number,text='测试'+i)=>store.create('甲','幂等'+i,value(text),expires,i)
  send(0,'Ａ 测试')
  assert.deepEqual(store.create('甲','幂等0',value('Ａ 测试'),expires,10),{status:'pending'})
  assert.throws(()=>send(2999),limited)
  assert.throws(()=>send(3000,'a测试'),limited)
  for(let i=1;i<10;i++) send(3000*i)
  assert.throws(()=>send(59999),limited)
  send(60000)
  assert.equal(count('comments'),11)
  store.moderate('approve',1)
  db.exec("CREATE TRIGGER stop_event BEFORE INSERT ON events BEGIN SELECT RAISE(ABORT,'回滚测试'); END")
  assert.throws(()=>store.like('乙',1),/回滚测试/)
  assert.throws(()=>store.moderate('approve',2),/回滚测试/)
  assert.equal(count('plus_ones'),0)
  assert.equal(count('audit'),1)
  assert.equal(store.stats().total,1)
  assert.equal(store.watermark(),1)
  assert.equal(store.review('queue').items.length,10)
})

test('待审、公开和恢复消息长期保留；隐藏与清除 30 天、举报 90 天、审计 180 天',t=>{
  const {store,db,count}=fixture()
  t.after(()=>db.close())
  const expires=Date.now()+30*day
  for(let i=1;i<=5;i++) store.create('玩家'+i,'不重复'+i,value('保留'+i),expires)
  for(const id of [2,3,4,5]) store.moderate('approve',id)
  store.moderate('hide',3)
  store.moderate('erase',4)
  store.moderate('hide',5)
  store.moderate('restore',5)
  store.report('其他人',2,'测试')
  const now=Date.now()
  store.expire(now+29*day)
  assert.equal(count('comments'),5)
  store.expire(now+31*day)
  assert.equal(count('sessions'),0)
  assert.equal(count('comments'),3)
  assert.equal(count('reports'),1)
  assert.equal(count('audit'),8)
  store.expire(now+91*day)
  assert.equal(count('reports'),0)
  assert.equal(count('audit'),8)
  assert.equal(store.expire(now+181*day),null)
  assert.equal(count('audit'),0)
  assert.deepEqual(store.review('queue').items.map(r=>r.id),[1])
  assert.deepEqual(store.list('',query.parse({})).items.map(r=>r.id),[5,2])
})

test('全球榜只列个人最好成绩，同分并列、榜外本人可查，绝不返回标识',()=>{
 const {store}=fixture()
 const end=Date.now()+day
 for(let i=0;i<56;i++){
  const key='私密'+i
  store.joinRank(key,end,'玩家'+i,'JP',false)
  const entry=store.racer(key)!.entry
  assert.equal(store.saveBest(key,entry,i===0?60:61-i),true)
  assert.equal(store.saveBest(key,entry,1),false)
 }
 const board=store.leaderboard('私密55')
 assert.equal(board.rows.length,50)
 assert.deepEqual(board.rows.slice(0,3).map(r=>r.rank),[1,1,3])
 assert.equal(board.me!.rank,56)
 assert.equal(board.me!.best,6)
 assert(!JSON.stringify(board).includes('私密'))
 assert.equal(store.leaderboard('').me,null)
 assert.equal(store.leaderboard('私密1').rows.filter(r=>r.mine).length,1)
 assert.deepEqual(Object.keys(board.rows[0]).sort(),['best','mine','nickname','rank','region'])
 store.joinRank('待击',end,'无名','',false)
 assert.equal(store.leaderboard('待击').me!.rank,0)
 assert.equal(store.leaderboard('待击').rows.some(r=>r.mine),false)
})

test('全球榜撤回、隐藏、重入、禁言和过期均不能被旧连接恢复',()=>{
 const {store,count}=fixture(),now=Date.now(),key='个人'
 store.joinRank(key,now+day,'白鹤','JP',false)
 const first=store.racer(key)!.entry
 store.saveBest(key,first,150)
 store.hideRankFlag(key)
 assert.equal(store.leaderboard(key).rows[0].region,'')
 store.leaveRank(key)
 assert.equal(count('leaderboard'),0)
 assert.equal(store.saveBest(key,first,999),false)
 store.joinRank(key,now+day,'飞鸟','FR',false)
 const second=store.racer(key)!.entry
 assert.notEqual(first,second)
 assert.equal(store.saveBest(key,first,999),false)
 assert.equal(store.leaderboard(key).me!.best,0)
 store.saveBest(key,second,105)
 store.joinRank(key,now+day,'金鱼','',true,now+5000)
 assert.deepEqual(store.leaderboard(key).me,{rank:1,best:105,nickname:'金鱼',region:'',mine:true})
 assert.deepEqual(store.leaderboard(key,now+day),{rows:[],me:null})
 store.expire(now+day)
 assert.equal(count('leaderboard'),0)
 store.joinRank(key,now+day,'飞鸟','FR',false)
 const last=store.racer(key)!.entry
 store.create(key,'测试凭证',{text:'测试',nickname:'飞鸟',region:'',clientId:'test_123'},now+day)
 store.moderate('mute',1)
 assert.equal(store.racer(key),undefined)
 assert.equal(store.saveBest(key,last,20),false)
})
