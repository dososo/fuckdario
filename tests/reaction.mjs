// 实际分层画布。阻断云端，只在本机检验逐击状态、重绘和形状判定。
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
   for(const reduce of [false,true]){
    const p=await b.newPage({locale:'zh-CN',reducedMotion:reduce?'reduce':'no-preference'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.route('**/pack/*.webp',r=>r.fulfill({path:resolve(process.env.LOCAL_PACK || 'artwork',r.request().url().split('/').pop())}))
    await p.route('**/api/**',r=>r.fulfill({status:503}))
    await p.goto(server.resolvedUrls.local[0])
    await p.waitForFunction(()=>window.__arcade&&document.querySelector('#game[data-ready]'))
    const result=await p.evaluate(async reduce=>{
     const {travel}=await import('/src/model.ts')
     const g=window.__arcade,r=g.reaction,c=g.source().getContext('2d')
     g.freeze()
     const hit=(x,y,it='slap',layer='face')=>{
      const pos=g.pose[layer].transformPoint({x,y}),before=g.marks.length
      g.fire({x:pos.x,y:pos.y},it)
      g.step(reduce?0:travel[it]-1)
      if(g.marks.length!==before)throw Error('提前计分')
      g.step(1)
      if(g.marks.length!==before+1||g.score.count!==g.marks.length)throw Error('落地次数异常 '+[it,x,y,before,g.marks.length,g.score.count,g.clock(),reduce])
      return g.marks.at(-1)
     }
     const eye=i=>c.getImageData(i?582:382,543,70,18).data
     const change=(a,b)=>a.reduce((n,v,i)=>n+(Math.abs(v-b[i])>14),0)
     const right=eye(1),left=eye(0),stages=[]
     hit(411,493,'stamp');g.step(855)
     const before=[...r.eyes,...r.cheeks]
     for(let i=0;i<2;i++)for(let j=0;j<4;j++){
      hit(i?632:416,554,'slap','lens');g.step(860)
      stages.push([...r.eyes])
     }
     const final=[eye(0),eye(1)]
     const delta=[change(left,final[0]),change(right,final[1])]
     g.recover();g.step(470)
     const held=[change(final[0],eye(0)),change(final[1],eye(1))]
     const extent=()=>{
      let x=160
      while(x<500&&!c.isPointInPath(r.head,x,674))x++
      return x
     }
     const sizes=[extent()]
     g.step(1600)
     for(let i=0;i<3;i++){
      hit(372,674,'shoe');g.step(148)
      if(i===2&&g.clock()-r.steamAt!==148)throw Error('冒烟触发错误')
      g.step(702);sizes.push(extent())
     }
     g.step(1600)
     const outer=hit(sizes[3]+12,674,'shoe')
     g.step(110)
     const head=g.pose.face.b
     g.step(68)
     const shoulder=g.pose.coat.b
     g.step(421)
     hit(656,672);g.step(578)
     const third=hit(363,671,'shoe')
     const label=document.getElementById('caption').textContent
     g.step(533)
     const dizzy=g.pose.face.b
     g.step(1050)
     const settled=g.pose.face.b
     hit(662,665,'shoe');g.step(1510)
     hit(375,665);g.step(451)
     const timeout=hit(663,666)
     g.step(630);hit(376,670,'egg');g.step(500)
     const interrupted=hit(660,670)
     return {before,stages,delta,held,sizes,outer:outer.part,head,shoulder,dizzy,settled,label,trigger:!!third.dizzy,invalid:!!timeout.dizzy||!!interrupted.dizzy,cheeks:r.cheeks}
    },reduce)
    assert.deepEqual(result.before,[0,0,0,0])
    assert.deepEqual(result.stages,[[1,0],[2,0],[3,0],[3,0],[3,1],[3,2],[3,3],[3,3]])
    assert(result.delta.every(n=>n>1650))
    assert(result.held.every(n=>n<8))
    assert(result.sizes.every((x,i,a)=>!i||x<a[i-1]-15))
    assert.equal(result.outer,'left')
    assert.deepEqual(result.cheeks,[3,3])
    assert(result.trigger&&!result.invalid&&result.label==='左右开弓！')
    assert([result.head,result.shoulder,result.dizzy].every(x=>reduce?x===0:Math.abs(x)>.008))
    assert.equal(result.settled,0)
    await p.reload()
    await p.waitForFunction(()=>window.__arcade&&document.querySelector('#game[data-ready]'))
    const details=await p.evaluate(async reduce=>{
     const g=window.__arcade
     g.freeze()
     const e=g.reaction.expression,ctx=g.source().getContext('2d')
     const red=(x,y)=>{
      const p=ctx.getImageData(x-5,y-4,12,16).data
      let n=0
      for(let i=0;i<p.length;i+=4)if(p[i]>136&&p[i+1]<46&&p[i+2]<69)n++
      return n>=21
     }
     const kick=async(x,y,hold=0)=>{
      if(hold){g.charge(true);await new Promise(r=>setTimeout(r,hold))}
      const n=g.score.count
      g.fire({x,y},'kick');g.step(reduce?0:139)
      if(g.score.count!==n)throw Error('出脚过早记分')
      g.step(1);g.step(111)
      const m=g.marks.at(-1)
      if(g.score.count!==n+1||m.item!=='kick')throw Error('脚踹落点缺失')
      const result={force:m.power,angle:Math.abs(g.pose.face.b),body:g.pose.coat.d,part:m.part}
      g.step(1100)
      return result
     }
     const light=await kick(358,345)
     const mid=await kick(358,345,350)
     const hard=await kick(358,345,755)
     await kick(515,123);await kick(683,232) // 示例木偶右侧帽沿
     const head=[e.bumps.length,e.bumps[0].n,e.nose,...e.lips]
     await kick(520,645)
     const nose=[e.nose,...e.lips,red(541,677)]
     await kick(509,730)
     const left=[...e.lips,red(505,742)]
     await kick(593,721)
     const right=[...e.lips,red(603,729)]
     const face=await kick(368,686,775)
     const body=await kick(509,926,765)
     const base=[e.nose,...e.lips]
     await kick(519,643,783)
     g.recover();g.step(812)
     return {light,mid,hard,head,nose,left,right,face,body,base,final:[e.nose,...e.lips,...g.reaction.cheeks],score:g.score.count}
    },reduce)
    assert.deepEqual(details.head,[3,3,0,0,0])
    assert.deepEqual(details.nose,[1,0,0,true])
    assert.deepEqual(details.left,[1,0,true])
    assert.deepEqual(details.right,[1,1,true])
    assert.deepEqual(details.base,[1,1,1])
    assert.deepEqual(details.final,[3,1,1,2,0])
    assert.equal(details.score,11)
    const {light,mid,hard,body,face}=details
    assert(light.force===0&&mid.force>.25&&mid.force<.85&&hard.force===1)
    assert.equal(body.part,'robe')
    assert.equal(face.part,'left')
    if(!reduce)assert(light.angle<mid.angle&&mid.angle<hard.angle&&body.body<.9&&face.body>1)
    else assert(hard.angle===0&&body.body===1&&face.body===1)
    console.log(engine.name(),reduce?'减弱动态':'常规','头顶、鬓角、额头、鼻子、两嘴角、轻中重踢、身体和重绘通过')
    assert.deepEqual(errors,[])
    console.log(engine.name(),reduce?'减弱动态':'常规','命中并闭眼、原位重绘、连招和中断通过，脸颊左缘',result.sizes,'眼部重绘差异',result.held)
    await p.close()
   }
  }finally{await b.close()}
 }
}finally{await server.close()}
