// 仅在本机模拟器内替换推理服务和时钟入口，生产构建不包含测试路由。
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync,realpathSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
const {Miniflare}=createRequire(realpathSync('node_modules/.bin/wrangler'))('miniflare')
const config=JSON.parse(readFileSync('wrangler.jsonc'))
const cron=config.triggers.crons[0]
const script=buildSync({stdin:{resolveDir:process.cwd(),contents:`
 import app,{World as Original} from './edge/index.ts'
 export class World extends Original {
  constructor(ctx,env){
   const kv=ctx.storage.kv
   super(ctx,{...env,AI:{run:async(model,{messages})=>{
    const item=JSON.parse(messages[1].content)
    if(Object.keys(item).sort().join()!=='nickname,text')throw Error('审核字段错误')
    if(item.text==='短时故障'&&!kv.get('retry')){kv.put('retry',true);throw Error('服务不可用')}
    if(item.text==='格式异常')return {}
    if(item.text==='慢速'){
     await new Promise(resolve=>setTimeout(resolve,250))
    }
    if(item.text.includes('围住他')||item.text==='需要保留')return {response:'HOLD'}
    return {response:'PASS'}
   }}})
  }
 }
 export default {async fetch(req,env){
  const url=new URL(req.url)
  if(url.pathname==='/local-test-tick'){
   try { await app.scheduled({cron:url.searchParams.get('c'),scheduledTime:Number(url.searchParams.get('at'))},env);return new Response('ok') }
   catch {return new Response('失败',{status:503})}
  }
  return app.fetch(req,env)
 }}
`},format:'esm',bundle:true,external:['cloudflare:*'],write:false}).outputFiles[0].text
const key=crypto.randomUUID()
const options={cf:false,unsafeInspectDurableObjects:true,workers:[{config:{name:'test',compatibilityDate:config.compatibility_date,
 manifest:{mainModule:'worker.js',modules:{'worker.js':{type:'esm',contents:script}}},
 env:{MOD_KEY:{type:'text',value:key},WORLD:{type:'durable-object',worker:'test',exportName:'World'}},
 exports:{World:{type:'durable-object',storage:'sqlite'}}}}]}
const origin='https://worker.invalid'
async function setup(t){
 const mf=new Miniflare(options)
 t.after(()=>mf.dispose())
 const req=async(path,body,cookie='',auth='')=>mf.dispatchFetch(origin+path,{method:body?'POST':'GET',headers:{origin,cookie,
  'content-type':'application/json',authorization:'Bearer '+auth},body:body&&JSON.stringify(body)})
 const api=async(path,body,cookie='',auth='')=>{
  const r=await req('/api/'+path,body,cookie,auth)
  assert.equal(r.status,200,path)
  return r.json()
 }
 const admin=(action,id)=>api('admin',{action,id},'',key)
 const post=async(text,nickname='月亮煎蛋23')=>{
  const cookie=(await req('/api/session')).headers.get('set-cookie').split(';')[0]
  assert.equal((await api('comments',{clientId:crypto.randomUUID(),text,nickname},cookie)).status,'pending')
  return cookie
 }
 const tick=async(n,expected=200,c=cron)=>{
  const r=await req('/local-test-tick?c='+encodeURIComponent(c)+'&at='+(1800000000000+n*600000))
  assert.equal(r.status,expected)
 }
 return {mf,req,api,admin,post,tick}
}

test('定时审核仅限私有入口，存疑和错误不公开，重试及重复调度不重复广播',async t=>{
 assert.deepEqual(config.triggers.crons,['*/10 * * * *'])
 assert.equal(config.ai.binding,'AI')
 const {mf,req,api,admin,post,tick}=await setup(t)
 assert.equal((await req('/api/admin',{action:'automation'})).status,401)
 assert.equal((await req('/api/admin',{action:'auto_approve',id:1},'',key)).status,400)
 assert.equal((await req('/api/autoReview')).status,404)
 const owner=await post('游戏真好玩')
 for(const text of ['需要保留','私信我','短时故障','格式异常','又多了一次连击'])await post(text)
 await post('看看','管理员')
 const r=await mf.dispatchFetch(origin+'/api/live',{headers:{upgrade:'websocket',origin,cookie:owner}})
 const ws=r.webSocket,events=[]
 ws.addEventListener('message',e=>events.push(JSON.parse(e.data)))
 ws.accept()
 await tick(1,200,'* * * * *')
 assert.equal((await api('stats')).total,0)
 await tick(1,503)
 const a=await admin('automation')
 assert.deepEqual([a.ready,a.approved,a.held,a.failed,a.retries],[true,2,4,1,1])
 assert.deepEqual((await api('comments')).items.map(r=>r.id),[6,1])
 assert.equal((await api('comments',null,owner)).items.find(r=>r.id===1).mine,true)
 await tick(1)
 assert.equal((await api('stats')).total,2)
 assert.deepEqual(events.filter(e=>e.type==='comment.created').map(e=>e.item.id),[1,6])
 assert.equal(events.filter(e=>e.type==='self').length,1)
 ws.close(1000)
 await mf.setOptions(options)
 await tick(2)
 assert.deepEqual((await api('comments')).items.map(r=>r.id),[6,4,1])
 assert.equal((await admin('automation')).retries,0)
 assert.equal((await admin('audit')).items.length,7)
 assert.deepEqual((await admin('queue')).items.map(r=>r.id),[7,5,3,2])
 await api('reports',{id:1,reason:'作者请求'},owner)
 await tick(3)
 assert.equal((await admin('audit')).items.length,7)
 assert.equal((await admin('reports')).items.length,1)
 assert.equal((await api('events?after=0')).events.length,3)
})

test('重入、处理中人工隐藏和禁言、恢复及超过单轮容量',async t=>{
 const {post,tick,admin,api}=await setup(t)
 for(const s of ['慢速','慢速','普通内容','正常游戏'])await post(s)
 await admin('mute',3)
 const running=tick(1)
 await new Promise(resolve=>setTimeout(resolve,75))
 await admin('hide',1)
 await admin('mute',2)
 await Promise.all([running,tick(1)])
 assert.deepEqual((await api('comments')).items.map(r=>r.id),[4])
 assert.deepEqual((await admin('hidden')).items.map(r=>r.id),[1])
 await admin('unmute',3)
 await admin('approve',3)
 for(let n=0;n<26;n++)await post('测试连击'+n)
 await tick(2)
 assert.equal((await admin('automation')).more,true)
 assert.equal((await api('stats')).total,26)
 await tick(3)
 assert.equal((await api('stats')).total,28)
 assert.equal((await admin('automation')).more,false)
 assert.deepEqual((await admin('queue')).items.map(r=>r.id),[2])
})
