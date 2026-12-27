// 真实冷启动和可控的音频恢复事件。只测隔离站，不提交榜单。
import {firefox,chromium} from 'playwright'
import assert from 'node:assert/strict'
for(const engine of [firefox,chromium]){
 const browser=await engine.launch()
 try{
  const p=await browser.newPage({locale:'zh-CN',reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(4500)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const trace=window.trace={gate:false,calls:[],landings:0}
   window.AudioContext=class extends AudioContext {
    constructor(...args){super(...args);trace.ctx=this}
    get state(){return trace.gate?'suspended':super.state}
    resume(){return trace.gate?Promise.resolve():super.resume()}
   }
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(at,offset){
    if(this.buffer?.length===29600)trace.calls.push(offset)
    return start.apply(this,arguments)
   }
   document.addEventListener('DOMContentLoaded',()=>{
    const label=document.getElementById('caption').firstElementChild
    new MutationObserver(()=>{if(label.textContent==='碎蛋暴击！')trace.landings++}).observe(label,{childList:true})
   })
  })
  await p.goto('http://127.0.0.1:8792/')
  await p.waitForSelector('#game[data-ready="1"]')
  const rect=await p.locator('#game').boundingBox()
  const hit=()=>p.mouse.click(rect.x+rect.width*.5,rect.y+rect.height*1048/1536)
  const calls=()=>p.evaluate(()=>trace.calls)
  await hit()
  await p.waitForSelector('#caption.chain:visible')
  await p.waitForTimeout(200)
  assert.deepEqual(await calls(),[0,.4],'浏览器首次直接命中要有蛋壳声和痛叫')
  await p.waitForTimeout(1410)
  for(const mode of ['立刻','超时','静音']){
   await p.evaluate(mode=>{
    trace.calls=[];trace.gate=true
    const label=document.getElementById('caption').firstElementChild
    const observer=new MutationObserver(()=>{
     observer.disconnect()
     if(mode==='静音'){
      document.getElementById('mute').click()
      document.getElementById('mute').click()
     }
     setTimeout(()=>{
      trace.gate=false
      trace.ctx.dispatchEvent(new Event('statechange'))
      trace.ctx.dispatchEvent(new Event('statechange'))
     },mode==='超时'?210:24)
    })
    observer.observe(label,{childList:true})
   },mode)
   await hit()
   await p.waitForFunction(()=>!trace.gate)
   await p.waitForTimeout(80)
   assert.deepEqual(await calls(),mode==='立刻'?[0,.4]:[],mode)
   await p.waitForTimeout(1480)
  }
  assert.equal(await p.evaluate(()=>trace.landings),4)
  assert.deepEqual(errors,[])
  console.log(engine.name(),'减弱动态下首击、短暂唤醒、重复事件、超时丢弃、静音取消通过')
 }finally{await browser.close()}
}
