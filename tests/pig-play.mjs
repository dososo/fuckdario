// 排行榜写入只在本地隔离库中发生。触摸模拟故意中断整包下载。
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch()
try{
 for(const mobile of [true,false]){
  const p=await b.newPage({locale:'zh-CN',isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:320,height:844}:{width:1440,height:900}})
  p.setDefaultTimeout(8000)
  const events=[],errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('websocket',s=>{
   if(s.url().endsWith('/api/rank-live'))s.on('framesent',m=>{if(m.payload!=='ping')events.push(JSON.parse(m.payload).slice(3))})
  })
  if(mobile)await p.route('**/sfx/arcade.flac',r=>r.abort())
  await p.addInitScript(()=>{
   window.gags=[]
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(at,...rest){
    if(this.buffer?.sampleRate===16000&&this.buffer.length===20800){
     gags.push([Number(document.getElementById('streak').textContent)+1,...rest,this.playbackRate.value])
    }
    return start.call(this,at,...rest)
   }
  })
  await p.goto('http://127.0.0.1:8792/')
  await p.waitForSelector('#game[data-ready="1"]')
  await p.waitForSelector('#stream[data-online=true]')
  await p.click('#rankButton');await p.click('#rankJoin')
  await p.waitForSelector('#rankButton[data-status=ready]')
  await p.click('#rankClose')
  const box=await p.locator('#game').boundingBox()
  const tool=p.locator('#tools [data-tool=slap]')
  if(mobile)await tool.tap()
  else await tool.click()
  const labels={4:'猪耳朵',8:'连戳三下',12:'两腮',16:'点双耳',17:'另一只耳朵',18:'戳猪鼻',19:'金币雨',22:'阿嚏'}
  for(let n=1;n<=22;n++){
   if(n===17||n===18)await p.click('#mute')
   const [u,v]=n<=16?[n%2?351:678,676]:n===17?[165,430]:n===18?[859,430]:[520,646]
   const x=box.x+box.width*u/1024,y=box.y+box.height*v/1536
   if(mobile)await p.touchscreen.tap(x,y)
   else await p.mouse.click(x,y)
   await p.waitForFunction(i=>Number(document.getElementById('streak').textContent)===i,n,{timeout:3300})
   if(labels[n])await p.locator('#caption:visible').filter({hasText:labels[n]}).waitFor({timeout:1100})
   await p.waitForTimeout(444)
  }
  const sounds=await p.evaluate(()=>gags)
  assert.deepEqual(sounds.filter(s=>s[1]===.46).map(s=>[s[0],s[2]]),[[18,.19],[19,.84]])
  assert.deepEqual(sounds.filter(s=>s[1]===0).map(s=>s[0]),mobile?[8,16,19,20,21,22]:[8,16,19,20,21])
  assert(sounds.find(s=>s[0]===21)[3]>sounds.find(s=>s[0]===20)[3])
  await p.click('#rankButton')
  await p.waitForFunction(()=>document.getElementById('rankBest').textContent==='22',null,{timeout:5000})
  assert.equal(events.filter(([e,id])=>e==='fire'&&id===1).length,22)
  assert.equal(events.filter(([e])=>e==='land').length,22)
  await p.click('#rankLeave');await p.click('#rankConfirm')
  await p.waitForSelector('#rankJoin:enabled')
  assert.deepEqual(errors,[])
  console.log(mobile?'320 像素触屏，阻断完整音效包':'电脑鼠标，完整音效包','八类提示，静音与音调，金币和喷嚏各一次，计榜 22，已退出')
  await p.close()
 }
}finally{await b.close()}
