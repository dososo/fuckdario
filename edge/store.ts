import { PublicError, fold, screen, type Query, type Draft } from '../server/validation.ts'

export const day = 86_400_000
const unavailable = () => new PublicError(404, '这条吐槽已不可用')
const tooFast = (seconds: number) => new PublicError(429, '操作太快，请稍后再试', seconds)
const fields = 'c.id,c.text,c.nickname,c.region,c.created_at AS createdAt'
type Post = {id:number, text:string, nickname:string, region:string, createdAt:number, plus:number, seq:number}
type Row = Post & {author:string, status:string, published:number}
type Racer = {entry:string,nickname:string,region:string,best:number,updated:number,blocked:number}
type Change = {type:'comment.created', seq:number, item:Post}
  | {type:'comment.removed', seq:number, id:number, region?:string}
  | {type:'comment.plus_one', seq:number, id:number, plus:number}
export type Notice = {event:Change, owner?:string}
export type ListAction = 'queue'|'hidden'|'reports'|'audit'
export type EditAction = 'approve'|'hide'|'restore'|'mute'|'unmute'|'dismiss'|'erase'

// 一个对象拥有一条公开流。索引只覆盖实际的读取、限频和过期清理路径。
const schema = `
CREATE TABLE IF NOT EXISTS sessions (
  digest TEXT PRIMARY KEY, expires INTEGER NOT NULL, muted INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE INDEX IF NOT EXISTS sessions_expires ON sessions(expires);
CREATE TABLE IF NOT EXISTS leaderboard (
  player TEXT PRIMARY KEY, entry TEXT NOT NULL, expires INTEGER NOT NULL, updated INTEGER NOT NULL,
  nickname TEXT NOT NULL, region TEXT NOT NULL, best INTEGER NOT NULL DEFAULT 0,
  won INTEGER NOT NULL DEFAULT 0, blocked INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE INDEX IF NOT EXISTS leaderboard_top ON leaderboard(best DESC,won,expires) WHERE best>0;
CREATE INDEX IF NOT EXISTS leaderboard_expires ON leaderboard(expires);
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT, author TEXT NOT NULL, nonce TEXT UNIQUE NOT NULL,
  text TEXT NOT NULL, nickname TEXT NOT NULL, region TEXT NOT NULL, created_at INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending','public','hidden','erased')),
  purge_after INTEGER, published INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 0, plus INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE INDEX IF NOT EXISTS comments_author ON comments(author,created_at);
CREATE INDEX IF NOT EXISTS comments_time ON comments(status,id);
CREATE INDEX IF NOT EXISTS comments_region ON comments(status,region,id);
CREATE INDEX IF NOT EXISTS comments_expires ON comments(purge_after) WHERE purge_after IS NOT NULL;
CREATE TABLE IF NOT EXISTS totals (region TEXT PRIMARY KEY, n INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS plus_ones (
  comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY(comment_id,session_id)
) STRICT;
CREATE INDEX IF NOT EXISTS plus_time ON plus_ones(session_id,created_at);
CREATE TABLE IF NOT EXISTS events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, comment_id INTEGER NOT NULL, plus INTEGER NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT, comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  reporter TEXT NOT NULL, reason TEXT NOT NULL, created_at INTEGER NOT NULL, UNIQUE(comment_id,reporter)
) STRICT;
CREATE INDEX IF NOT EXISTS reports_time ON reports(reporter,created_at);
CREATE INDEX IF NOT EXISTS reports_expires ON reports(created_at);
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT, action TEXT NOT NULL, comment_id INTEGER NOT NULL, created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS audit_expires ON audit(created_at);`

export class Store {
  constructor(private storage: DurableObjectStorage) {
    storage.sql.exec(schema)
  }

  private run<T extends Record<string,SqlStorageValue> = Record<string,SqlStorageValue>>(sql:string, ...args: SqlStorageValue[]) {
    return this.storage.sql.exec<T>(sql, ...args)
  }

