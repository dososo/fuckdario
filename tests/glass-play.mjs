// 只在独立本机站参赛。真实输入核对每次落地、计榜事件及最后一击的碎响。
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const base='http://127.0.0.1:8792/'
const browser=await chromium.launch()
try{
 for(const mobile of [true,false]){
  const p=await browser.newPage({locale:'zh-CN',isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1440,height:900}})
  const events=[],errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('websocket',s=>{
   if(s.url().endsWith('/api/rank-live'))s.on('framesent',m=>{if(m.payload!=='ping')events.push(JSON.parse(m.payload)[3])})
  })
  if(mobile)await p.route('**/sfx/arcade.flac',r=>r.abort())
  await p.addInitScript(()=>{
   window.shatters=[]
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(at,...rest){
    if(this.buffer?.sampleRate===24000 && this.buffer.length===10560){
     shatters.push([Number(document.getElementById('streak').textContent)+1,Math.abs(at-this.context.currentTime)])
    }
    return start.call(this,at,...rest)
   }
  })
  await p.goto(base)
  await p.waitForSelector('#game[data-ready="1"]')
  await p.waitForSelector('#stream[data-online=true]')
  await p.click('#rankButton')
  await p.click('#rankJoin')
  await p.waitForSelector('#rankButton[data-status=ready]')
  await p.click('#rankClose')
  const box=await p.locator('#game').boundingBox()
  for(let n=1;n<=9;n++){
   const x=box.x+box.width*(n<=5?415:633)/1024,y=box.y+box.height*561/1536
   if(mobile)await p.touchscreen.tap(x,y)
   else await p.mouse.click(x,y)
   await p.waitForFunction(n=>Number(document.getElementById('streak').textContent)===n,n,{timeout:3500})
   await p.waitForTimeout(575)
  }
  const sounds=await p.evaluate(()=>shatters)
  assert.deepEqual(sounds.map(s=>s[0]),[4,9])
  assert(sounds.every(s=>s[1]<.02))
  await p.click('#rankButton')
  await p.waitForFunction(()=>document.getElementById('rankBest').textContent==='9',null,{timeout:4500})
  assert.equal(events.filter(x=>x==='fire').length,9)
  assert.equal(events.filter(x=>x==='land').length,9)
  await p.click('#rankLeave');await p.click('#rankConfirm')
  await p.waitForSelector('#rankJoin:enabled')
  assert.deepEqual(errors,[])
  console.log(mobile?'触屏且完整音效包不可用':'桌面鼠标','左五右四，碎响仅在第 4 和第 9 击，本机 9 连、计榜 9，已退出')
  await p.close()
 }
}finally{await browser.close()}
