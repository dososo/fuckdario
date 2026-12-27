// 本机逐帧检查。落点跟随衣袍，屏蔽网络交互。
import {createServer} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch()
try{
 for(const reduce of [false,true]){
  const p=await browser.newPage({locale:'zh-CN',reducedMotion:reduce?'reduce':'no-preference'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/pack/*.webp',r=>r.fulfill({path:resolve(process.env.LOCAL_PACK || 'artwork',r.request().url().split('/').pop())}))
  await p.route('**/api/**',r=>r.fulfill({status:503}))
  await p.goto(server.resolvedUrls.local[0])
  await p.waitForFunction(()=>window.__arcade&&document.querySelector('#game[data-ready]'))
  const result=await p.evaluate(async reduce=>{
   const {items,travel}=await import('/src/model.ts'),{gameText}=await import('/src/game-text.ts')
   const a=window.__arcade;a.freeze()
   const chin=()=>Math.round(a.pose.face.transformPoint({x:512,y:735}).y)
   const hit=(x,y,it='egg')=>{
    const pos=a.pose.coat.transformPoint({x,y}),start=a.score.count
    a.fire({x:pos.x,y:pos.y},it)
    a.step(reduce?0:travel[it]-1)
    if(start!==a.score.count)throw Error('提前判定')
    a.step(1)
    if(a.score.count!==start+1)throw Error('落地计分错误')
    const {low,part}=a.marks.at(-1)
    return {low,part}
   }
   const direct=items.map(it=>{
    const mark=hit(512,1048,it)
    const caption=document.getElementById('caption').textContent
    const points=a.score.points
    a.step(219);const folded=chin()
    a.step(680);const second=chin()
    a.step(610)
    return {...mark,caption,points,folded,second,rest:chin()}
   })
   const outside=[[512,960],[418,1062],[610,1062],[455,1048],[569,1048],[512,997],[512,1099]].map(([x,y])=>{
    const m=hit(x,y);a.step(1550);return m.low
   })
   const near=[[457,1048],[567,1048],[512,999],[512,1097]].map(([x,y])=>{
    const m=hit(x,y);a.step(1550);return m.low
   })
   const rapid=Array.from({length:128},()=>{const m=hit(512,1048,'slap');a.step(33);return [m.low,chin()]})
   return {direct,outside,near,rapid,chain:a.score.chain,translations:Object.values(gameText).filter(v=>v.ouch?.trim()).length}
  },reduce)
  assert.equal(result.translations,14)
  assert.equal(result.direct.length,11)
  assert.equal(result.direct[0].caption,'碎蛋暴击！')
  assert.equal(result.direct[0].points,10)
  assert(result.direct.every(m=>m.low&&m.part==='knee'&&m.rest===735))
  assert(result.direct.every(m=>reduce?m.folded===735&&m.second===735:m.folded>795&&m.second>780))
  assert(result.outside.every(v=>!v)&&result.near.every(Boolean))
  assert(result.rapid.every(([low,y])=>low&&y>=670&&y<915))
  assert.equal(result.chain,128)
  assert.deepEqual(errors,[])
  console.log(reduce?'低动态':'常规','十一道具各记一次、七个区外点、四个内边界、十四种提示、连续 128 击通过')
  await p.close()
 }
}finally{await browser.close();await server.close()}
