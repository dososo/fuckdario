// 仅连接独立本地测试对象。使用真实 Cookie 流程，不读取生产数据。
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {WebSocket} from 'ws'
import {setTimeout as sleep} from 'node:timers/promises'
const origin='http://127.0.0.1:8793',path='/api/leaderboard'
async function session() {
  const r=await fetch(origin+'/api/session')
  return r.headers.get('set-cookie')!.split(';')[0]
}
async function board(cookie:string,body?:object,from=origin) {
  const res=await fetch(origin+path,{method:body?'POST':'GET',headers:{
    'content-type':'application/json',cookie,origin:from,'x-arcade-region':'US','cf-ipcountry':'FR'
  },body:JSON.stringify(body)})
  return {code:res.status,value:await res.json(),cache:res.headers.get('Cache-Control')}
}
const join={action:'join',nickname:'小海豹',showRegion:true}
function connect(cookie:string,from=origin) {
  return new WebSocket(origin.replace('http','ws')+'/api/rank-live',{origin:from,headers:{cookie}})
}
async function start(cookie:string) {
  const ws=connect(cookie)
  const [hello]=await once(ws,'message')
  const {ticket}=JSON.parse(String(hello))
  assert(ticket)
  let n=0
  const t=Date.now()
  function send(kind:string,...rest:unknown[]) {
    ws.send(JSON.stringify([ticket,++n,Date.now()-t,kind,...rest]))
    return n
  }
  const hit=()=>send('land',send('fire',0,true),'hit',16)
  const save=async()=>{
    const response=once(ws,'message')
    send('save')
    return JSON.parse(String((await response)[0]))
  }
  return {ws,send,hit,save}
}
test('同源会话、名单隔离、退出撤销、本人排名与旧流失效',{timeout:20000},async t=>{
 const a=await session(),b=await session()
 assert.equal((await board('',join)).code,401)
 assert.equal((await board(a,join,'https://outside.invalid')).code,403)
 for(const extra of [{score:9999},{region:'US'},{best:777},{player:'other'}])assert.equal((await board(a,{...join,...extra})).code,400)
 assert.equal((await board(a,{...join,nickname:'例子@a.invalid'})).code,422)
 await assert.rejects(once(connect(a),'open'),/403/)
 await assert.rejects(once(connect(a,'https://outside.invalid'),'open'),/403/)
 const enrolled=await board(a,join)
 assert.equal(enrolled.code,200)
 assert.equal(enrolled.value.me.region,'')
 assert.equal(enrolled.value.me.rank,0)
 assert.equal((await board(b)).value.me,null)
 const x=await start(a)
 t.after(()=>x.ws.close())
 await assert.rejects(once(connect(a),'open'),/409/)
 for(let i=0;i<5;i++){x.hit();await sleep(109+i*7)}
 assert.equal((await x.save()).best,5)
 const first=await board(a)
 assert.equal(first.value.me.best,5)
 assert(first.value.me.rank>=1)
 assert.match(first.cache!,/no-store/)
 const other=await board(b)
 const row=other.value.rows.find((r:any)=>r.nickname===join.nickname && r.best===5)
 assert(row&&!row.mine)
 assert.deepEqual(Object.keys(row).sort(),['best','mine','nickname','rank','region'])
 const close=once(x.ws,'close')
 x.hit()
 assert.equal((await board(a,{action:'leave'})).value.me,null)
 await close
 assert.equal((await board(a,join)).value.me.best,0)
 assert.equal((await board(a,{action:'leave'})).code,200)
})
test('畸形帧和同一出手重复结算均不能写入，异常连接冷却',{timeout:12000},async()=>{
 for(const abuse of ['重复','无效']){
  const cookie=await session()
  await board(cookie,join)
  const x=await start(cookie)
  const closed=once(x.ws,'close')
  if(abuse==='重复'){
   const fire=x.send('fire',1,true)
   x.send('land',fire,'hit',16);x.send('land',fire,'hit',16)
  }else x.ws.send(JSON.stringify({score:9999}))
  assert.equal((await closed)[0],4003)
  assert.equal((await board(cookie)).value.me.best,0)
  await assert.rejects(once(connect(cookie),'open'),/429/)
  await board(cookie,{action:'leave'})
  await board(cookie,join)
  await assert.rejects(once(connect(cookie),'open'),/429/)
  await board(cookie,{action:'leave'})
 }
})
test('断线只结算有效出手，重新连接后低分不能替换纪录',{timeout:12000},async()=>{
 const a=await session()
 await board(a,join)
 const x=await start(a)
 x.hit();await sleep(170);x.hit()
 const closed=once(x.ws,'close')
 x.ws.close()
 await closed
 await sleep(120)
 assert.equal((await board(a)).value.me.best,2)
 const y=await start(a)
 y.hit()
 y.send('save')
 await sleep(100)
 assert.equal((await board(a)).value.me.best,2)
 y.ws.close()
 await board(a,{action:'leave'})
})
