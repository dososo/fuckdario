import Danmaku from 'danmaku'
import {lang, locale, onLanguage} from './i18n'
import {countryCode, flagUrl} from './region'
import {randomName, t, type ChatKey} from './chat-text'
import './chat.css'

type Post = {
  id: number, seq: number, nickname: string, region: string, createdAt: number,
  text: string, plus: number, liked: boolean, mine: boolean
}
type Page = {
  items: Post[], seq: number, cursor: number | null, total: number,
  filtered: number, unselected: number, regions: Record<string, number>
}
type Change =
  | { type: 'comment.created', seq: number, item: Omit<Post, 'mine' | 'liked'> }
  | { type: 'comment.removed', seq: number, id: number, region?:string }
  | { type: 'comment.plus_one', seq: number, id: number, plus: number }
type Patch = {events: Change[], seq: number, reset: boolean, more: boolean}

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const button = (id: string) => byId<HTMLButtonElement>(id)
const field = (id: string) => byId<HTMLInputElement>(id)
const chars = new Intl.Segmenter('zh', {granularity:'grapheme'})
const split = (str: string) => Array.from(chars.segment(str), item => item.segment)
const read = (k: string) => {
  try { return localStorage.getItem('chat.' + k) || '' } catch { return '' }
}
function save(k: string, v: string) {
  try { localStorage.setItem('chat.' + k, v) } catch { /* 本页仍可使用 */ }
}

async function api<T>(path: string, body?: object, method = 'POST'): Promise<T> {
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), 6000)
  try {
    const res = await fetch('/api/' + path, {
      signal:abort.signal, cache:'no-store',
      ...(body && {method, headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)})
    })
    if (!res.ok) throw res.status
    return await res.json()
  } finally { clearTimeout(timer) }
}

function reason(status: unknown): ChatKey {
  if (status === 429) return 'slow'
  if (status === 422) return 'safety'
  if (status === 404) return 'removed'
  if (status === 400 || status === 403 || status === 409) return 'denied'
  return 'fail'
}

// 只用浏览器明确提供的地区。界面语言和国籍都不参与判断。
function browserRegion() {
  for (const tag of navigator.languages?.length ? navigator.languages : [navigator.language]) {
    try {
      const code = countryCode(new Intl.Locale(tag).region)
      if (code) return code
    } catch { /* 忽略无法解析的标签 */ }
  }
  return ''
}
const autoCode = (region:string) => region.startsWith('@') ? countryCode(region.slice(1)) : ''

