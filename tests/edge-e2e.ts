// 本机独立开发库须以 --infer-origin-from-routes=false 启动，避免测试域模拟美国地区。
// 运行 node --env-file=.dev.vars --import tsx tests/edge-e2e.ts。
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {chromium,webkit,firefox,type Browser,type Page} from 'playwright'

const url='http://127.0.0.1:8792'
const key=process.env.MOD_KEY
assert.ok(key,'请提供本机开发库的 MOD_KEY')
delete process.env.MOD_KEY
const dir=fileURLToPath(new URL('../evidence/',import.meta.url))
mkdirSync(dir,{recursive:true})
const run=crypto.randomUUID().slice(0,6)
const first='眼镜都歪了，嘴还挺正 '+run,second='<b>纸花</b> 👩‍🚀 '+run
const draft='断线草稿 '+run
const ids:number[]=[],errors:string[]=[],checks:string[]=[],locales:object[]=[],browsers:Browser[]=[]
const writes:string[]=[],frames:string[]=[],reads:string[]=[]
const selfFrames:{locale:string,id:number}[]=[]
let dropReply=false
const timings:Record<string,number>={}
const pass=(text:string)=>{checks.push(text);console.log(text)}
const shot=(p:Page,name:string)=>p.screenshot({path:dir+name+'.png'})
const online='#stream[data-online="true"]'
const line=(id:number)=>'.ch-live[data-mid="'+id+'"]'
const row=(id:number)=>'#chatList article[data-mid="'+id+'"]'
const ready=(p:Page)=>Promise.all([p.waitForSelector(online),p.waitForSelector('#game[data-ready="1"] canvas')])

async function admin(action:string,id?:number){
  const res=await fetch(url+'/api/admin',{method:'POST',redirect:'error',
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({action,id})})
  assert.equal(res.status,200,'本机审核 '+action)
  return await res.json() as {items:{id:number,text:string,own?:number}[]}
}
async function pending(text:string){
  const found=(await admin('queue')).items.filter(item=>item.text===text)
  assert.equal(found.length,1,'每句只入队一次')
  ids.push(found[0].id)
  return found[0].id
}
async function plus(p:Page,id:number){
  return p.evaluate(async id=>(await fetch('/api/comments/'+id+'/plus-one',{
    method:'PUT',headers:{'Content-Type':'application/json'},body:'{}'
  })).status,id)
}
async function history(p:Page){
  if(!await p.isVisible('#chatDrawer'))await p.click('#history')
  await p.waitForSelector('#chatDrawer[open]')
}
async function hit(p:Page){
  const box=(await p.locator('#game').boundingBox())!
  await p.touchscreen.tap(box.x+box.width*.405,box.y+box.height*.358)
  await p.waitForFunction(()=>document.getElementById('streak')!.textContent==='1')
}
async function visit(browser:Browser,locale:string,lang:string,width=320,height=568){
  const mobile=width<1000
  const p=await browser.newPage({locale,viewport:{width,height},hasTouch:mobile,isMobile:mobile,
    deviceScaleFactor:mobile?2:1,serviceWorkers:'block'})
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>errors.push(locale+' '+e.message))
  await p.routeWebSocket(u=>u.href!=='ws://127.0.0.1:8792/api/live',ws=>{
    errors.push('意外的实时连接');return ws.close()
  })
  p.on('websocket',ws=>{
    ws.on('framesent',({payload})=>{if(String(payload)!=='ping')errors.push('非心跳上行帧')})
    ws.on('framereceived',({payload})=>{
      const data=String(payload)
      if(data==='pong')return
      frames.push(data)
      const event=JSON.parse(data)
      if(event.type==='self')selfFrames.push({locale,id:event.id})
      else if(/"(author|mine|liked|session|clientId|nonce|cookie)":/.test(data))errors.push('公开事件暴露会话信息')
    })
  })
  await p.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url()),path=u.pathname
    if(u.origin!==url){errors.push('意外的外站请求');return route.abort()}
    if(req.method()==='GET'){
      if(path.startsWith('/api/')){
        reads.push(path)
        if(!/^\/api\/(session|events|comments|stats)$/.test(path)||
          [...u.searchParams].some(([k,v])=>k==='q'?!['',run].includes(v):k==='region'?!['','@CN'].includes(v):
            !['cursor','ids','after'].includes(k)||!/^\d+$/.test(v)))errors.push('异常读接口')
      }else if(u.search)errors.push('静态资源意外携带查询参数')
    }else{
      writes.push(path)
      if(path==='/api/comments'&&req.method()==='POST'){
        const data=req.postDataJSON()
        if(Object.keys(data).sort().join()!=='clientId,nickname,region,text'||![first,second].includes(data.text)
          ||!/^\d+(-\d+){3}$/.test(data.clientId)||data.nickname!==(data.text===first?'眼尖玩家':'纸花玩家')
          ||data.region!==(data.text===first?'CN':''))errors.push('发言附带非预期数据')
        if(dropReply&&data.text===second){
          dropReply=false
          const res=await route.fetch({maxRedirects:0})
          if(!res.ok())errors.push('提交重试的首次落库失败')
          return route.abort()
        }
      }else if(path==='/api/reports'&&req.method()==='POST'){
        assert.deepEqual(req.postDataJSON(),{id:ids[0]})
      }else if(req.method()!=='PUT'||!/^\/api\/comments\/\d+\/plus-one$/.test(path)||req.postData()!=='{}'){
        errors.push('出现非预期写操作')
      }
      if(u.search)errors.push('写入携带查询参数')
    }
    return route.continue()
  })
  await p.goto(url)
  await ready(p)
  const code=locale.split('-')[1]||''
  assert.equal(await p.getAttribute('html','lang'),lang,locale)
  assert.equal(await p.getAttribute('html','dir'),lang==='ar'?'rtl':'ltr')
  assert.equal(await p.getAttribute('#chatRegion','data-code'),code)
  assert.ok((await p.inputValue('#chatName')).trim())
  if(code)await p.waitForFunction(()=>document.querySelector<HTMLImageElement>('#chatRegion img')!.naturalWidth>0)
  else assert.ok(await p.isDisabled('#chatRegionVisible'))
  locales.push({引擎:browser.browserType().name(),语言:locale,界面:lang,地区:code,宽:width,高:height,像素比:mobile?2:1})
  return p
}

