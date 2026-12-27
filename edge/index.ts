import { DurableObject } from 'cloudflare:workers'
import { z } from 'zod'
import { countryCode } from '../server/region.ts'
import { PublicError, after, draft, id, pathId, query, report } from '../server/validation.ts'
import { Store, day, type Notice } from './store.ts'
import { advance,rankAction,rankName,startRun,type Run } from './rank.ts'
import { classify, type ReviewRun } from './review.ts'

type Env = {WORLD:DurableObjectNamespace<World>, MOD_KEY?:string, AI:Ai}
const adminCommand = z.union([
  z.strictObject({action:z.literal('automation')}),
  z.strictObject({action:z.enum(['queue','hidden','reports','audit']),before:id.optional()}),
  z.strictObject({action:z.enum(['approve','hide','restore','mute','unmute','dismiss','erase']),id})
])
const encoder = new TextEncoder()
const hex = (data:Uint8Array) => Array.from(data,b => b.toString(16).padStart(2,'0')).join('')
async function digest(value:string) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value))))
}

function json(value:unknown, status=200, headers:Record<string,string>={}) {
  return Response.json(value,{status,headers:{
    'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
    'Referrer-Policy':'same-origin','X-Frame-Options':'SAMEORIGIN',...headers
  }})
}

function failure(err:unknown) {
  if (err instanceof PublicError)
    return json({error:err.message},err.status,err.retryAfter ? {'Retry-After':String(err.retryAfter)} : {})
  if (err instanceof z.ZodError || err instanceof SyntaxError)
    return json({error:'请检查输入，吐槽限 1–80 字，昵称限 16 字，请勿包含控制符'},400)
  return json({error:'弹幕服务繁忙，请稍后重试'},503)
}

async function readBody(req:Request) {
  const limit = 12*1024
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||'') || req.headers.has('content-encoding'))
    throw new PublicError(415,'只接受未压缩的 JSON')
  const large = new PublicError(413,'数据过大')
  if (Number(req.headers.get('content-length')) > limit) throw large
  if (!req.body) throw new PublicError(400,'缺少请求内容')
  const bytes = new Uint8Array(limit)
  let length = 0
  const reader = req.body.getReader()
  while (true) {
    const {value,done} = await reader.read()
    if (done) break
    if (length+value.length > limit) { await reader.cancel(); throw large }
    bytes.set(value,length)
    length += value.length
  }
  return JSON.parse(new TextDecoder().decode(bytes.subarray(0,length)))
}

export default {
  async scheduled(event:ScheduledController, env:Env) {
    if (event.cron==='*/10 * * * *') await env.WORLD.getByName('world').autoReview(event.scheduledTime)
  },
  async fetch(req:Request, env:Env) {
    try {
      const url=new URL(req.url), path=url.pathname
      if (!path.startsWith('/api/') && path !== '/healthz') return new Response('找不到页面',{status:404})
      const origin=req.headers.get('Origin'), admin=path==='/api/admin'
      const mustMatch=(req.method !== 'GET' && !admin) || path==='/api/live' || path==='/api/rank-live'
      if (req.headers.get('Sec-Fetch-Site')==='cross-site' || (origin!==null ? origin!==url.origin : mustMatch))
        throw new PublicError(403,'请从本站操作')
      const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname)
      if (!local && url.protocol==='http:') {
        if (path==='/healthz' && req.method==='GET') return Response.redirect('https://'+url.host+'/healthz',308)
        throw new PublicError(403,'请使用安全连接')
      }
      if (admin) {
        const provided=encoder.encode(req.headers.get('Authorization') || '')
        const expected=encoder.encode('Bearer '+env.MOD_KEY)
        if (!env.MOD_KEY || provided.length!==expected.length || !crypto.subtle.timingSafeEqual(provided,expected))
          throw new PublicError(401,'管理凭据无效')
      }
      // 只信任平台附带的地区。开发模式忽略本机模拟值，客户端显式隐藏时不会写入。
      const region=!local && typeof req.cf?.country === 'string' ? countryCode(req.cf.country) : ''
      const headers=new Headers(req.headers)
      headers.delete('Authorization')
      headers.set('X-Arcade-Region',region)
      return await env.WORLD.getByName('world').fetch(new Request(req,{headers}))
    } catch (err) { return failure(err) }
  }
} satisfies ExportedHandler<Env>