  session(digest:string, now = Date.now()) {
    return this.run('SELECT muted FROM sessions WHERE digest=? AND expires>?',digest,now).toArray()[0]
  }

  // 批量有上限。没有到期记录时不继续唤醒对象。
  expire(now=Date.now()) {
    return this.storage.transactionSync(() => {
      this.run('DELETE FROM leaderboard WHERE rowid IN (SELECT rowid FROM leaderboard WHERE expires<=? LIMIT 500)',now)
      this.run('DELETE FROM sessions WHERE rowid IN (SELECT rowid FROM sessions WHERE expires<=? LIMIT 500)',now)
      this.run("DELETE FROM comments WHERE id IN (SELECT id FROM comments WHERE purge_after<=? LIMIT 500)",now)
      this.run('DELETE FROM reports WHERE id IN (SELECT id FROM reports WHERE created_at<=? LIMIT 500)',now-90*day)
      this.run('DELETE FROM audit WHERE id IN (SELECT id FROM audit WHERE created_at<=? LIMIT 500)',now-180*day)
      const next = this.run(`SELECT MIN(t) AS t FROM (
        SELECT MIN(expires) AS t FROM sessions UNION ALL SELECT MIN(expires) FROM leaderboard UNION ALL
        SELECT MIN(purge_after) FROM comments WHERE purge_after IS NOT NULL UNION ALL
        SELECT MIN(created_at)+? FROM reports UNION ALL SELECT MIN(created_at)+? FROM audit)`,90*day,180*day).one().t
      return next == null ? null : Math.max(now+60_000, Number(next))
    })
  }

  racer(key:string,now=Date.now()) {
    return this.run<Racer>('SELECT entry,nickname,region,best,updated,blocked FROM leaderboard WHERE player=? AND expires>?',key,now).toArray()[0]
  }

  joinRank(key:string,expires:number,nickname:string,region:string,update:boolean,now=Date.now()) {
    const old=this.racer(key,now)
    if (!old) {
      if (update) throw new PublicError(409,'请先加入排行榜')
      this.run('INSERT INTO leaderboard(player,entry,expires,updated,nickname,region) VALUES(?,?,?,?,?,?)',
        key,crypto.randomUUID(),expires,now,nickname,region)
      return
    }
    if (old.nickname===nickname && old.region===region) return
    if (!update) throw new PublicError(409,'请刷新排行榜')
    if (now-old.updated<3000) throw tooFast(3)
    this.run('UPDATE leaderboard SET nickname=?,region=?,updated=? WHERE player=?',nickname,region,now,key)
  }

  leaveRank(key:string) {
    this.run('DELETE FROM leaderboard WHERE player=?',key)
  }

  hideRankFlag(key:string) {
    this.run("UPDATE leaderboard SET region='' WHERE player=? AND region<>''",key)
  }

  blockRun(key:string,entry:string) {
    this.run('UPDATE leaderboard SET blocked=? WHERE player=? AND entry=?',Date.now()+60_000,key,entry)
  }

  // 只允许原参赛会话提高纪录。撤榜、禁言、重新加入后，旧连接不能重建或改写成绩。
  saveBest(key:string,entry:string,best:number,now=Date.now()) {
    return !!this.run(`UPDATE leaderboard SET best=?,won=?
      WHERE player=? AND entry=? AND expires>? AND blocked<=? AND best<?`,best,now,key,entry,now,now,best).rowsWritten
  }

  leaderboard(key:string,now=Date.now()) {
    const top=this.run<{nickname:string,region:string,best:number,mine:number}>(
      'SELECT nickname,region,best,player=? AS mine FROM leaderboard WHERE best>0 AND expires>? ORDER BY best DESC,won,expires LIMIT 50',key,now).toArray()
    let rank=0
    const rows=top.map(({nickname,region,best,mine},i)=>{
      if (!i || top[i-1].best!==best) rank=i+1
      return {rank,nickname,region,best,mine:!!mine}
    })
    let me=rows.find(row=>row.mine)
    if (!me && key) {
      const own=this.racer(key,now)
      if (own) {
        const {nickname,region,best}=own
        const rank=best ? 1+Number(this.run('SELECT COUNT(*) AS n FROM leaderboard WHERE best>0 AND best>? AND expires>?',best,now).one().n) : 0
        me={rank,nickname,region,best,mine:true}
      }
    }
    return {rows,me:me||null}
  }

