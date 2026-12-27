// 只访问专用回环端口。用空的隔离目录启动 Wrangler，并禁用从路由推断域名。
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { WebSocket } from 'ws'

const origin='http://127.0.0.1:8793'
const admin='/api/admin', list='/api/comments', live=origin.replace('http:','ws:')+'/api/live'
const key=process.env.MOD_KEY
assert(key,'测试需要本地管理凭据')
const authorization='Bearer '+key

async function request(path:string, body?:object, cookie='', extra:Record<string,string>={}, from:string|null=origin) {
  const response=await fetch(origin+path,{
    method:!body ? 'GET' : path.endsWith('/plus-one') ? 'PUT' : 'POST',
    redirect:'error',headers:{'content-type':'application/json',cookie,...from&&{origin:from},...extra},
    body:JSON.stringify(body)
  })
  return {status:response.status,headers:response.headers,body:await response.json()}
}

async function session() {
  const result=await request('/api/session',undefined,'',{'cf-ipcountry':'FR','x-arcade-region':'US'})
  assert.deepEqual(result.body,{mode:'pre',region:''})
  const value=result.headers.get('set-cookie')!
  assert(value && value.includes('HttpOnly') && value.includes('SameSite=Strict'))
  return value.split(';')[0]
}

async function command(action:string,id?:number) {
  const result=await request(admin,{action,id},'',{authorization},null)
  assert.equal(result.status,200,action+' 请求失败')
  return result.body
}

async function connect(cookie:string) {
  const socket=new WebSocket(live,{origin,headers:{cookie}})
  const events:Record<string,unknown>[]=[]
  let pong=false
  socket.on('message',data=>{
    if (String(data)==='pong') pong=true
    else events.push(JSON.parse(String(data)))
  })
  await once(socket,'open')
  socket.send('ping')
  await waitFor(()=>pong)
  return {events,socket}
}
async function waitFor(done:()=>boolean) {
  for (let n=0;n<100 && !done();n++) await sleep(20)
  assert(done(),'未及时收到实时事件')
}

const value=(text:string,region='')=>({clientId:randomUUID(),text,region,nickname:'测试者'})
const queue=async(text:string)=> (await command('queue')).items.find((item:{text:string})=>item.text===text).id
test('同源与管理鉴权、签名防篡改、长度、隐私和会话限频',async()=>{
  const a=await session()
  assert.equal((await request('/api/session',undefined,a)).headers.has('set-cookie'),false)
  assert.equal((await request('/healthz')).body.ok,true)
  assert.equal((await request(admin,{action:'queue'})).status,401)
  assert.equal((await request(admin,{action:'audit'},'',{authorization:'Bearer invalid'})).status,401)
  assert.equal((await request(admin,{action:'queue'},'',{authorization},'https://example.invalid')).status,403)
  assert.equal((await request(admin,{action:'queue',before:-1},'',{authorization})).status,400)
  const bad=new WebSocket(live,{origin:'https://example.invalid'})
  await assert.rejects(once(bad,'open'),/403/)
  const post=value('签名校验')
  assert.equal((await request(list,post,a,{},null)).status,403)
  assert.equal((await request(list,post,a,{},'https://example.invalid')).status,403)
  assert.equal((await request(list,post,a,{'sec-fetch-site':'cross-site'})).status,403)
  assert.equal((await request(list,post)).status,401)
  assert.equal((await request(list,post,a.slice(0,-1)+(a.endsWith('0') ? '1' : '0'))).status,401)
  assert.equal((await request(list,post,a,{'content-type':'text/plain'})).status,415)
  assert.equal((await request(list,value('甲'.repeat(5000)),a)).status,413)
  assert.equal((await request(list,{...post,score:1},a)).status,400)
  assert.equal((await request(list,value('地区','QQ'),a)).status,400)
  for (const text of ['','   ','换\n行','控\u202e制','字'.repeat(81)])
    assert.equal((await request(list,value(text),a)).status,400)
  for (const text of ['请大家一起去网暴','电子邮箱 x@example.invalid','家庭住址'])
    assert.equal((await request(list,value(text),a)).status,422)
  const full=value('👩‍👩‍👦'.repeat(80))
  assert.deepEqual((await request(list,full,a)).body,{status:'pending'})
  const tooFast=await request(list,post,a)
  assert.equal(tooFast.status,429)
  assert(Number(tooFast.headers.get('retry-after'))>0)
  await command('erase',await queue(full.text))
  assert.equal((await request(list+'?limit=0')).status,400)
  assert.equal((await request(list+'?limit=3&limit=4')).status,400)
  assert.equal((await request(list+'?ids=1,a')).status,400)
  assert.equal((await request(list+'?ids='+Array.from({length:100},(_,i)=>1+i).join(','))).status,200)
})