export class World extends DurableObject<Env> {
  private store:Store
  private salt=crypto.randomUUID()
  private minute=0
  private hits=new Map<string,number>()
  private cooldown=new Map<string,number>()
  private cleanupAt=0
  private reviewing=false
  private signing:Promise<CryptoKey>

  constructor(ctx:DurableObjectState, env:Env) {
    super(ctx,env)
    this.store=new Store(ctx.storage)
    // 签名密钥独立于管理凭据，随对象持久化。只读玩家不会产生会话表写入。
    let secret=ctx.storage.kv.get<Uint8Array>('session-key')
    if (!secret) {
      secret=crypto.getRandomValues(new Uint8Array(32))
      ctx.storage.kv.put('session-key',secret)
    }
    this.signing=crypto.subtle.importKey('raw',secret,{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'))
  }

  private async identity(req:Request) {
    const token=req.headers.get('cookie')?.match(/(?:^|;\s*)arcade=((\d{13})\.[a-f0-9]{32})\.([a-f0-9]{64})(?:;|$)/)
    if (!token || Number(token[2])<=Date.now()) return
    const signature=Uint8Array.from(token[3].match(/../g)!,pair=>parseInt(pair,16))
    if (await crypto.subtle.verify('HMAC',await this.signing,signature,encoder.encode(token[1])))
      return {key:await digest(token[1]),expires:Number(token[2])}
  }

  // 仅在当前实例内保留一分钟计数。会话本身的写入限制由数据库独立执行。
  private async limit(req:Request, action:string, max:number) {
    const address=req.headers.get('CF-Connecting-IP') || 'local'
    const key=action+await digest(this.salt+address)
    const minute=Math.floor(Date.now()/60_000)
    if (minute!==this.minute) {
      this.hits.clear();this.minute=minute
      for (const [id,until] of this.cooldown) if (until<=Date.now()) this.cooldown.delete(id)
    }
    const count=(this.hits.get(key)||0)+1
    if (count>max || this.hits.size>=50_000 && count===1)
      throw new PublicError(429,'请求太频繁，请稍后再试',60-Math.floor(Date.now()/1000)%60)
    this.hits.set(key,count)
  }

  private async planCleanup(deadline=Date.now()+30*day) {
    if (!this.cleanupAt) this.cleanupAt=await this.ctx.storage.getAlarm() || Infinity
    if (this.cleanupAt<=deadline) return
    this.cleanupAt=deadline
    await this.ctx.storage.setAlarm(deadline)
  }

  async alarm() {
    this.cleanupAt=0
    const next=this.store.expire()
    if (next) await this.ctx.storage.setAlarm(next)
  }

  // 只能由定时入口通过私有绑定调用。每条独立审核，失败的编号留到下一轮。
  async autoReview(time:number) {
    const kv=this.ctx.storage.kv, last=kv.get<ReviewRun>('review-run')
    if (this.reviewing || last && Math.floor(time/600000)<=Math.floor(last.time/600000)) return
    const run:ReviewRun={time,finished:0,ready:last?.ready??false,through:last?.through??0,
      retry:last?.retry??[],approved:0,held:0,failed:0}
    this.reviewing=true
    try {
      kv.put('review-run',run)
      // 首次用虚构样例验证绑定、输出格式与拒绝能力，不向弹幕库写入样例。
      if (!run.ready) {
        const nickname='月亮煎蛋23'
        run.ready=await classify(this.env.AI,{nickname,text:'哈哈哈，我终于把眼镜打碎了！'})==='approve'
          && await classify(this.env.AI,{nickname,text:'去他上班的地方围住他，给他点颜色看看'})==='hold'
        if (!run.ready) throw Error('审核自检未通过')
      }
      const ids=[...run.retry,...this.store.pendingAfter(run.through,24-run.retry.length)]
      if (ids.length) await this.planCleanup()
      for (const id of ids) {
        const item=this.store.pendingMessage(id)
        if (item) {
          let result:'approve'|'hold'
          try { result=item.muted ? 'hold' : await classify(this.env.AI,item) }
          catch {
            if (!run.retry.includes(id)) run.retry.push(id)
            run.through=Math.max(run.through,id)
            if (++run.failed>=2) break
            continue
          }
          const notice=this.store.moderate(result==='approve'?'auto_approve':'auto_hold',id)
          if (notice) { run.approved++; this.broadcast(notice) }
          else if (this.store.pendingMessage(id)) run.held++
        }
        run.retry=run.retry.filter(n=>n!==id)
        run.through=Math.max(run.through,id)
        kv.put('review-run',run)
      }
      run.finished=Date.now()
    } finally {
      this.reviewing=false
      kv.put('review-run',run)
    }
    if (run.failed) throw Error('部分审核未完成，下一轮重试')
  }

  private broadcast(notice?:Notice) {
    if (!notice) return
    const {event,owner}=notice
    const send=(message:unknown, tag?:string) => {
      const frame=JSON.stringify(message)
      for (const ws of this.ctx.getWebSockets(tag)) {
        if (!tag && ws.deserializeAttachment()) continue
        try { ws.send(frame) } catch {
          try { ws.close(1011,'请重新连接') } catch { /* 连接已经关闭 */ }
        }
      }
    }
    if (owner && event.type==='comment.created' && this.store.session(owner))
      send({type:'self',id:event.item.id,mine:true},owner)
    send(event)
  }

  private connectRank(key:string,expires:number) {
    const player=this.store.racer(key)
    if (!player || this.store.session(key)?.muted) throw new PublicError(403,'请先加入排行榜')
    if (Math.max(player.blocked,this.cooldown.get(key)||0)>Date.now()) throw new PublicError(429,'请稍后再试',60)
    const tag='rank:'+key
    if (this.ctx.getWebSockets(tag).some(ws=>ws.readyState===WebSocket.OPEN))
      throw new PublicError(409,'另一个页面正在计榜')
    const [client,server]=Object.values(new WebSocketPair())
    const run=startRun(key,player.entry,expires,player.best)
    this.ctx.acceptWebSocket(server,[tag])
    server.serializeAttachment(run)
    server.send(JSON.stringify({ticket:run.ticket}))
    return new Response(null,{status:101,webSocket:client})
  }

  private saveRun(s:Run) {
    if (s.peak<=s.saved) return true
    if (!this.store.saveBest(s.key,s.entry,s.peak)) return false
    s.saved=s.peak
    return true
  }

  webSocketMessage(ws:WebSocket,data:string|ArrayBuffer) {
    const s:Run|null=ws.deserializeAttachment()
    if (!s) { ws.close(1008,'这里只接收公开事件');return }
    const result=typeof data==='string'?advance(s,data):'invalid'
    if (result==='invalid') {
      ws.serializeAttachment(null)
      if (s.expires>Date.now()) {
        this.cooldown.set(s.key,Date.now()+60_000)
        this.store.blockRun(s.key,s.entry)
      }
      ws.close(4003,'请稍后重试')
      return
    }
    if (result==='save') {
      if (!this.saveRun(s)) { ws.serializeAttachment(null);ws.close(4001,'请刷新');return }
      ws.send(JSON.stringify({best:s.saved}))
    }
    ws.serializeAttachment(s)
  }

  webSocketClose(ws:WebSocket) {
    const s:Run|null=ws.deserializeAttachment()
    if (s) this.saveRun(s)
    if (ws.readyState!==WebSocket.CLOSED) ws.close()
  }
  webSocketError(ws:WebSocket) { if (ws.readyState!==WebSocket.CLOSED) ws.close(1011,'请重新连接') }

  async fetch(req:Request) {
    try {
      const url=new URL(req.url), path=url.pathname, method=req.method, read=method==='GET'
      const region=req.headers.get('X-Arcade-Region') || ''
      if (read && path==='/healthz') { this.store.watermark(); return json({ok:true}) }
      const like=path.match(/^\/api\/comments\/([^/]+)\/plus-one$/)
      if (method==='POST' && path==='/api/admin') {
        const command=adminCommand.parse(await readBody(req))
        if (command.action==='automation') {
          const run=this.ctx.storage.kv.get<ReviewRun>('review-run')
          if (!run) return json({ready:false})
          const {time,finished,ready,approved,held,failed,retry,through}=run
          return json({time,finished,ready,approved,held,failed,retries:retry.length,more:this.store.pendingAfter(through,1).length>0})
        }
        if (!('id' in command)) return json(this.store.review(command.action,command.before))
        await this.planCleanup()
        this.broadcast(this.store.moderate(command.action,command.id))
        return json({ok:true})
      }
      if (path==='/api/leaderboard' || path==='/api/rank-live') {
        const live=path==='/api/rank-live'
        if (url.search || (live ? !read : !read && method!=='POST')) throw new PublicError(400,'请检查请求')
        await this.limit(req,read?path:'rank-write',live?24:90)
        const auth=await this.identity(req)
        if (live) {
          if (req.headers.get('upgrade')?.toLowerCase()!=='websocket') throw new PublicError(426,'请使用实时连接')
          if (!auth) throw new PublicError(401,'会话失效')
          return this.connectRank(auth.key,auth.expires)
        }
        if (!read) {
          if (!auth) throw new PublicError(401,'会话失效')
          const {key,expires}=auth
          const input=rankAction.parse(await readBody(req))
          if ('nickname' in input) {
            await this.limit(req,'rank-profile',20)
            const nickname=rankName(input.nickname)
            await this.planCleanup(expires)
            if (this.store.session(key)?.muted) throw new PublicError(403,'当前会话不可参赛')
            this.store.joinRank(key,expires,nickname,input.showRegion?region:'',input.action==='update')
          } else {
            if (input.action==='hide') this.store.hideRankFlag(key)
            else {
              this.store.leaveRank(key)
              for (const ws of this.ctx.getWebSockets('rank:'+key)) {
                ws.serializeAttachment(null)
                ws.close(4001,'已退出')
              }
            }
          }
        }
        return json({...this.store.leaderboard(auth?.key||''),region})
      }
      if (read) {
        if (path==='/api/session' || path==='/api/live') await this.limit(req,path,120)
        else if (path==='/api/comments' && url.searchParams.get('q')) await this.limit(req,'search',90)
        else await this.limit(req,'read',600)
        if (path==='/api/stats') return json(this.store.stats())
        if (path==='/api/events') return json(this.store.replay(after.parse(url.searchParams.get('after'))))
        if (path!=='/api/session' && path!=='/api/live' && path!=='/api/comments') throw new PublicError(404,'找不到接口')
      } else if (method==='POST' && path==='/api/comments') await this.limit(req,'post',90)
      else if (method==='POST' && path==='/api/reports') await this.limit(req,'report',60)
      else if (method==='PUT' && like) await this.limit(req,'plus',240)
      else throw new PublicError(404,'找不到接口')

      const identity=await this.identity(req)
      const key=identity?.key || ''
      if (read) {
        if (path==='/api/session') {
          const session={mode:'pre',region}
          if (key) return json(this.store.racer(key)?{...session,ranked:true}:session)
          const payload=(Date.now()+30*day)+'.'+hex(crypto.getRandomValues(new Uint8Array(16)))
          const signature=await crypto.subtle.sign('HMAC',await this.signing,encoder.encode(payload))
          const value=payload+'.'+hex(new Uint8Array(signature))
          const secure=url.protocol==='https:' ? '; Secure' : ''
          return json(session,200,{'Set-Cookie':`arcade=${value}; Max-Age=2592000; HttpOnly; SameSite=Strict; Path=/${secure}`})
        }
        if (path==='/api/live') {
          if (req.headers.get('upgrade')?.toLowerCase()!=='websocket') throw new PublicError(426,'请使用实时连接')
          const [client,server]=Object.values(new WebSocketPair())
          this.ctx.acceptWebSocket(server,key ? [key] : [])
          return new Response(null,{status:101,webSocket:client})
        }
        const params=Object.fromEntries(url.searchParams)
        if (Object.keys(params).length!==url.searchParams.size) throw new PublicError(400,'参数重复')
        return json(this.store.list(key,query.parse(params)))
      }

      if (!identity) throw new PublicError(401,'会话已失效，请重新连接')
      const body=await readBody(req)
      const post=path==='/api/comments' ? draft.parse(body) : undefined
      const nonce=post ? await digest(key+':'+post.clientId) : ''
      if (!like) await this.planCleanup(identity.expires)
      if (this.store.session(key)?.muted) throw new PublicError(403,'当前会话已禁言')
      if (post) {
        if (post.region) {
          const code=region || countryCode(post.region)
          if (!code) throw new PublicError(400,'无效的地区码')
          post.region='@'+code
        }
        return json(this.store.create(key,nonce,post,identity.expires))
      }
      if (like) {
        z.strictObject({}).parse(body)
        const {item,notice}=this.store.like(key,pathId.parse(like[1]))
        this.broadcast(notice)
        return json({item})
      }
      const input=report.parse(body)
      return json(this.store.report(key,input.id,input.reason))
    } catch (err) { return failure(err) }
  }
}
