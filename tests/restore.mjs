// 本地冻结游戏时钟，比较恢复前后的整张角色画布。只模拟计分回调，不连接线上榜单。
import {createServer} from 'vite'
import {chromium,webkit,firefox} from 'playwright'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
try{
 for(const engine of [chromium,webkit,firefox]){
  const b=await engine.launch()
  try{
   const phone=engine===webkit
   const p=await b.newPage({locale:'zh-CN',hasTouch:phone,viewport:phone?{width:390,height:844}:{width:1366,height:768},reducedMotion:engine===firefox?'reduce':'no-preference'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/pack/*.webp',r=>r.fulfill({path:resolve(process.env.LOCAL_PACK || 'artwork',r.request().url().split('/').pop())}))
   await p.route('**/api/**',r=>r.fulfill({status:503}))
   await p.goto(server.resolvedUrls.local[0])
   await p.waitForFunction(()=>window.__arcade&&document.querySelector('#game[data-ready]'))
   await p.evaluate(()=>__arcade.freeze())
   await p.click('#challenge')
   await p.evaluate(()=>{
    const a=__arcade,c=a.source().getContext('2d')
    const pixels=()=>c.getImageData(0,0,c.canvas.width,c.canvas.height).data
    const initial=pixels()
    window.delta=()=>{
     const data=pixels()
     let n=0
     for(let i=0;i<data.length;i++)if(Math.abs(data[i]-initial[i])>14)n++
     return n
    }
    window.statusNow=()=>[a.score.count,a.score.chain,a.score.points,a.score.last,...['#streak','#factor','#tasks','#challenge b'].map(s=>document.querySelector(s).textContent)]
    // 越过 64 条烘焙快照边界，恢复后触发一次画布重绘。
    for(let i=0;i<65;i++)a.fire({x:512,y:933},'egg')
    a.step(250);a.step(670)
    const hit=(x,y,it='slap',layer='face')=>{
     const pos=a.pose[layer].transformPoint({x,y})
     a.fire({x:pos.x,y:pos.y},it);a.step(250);a.step(602)
    }
    for(let i=0;i<6;i++)hit(i%2?632:416,554,'slap','lens')
    hit(412,342,'stamp');hit(520,645,'shoe');hit(509,730);hit(593,721)
    for(let i=0;i<16;i++)hit(i%2?684:338,676)
    a.fire({x:512,y:1048},'kick');a.step(145)
   })
   await p.waitForFunction(()=>document.querySelectorAll('#tasks .done').length===3&&document.querySelector('#tasks strong').textContent.startsWith(__arcade.score.points+' '))
   const effects=()=>p.evaluate(()=>{
    const {eyes,cheeks,expression:e,pig}=__arcade.reaction
    return [...eyes,...cheeks,e.bumps.length,e.nose,...e.lips,pig.level]
   })
   assert.deepEqual(await effects(),[3,3,3,3,1,1,1,1,4])
   const before=await p.evaluate(()=>statusNow())
   assert.deepEqual(before.slice(0,2),[92,92])
   const reset=()=>phone?p.tap('#restore'):p.click('#restore')
   await reset()
   await p.locator('#restore').press('Space')
   assert.deepEqual(await effects(),Array(9).fill(0))
   assert.deepEqual(await p.evaluate(()=>statusNow()),before)
   assert(await p.isVisible('#tasks'))
   const pixels=await p.evaluate(()=>{
    const a=__arcade
    a.step(1)
    const now=delta()
    a.recover();a.step(690)
    const later=delta()
    window.results=[]
    a.fire({x:520,y:645},'egg',0,0,kind=>results.push(kind))
    a.step(0)
    return [now,later]
   })
   assert(pixels.every(n=>n<16),'恢复或重绘后有残留 '+pixels)
   await reset()
   const after=await p.evaluate(()=>{
    const a=__arcade
    a.step(170);a.step(600)
    const old=delta()
    a.fire({x:520,y:645},'flour');a.step(210)
    return [results,old,a.score.chain,a.score.count,a.marks.at(-1)?.combo,a.reaction.expression.nose]
   })
   assert.deepEqual(after,[['hit'],0,94,94,'',1])
   assert.deepEqual(errors,[])
   console.log(engine.name(),'恢复原貌、重复操作、画布重绘、挑战和连击、飞行中结算及重新命中通过，残留通道数',pixels)
  }finally{await b.close()}
 }
}finally{await server.close()}
