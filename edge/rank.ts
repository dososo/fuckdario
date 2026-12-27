import {z} from 'zod'
import {draft,fold,screen,PublicError} from '../server/validation.ts'
import {items,travel,maxStep} from '../src/model.ts'

export const rankAction=z.union([
  z.strictObject({action:z.enum(['leave','hide'])}),
  z.strictObject({action:z.enum(['join','update']),nickname:z.string().min(1).max(100),showRegion:z.boolean()})
])

export function rankName(raw:string) {
  const nickname=draft.shape.nickname.parse(raw)
  const value=fold(nickname)
  const digits=value.replace(/[^\p{Nd}]/gu,'')
  if (!raw.trim() || digits.length>5 || !/[\p{L}\p{Extended_Pictographic}]/u.test(nickname)
    || /[^\p{L}\p{M}\p{Nd}\p{Extended_Pictographic}\u200d _·'-]/u.test(nickname)
    || /管理员|官方客服|admin|客服微信|telegram|whatsapp/.test(value)
    || screen({nickname,text:'',clientId:'',region:''},'live')!=='public')
    throw new PublicError(422,'请更换昵称')
  return nickname
}

// 对局只随休眠连接存活。序号绑定本次连接，各出手只能结算一次，不接收客户端分数和坐标。
export function startRun(key:string,entry:string,expires:number,best:number,now=Date.now()) {
  return {key,entry,expires,saved:best,peak:0,chain:0,ticket:crypto.randomUUID(),seq:0,
    start:now,t:0,last:-3000,received:0,fuel:480,frames:600,refill:now,shot:-1,gap:-1,regular:0,
    flushAt:0,pending:[] as {id:number,at:number,duration:number}[]}
}
export type Run=ReturnType<typeof startRun>

export function advance(s:Run,raw:string,now=Date.now()):'ok'|'save'|'invalid' {
  if (raw.length>160 || now>=s.expires) return 'invalid'
  let m
  try { m=JSON.parse(raw) } catch { return 'invalid' }
  if (!Array.isArray(m) || m[0]!==s.ticket || m[1]!==s.seq+1) return 'invalid'
  const [,seq,t,kind,a,b,flight]=m
  // 用服务器时间约束客户端时钟和持续频率，给网络抖动及同帧落点留出余量。
  if (!Number.isSafeInteger(t) || t<s.t || Math.abs(now-s.start-t)>2200) return 'invalid'
  const elapsed=Math.max(0,now-s.refill)
  s.frames=Math.min(600,s.frames+elapsed)-25
  s.fuel=Math.min(480,s.fuel+elapsed)
  s.refill=now
  if (s.frames<0) return 'invalid'
  s.seq=seq;s.t=t
  if (kind==='save' && m.length===4) {
    if (s.peak<=s.saved || now-s.flushAt<1200) return 'ok'
    s.flushAt=now
    return 'save'
  }
  if (!Number.isSafeInteger(a)) return 'invalid'
  if (kind==='fire') {
    if (m.length!==6 || a<0 || a>=items.length || typeof b!=='boolean') return 'invalid'
    s.fuel-=60
    if (s.fuel<0 || s.pending.length>=12) return 'invalid'
    const gap=t-s.shot
    if (s.shot>=0 && Math.abs(gap-s.gap)<=2) s.regular++
    else { s.gap=gap;s.regular=0 }
    if (s.regular>=36) return 'invalid'
    s.shot=t
    s.pending.push({id:seq,at:t,duration:b?1:travel[items[a]]})
    return 'ok'
  }
  if (kind!=='land' || m.length!==7 || !Number.isSafeInteger(flight) || !['miss','first','hit'].includes(b)) return 'invalid'
  const i=s.pending.findIndex(p=>p.id===a)
  if (i<0) return 'invalid'
  const [shot]=s.pending.splice(i,1)
  // 卡顿后的追帧会压缩墙钟间隔。飞行按游戏步长校验，速率仍由服务器独立限制。
  if (flight<shot.duration || flight>shot.duration+maxStep || t===shot.at && shot.duration>maxStep) return 'invalid'
  if (b==='miss') return 'ok'
  s.chain=b==='first'||t-s.last>1500||now-s.received>2200?1:s.chain+1
  s.last=t;s.received=now
  s.peak=Math.max(s.peak,s.chain)
  return 'ok'
}