  watermark() {
    return Number(this.run('SELECT COALESCE(MAX(seq),0) AS seq FROM events').one().seq)
  }

  // 事件表不留文字。撤回后补拉较早版本时，客户端只能重取当前公开快照。
  replay(after:number) {
    const seq = this.watermark()
    const stale = {events:[],seq,reset:true,more:false}
    if (after > seq) return stale
    const rows = this.run<Row & {kind:string, comment_id:number}>(`SELECT e.kind,e.seq,e.comment_id,e.plus,c.status,c.published,${fields}
      FROM events e LEFT JOIN comments c ON c.id=e.comment_id WHERE e.seq>? ORDER BY e.seq LIMIT 200`,after).toArray()
    const events: Change[] = []
    for (const row of rows) {
      if (row.seq !== after + events.length + 1) return stale
      const {seq,comment_id:id,plus,text,nickname,region,createdAt} = row
      if (row.kind === 'removed') events.push({type:'comment.removed',seq,id})
      else if (row.status !== 'public' || row.published > seq) return stale
      else if (row.kind === 'plus_one') events.push({type:'comment.plus_one',seq,id,plus})
      else events.push({type:'comment.created',seq,item:{id,seq,plus,text,nickname,region,createdAt}})
    }
    if (after < seq && !events.length) return stale
    return {events,seq,reset:false,more:after+events.length < seq}
  }

  private append(kind:'created'|'removed'|'plus_one', id:number, plus:number) {
    const seq = Number(this.run('INSERT INTO events(kind,comment_id,plus) VALUES(?,?,?) RETURNING seq',kind,id,plus).one().seq)
    if (seq % 100 === 0 && seq > 10_000) this.run('DELETE FROM events WHERE seq<=?',seq-10_000)
    return seq
  }

  private items(viewer:string, where:string, args:SqlStorageValue[], limit:number) {
    return this.run<Post & {mine:number,liked:number}>(`SELECT ${fields},c.version AS seq,c.plus,c.author=? AS mine,
        EXISTS(SELECT 1 FROM plus_ones p WHERE p.comment_id=c.id AND p.session_id=?) AS liked
      FROM comments c WHERE c.status='public' ${where} ORDER BY c.id DESC LIMIT ?`,viewer,viewer,...args,limit)
      .toArray().map(row => ({...row, mine:Boolean(row.mine), liked:Boolean(row.liked)}))
  }

  private item(viewer:string, id:number) {
    const item = this.items(viewer,'AND c.id=?',[id],1)[0]
    if (!item) throw unavailable()
    return item
  }

  stats() {
    const regions:Record<string,number> = Object.create(null)
    let unselected=0, total=0
    for (const {region,n} of this.run<{region:string,n:number}>('SELECT region,n FROM totals WHERE n>0')) {
      total += n
      if (region) regions[region] = n
      else unselected = n
    }
    return {regions,total,unselected,seq:this.watermark()}
  }

  list(viewer:string, {q,region,ids,cursor,limit}:Query) {
    const totals = this.stats()
    let filtered = totals.total, filter = ''
    const args:SqlStorageValue[] = []
    if (ids) {
      filter += ' AND c.id IN (SELECT value FROM json_each(?))'
      args.push(JSON.stringify(ids))
      limit = ids.length
    }
    if (region) {
      filter += ' AND c.region=?'
      args.push(region === '-' ? '' : region)
      filtered = region === '-' ? totals.unselected : totals.regions[region] || 0
    }
    if (q) { filter += ' AND instr(lower(c.text),lower(?))>0'; args.push(q) }
    if (q || ids && cursor) filtered = Number(this.run("SELECT COUNT(*) AS n FROM comments c WHERE c.status='public'"+filter,...args).one().n)
    if (cursor) { filter += ' AND c.id<?'; args.push(cursor) }
    const items = this.items(viewer,filter,args,limit+1)
    if (ids && !cursor) filtered = items.length
    const more = items.length > limit
    if (more) items.pop()
    return {...totals,filtered,items,cursor:more ? items[items.length-1].id : null}
  }

