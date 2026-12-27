// 仅连接本机隔离测试站，核对真实点击、触控、计榜和音轨开关。
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--autoplay-policy=document-user-activation-required']})
try{
 for(const mobile of [false,true]){
  const p=await browser.newPage({locale:'zh-CN',isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1366,height:768}})
  const events=[],errors=[]
  p.setDefaultTimeout(7000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('websocket',s=>{
   if(s.url().endsWith('/api/rank-live'))s.on('framesent',m=>{if(m.payload!=='ping')events.push(JSON.parse(m.payload)[3])})
  })
  if(mobile)await p.route('**/sfx/arcade.flac',r=>r.abort())
  await p.addInitScript(()=>{
   const s=window.log={calls:[],stops:0}
   const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop
   AudioBufferSourceNode.prototype.start=function(at,offset){
    if(this.buffer?.sampleRate===16000&&this.buffer.length===29600){
     s.calls.push([offset,Math.round((at-this.context.currentTime)*1000)])
     if(offset===.4)s.voice=this
    }
    return start.apply(this,arguments)
   }
   AudioBufferSourceNode.prototype.stop=function(){
    if(this===s.voice)s.stops++
    return stop.apply(this,arguments)
   }
  })
  await p.goto('http://127.0.0.1:8792/')
  await p.waitForSelector('#game[data-ready="1"]')
  await p.waitForSelector('#stream[data-online=true]')
  await p.click('#rankButton')
  await p.click('#rankJoin')
  await p.waitForSelector('#rankButton[data-status=ready]')
  await p.click('#rankClose')
  const box=await p.locator('#game').boundingBox()
  const hit=async (u=512)=>{
   const x=box.x+box.width*u/1024,y=box.y+box.height*1048/1536
   if(mobile)await p.touchscreen.tap(x,y)
   else await p.mouse.click(x,y)
  }
  const read=()=>p.evaluate(()=>log.calls)
  const prefs=async (fx,voice)=>{
   await p.click('#settings')
   await p.setChecked('#effects',fx)
   await p.setChecked('#voice',voice)
   await p.click('#prefs .close')
  }
  await hit(415)
  await p.waitForFunction(()=>document.querySelector('#streak').textContent==='1')
  assert.deepEqual(await read(),[])
  await hit()
  await p.waitForSelector('#caption.chain:visible')
  assert.equal(await p.textContent('#caption'),'碎蛋暴击！')
  for(let i=0;i<4;i++){await p.waitForTimeout(125);await hit()}
  await p.waitForFunction(()=>document.querySelector('#streak').textContent==='6')
  const rapid=await read()
  assert.deepEqual(rapid.slice(0,2).map(v=>v[0]),[0,.4])
  assert.equal(rapid.filter(v=>v[0]===.4).length,1)
  assert(rapid.every(([offset,delay])=>Math.abs(delay-(offset?40:0))<20))
  assert.equal(await p.evaluate(()=>log.stops),0)
  await p.click('#mute')
  assert.equal(await p.evaluate(()=>log.stops),1)
  await p.click('#rankButton')
  await p.waitForFunction(()=>document.querySelector('#rankBest').textContent==='6')
  assert.equal(events.filter(x=>x==='fire').length,6)
  assert.equal(events.filter(x=>x==='land').length,6)
  await p.click('#rankLeave');await p.click('#rankConfirm')
  await p.waitForSelector('#rankJoin:enabled')
  await p.click('#rankClose')
  await hit();await p.waitForTimeout(360)
  assert.deepEqual(await read(),rapid)
  await p.click('#mute')
  await prefs(true,false)
  await hit();await p.waitForTimeout(360)
  assert.deepEqual((await read()).slice(rapid.length).map(c=>c[0]),[0])
  await prefs(false,true)
  await hit();await p.waitForTimeout(360)
  assert.deepEqual((await read()).slice(rapid.length).map(c=>c[0]),[0,.4])
  assert.deepEqual(errors,[])
  console.log(mobile?'触屏且完整音效包不可用':'桌面鼠标','连点人声仅一次，本机 6 连、计榜 6，已退出，静音和独立开关通过',JSON.stringify(rapid))
  await p.close()
 }
}finally{await browser.close()}