test('全站预审、作者单发、三会话并发附和、断线补拉和管理员全流程',{timeout:25_000},async t=>{
  const [a,b,c]=await Promise.all([session(),session(),session()])
  const [owner,tab,other]=await Promise.all([connect(a),connect(a),connect(b)])
  t.after(()=>{for (const listener of [owner,tab,other]) listener.socket.close()})
  const baseline=(await request('/api/stats')).body
  const seq=baseline.seq
  const post=value('<b>本机纯文本</b>'+randomUUID().slice(0,8),'JP')
  const peers=await Promise.all(Array.from({length:5},()=>request(list,post,a,{'x-arcade-region':'DE'})))
  assert(peers.every(r=>r.body.status==='pending' && !r.body.item))
  assert.equal((await request(list,{...post,text:'修改后的文本'},a)).status,409)
  const id=await queue(post.text)
  const path=list+'/'+id+'/plus-one'
  const events=(after:number)=>request('/api/events?after='+after)
  assert.deepEqual((await request('/api/stats')).body,baseline)
  assert.deepEqual((await request(list+'?ids='+id,undefined,a)).body.items,[])
  assert.equal((await request(path,{},b)).status,404)
  assert.equal((await request('/api/reports',{id},b)).status,404)
  assert.equal((await events(seq)).body.events.length,0)
  assert(!owner.events.length && !other.events.length)
  await command('approve',id)
  await waitFor(()=>owner.events.length>=2 && tab.events.length>=2 && other.events.length>=1)
  const result=(await request(list,post,a)).body
  const {mine,liked,...item}=result.item
  assert.equal(result.status,'public')
  assert(mine && !liked)
  assert.equal(item.region,'@JP')
  const change={type:'comment.created',seq:seq+1,item}
  assert.deepEqual(owner.events,[{type:'self',id,mine:true},change])
  assert.deepEqual(tab.events,owner.events)
  assert.deepEqual(other.events,[change])
  assert.equal((await request(path,{},a)).status,403)
  const concurrent=await Promise.all(Array.from({length:20},()=>request(path,{},b)))
  assert(concurrent.every(x=>x.status===200 && x.body.item.plus===1 && x.body.item.liked))
  assert.equal((await request(path,{},c)).body.item.plus,2)
  await waitFor(()=>other.events.length>=3)
  assert.deepEqual(other.events.slice(1),[
    {type:'comment.plus_one',id,plus:1,seq:seq+2},
    {type:'comment.plus_one',id,plus:2,seq:seq+3}
  ])
  const patch=(await events(seq)).body
  assert.deepEqual(patch.events,other.events)
  assert(!/author|status|session|clientId|nonce|liked|mine/.test(JSON.stringify(patch)))
  for (const cookie of [a,b,c,'']) {
    const page=(await request(list+'?ids='+id,undefined,cookie)).body
    assert.equal(page.total,baseline.total+1)
    assert.equal(page.items[0].mine,cookie===a)
    assert.equal(page.items[0].liked,cookie===b || cookie===c)
    assert.equal(page.items[0].plus,2)
  }
  const page=(await request(list+'?region=%40JP&q='+encodeURIComponent(post.text))).body
  assert.equal(page.filtered,1)
  assert.equal(page.items[0].text,post.text)
  assert.equal(page.regions['@JP'],(baseline.regions['@JP']||0)+1)
  for (let n=0;n<2;n++) assert.equal((await request('/api/reports',{id,reason:'测试'},b)).status,200)
  assert.equal((await command('reports')).items.filter((r:{id:number})=>r.id===id).length,1)
  await command('dismiss',id)
  assert(!(await command('reports')).items.some((r:{id:number})=>r.id===id))
  await command('mute',id)
  assert.equal((await request(list,value('已禁言'),a)).status,403)
  await command('unmute',id)
  tab.socket.close()
  await command('hide',id)
  await waitFor(()=>other.events.length>=4)
  assert.deepEqual(other.events[3],{type:'comment.removed',seq:seq+4,id,region:'@JP'})
  assert.equal((await request(path,{},b)).status,404)
  assert.equal((await request(list,post,a)).status,404)
  assert.equal((await request('/api/stats')).body.total,baseline.total)
  assert((await command('hidden')).items.some((r:{id:number})=>r.id===id))
  assert.deepEqual((await events(seq+3)).body.events,[{type:'comment.removed',seq:seq+4,id}])
  assert.deepEqual((await events(seq)).body,{events:[],seq:seq+4,reset:true,more:false})
  await command('restore',id)
  assert.equal((await request(list+'?ids='+id,undefined,b)).body.items[0].plus,2)
  assert.equal((await events(seq)).body.reset,true)
  await command('erase',id)
  assert.equal((await request(list+'?ids='+id)).body.items.length,0)
  assert.equal((await request(path,{},b)).status,404)
  assert.equal((await request(list,post,a)).status,404)
  assert.equal((await request(admin,{action:'restore',id},'',{authorization})).status,404)
  assert(!JSON.stringify((await events(seq)).body).includes(post.text))
  assert.equal((await command('audit')).items.filter((r:{comment_id:number})=>r.comment_id===id).length,7)
  assert.deepEqual((await request('/api/stats')).body,{...baseline,seq:seq+6})
})