  create(author:string, nonce:string, input:Draft, expires:number, now=Date.now()) {
    return this.storage.transactionSync(() => {
      const prev = this.run('SELECT id,text,nickname,region,status FROM comments WHERE nonce=?',nonce).toArray()[0]
      if (prev) {
        if (prev.status !== 'pending' && prev.status !== 'public') throw unavailable()
        if (prev.text !== input.text || prev.nickname !== input.nickname || prev.region !== input.region)
          throw new PublicError(409,'草稿已变更，请重新发送')
        return prev.status === 'pending' ? {status:'pending'} : {status:'public',item:this.item(author,Number(prev.id))}
      }
      screen(input,'pre')
      const recent = this.run<{created_at:number,text:string}>(
        'SELECT created_at,text FROM comments WHERE author=? AND created_at>? ORDER BY created_at DESC LIMIT 10',author,now-60_000
      ).toArray()
      if (recent.length >= 10) throw tooFast(Math.ceil((60_000 + recent[9].created_at - now)/1000))
      if (recent.length && now - recent[0].created_at < 3000) throw tooFast(Math.ceil((3000 + recent[0].created_at - now)/1000))
      if (recent.some(row => fold(row.text) === fold(input.text))) throw new PublicError(429,'这句话刚发过了')
      this.run('INSERT OR IGNORE INTO sessions(digest,expires) VALUES(?,?)',author,expires)
      this.run(`INSERT INTO comments(author,nonce,text,nickname,region,created_at,status)
        VALUES(?,?,?,?,?,?,'pending')`,author,nonce,input.text,input.nickname,input.region,now)
      return {status:'pending'}
    })
  }

  like(viewer:string, id:number, now=Date.now()) {
    return this.storage.transactionSync(() => {
      const item=this.item(viewer,id)
      if (item.mine) throw new PublicError(403,'不能附和自己的吐槽')
      if (item.liked) return {item}
      if (this.run('SELECT 1 FROM plus_ones WHERE session_id=? AND created_at>? LIMIT 1 OFFSET 59',viewer,now-60_000).toArray().length)
        throw tooFast(60)
      this.run('INSERT INTO plus_ones(comment_id,session_id,created_at) VALUES(?,?,?)',id,viewer,now)
      const plus = item.plus+1, seq=this.append('plus_one',id,plus)
      this.run('UPDATE comments SET plus=?,version=? WHERE id=?',plus,seq,id)
      return {item:{...item,liked:true,plus,seq},notice:{event:{type:'comment.plus_one' as const,seq,id,plus}}}
    })
  }

  report(viewer:string, id:number, reason:string, now=Date.now()) {
    return this.storage.transactionSync(() => {
      this.item(viewer,id)
      if (this.run('SELECT 1 FROM reports WHERE reporter=? AND created_at>? LIMIT 1 OFFSET 9',viewer,now-60_000).toArray().length)
        throw tooFast(60)
      this.run('INSERT OR IGNORE INTO reports(comment_id,reporter,reason,created_at) VALUES(?,?,?,?)',id,viewer,reason,now)
      return {ok:true}
    })
  }

  // 审核游标与人工队列分开。存疑的旧留言不占用下一轮名额。
  pendingAfter(after:number,limit:number) {
    return this.run<{id:number}>("SELECT id FROM comments WHERE status='pending' AND id>? ORDER BY id LIMIT ?",after,limit).toArray().map(r=>r.id)
  }

  pendingMessage(id:number) {
    return this.run<{nickname:string,text:string,muted:number}>(`SELECT c.nickname,c.text,COALESCE(s.muted,0) AS muted
      FROM comments c LEFT JOIN sessions s ON s.digest=c.author
      WHERE c.id=? AND c.status='pending'`,id).toArray()[0]
  }

