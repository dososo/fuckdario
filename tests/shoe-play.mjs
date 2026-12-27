// 排行榜写入只在本地隔离库中发生。触摸模拟故意中断整包下载。
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch()
try{
 for(const mobile of [true,false]){
  const p=await b.newPage({locale:'zh-CN',isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1440,height:900}})
  p.setDefaultTimeout(8000)
  const events=[],errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('websocket',s=>{
   if(s.url().endsWith('/api/rank-live'))s.on('framesent',m=>{if(m.payload!=='ping')events.push(JSON.parse(m.payload).slice(3))})
  })
  if(mobile)await p.route('**/sfx/arcade.flac',r=>r.abort())
  await p.addInitScript(()=>{
   window.foot=[];window.boots=[]
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(at,...rest){
    if(this.buffer?.sampleRate===16000&&this.buffer.length===6976){
     boots.push([this.playbackRate.value,Math.abs(at-this.context.currentTime),this.buffer.getChannelData(0).findIndex(x=>Math.abs(x)>.09)/16])
    }
    if(this.buffer?.sampleRate===16000&&this.buffer.length===5760){
     const pcm=this.buffer.getChannelData(0)
     foot.push([Number(document.getElementById('streak').textContent)+1,Math.abs(at-this.context.currentTime),pcm.findIndex(x=>Math.abs(x)>.09)/16])
    }
    return start.call(this,at,...rest)
   }
  })
  await p.goto('http://127.0.0.1:8792/')
  await p.waitForSelector('#game[data-ready="1"]')
  await p.waitForSelector('#stream[data-online=true]')
  await p.click('#rankButton')
  await p.click('#rankJoin')
  await p.waitForSelector('#rankButton[data-status=ready]')
  await p.click('#rankClose')
  if(mobile)await p.tap('#tools [data-tool=shoe]')
  else await p.keyboard.press('0')
  const box=await p.locator('#game').boundingBox()
  for(let n=1;n<=6;n++){
   if(n===4||n===5)await p.click('#mute')
   const x=box.x+box.width*(n%2?364:667)/1024,y=box.y+box.height*677/1536
   if(mobile)await p.touchscreen.tap(x,y)
   else await p.mouse.click(x,y)
   await p.waitForFunction(n=>Number(document.getElementById('streak').textContent)===n,n,{timeout:3000})
   if(n===3||n===6)assert.equal(await p.textContent('#caption'),'左右开弓！')
   await p.waitForTimeout(389)
  }
  const sounds=await p.evaluate(()=>foot)
  assert.deepEqual(sounds.map(s=>s[0]),[1,2,3,5,6])
  assert(sounds.every(s=>s[1]<.02&&s[2]>=0&&s[2]<5))
  await p.click('#rankButton')
  await p.waitForFunction(()=>document.getElementById('rankBest').textContent==='6',null,{timeout:4600})
  assert.equal(events.filter(([e,id])=>e==='fire'&&id===9).length,6)
  assert.equal(events.filter(([e])=>e==='land').length,6)
  await p.click('#rankLeave');await p.click('#rankConfirm')
  await p.waitForSelector('#rankJoin:enabled')
  await p.click('#rankClose')
  if(mobile)await p.tap('#tools [data-tool=kick]')
  else await p.keyboard.press('k')
  const x=box.x+.50*box.width,y=box.y+.59*box.height
  if(mobile)await p.touchscreen.tap(x,y)
  else await p.mouse.click(x,y)
  await p.waitForFunction(()=>boots.length===1)
  await p.mouse.move(x,y);await p.mouse.down();await p.waitForTimeout(788);await p.mouse.up()
  await p.waitForFunction(()=>boots.length===2)
  const kicks=await p.evaluate(()=>boots)
  assert(kicks[0][0]>1.10&&kicks[1][0]<.82&&kicks.every(([,dt,start])=>dt<.02&&start>=0&&start<6))
  assert.deepEqual(errors,[])
  console.log(mobile?'触屏阻断完整音效包':'鼠标加数字键','两次连招，六次着陆，计榜 6，已退出。第四次静音，其余五次起音毫秒',sounds[0][2],'脚踹轻重音速比',kicks.map(k=>k[0].toFixed(2)),'调度差最大毫秒',Math.max(...sounds.map(s=>s[1]))*1000)
  await p.close()
 }
}finally{await b.close()}