let ok=false
try{
  for(const engine of [chromium,webkit,firefox])browsers.push(await engine.launch())
  const [a,b,c]=await Promise.all([visit(browsers[0],'zh-CN','zh-CN',390,844),
    visit(browsers[1],'fr-FR','fr'),visit(browsers[2],'ja-JP','ja',1366,768)])
  const pages=[a,b,c]
  await a.tap('#settings')
  const nick=await a.inputValue('#chatName')
  await a.tap('#chatShuffle')
  assert.notEqual(await a.inputValue('#chatName'),nick)
  await a.fill('#chatName','眼尖玩家')
  await a.tap('#prefs .close')
  await a.tap('#langButton')
  assert.equal(await a.locator('#langList button').count(),14)
  await a.tap('#langList [data-lang="ar"]')
  assert.equal(await a.getAttribute('html','dir'),'rtl')
  assert.equal(await a.getAttribute('#chatRegion','data-code'),'CN')
  await a.tap('#langButton');await a.tap('#autoLanguage')
  assert.equal(await a.getAttribute('html','lang'),'zh-CN')
  await hit(a)
  assert.equal(await b.textContent('#streak'),'0')
  assert.deepEqual(writes,[])
  pass('三引擎匿名打开、旗帜、昵称、切换语言和独立命中')
  await Promise.all([history(b),history(c)])
  await a.tap('#speak')
  await a.fill('#chatInput',first)
  await a.dispatchEvent('#chatInput','compositionstart');await a.keyboard.press('Enter')
  assert.deepEqual(writes,[])
  await a.dispatchEvent('#chatInput','compositionend')
  await a.tap('#chatSend')
  await a.waitForSelector('#chatStatus[data-key=pending]')
  const id=await pending(first)
  await shot(a,'甲端待审')
  assert.equal(await plus(b,id),404)
  for(const p of pages){
    assert.equal(await p.locator(row(id)+','+line(id)).count(),0)
    assert.equal(await p.evaluate(async id=>(await (await fetch('/api/comments?ids='+id)).json()).items.length,id),0)
  }
  assert.ok(!frames.some(frame=>frame.includes(first)))
  await Promise.all([a.tap('#chatClose'),b.tap('#chatClose')])
  pass('输入法选字不提交，待审内容不进入其他窗口、历史、附和或实时帧')

  const start=performance.now()
  await admin('approve',id)
  await b.waitForSelector(line(id))
  timings.本机审核请求至乙端可见毫秒=Math.round(performance.now()-start)
  assert.equal(await b.getAttribute(line(id)+' .ch-region','data-code'),'CN')
  await a.waitForSelector(line(id)+'.ch-own')
  await a.waitForFunction(selector=>{
    const el=document.querySelector(selector)!
    return getComputedStyle(el).opacity==='1'&&el.querySelector('.ch-count')!.getBoundingClientRect().right<=
      document.querySelector('#stream')!.getBoundingClientRect().right
  },line(id))
  const vote=performance.now()
  await b.tap(line(id))
  await a.waitForSelector(line(id)+'[data-plus="1"]')
  timings.乙端触摸至甲端计数毫秒=Math.round(performance.now()-vote)
  await b.waitForSelector(line(id)+'.ch-confirmed')
  assert.equal(await b.textContent('#streak'),'0')
  await Promise.all([shot(a,'甲端收到附和'),shot(b,'乙端点击未出手')])
  await c.waitForSelector(row(id)+' .ch-plus[data-plus="1"]')
  assert.deepEqual(await Promise.all(Array.from({length:4},()=>plus(b,id))),[200,200,200,200])
  assert.equal(await plus(a,id),403)
  await c.route('**/comments/'+id+'/plus-one',r=>r.abort(),{times:1})
  const button=row(id)+' .ch-plus'
  await c.click(button)
  await c.waitForSelector('#chatStatus[data-key=fail]')
  assert.equal(await c.getAttribute(button,'data-plus'),'1')
  await a.waitForSelector(line(id),{state:'detached'})
  await c.press(button,'Enter')
  await a.waitForSelector('#chatNote[data-key=receipt]')
  assert.equal(await a.locator(line(id)).count(),0)
  await shot(a,'甲端原句离场后收到附和')
  await Promise.all(pages.map(history))
  for(const p of pages){
    await p.waitForSelector(button+'[data-plus="2"]')
    assert.equal(await p.locator(row(id)).count(),1)
    assert.equal(await p.textContent(row(id)+' p'),first)
    assert.equal(await p.textContent(row(id)+' small bdi'),'眼尖玩家')
  }
  const action=row(id)+' .ch-report'
  assert.equal(await a.textContent(action),'申请删除')
  await a.tap(action)
  await a.waitForSelector(action+'[data-sent="1"]')
  await b.tap(action)
  await b.waitForSelector(action+'[data-sent="1"]')
  assert.deepEqual((await admin('reports')).items.filter(i=>i.id===id).map(r=>r.own).sort(),[0,1])
  await shot(a,'甲端申请删除')
  await admin('dismiss',id)
  pass('作者可在历史内申请删除，审核队列区分作者申请和他人举报，操作仅发送编号')
  const filtered=c.waitForResponse(r=>new URL(r.url()).searchParams.get('q')===run)
  await c.selectOption('#chatFilter','@CN')
  await c.fill('#chatSearch',run)
  assert.equal((await (await filtered).json()).filtered,1)
  await c.waitForSelector(row(id))
  assert.equal(await c.locator('#chatList p').count(),1)
  await shot(c,'丙端筛选与计数')
  await c.fill('#chatSearch','');await c.selectOption('#chatFilter','')
  await a.reload();await ready(a);await history(a)
  await a.waitForSelector(button+'.ch-own[data-plus="2"]')
  assert.equal(await a.inputValue('#chatName'),'眼尖玩家')
  await b.reload();await ready(b);await history(b)
  await b.waitForSelector(button+'.ch-confirmed[data-plus="2"]')
  pass('审核跨窗口同步，触屏无穿透，重复附和幂等，自赞拒绝，键盘重试、历史筛选、刷新后身份与数字一致')

  await a.tap('#chatClose')
  await a.context().setOffline(true)
  await a.waitForSelector('#stream[data-online=false]')
  await hit(a);await shot(a,'甲端断网仍可玩')
  await a.tap('#speak')
  assert.ok(await a.isDisabled('#chatSend'))
  await a.fill('#chatInput',draft)
  await admin('hide',id)
  for(const p of [b,c])await p.waitForSelector(row(id),{state:'detached'})
  assert.equal(await plus(b,id),404)
  await b.tap('#chatSelf')
  await b.fill('#chatName','纸花玩家')
  await b.uncheck('#chatRegionVisible')
  await b.tap('#prefs .close')
  await b.fill('#chatInput',second)
  // 服务已经落库，但浏览器丢失提交回执。再次操作仍须只有一条。
  dropReply=true
  await b.tap('#chatSend')
  await b.waitForSelector('#chatSend[data-retry]')
  await b.tap('#chatSend')
  await b.waitForSelector('#chatStatus[data-key=pending]')
  const next=await pending(second)
  await admin('approve',next)
  await c.waitForSelector(row(next))
  await b.waitForSelector(row(next)+' .ch-own')
  assert.deepEqual(selfFrames,[{locale:'zh-CN',id},{locale:'fr-FR',id:next}])
  assert.equal(await c.textContent(row(next)+' p'),second)
  assert.equal(await c.locator(row(next)+' p b,'+row(next)+' .ch-region').count(),0)
  const sent=writes.length
  await a.context().setOffline(false)
  await a.waitForSelector(online)
  await a.waitForSelector(row(next))
  assert.equal(await a.locator(row(id)+','+line(next)).count(),0)
  assert.equal(await a.inputValue('#chatInput'),draft)
  assert.equal(writes.length,sent)
  await shot(a,'甲端恢复后保留草稿')
  await admin('hide',next)
  for(const p of pages)await p.waitForSelector(row(next)+','+line(next),{state:'detached'})
  pass('离线实玩、撤回同步、发言回执丢失重试、纯文本、隐藏地区、恢复补拉及保留草稿')

  await Promise.all(pages.map(p=>p.click('#chatClose')))
  await a.waitForTimeout(1000)
  const baseline=reads.length
  await a.waitForTimeout(15000)
  assert.deepEqual(reads.slice(baseline),[],'空闲时仍有接口轮询')
  assert.equal(writes.length,sent)
  pass('三端前台空闲 15 秒无接口轮询和草稿投递')
  for(const [locale,lang] of [['zh-HK','zh-TW'],['en-GB','en'],['ko-KR','ko'],['de-DE','de'],
    ['it-IT','it'],['ru-RU','ru'],['ar-EG','ar'],['hi-IN','hi'],['pt-BR','pt'],['es-MX','es'],['th-TH','th'],['nl','en']]){
    const p=await visit(browsers[0],locale,lang)
    await p.close()
  }
  assert.deepEqual(errors,[])
  assert.ok(frames.some(frame=>frame.includes('comment.created')))
  pass('14 语与地区缺失回退，未发现第三方请求、非预期写入或游戏数据外发')
  ok=true
}finally{
  await Promise.all(browsers.map(b=>b.close()))
  for(const id of ids)await admin('erase',id)
  const result={通过:ok,引擎:browsers.map(b=>b.browserType().name()+' '+b.version()),检查:checks,环境:locales,
    耗时:timings,观测到的非心跳下行帧:frames.length,作者私帧:selfFrames.length,
    读接口请求:reads.length,写入尝试:writes.length,异常:errors}
  writeFileSync(dir+'三引擎验收.json',JSON.stringify(result,null,2))
}
