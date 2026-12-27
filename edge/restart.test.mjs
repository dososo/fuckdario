// 用本机 Wrangler 自带的隔离模拟器。无远程绑定，生成一次性管理员密钥。
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {createRequire} from 'node:module'
import {realpathSync} from 'node:fs'
import {buildSync} from 'esbuild'
const {Miniflare}=createRequire(realpathSync(process.env.WRANGLER_BIN || 'node_modules/.bin/wrangler'))('miniflare')
const script=buildSync({entryPoints:['edge/index.ts'],format:'esm',bundle:true,external:['cloudflare:*'],write:false}).outputFiles[0].text
const options=key=>({cf:false,unsafeInspectDurableObjects:true,workers:[{config:{name:'test',compatibilityDate:'2026-11-01',
manifest:{mainModule:'worker.js',modules:{'worker.js':{type:'esm',contents:script}}},
env:{MOD_KEY:{type:'text',value:key},WORLD:{type:'durable-object',worker:'test',exportName:'World'}},
exports:{World:{type:'durable-object',storage:'sqlite'}}}}]})
const first=crypto.randomUUID(), settings=options(first)

test('只读免入库、地区来源、休眠恢复、重启及管理密钥轮换',async t=>{
  const mf=new Miniflare(settings)
  t.after(()=>mf.dispose())
  const origin='https://worker.invalid'
  const request=async(path,body,cookie='',auth='',country='FR')=>{
    const res=await mf.dispatchFetch(origin+path,{method:body?'POST':'GET',redirect:'manual',
      headers:{origin,'content-type':'application/json',cookie,authorization:'Bearer '+auth,'CF-IPCountry':'CN'},
      body:JSON.stringify(body),cf:{country}})
    return {status:res.status,value:await res.json(),headers:res.headers}
  }
  const queue=auth=>request('/api/admin',{action:'queue'},'',auth)
  assert.equal((await mf.dispatchFetch('http://worker.invalid/api/session',{redirect:'manual'})).status,403)
  assert.equal((await mf.dispatchFetch('http://worker.invalid/healthz',{redirect:'manual'})).status,308)
  const getDB=()=>mf.unsafeGetDurableObjectStorage('test','World',{name:'world'})
  const readers=await Promise.all(Array.from({length:20},()=>request('/api/session')))
  const cookie=readers[0].headers.get('set-cookie').split(';')[0]
  assert(readers.every(r=>r.value.region==='FR' && r.headers.get('set-cookie').includes('Secure')))
  const db=await getDB()
  assert.deepEqual(await db.exec('SELECT COUNT(*) AS n FROM sessions'),[{n:0}])
  assert.equal((await request('/api/session',undefined,cookie,'','XX')).value.region,'')
  const post={clientId:crypto.randomUUID(),text:'重启后仍是我的消息',region:'JP'}
  assert.equal((await request('/api/comments',post,cookie)).value.status,'pending')
  assert.deepEqual(await db.exec('SELECT COUNT(*) AS n FROM sessions'),[{n:1}])
  assert.equal((await queue(first)).value.items[0].region,'@FR')
  const {id}=(await queue(first)).value.items[0]
  await mf.unsafeEvictDurableObject('test','World',{name:'world',webSockets:'hibernate'})
  assert.equal((await request('/api/session',undefined,cookie)).headers.has('set-cookie'),false)
  const replacement=crypto.randomUUID()
  await mf.setOptions(options(replacement))
  assert.equal((await queue(first)).status,401)
  assert.equal((await queue(replacement)).value.items[0].id,id)
  assert.equal((await request('/api/admin',{action:'approve',id},'',replacement)).status,200)
  assert.equal((await request('/api/comments',undefined,cookie)).value.items[0].mine,true)
  assert.equal((await request('/api/comments',post,cookie)).value.item.id,id)
  const b=readers[1].headers.get('set-cookie').split(';')[0]
  assert.equal((await request('/api/comments',{...post,region:''},b)).value.status,'pending')
  assert.equal((await queue(replacement)).value.items[0].region,'')
  assert.equal((await request('/api/admin',{action:'erase',id},'',replacement)).status,200)
  assert.deepEqual(await (await getDB()).exec('SELECT author,nickname,region,text,plus FROM comments WHERE id=?',id),
    [{author:'',nickname:'',region:'',text:'',plus:0}])
})

test('榜单只用平台地区，连接休眠后接着计分，重启保留排名且隐藏地区和撤榜生效',{timeout:20000},async t=>{
  const mf=new Miniflare(settings)
  t.after(()=>mf.dispose())
  const origin='https://rank.invalid'
  async function api(path,cookie='',country='JP',body){
    const r=await mf.dispatchFetch(origin+'/api/'+path,{method:body?'POST':'GET',
      headers:{origin,cookie,'content-type':'application/json','x-arcade-region':'US','cf-ipcountry':'CN'},
      cf:{country},body:body&&JSON.stringify(body)})
    assert.equal(r.status,200)
    return path==='session'?r.headers.get('set-cookie').split(';')[0]:r.json()
  }
  const a=await api('session'),b=await api('session')
  const join={action:'join',nickname:'白雪猫',showRegion:true}
  assert.equal((await api('leaderboard',a,'TW',join)).me.region,'TW')
  assert.equal((await api('leaderboard',b,'FR',{...join,showRegion:false})).me.region,'')
  const response=await mf.dispatchFetch(origin+'/api/rank-live',{headers:{upgrade:'websocket',origin,cookie:a}})
  assert.equal(response.status,101)
  const ws=response.webSocket
  const next=()=>new Promise(resolve=>ws.addEventListener('message',e=>resolve(JSON.parse(e.data)),{once:true}))
  const hello=next()
  ws.accept()
  const {ticket}=await hello
  const at=Date.now()
  let seq=0
  const send=(...args)=>ws.send(JSON.stringify([ticket,++seq,Date.now()-at,...args]))
  const hit=()=>{send('fire',1,true);send('land',seq,'hit',16)}
  hit()
  await new Promise(r=>setTimeout(r,100))
  await mf.unsafeEvictDurableObject('test','World',{name:'world',webSockets:'hibernate'})
  hit()
  const score=next()
  send('save')
  assert.deepEqual(await score,{best:2})
  ws.close(1000)
  await mf.setOptions(options(crypto.randomUUID()))
  const p=await api('leaderboard',b)
  assert.deepEqual(p.rows,[{rank:1,nickname:'白雪猫',region:'TW',best:2,mine:false}])
  assert.equal(p.me.rank,0)
  const a1=await api('leaderboard',a)
  assert.equal(a1.me.rank,1)
  assert.equal(a1.me.best,2)
  await api('leaderboard',a,'TW',{action:'hide'})
  assert.equal((await api('leaderboard',b)).rows[0].region,'')
  await api('leaderboard',a,'TW',{action:'leave'})
  assert.deepEqual((await api('leaderboard',a)).rows,[])
})
