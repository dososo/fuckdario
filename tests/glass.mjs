// 只在本机启动开发画布。与发布版使用同一套角色图层，禁止访问正式接口。
import {createServer} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch()
try{
 const p=await browser.newPage({locale:'zh-CN',reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/pack/*.webp',r=>r.fulfill({path:resolve(process.env.LOCAL_PACK || 'artwork',r.request().url().split('/').pop())}))
 await p.route('**/api/**',r=>r.fulfill({status:503}))
 await p.goto(server.resolvedUrls.local[0])
 await p.waitForFunction(()=>window.__arcade && document.querySelector('#game[data-ready]'))
 const outside=await p.evaluate(async()=>{
  const {Glass}=await import('/src/glass.ts'),{panes}=await import('/src/role.ts')
  const c=document.createElement('canvas').getContext('2d')
  c.canvas.width=800;c.canvas.height=640
  let out=0
  for(const [side,x,y] of [[0,415,570],[1,590,555],[1,633,562]]){
   const g=new Glass(side)
   for(let i=0;i<4;i++)g.hit({x,y},i*240,new DOMMatrix())
   g.clipHole(c)
   // 检查落下前的断面，边框以外应保留原图。
   c.fillStyle='#fff';c.fillRect(0,0,800,640)
   const pixels=c.getImageData(320,500,410,135).data
   for(let j=0;j<135;j++)for(let i=0;i<410;i++){
    if(pixels[(j*410+i)*4+3]<40&&!c.isPointInPath(panes[side],320.5+i,500.5+j))out++
   }
   c.canvas.width=800
   c.canvas.height=640
  }
  return out
 })
 assert.equal(outside,0,'脱落断面不能伸到镜框外')
 const test=await p.evaluate(()=>{
  const g=window.__arcade
  g.freeze()
  const hit=(x,y,item='stamp')=>{
   const q=g.pose.lens.transformPoint({x,y})
   g.fire({x:q.x,y:q.y},item);g.step(1);g.step(860)
  }
  // 只取眼部留白的内侧，避开蛋液、印章及抗锯齿边缘。
  const eye=(right=false)=>g.source().getContext('2d').getImageData(right?587:385,551,56,right?8:13).data
  const changed=(a,b)=>a.reduce((n,v,i)=>n+Number(Math.abs(v-b[i])>24),0)
  const left=eye(),right=eye(true)
  for(const [x,y] of [[335,557],[705,540],[520,548],[399,493],[410,664],[512,949],[15,900]])hit(x,y)
  const edge=[changed(left,eye()),changed(right,eye(true))]
  const damage=side=>{
   const diffs=[]
   let last=eye(side)
   for(let i=0;i<5;i++){
    hit(side?630:418,559)
    const next=eye(side)
    diffs.push(changed(last,next));last=next
   }
   return diffs
  }
  const first=damage(false),other=changed(right,eye(true))
  const broken=eye(),second=damage(true)
  g.recover();g.step(1800)
  return {first,second,other,edge,recovered:changed(broken,eye()),parts:g.marks.map(m=>m.part)}
 })
 assert.deepEqual(test.edge,[0,0])
 assert.equal(test.other,0)
 assert.equal(test.recovered,0)
 assert.deepEqual(test.parts.slice(-10),Array(10).fill('glasses'))
 for(const changes of [test.first,test.second]){
  assert(changes.slice(0,4).every(n=>n>30),'每次命中都应留下不同的碎裂形态')
  assert.equal(changes[4],0,'碎透后不重置')
 }
 console.log('两侧逐击变化',test.first,test.second,'擦框、鼻梁、眉毛、脸颊、衣服及落空均未误击，恢复后不重置')
 await p.reload()
 await p.waitForFunction(()=>window.__arcade && document.querySelector('#game[data-ready]'))
 const regular=await p.evaluate(()=>{
  const g=window.__arcade
  document.getElementById('reduce').click()
  g.freeze()
  const snap=()=>g.source().getContext('2d').getImageData(327,494,174,145).data
  const before=snap()
  g.fire({x:418,y:561},'egg');g.step(146)
  const inFlight=g.marks.length
  g.step(1)
  const count=g.marks.length
  g.step(650)
  for(const tool of ['slap','flour','tomato','banana','leaf','ink','stamp','pie','shoe','kick']){
   const q=g.pose.lens.transformPoint({x:415,y:562})
   g.fire({x:q.x,y:q.y},tool)
   g.step(263);g.step(650)
  }
  const after=snap()
  return {inFlight,count,parts:g.marks.map(m=>m.part),hits:g.score.count,changed:after.some((v,i)=>v!==before[i])}
 })
 assert.deepEqual(regular,{inFlight:0,count:1,parts:Array(11).fill('glasses'),hits:11,changed:true})
 console.log('着陆前未命中，接触时只记一次，动态镜架下十一道具各记一次')
 assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