export function initChat(options: {session?:(region:string,ranked:boolean)=>void,sound: () => void, onOpen: (open: boolean) => void, world?:(regions:Record<string,number>)=>void}) {
  const stream = byId('stream')
  stream.innerHTML = `
    <button type="button" id="chatIdle"></button>
    <div id="chatTrack"></div><span id="chatNote" role="status" hidden></span>`
  byId('chatPrefs').innerHTML = `
    <label><span id="chatModeLabel"></span><select id="chatMode"><option value="live"></option>
      <option value="pause"></option><option value="hide"></option></select></label>
    <div class="ch-name"><label id="chatNameLabel" for="chatName"></label>
      <input id="chatName" dir="auto" autocomplete="off" aria-describedby="chatHint">
      <button type="button" id="chatShuffle"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/>
      <path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01" stroke-width="3"/></svg></button></div>
    <label><span id="chatShare"></span><span id="chatRegion"></span><input type="checkbox" id="chatRegionVisible"></label>
    <small id="chatHint"></small>
    <button id="chatClear" type="button" hidden></button>`

  const drawer = document.createElement('dialog')
  drawer.id = 'chatDrawer'
  drawer.setAttribute('aria-labelledby','chatTitle')
  drawer.innerHTML = `
    <header><h2 id="chatTitle"></h2><button id="chatClose"></button></header>
    <div class="ch-filters">
      <input type="search" id="chatSearch" autocomplete="off">
      <select id="chatFilter"></select>
    </div>
    <div id="chatStats"></div>
    <div class="ch-scroll"><section id="chatPlaces" hidden></section>
      <div id="chatList"></div><button id="chatMore" hidden></button></div>
    <footer>
      <div id="chatStatus" role="status"></div>
      <form id="chatForm">
        <input id="chatInput" dir="auto" autocomplete="off" enterkeyhint="send">
        <button id="chatSend" type="submit"></button>
      </form>
      <div class="ch-footnote"><button id="chatSelf"></button><span id="chatPolicy"></span><span id="chatLength" dir="ltr">0 / 80</span></div>
    </footer>`
  document.body.append(drawer)

  const mode = byId<HTMLSelectElement>('chatMode'), filter = byId<HTMLSelectElement>('chatFilter')
  const input = field('chatInput'), search = field('chatSearch')
  const track = byId('chatTrack'), idle = button('chatIdle'), note = byId('chatNote')
  const list = byId('chatList'), status = byId('chatStatus'), send = button('chatSend')
  const blocked = new Set(read('blocked').split(',').map(Number).filter(Boolean))
  const mine = new Set<number>(), submitting = new Set<number>()
  const rows = new Map<number, Post>()
  const tabs = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('chat') : null
  let online = false, pending = false, seq = -1
  let visible: Post | undefined, next: {item:Post, at:number} | undefined
  let engine: Danmaku | undefined
  let receipt = 0, lastReceipt = -Infinity, messageTimer = 0
  let cursor: number|null = null, pageToken = 0, refreshTimer = 0
  let draft: {content: string, key: string} | undefined

  const nickname = field('chatName'), share = field('chatRegionVisible')
  const places = byId('chatPlaces'), self = button('chatSelf')
  let region = '', pre = true
  let names = new Intl.DisplayNames(locale(),{type:'region'})
  let time = new Intl.DateTimeFormat(locale(),{dateStyle:'short',timeStyle:'short'})
  let stats: Pick<Page,'total'|'filtered'|'regions'|'unselected'|'seq'> = {total:0,filtered:0,regions:{},unselected:0,seq:0}
  const number = (value:number) => value.toLocaleString(locale(),{useGrouping:false})
  const regionName = (code:string) => names.of(code) || code

  function badge(code:string, compact=false) {
    const host = document.createElement('span')
    host.className = 'ch-region'
    host.dataset.code = code
    host.title = regionName(code)
    const img = document.createElement('img')
    img.alt = compact ? code : ''
    img.src = flagUrl(code)
    img.onerror = () => img.replaceWith(compact ? code : '')
    host.append(img)
    if (!compact) host.append(host.title)
    return host
  }
  function profile() {
    const place = byId('chatRegion')
    place.replaceChildren(region ? badge(region) : t('unknown'))
    place.dataset.code = region
    share.disabled = !region
    const tag = document.createElement('bdi')
    tag.textContent = nickname.value
    self.replaceChildren(tag)
    if (share.checked && region) self.prepend(badge(region,true))
    self.title = t('nickname')+' · '+nickname.value
    self.setAttribute('aria-label',self.title)
  }
  function setName(value:string) {
    nickname.value = split(value.trim()).slice(0,16).join('') || randomName()
    save('chatName',nickname.value)
    profile()
  }
  mode.value = read('mode') || 'live'
  share.checked = read('share') !== 'no'
  share.onchange = () => { save('share', share.checked ? 'yes' : 'no'); profile() }
  setName(read('chatName'))
  nickname.oninput = () => {
    if (nickname.value.trim() && split(nickname.value).length <= 16) save('chatName',nickname.value.trim())
    profile()
  }
  nickname.onchange = nickname.onblur = () => setName(nickname.value)
  button('chatShuffle').onclick = () => setName(randomName(nickname.value))
  self.onclick = () => { button('settings').click(); nickname.focus() }
  window.addEventListener('storage',e => {
    if (e.key === 'chat.chatName' && e.newValue && document.activeElement !== nickname) nickname.value = e.newValue
    else if (e.key === 'chat.share') share.checked = e.newValue !== 'no'
    else return
    profile()
  })
  mode.onchange = () => { save('mode', mode.value); clearLive() }
  button('chatClear').onclick = () => {
    blocked.clear()
    save('blocked', '')
    redraw()
  }

  function canShow() { return mode.value === 'live' && !document.hidden && online }
  function redraw() {
    button('history').textContent = t('history') + ' · ' + number(stats.total)
    button('chatClear').hidden = blocked.size === 0
    send.disabled = !online || pending
    idle.hidden = Boolean(visible) || mode.value === 'hide'
    idle.textContent = t(mode.value === 'pause' ? 'paused' : online || (seq < 0 && navigator.onLine && !started) ? 'prompt' : 'offline')
    stream.dataset.online = String(online)
    stream.dataset.transport = !online ? 'offline' : httpOnly ? 'http' : 'websocket'
    stream.dataset.queued = String(Number(Boolean(next)))
    for (const el of list.querySelectorAll<HTMLElement>('[data-mid]')) {
      const item = rows.get(Number(el.dataset.mid))
      if (!item || blocked.has(item.id)) el.remove()
      else {
        drawCount(el.querySelector('button')!, item)
        const report = el.querySelector<HTMLButtonElement>('.ch-report')!
        report.disabled = !online || Boolean(report.dataset.sent)
      }
    }
    const bar = track.querySelector<HTMLButtonElement>('.ch-live')
    if (bar && visible) drawCount(bar, visible)
  }

  function notice(key?:ChatKey) {
    status.dataset.key = key || ''
    status.textContent = key ? t(key) : ''
  }
  function message(key?: ChatKey, id = 0) {
    clearTimeout(messageTimer)
    receipt = id
    note.hidden = !key
    note.dataset.key = key || ''
    note.textContent = key ? t(key) : ''
    if (key) messageTimer = window.setTimeout(() => message(), id ? 1500 : 2500)
  }
  function feedback(key: ChatKey) {
    if (drawer.open) notice(key)
    else if (canShow()) message(key)
  }
  function drawCount(el: HTMLButtonElement, item: Post) {
    const count = el.querySelector<HTMLElement>('.ch-count')!
    const label = item.mine ? t(item.plus ? 'received' : 'me') : item.liked ? t('liked') : '+1'
    const prev = el.dataset.plus
    const value = count.querySelector('strong')!
    const actionLabel = label + (item.plus ? ' · ' : '')
    if (count.firstChild!.textContent !== actionLabel) count.firstChild!.textContent = actionLabel
    value.textContent = item.plus ? number(item.plus) : ''
    el.classList.toggle('ch-own', item.mine)
    el.classList.toggle('ch-confirmed', item.liked)
    el.dataset.plus = String(item.plus)
    const action = t(item.mine ? 'me' : item.liked ? 'liked' : 'react')
    el.setAttribute('aria-label', [action,t('votes')+' '+number(item.plus),item.text].join(' · '))
    el.setAttribute('aria-disabled', String(!online || item.mine || item.liked || submitting.has(item.id)))
    if (prev && item.plus > Number(prev) && !document.documentElement.classList.contains('reduce')
      && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
      value.animate([{transform:'scale(1)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],160)
    }
  }

  // 原生按钮负责键盘点击。指针锁定按下时的编号，移出阈值或节点过期时取消。
  function bindPlus(el: HTMLButtonElement, item: Post) {
    let press: {x:number, y:number, pointer:number} | undefined
    el.onpointerdown = e => {
      if (e.button !== 0 || !e.isPrimary) { press = undefined; return }
      press = {x:e.clientX, y:e.clientY, pointer:e.pointerId}
      el.setPointerCapture(e.pointerId)
    }
    el.onpointermove = e => {
      if (press && Math.hypot(press.x - e.clientX, press.y - e.clientY) > 9) press = undefined
    }
    el.onpointerup = e => {
      if (press?.pointer === e.pointerId && Math.hypot(press.x - e.clientX,press.y - e.clientY) <= 9
        && el.isConnected) void plus(item)
      press = undefined
    }
    el.onpointercancel = () => { press = undefined }
    el.onclick = e => { if (e.detail === 0) void plus(item) }
    drawCount(el, item)
  }

  function stopLine() {
    engine?.destroy()
    engine = undefined
    visible = undefined
    redraw()
    pump()
  }
  function clearLive() {
    next = undefined
    message()
    stopLine()
  }
  function resize() {
    if (!engine || !track.clientWidth) return
    engine.resize()
    engine.speed = track.clientWidth / 6.4
  }
  new ResizeObserver(resize).observe(track)
  // Danmaku 负责期限和节点移除。一次只投送一个节点，结束后释放本轮实时数组。
  function present(item: Post) {
    visible = item
    const el = document.createElement('button')
    el.className = 'ch-live'
    el.dataset.mid = String(item.id)
    el.tabIndex = -1
    el.innerHTML = '<bdi></bdi><span class="ch-count"><span></span><strong></strong></span>'
    const code = autoCode(item.region)
    if (code) el.prepend(badge(code,true))
    const words = split(item.text)
    el.querySelector('bdi')!.textContent = words.slice(0,28).join('') + (words.length > 28 ? '…' : '')
    bindPlus(el, item)
    engine = new Danmaku({container:track, engine:'dom', speed:track.clientWidth / 6.4})
    const cleanup = new MutationObserver(records => {
      if (records.some(r => r.removedNodes.length)) {
        cleanup.disconnect()
        if (visible === item) stopLine()
      }
    })
    cleanup.observe(track.firstChild!,{childList:true})
    engine.emit({mode:'top', render:() => el})
    redraw()
  }
  function pump() {
    if (!canShow() || visible || !next) return
    const {item,at} = next
    next = undefined
    stream.dataset.queued = '0'
    if (performance.now() - at <= 7800 && !blocked.has(item.id)) present(item)
  }
  function remove(id: number) {
    rows.delete(id)
    mine.delete(id)
    if (next?.item.id === id) next = undefined
    if (receipt === id) message()
    if (visible?.id === id) stopLine()
    list.querySelector('[data-mid="' + id + '"]')?.remove()
    list.classList.toggle('ch-empty', !list.children.length)
  }
  function update(id: number, version: number, plus: number, liked?: boolean) {
    if (liked) duringRead?.likes.set(id,{version,plus})
    for (const item of [visible, rows.get(id), next?.item]) {
      if (item?.id !== id) continue
      if (version >= item.seq) { item.seq = version; item.plus = plus }
      if (liked) item.liked = true
    }
    const row = list.querySelector<HTMLButtonElement>('[data-mid="' + id + '"] .ch-plus')
    if (row && rows.has(id)) drawCount(row, rows.get(id)!)
    const bar = track.querySelector<HTMLButtonElement>('.ch-live')
    if (bar && visible?.id === id) drawCount(bar,visible)
  }
  function writeError(status:unknown) {
    if (status === 401) {
      // 会话过期时重新获取私有状态，写操作仍由用户确认重试。
      seq = -1
      mine.clear()
      disconnect()
    }
    return reason(status)
  }
  async function plus(item: Post) {
    const {id} = item
    if (!online || submitting.has(id) || item.mine || item.liked || blocked.has(id)) return
    submitting.add(id)
    try {
      const res = await api<{item:Post}>('comments/' + id + '/plus-one',{},'PUT')
      if (!blocked.has(id) && (rows.has(id) || visible?.id === id)) {
        update(id,res.item.seq,res.item.plus,res.item.liked)
        if (drawer.open) notice()
        else if (!receipt) message()
        if (mode.value !== 'hide') options.sound()
      }
      const {seq:version,plus} = res.item
      tabs?.postMessage({id,version,plus})
      checkWatermark(version)
    } catch (e) { feedback(writeError(e)) }
    finally { submitting.delete(id); redraw() }
  }
  // 仅在本源标签页间转发本会话已确认的附和，不转发文字、作者或会话凭据。
  tabs?.addEventListener('message', ({data}) => {
    if (!data || !online || ![data.id,data.version,data.plus].every(Number.isSafeInteger) || blocked.has(data.id)) return
    update(data.id,data.version,data.plus,true)
  })

  function translateRow(row:HTMLElement, item:Post) {
    const report = row.querySelector<HTMLButtonElement>('.ch-report')!
    report.textContent = t(item.mine ? (report.dataset.sent ? 'requested':'removal') : report.dataset.sent ? 'reported':'report')
    row.querySelector('.ch-block')!.textContent = t('block')
    const code = autoCode(item.region)
    const meta = row.querySelector('small')!, author = document.createElement('bdi')
    author.textContent = item.nickname
    meta.replaceChildren(author)
    if (item.region) meta.append(' · ',code ? badge(code) : item.region)
    meta.append(' · '+time.format(item.createdAt))
  }
  function createRow(item: Post) {
    const row = document.createElement('article')
    row.dataset.mid = String(item.id)
    row.innerHTML = `<small></small><p dir="auto"></p><div>
      <button class="ch-plus"><span class="ch-count"><span></span><strong></strong></span></button>
      <button class="ch-report"></button><button class="ch-block"></button></div>`
    translateRow(row,item)
    row.querySelector('p')!.textContent = item.text
    bindPlus(row.querySelector('button')!,item)
    const report = row.querySelector<HTMLButtonElement>('.ch-report')!
    report.onclick = async () => {
      if (!online) return
      report.disabled = true
      try {
        await api('reports',{id:item.id})
        report.dataset.sent = '1'
        report.textContent = t(item.mine ? 'requested':'reported')
        notice('review')
      } catch (e) { report.disabled = false; feedback(writeError(e)) }
    }
    row.querySelector<HTMLButtonElement>('.ch-block')!.onclick = () => {
      blocked.add(item.id)
      save('blocked',[...blocked].join(','))
      remove(item.id)
      notice('blocked')
      redraw()
    }
    return row
  }

  function distribution() {
    const selected = filter.value
    const regions = Object.entries(stats.regions).sort((a,b) => b[1] - a[1])
    const choices = [new Option(t('all'),''),new Option(t('absent')+' · '+number(stats.unselected),'-')]
    const chips = document.createDocumentFragment()
    for (const [raw,n] of regions) {
      const code = autoCode(raw)
      choices.push(new Option((code ? regionName(code) : raw)+' · '+number(n),raw))
      if (!code || !n) continue
      const chip = document.createElement('button')
      chip.type = 'button'
      chip.append(badge(code),' · '+number(n))
      chip.setAttribute('aria-pressed',String(raw === selected))
      chip.onclick = () => {
        filter.value = selected === raw ? '' : raw
        filter.dispatchEvent(new Event('change'))
      }
      chips.append(chip)
    }
    const old = autoCode(selected)
    if (selected && !choices.some(o => o.value === selected)) choices.push(new Option((old ? regionName(old):selected)+' · 0',selected))
    filter.replaceChildren(...choices)
    filter.value = selected
    byId('chatStats').textContent = [t('total')+' '+number(stats.total),t('matches')+' '+number(stats.filtered),t('absent')+' '+number(stats.unselected)].join(' · ')
    places.hidden = !chips.childElementCount
    const heading = document.createElement('small')
    heading.textContent = t('world')
    places.replaceChildren(heading,chips)
  }
  function addRows(items: Post[], refresh: boolean) {
    const cap = Math.max(30, rows.size)
    for (const item of items) {
      if (blocked.has(item.id)) continue
      if (item.mine) mine.add(item.id)
      if (rows.has(item.id)) { update(item.id,item.seq,item.plus,item.liked); continue }
      rows.set(item.id,item)
      const node = createRow(item)
      let before = list.firstElementChild as HTMLElement | null
      while (before && Number(before.dataset.mid) > item.id) before = before.nextElementSibling as HTMLElement | null
      list.insertBefore(node,before)
    }
    // 连续新消息不扩张已加载的页数。旧记录仍可从最后一条向前翻页。
    while (refresh && rows.size > cap) {
      rows.delete(Number((list.lastElementChild as HTMLElement).dataset.mid))
      list.lastElementChild!.remove()
      cursor = Number((list.lastElementChild as HTMLElement).dataset.mid)
    }
    button('chatMore').hidden = !cursor
    list.classList.toggle('ch-empty', !list.children.length)
  }
  function showPage(page: Page, more: boolean) {
    const {total,filtered,regions,unselected,seq} = page
    stats = {total,filtered,regions,unselected,seq}
    button('history').textContent = t('history') + ' · ' + number(total)
    options.world?.(regions)
    distribution()
    if (!more) {
      rows.clear()
      list.replaceChildren()
      list.parentElement!.scrollTop = 0
    }
    cursor = page.cursor
    addRows(page.items,false)
  }
  type Reading = {changes:Change[],likes:Map<number,{version:number,plus:number}>}
  let duringRead: Reading | undefined
  const queryForDrawer = () => new URLSearchParams({q:search.value.trim(),region:filter.value})
  async function loadHistory(more = false) {
    if (!drawer.open || !online) return
    const token = ++pageToken
    const read: Reading = {changes:[],likes:new Map()}
    duringRead = read
    const query = queryForDrawer()
    if (more && cursor) query.set('cursor',String(cursor))
    button('chatMore').disabled = true
    try {
      const page = await api<Page>('comments?' + query)
      if (token !== pageToken || !drawer.open) return
      duringRead = undefined
      showPage(page,more)
      // 读历史期间仍然即时撤下旧文。仅重放越过本次快照水位的界面变更。
      for (const change of read.changes) if (change.seq > page.seq) reflect(change)
      for (const [id,{version,plus}] of read.likes) update(id,version,plus,true)
      if (httpOnly && !more && !syncing) {
        seq = page.seq
        lastCheck = Date.now()
      } else checkWatermark(page.seq)
    } catch (e) { if (token === pageToken) feedback(reason(e)) }
    finally {
      if (duringRead === read) duringRead = undefined
      if (token === pageToken) button('chatMore').disabled = false
    }
  }
  search.oninput = filter.onchange = () => {
    ++pageToken
    clearTimeout(refreshTimer)
    refreshTimer = window.setTimeout(() => { refreshTimer = 0; void loadHistory() },160)
  }
  button('chatMore').onclick = () => void loadHistory(true)

  // 输入只在当前文档中保存。失败重试同一草稿，恢复网络不主动提交。
  let composing = false, composedAt = -Infinity
  input.oninput = () => {
    byId('chatLength').textContent = split(input.value.trim()).length + ' / 80'
    if (!pending) { send.textContent = t('send'); delete send.dataset.retry }
  }
  input.addEventListener('compositionstart',() => { composing = true })
  input.addEventListener('compositionend',() => { composing = false; composedAt = performance.now() })
  input.onkeydown = e => {
    if (e.key === 'Enter' && (composing || e.isComposing || e.keyCode === 229 || performance.now() - composedAt < 60))
      e.preventDefault()
  }
  byId('chatForm').onsubmit = async e => {
    e.preventDefault()
    if (composing || !online || pending) return
    const text = input.value.trim()
    if (!text || split(text).length > 80) { notice('limit'); return }
    const payload = {text,nickname:nickname.value.trim(),region:share.checked ? region : ''}
    const content = JSON.stringify(payload)
    if (draft?.content !== content) draft = {content,key:crypto.getRandomValues(new Uint32Array(4)).join('-')}
    pending = true
    send.disabled = input.readOnly = true
    notice('sending')
    try {
      const res = await api<{status:'pending'|'public',item?: Post}>('comments',{...payload,clientId:draft.key})
      draft = undefined
      input.value = ''
      send.textContent = t('send'); delete send.dataset.retry
      byId('chatLength').textContent = '0 / 80'
      if (res.item) {
        mine.add(res.item.id)
        notice('sent')
        if (drawer.open && direct) close()
        checkWatermark(res.item.seq)
      } else notice('pending')
    } catch (e) { notice(writeError(e)); send.dataset.retry = '1'; send.textContent = t('retry') }
    finally { pending = input.readOnly = false; redraw() }
  }

  function fit() {
    const vv = window.visualViewport
    drawer.toggleAttribute('data-short',(vv?.height || innerHeight) <= 480)
    drawer.toggleAttribute('data-low',(vv?.height || innerHeight) <= 360)
    drawer.style.setProperty('--ch-top',(vv?.offsetTop || 0) + 'px')
    drawer.style.setProperty('--ch-height',(vv?.height || innerHeight) + 'px')
  }
  window.visualViewport?.addEventListener('resize',fit)
  window.visualViewport?.addEventListener('scroll',fit)
  window.addEventListener('resize',fit)
  let direct = false
  function open(write: boolean, push = true) {
    if (drawer.open) return
    direct = write
    if (push && !history.state?.chat) history.pushState({chat:true},'','#chat')
    fit()
    options.onOpen(true)
    notice(online ? undefined : 'draft')
    drawer.showModal()
    if (write) input.focus({preventScroll:true})
    else button('chatClose').focus({preventScroll:true})
    drawer.scrollTop = write ? drawer.scrollHeight : 0
    if (!write) list.parentElement!.scrollTop = 0
    void loadHistory()
  }
  function close(back = true) {
    if (!drawer.open) return
    drawer.close()
    options.onOpen(false)
    if (back && history.state?.chat) history.back()
    button(direct ? 'speak' : 'history').focus({preventScroll:true})
  }
  drawer.oncancel = e => { e.preventDefault(); close() }
  drawer.onclick = e => {
    if (e.target !== drawer) return
    const r = drawer.getBoundingClientRect()
    if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom) close()
  }
  window.addEventListener('popstate',() => history.state?.chat ? open(false,false) : close(false))
  button('chatClose').onclick = () => close()
  button('speak').onclick = idle.onclick = () => open(true)
  button('history').onclick = () => open(false)

  const queue = new Map<number,Change>()
  let socket: WebSocket | undefined
  let connecting = false, syncing = false, started = false, attempt = 0, retryDelay = 1000
  let httpOnly = false, socketDelay = 1500
  let retry = 0, heartbeat = 0, suspend = 0, gap = 0, lastCheck = 0, lastPing = 0

  // 与服务端 SQLite 的 lower() 一致，仅折叠 ASCII 大小写。
  const lower = (s: string) => s.replace(/[A-Z]/g,c => c.toLowerCase())
  function reflect(change: Change) {
    if (change.type === 'comment.plus_one') {
      update(change.id,change.seq,change.plus)
      return
    }
    const created = change.type === 'comment.created'
    const item = created
      ? {...change.item,mine:mine.has(change.item.id),liked:false}
      : rows.get(change.id)
    if (!created && (!item || item.seq < change.seq)) remove(change.id)
    if (change.seq <= stats.seq) return
    stats.seq = change.seq
    const delta = created ? 1 : -1
    const place = created ? change.item.region : change.region
    stats.total += delta
    if (place) {
      stats.regions[place] = (stats.regions[place] || 0) + delta
      if (!stats.regions[place]) delete stats.regions[place]
      options.world?.(stats.regions)
    } else stats.unselected += delta
    button('history').textContent = t('history') + ' · ' + number(stats.total)
    if (!drawer.open) return
    if (!filter.value || filter.value === (place || '-')) {
      const q = search.value.trim().normalize('NFC').replace(/\s+/gu,' ')
      if (q && !item) {
        // 搜索结果之外的撤下事件不携带原文，只能向服务端核实匹配总数。
        if (!refreshTimer) refreshTimer = window.setTimeout(() => { refreshTimer = 0; void loadHistory() },350)
      } else if (!q || lower(item!.text).includes(lower(q))) {
        stats.filtered += delta
        if (created) addRows([item!],true)
      }
    }
    distribution()
  }
  function apply(change: Change, live: boolean) {
    seq = change.seq
    duringRead?.changes.push(change)
    reflect(change)
    if (change.type === 'comment.created') {
      const {id} = change.item
      if (blocked.has(id)) return
      if (live && canShow()) {
        next = {item:rows.get(id) ?? {...change.item,mine:mine.has(id),liked:false},at:performance.now()}
        pump()
      }
      // 只有恢复已获附和的旧文才可能带有历史个人状态。
      if (change.item.plus && !mine.has(id) && (drawer.open || canShow())) {
        void api<Page>('comments?ids=' + id).then(({items}) => {
          const item = items[0]
          if (item) update(id,item.seq,item.plus,item.liked)
        }).catch(() => { /* 再次打开历史时核实 */ })
      }
    } else if (change.type === 'comment.plus_one' && live && canShow() && mine.has(change.id)
      && !blocked.has(change.id) && visible?.id !== change.id && performance.now() - lastReceipt >= 5000) {
      lastReceipt = performance.now()
      message('receipt',change.id)
    }
    stream.dataset.queued = String(Number(Boolean(next)))
  }
  function drain() {
    while (queue.has(seq+1)) {
      const event = queue.get(seq+1)!
      queue.delete(seq+1)
      apply(event,true)
    }
    if (queue.size) void reconcile()
  }
  function checkWatermark(version:number) {
    if (version <= seq) return
    clearTimeout(gap)
    gap = window.setTimeout(() => { if (version > seq) void reconcile() },800)
  }
  function disconnect(retryable = true) {
    ++attempt
    clearTimeout(heartbeat)
    clearTimeout(retry)
    clearTimeout(gap)
    const previous = socket
    socket = undefined
    previous?.close()
    queue.clear()
    started = true
    online = connecting = syncing = httpOnly = false
    ++pageToken
    duringRead = undefined
    clearLive()
    if (drawer.open) notice('draft')
    if (!retryable || document.hidden || !navigator.onLine) return
    retry = window.setTimeout(connect,retryDelay * (1 + Math.random() * 0.25))
    retryDelay = Math.min(60000,retryDelay * 2)
  }
  // 先监听再读快照。补拉缺口中的旧句和回执不上带，缺少私有状态时整页核实。
  async function reconcile() {
    if (syncing || (!httpOnly && (!socket || socket.readyState !== WebSocket.OPEN))) return
    const token = attempt
    syncing = true
    try {
      let reset = seq < 0 || queue.size > 256
      let queryChanged = false
      if (!reset) {
        let more = true
        while (more) {
          const page = await api<Patch>('events?after=' + seq)
          if (token !== attempt) return
          if (page.reset) { reset = true; break }
          for (const change of page.events) {
            const event = queue.get(change.seq) ?? change
            if (event.seq !== seq + 1 || (event.type === 'comment.created' && !queue.has(event.seq))
              || (event.type === 'comment.removed' && event.region === undefined)) { reset = true; break }
            apply(event,online && queue.has(event.seq))
          }
          more = !reset && page.more
        }
      }
      if (reset) {
        ++pageToken
        const query = drawer.open ? queryForDrawer() : new URLSearchParams()
        const page = await api<Page>('comments?' + query)
        if (token !== attempt) return
        clearLive()
        seq = page.seq
        showPage(page,false)
        queryChanged = drawer.open && (query.get('q') !== search.value.trim() || query.get('region') !== filter.value)
      }
      if (token !== attempt || !navigator.onLine) return
      const reconnect = !online
      online = true
      retryDelay = 1000
      lastCheck = Date.now()
      for (const key of queue.keys()) if (key <= seq) queue.delete(key)
      if (reconnect || reset) {
        button('chatMore').disabled = false
        if (drawer.open) {
          if (status.dataset.key === 'draft') notice()
          if (!reset || queryChanged) void loadHistory()
        }
        redraw()
      }
    } catch (error) {
      if (token !== attempt) return
      if (error === 429) retryDelay = 60000
      disconnect()
    } finally {
      if (token === attempt) {
        syncing = false
        if (online) drain()
      }
    }
  }
  // 连接受限仍允许同源读写。首次降级核实快照，以后重试通道不再逐次重读会话。
  function fallback() {
    if (document.hidden || !navigator.onLine) { disconnect(false); return }
    clearTimeout(heartbeat)
    const previous = socket
    socket = undefined
    previous?.close()
    if (!online || httpOnly) socketDelay = Math.max(socketDelay,60000)
    if (!httpOnly) {
      ++attempt
      connecting = syncing = false
      queue.clear()
      httpOnly = true
      clearLive()
      void reconcile()
    }
    retry = window.setTimeout(openSocket,socketDelay * (1 + Math.random() * 0.2))
    socketDelay = Math.min(300000,socketDelay * 2)
  }
  // 休眠实例直接答复 ping。前台低频核对水位，防止提交后漏播。
  function ping() {
    if (document.hidden || !socket || socket.readyState !== WebSocket.OPEN) return
    lastPing = Date.now()
    socket.send('ping')
    heartbeat = window.setTimeout(fallback,12000)
  }
  window.setInterval(() => {
    if (!online || document.hidden) return
    if (Date.now() - lastCheck >= (httpOnly && drawer.open ? 60000 : 300000)) void reconcile()
  },60000)
  async function connect() {
    if (connecting || socket || httpOnly || document.hidden) return
    if (!navigator.onLine) { disconnect(); return }
    clearTimeout(retry)
    const token = ++attempt
    connecting = true
    try {
      const session = await api<{mode:'live'|'pre',region?:string|null,ranked?:boolean}>('session')
      if (token !== attempt || document.hidden) return
      pre = session.mode === 'pre'
      region = countryCode(session.region || '') || browserRegion()
      byId('chatPolicy').textContent = t(pre ? 'pre' : 'public')
      profile()
      options.session?.(session.region||'',!!session.ranked)
      openSocket()
    } catch (error) {
      if (token !== attempt) return
      if (error === 429) retryDelay = 60000
      disconnect()
    } finally { if (token === attempt) connecting = false }
  }
  function openSocket() {
    clearTimeout(retry)
    retry = 0
    if (socket || document.hidden || !navigator.onLine) return
    try {
      const url = new URL('/api/live',location.href)
      url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
      const current = socket = new WebSocket(url)
      heartbeat = window.setTimeout(fallback,12000)
      current.onclose = () => { if (socket === current) fallback() }
      current.onopen = () => {
        if (socket !== current) return
        if (httpOnly) {
          ++attempt
          httpOnly = syncing = false
          redraw()
        }
        clearTimeout(heartbeat)
        heartbeat = window.setTimeout(ping,55000)
        void reconcile()
      }
      current.onmessage = ({data}) => {
        if (socket !== current) return
        if (data === 'pong') {
          socketDelay = 1500
          clearTimeout(heartbeat)
          heartbeat = window.setTimeout(ping,55000)
          return
        }
        const event: Change | {type:'self',id:number,mine:true} = JSON.parse(data)
        // 作者标记由服务端只发给该会话，不能从公开文字、昵称或地区猜测。
        if (event.type === 'self') { if (event.mine) mine.add(event.id); return }
        if (event.seq <= seq) return
        queue.set(event.seq,event)
        if (online && !syncing) drain()
      }
    } catch { fallback() }
  }
  window.addEventListener('offline',() => disconnect(false))
  window.addEventListener('online',connect)
  window.addEventListener('pagehide',() => disconnect(false))
  window.addEventListener('pageshow',event => { if (event.persisted) void connect() })
  document.addEventListener('visibilitychange',() => {
    clearTimeout(suspend)
    if (document.hidden) {
      clearLive()
      suspend = window.setTimeout(() => disconnect(false),30000)
    } else if (socket && socket.readyState === WebSocket.OPEN) {
      if (Date.now() - lastPing >= 45000) { clearTimeout(heartbeat); ping() }
    } else if (httpOnly) {
      if (!socket && !retry) openSocket()
    } else void connect()
  })
  function translate() {
    names = new Intl.DisplayNames(locale(),{type:'region'})
    time = new Intl.DateTimeFormat(locale(),{dateStyle:'short',timeStyle:'short'})
    byId('social').setAttribute('aria-label',t('stream'))
    button('speak').lastChild!.textContent = t('speak')
    idle.setAttribute('aria-label',t('speak'))
    byId('chatModeLabel').textContent = t('stream')
    mode.options[0].textContent = t('show')
    mode.options[1].textContent = t('pause')
    mode.options[2].textContent = t('hide')
    byId('chatNameLabel').textContent = t('nickname')
    const roll = button('chatShuffle')
    roll.title = t('shuffle')
    roll.setAttribute('aria-label',roll.title)
    byId('chatShare').textContent = t('shareRegion')
    byId('chatHint').textContent = t('hint')
    button('chatClear').textContent = t('unblock')
    byId('chatTitle').textContent = t('title')
    button('chatClose').textContent = t('back')
    search.placeholder = t('search')
    search.setAttribute('aria-label',t('search'))
    filter.setAttribute('aria-label',t('all'))
    button('chatMore').textContent = t('more')
    input.placeholder = t('prompt')
    input.setAttribute('aria-label',t('public')+' · '+t('limit'))
    send.textContent = t(send.dataset.retry ? 'retry' : 'send')
    byId('chatPolicy').textContent = t(pre ? 'pre' : 'public')
    list.dataset.empty = t('empty')
    for (const el of [status,note]) if (el.dataset.key) el.textContent = t(el.dataset.key as ChatKey)
    for (const el of list.querySelectorAll<HTMLElement>('article')) {
      const item = rows.get(Number(el.dataset.mid))
      if (item) translateRow(el,item)
    }
    const barFlag = track.querySelector<HTMLElement>('.ch-region')
    if (barFlag) barFlag.title = regionName(barFlag.dataset.code!)
    drawer.dir = byId('chatPrefs').dir = stream.dir = lang === 'ar' ? 'rtl' : 'ltr'
    profile()
    distribution()
    redraw()
  }
  translate()
  onLanguage(translate)
  void connect()
}
