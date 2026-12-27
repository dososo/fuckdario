// 仅对本机独立库运行。先启动 npm run local，再执行 node --env-file=.dev.vars --import tsx tests/flags-e2e.ts。
import assert from 'node:assert/strict'
import {mkdirSync,readdirSync,writeFileSync} from 'node:fs'
import {chromium,webkit,firefox,type Page,type Request} from 'playwright'

const url='http://127.0.0.1:8792'
const key=process.env.MOD_KEY
assert.ok(key)
delete process.env.MOD_KEY
mkdirSync('evidence',{recursive:true})
const files=readdirSync('public/flags').filter(f=>f.endsWith('.svg'))
const ids:number[]=[],errors:string[]=[],results:object[]=[]
const cn='/flags/cn.svg'
function detectLegacy(r:Request){
  if(r.url().endsWith('/flags/tw.svg'))errors.push('新页面请求了旧图片地址')
}
async function admin(action:string,id?:number){
  const r=await fetch(url+'/api/admin',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({action,id})})
  assert.equal(r.status,200)
  return await r.json() as {items:{id:number,text:string,region:string}[]}
}
async function check(p:Page,selector:string,code:string){
  const badge=p.locator(selector+' .ch-region[data-code="'+code+'"] img')
  await badge.waitFor({state:'attached'})
  assert.equal(await badge.getAttribute('src'),cn)
  await badge.evaluate(async (img:HTMLImageElement)=>{await img.decode();if(!img.naturalWidth)throw Error('图片无宽度')})
}
async function send(p:Page,region:string){
  const text='本机旗帜验证 '+crypto.randomUUID().slice(0,6)
  await p.click('#speak')
  await p.fill('#chatInput',text)
  const sent=p.waitForRequest(r=>r.url()===url+'/api/comments'&&r.method()==='POST')
  await p.click('#chatSend')
  assert.equal((await sent).postDataJSON().region,region)
  await p.waitForSelector('#chatStatus[data-key=pending]')
  await p.click('#chatClose')
  const item=(await admin('queue')).items.find(v=>v.text===text)!
  ids.push(item.id)
  assert.equal(item.region,region?'@'+region:'')
  await admin('approve',item.id)
  return item.id
}
const browsers=await Promise.all([chromium.launch(),webkit.launch(),firefox.launch()])
try{
  const pages=await Promise.all(browsers.map(async(browser,i)=>{
    const locale=['zh-TW','zh-CN','en-US'][i]
    const p=await browser.newPage({locale,viewport:i===0?{width:390,height:844}:{width:1280,height:800},hasTouch:i===0})
    p.setDefaultTimeout(15000)
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',detectLegacy)
    // 第三端的浏览器地区为美国，模拟网络地区为台湾，验证网络优先。
    if(i===2)await p.route('**/api/session',async route=>{
      const response=await route.fetch()
      await route.fulfill({response,json:{...await response.json(),region:'TW'}})
    })
    await p.goto(url)
    await p.waitForSelector('#stream[data-online=true]')
    await p.waitForSelector('#game[data-ready="1"] canvas')
    const code=['TW','CN','TW'][i]
    assert.equal(await p.getAttribute('html','lang'),['zh-TW','zh-CN','en'][i])
    await check(p,'#chatRegion',code)
    await check(p,'#chatSelf',code)
    results[i]={引擎:browser.browserType().name(),设备语言:locale,模拟平台地区:i===2?'TW':'缺失',匹配地区:code,国旗:cn}
    return p
  }))
  const [tw,mainland,reader]=pages
  const languages=await tw.locator('#langList button').evaluateAll(all=>all.map(b=>b.getAttribute('data-lang')))
  assert.equal(languages.length,14)
  for(const lang of languages){
    await tw.click('#langButton')
    await tw.click('#langList [data-lang="'+lang+'"]')
    assert.equal(await tw.getAttribute('html','lang'),lang)
    await check(tw,'#chatSelf','TW')
  }
  await tw.click('#langButton');await tw.click('#autoLanguage')
  await tw.click('#speak')
  await tw.locator('#chatSelf').screenshot({path:'evidence/发言预览.png'})
  await tw.click('#chatClose')
  const a=await send(tw,'TW')
  await Promise.all(pages.map(p=>check(p,'.ch-live[data-mid="'+a+'"]','TW')))
  await mainland.waitForFunction(()=>getComputedStyle(document.querySelector('.ch-live')!).opacity==='1')
  await mainland.locator('#stream').screenshot({path:'evidence/实时国旗.png'})
  const b=await send(mainland,'CN')
  await reader.click('#settings');await reader.uncheck('#chatRegionVisible');await reader.click('#prefs .close')
  assert.equal(await reader.locator('#chatSelf img').count(),0)
  const hidden=await send(reader,'')
  for(const p of pages){
    await p.reload()
    await p.waitForSelector('#stream[data-online=true]')
    await p.waitForSelector('#world img',{state:'attached'})
    assert.deepEqual(await p.locator('#world img').evaluateAll(el=>el.map(e=>e.getAttribute('src'))),[cn])
    await p.click('#history')
    await check(p,'#chatList article[data-mid="'+a+'"]','TW')
    await check(p,'#chatList article[data-mid="'+b+'"]','CN')
    await check(p,'#chatPlaces','TW')
    await check(p,'#chatPlaces','CN')
    assert.equal(await p.locator('article[data-mid="'+hidden+'"] .ch-region').count(),0)
    if(p===mainland)await p.locator('#chatDrawer').screenshot({path:'evidence/历史与筛选.png'})
    for(const [code,id] of [['TW',a],['CN',b],['-',hidden]] as const){
      await p.selectOption('#chatFilter',code==='-'?'-':'@'+code)
      await p.waitForFunction(id=>document.querySelectorAll('#chatList article').length===1&&document.querySelector('#chatList article')?.getAttribute('data-mid')===String(id),id)
    }
    console.log(p.context().browser()?.browserType().name(),'发言预览、实时、历史、筛选、同旗合并、隐藏地区通过')
  }
  for(const [i,p] of pages.entries()){
    // 接下来主动访问每个静态地址，包括旧版入口，单独核验解码。
    p.off('request',detectLegacy)
    const count=await p.evaluate(async files=>{
      for(let i=0;i<files.length;i+=10)await Promise.all(files.slice(i,i+10).map(async f=>{
        const img=new Image();img.src='/flags/'+f;await img.decode()
        if(!img.naturalWidth||!img.naturalHeight)throw Error('资源未解码 '+f)
      }))
      return files.length
    },files)
    assert.equal(count,249)
    Object.assign(results[i],{成功解码图标入口:count})
  }
  assert.deepEqual(errors,[])
  const evidence={通过:true,环境:'本机独立库，模拟发言，非生产数据',切换语言:languages,场景:['发言预览','跨语言切换','审核后实时弹幕','刷新后的历史及筛选','统一旗帜并保留独立统计','隐藏地区发言','三引擎解码全部图标'],浏览器:results,异常:errors}
  writeFileSync('evidence/国旗三引擎.json',JSON.stringify(evidence,null,2))
  console.log('三个引擎全部解码成功')
}finally{
  await Promise.all(browsers.map(b=>b.close()))
  for(const id of ids)await admin('erase',id)
}
