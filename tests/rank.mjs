// 独立本机数据库。全程使用浏览器输入，禁止向线上写测试成绩。
import {chromium,firefox,webkit} from 'playwright'
import assert from 'node:assert/strict'
const origin='http://127.0.0.1:8792'
const apps=[],users=[],errors=[]
async function player(engine,name,mobile=false) {
 const app=await engine.launch()
 apps.push(app)
 const p=await app.newPage({locale:'zh-CN',hasTouch:mobile,isMobile:mobile,
  viewport:mobile?{width:390,height:844}:{width:1366,height:768}})
 p.setDefaultTimeout(7500)
 const events=[],writes=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(r.url().endsWith('leaderboard')&&r.method()==='POST')writes.push(r.postDataJSON().action)})
 p.on('websocket',ws=>{
  if(ws.url().endsWith('/api/rank-live'))ws.on('framesent',e=>events.push(JSON.parse(e.payload).slice(3)))
 })
 await p.goto(origin)
 await p.waitForSelector('#game[data-ready="1"]')
 await p.waitForSelector('#stream[data-online=true]')
 const touch=async n=>{
  const b=await p.locator('#game').boundingBox()
  for(let i=0;i<n;i++){
   const x=b.x+b.width*.43,y=b.y+b.height*.71
   if(mobile)await p.touchscreen.tap(x,y)
   else await p.mouse.click(x,y)
   await p.waitForTimeout(91+(i%6)*14)
  }
  await p.waitForTimeout(240)
 }
 const open=async()=>{
  await p.click('#rankButton')
  await p.waitForSelector('#rankRefresh:enabled')
 }
 const close=async()=>{
  await p.click('#rankClose')
  await p.waitForFunction(()=>!history.state?.panel)
 }
 const refresh=async()=>{
  await p.click('#rankRefresh')
  await p.waitForSelector('#rankRefresh:enabled')
 }
 const record=async(rank,best)=>{
  await p.waitForFunction(([r,b])=>document.querySelector('#rankMe').textContent===String(r)&&document.querySelector('#rankBest').textContent===String(b),[rank,best])
  assert.equal(await p.locator('#rankRows [aria-current=true]').count(),1)
 }
 await touch(2)
 await open()
 assert.equal(events.length,0)
 assert.equal(writes.length,0)
 await p.click('#rankSettings')
 await p.fill('#chatName',name)
 await p.click('#prefs .close')
 await p.waitForFunction(()=>history.state?.panel==='rankDialog')
 await p.click('#rankJoin')
 await p.waitForSelector('#rankButton[data-status=ready]')
 await close()
 const user={p,name,touch,open,close,refresh,record,events,writes}
 users.push(user)
 return user
}
try {
 const a=await player(chromium,'风火轮甲',true)
 await a.touch(8)
 await a.open()
 await a.record(1,8)
 const b=await player(webkit,'星光兔乙',true)
 await b.touch(8);await b.open();await b.record(1,8)
 const c=await player(firefox,'山海猫丙')
 await c.touch(5);await c.open();await c.record(3,5)
 await a.refresh()
 assert.deepEqual((await a.p.locator('#rankRows tr td:first-child').allTextContents()).slice(0,3),['1','1','3'])
 assert.equal(await a.p.locator('#rankRows img').count(),0)
 console.log('三引擎，默认不上报，主动加入后并列 1、1、3，未知地区不显示旗帜')
 await a.close()
 await a.p.waitForFunction(()=>document.querySelector('#streak').textContent==='0')
 await a.touch(110);await a.open();await a.record(1,110)
 assert.deepEqual(a.events.find(e=>e[0]==='fire'),['fire',0,false])
 assert.equal(a.events.filter(e=>e[0]==='fire').length,118)
 assert.equal(a.events.filter(e=>e[0]==='land').length,118)
 assert(a.events.every(e=>e.length===(e[0]==='save'?1:e[0]==='land'?4:3)))
 await b.refresh();await b.record(2,8)
 await a.p.reload()
 await a.p.waitForSelector('#game[data-ready="1"]')
 await a.p.waitForSelector('#stream[data-online=true]')
 await a.open();await a.record(1,110)
 await a.close();await a.touch(3);await a.open();await a.record(1,110)
 console.log('110 连击同步、刷新后仍是本人、小成绩不覆盖，无坐标或总分上报')
 await a.p.click('#rankSettings')
 await a.p.fill('#chatName','新版金色猫')
 await a.p.click('#prefs .close')
 await a.p.click('#rankJoin')
 await a.p.waitForSelector('#rankRefresh:enabled')
 await b.refresh()
 assert((await b.p.locator('#rankRows').innerText()).includes('新版金色猫'))
 await a.p.click('#rankLeave');await a.p.click('#rankCancel')
 await a.record(1,110)
 for(const {p} of users){
  await p.click('#rankLeave');await p.click('#rankConfirm')
  await p.waitForSelector('#rankJoin:enabled')
  assert.equal(await p.locator('#rankRows [aria-current=true]').count(),0)
 }
 await b.refresh()
 assert.equal(await b.p.locator('#rankRows tr').count(),0)
 assert.deepEqual(errors,[])
 console.log('资料同步、取消删除、退出删除与他端复查通过，页面错误 0')
}finally{
 await Promise.all(apps.map(app=>app.close()))
}
