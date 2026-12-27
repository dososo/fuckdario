// 只读本机独立服务器。拦住完整声音包，核对命中帧、备用音、完整音和暂停恢复。
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const base='http://127.0.0.1:8792'
const browser=await chromium.launch({args:['--autoplay-policy=document-user-activation-required']})
try{
  for(const mobile of [true,false]){
    const p=await browser.newPage({locale:'zh-CN',isMobile:mobile,hasTouch:mobile,
      viewport:mobile?{width:390,height:844}:{width:1366,height:768}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    const gate=Promise.withResolvers()
    await p.route('**/sfx/arcade.flac',async r=>{await gate.promise;await r.continue()})
    await p.addInitScript(()=>{
      const s=window.log={hits:[],starts:[],ctx:null}
      const connect=AudioNode.prototype.connect
      AudioNode.prototype.connect=function(...args){
        if(this instanceof DynamicsCompressorNode)s.ctx=this.context
        return connect.apply(this,args)
      }
      const start=AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start=function(at,offset,duration){
        if(duration)s.starts.push({at,offset,duration,delay:at-this.context.currentTime})
        return start.apply(this,arguments)
      }
      document.addEventListener('DOMContentLoaded',()=>{
        const streak=document.getElementById('streak')
        new MutationObserver(()=>{if(+streak.textContent)s.hits.push(s.starts.length)}).observe(streak,{childList:true})
      })
    })
    await p.goto(base,{waitUntil:'domcontentloaded'})
    await p.waitForSelector('#game[data-ready="1"] canvas')
    const box=await p.locator('#game').boundingBox()
    const hit=async()=>{
      const n=await p.evaluate(()=>log.hits.length)
      const x=box.x+box.width*.405,y=box.y+box.height*.355
      if(mobile)await p.touchscreen.tap(x,y)
      else await p.mouse.click(x,y)
      await p.waitForFunction(i=>log.hits.length>i,n)
    }
    const read=()=>p.evaluate(()=>({hits:log.hits,starts:log.starts}))
    await hit()
    const first=await read()
    assert.equal(first.hits[0],3)
    assert.equal(first.starts[0].duration,.12)
    assert(Math.abs(first.starts[0].delay)<.02)
    assert(Math.abs(first.starts[1].at-first.starts[0].at-.115)<.001)
    assert(Math.abs(first.starts[2].at-first.starts[0].at-.128)<.001)
    const fetched=p.waitForResponse('**/sfx/arcade.flac')
    gate.resolve()
    await fetched
    await p.waitForTimeout(850)
    assert.equal((await read()).starts.length,3,'声音包到达后补播了旧动作')
    await p.click('#settings')
    await p.uncheck('#voice')
    await p.click('#prefs .close')
    const tools=['egg','slap','leaf','tomato','ink','pie','flour','banana','stamp']
    for(const [i,name] of tools.entries()){
      const btn=p.locator('[data-tool="'+name+'"]')
      if(!await btn.isVisible())await p.click('#more')
      await btn.click()
      const before=(await read()).starts.length
      await hit()
      const after=await read()
      const main=after.starts[before]
      assert.equal(main.duration,.476)
      assert(Math.abs(main.delay)<.02)
      assert.equal((Math.round(main.offset/.48)-9)%11,i)
      assert.equal(after.hits.at(-1),after.starts.length)
      assert(after.starts.slice(before).every(s=>s.offset>=2.88),'关闭人声后仍出现角色声音')
    }
    await p.click('#mute')
    const n=(await read()).starts.length
    await hit()
    assert.equal((await read()).starts.length,n)
    await p.click('#mute')
    await p.evaluate(async()=>{await log.ctx.suspend()})
    await hit()
    assert((await read()).starts.length>n)
    await p.click('#settings')
    await p.check('#voice')
    await p.uncheck('#effects')
    await p.click('#prefs .close')
    await p.waitForTimeout(650)
    const prior=(await read()).starts.length
    await hit()
    const voice=(await read()).starts.slice(prior)
    assert.equal(voice.length,1)
    assert(voice[0].offset<2.4)
    assert.deepEqual(errors,[])
    console.log(mobile?'触屏':'鼠标','冷启动、解码后不补播、三层时差、九道具、静音、暂停恢复、单独人声通过')
    await p.close()
  }
}finally{await browser.close()}