  review(action:ListAction, before=Number.MAX_SAFE_INTEGER) {
    const items = action === 'reports'
      ? this.run(`SELECT r.id AS report_id,r.reporter=c.author AS own,c.id,c.status,c.nickname,c.text,r.reason,r.created_at
          FROM reports r JOIN comments c ON c.id=r.comment_id WHERE r.id<? ORDER BY r.id DESC LIMIT 201`,before).toArray()
      : action === 'audit'
      ? this.run('SELECT id,action,comment_id,created_at FROM audit WHERE id<? ORDER BY id DESC LIMIT 201',before).toArray()
      : this.run('SELECT id,created_at,nickname,region,text FROM comments WHERE status=? AND id<? ORDER BY id DESC LIMIT 201',
          action === 'queue' ? 'pending' : 'hidden',before).toArray()
    const more = items.length > 200
    if (more) items.pop()
    return {items,before:more ? Number(items[199][action === 'reports' ? 'report_id' : 'id']) : null}
  }

  moderate(action:EditAction|'auto_approve'|'auto_hold', id:number):Notice|undefined {
    return this.storage.transactionSync(() => {
      const row = this.run<Row>(`SELECT ${fields},c.status,c.author,c.plus FROM comments c WHERE c.id=?`,id).toArray()[0]
      // 推理期间管理员可能已处理或禁言，不以过时结果覆盖人工决定。
      if (action==='auto_approve' || action==='auto_hold') {
        if (row?.status!=='pending') return
        if (action==='auto_hold' || this.session(row.author)?.muted) {
          this.run("INSERT INTO audit(action,comment_id,created_at) VALUES('auto_hold',?,?)",id,Date.now())
          return
        }
      }
      if (!row || row.status === 'erased') throw unavailable()
      const {status,author,text,nickname,region,createdAt,plus} = row
      let notice: Notice | undefined
      if (action === 'mute' || action === 'unmute') {
        if (!this.run('UPDATE sessions SET muted=? WHERE digest=? AND expires>?',Number(action==='mute'),author,Date.now()).rowsWritten)
          throw new PublicError(404,'该会话已过期')
        if (action==='mute') this.leaveRank(author)
      } else if (action === 'dismiss') {
        this.run('DELETE FROM reports WHERE comment_id=?',id)
      } else if (action === 'erase' || action === 'hide' && status !== 'hidden') {
        if (status === 'public') {
          const seq = this.append('removed',id,0)
          this.run('UPDATE totals SET n=n-1 WHERE region=?',region)
          notice = {event:{type:'comment.removed',seq,id,region}}
        }
        if (action === 'erase') {
          this.run("UPDATE comments SET status='erased',author='',text='',nickname='',region='',plus=0,purge_after=? WHERE id=?",Date.now()+30*day,id)
          this.run('DELETE FROM reports WHERE comment_id=?',id)
          this.run('DELETE FROM plus_ones WHERE comment_id=?',id)
        } else this.run("UPDATE comments SET status='hidden',purge_after=? WHERE id=?",Date.now()+30*day,id)
      } else if ((action === 'approve' || action === 'auto_approve') && status === 'pending' || action === 'restore' && status === 'hidden') {
        const seq = this.append('created',id,plus)
        this.run("UPDATE comments SET status='public',purge_after=NULL,version=?,published=? WHERE id=?",seq,seq,id)
        this.run('INSERT INTO totals(region,n) VALUES(?,1) ON CONFLICT(region) DO UPDATE SET n=n+1',region)
        notice = {owner:author,event:{type:'comment.created',seq,item:{id,seq,plus,text,nickname,region,createdAt}}}
      } else throw new PublicError(409,'操作或当前状态不匹配')
      this.run('INSERT INTO audit(action,comment_id,created_at) VALUES(?,?,?)',action,id,Date.now())
      return notice
    })
  }
}
