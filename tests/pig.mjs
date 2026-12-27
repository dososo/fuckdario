// 只在本地调试画布逐帧投掷，验证形变、两种彩蛋、重绘和计分。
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
     const a=__arcade,pig=a.reaction.pig
     a.freeze()
     const check=(v,msg)=>{if(!v)throw Error(msg+' 序号 '+a.marks.length)}
     function hit(x,y,layer='face',valid=true,it='slap'){
      a.step(523)
      const point=a.pose[layer].transformPoint({x,y})
      const num=a.score.count,value=a.score.points
      a.fire({x:point.x,y:point.y},it)
      a.step(reduce?0:travel[it]-1)
      check(a.marks.length===num,'提前落地')
      a.step(1)
      check(a.marks.length===num+Number(valid)&&a.score.count===a.marks.length,'命中数量')
      check(a.score.points-value===(valid?10*a.score.factor:0),'多算分')
      return a.marks.at(-1)
     }
     const nose=()=>hit(520,646),miss=()=>hit(48,127,'face',false)
     miss();hit(511,1240,'coat',false);hit(512,939,'coat');hit(388,1076,'coat')
     hit(165,430,'face',false)
     const r=a.reaction,e=r.expression
     const eye=()=>hit(418,554,'lens'),mouth=()=>hit(593,728),head=()=>hit(490,320)
     const cheek=(i,it='slap')=>hit(i?678:351,676,'face',true,it)
     for(let i=0;i<12;i++)eye()
     check(!pig.level&&r.eyes.join()==='3,0'&&!r.cheeks.some(Boolean)&&!e.nose&&!e.bumps.length&&!e.lips.some(Boolean),'单眼误触')
     for(let i=0;i<3;i++)hit(616,551,'lens')
     nose();mouth();head()
     check(!pig.level&&r.eyes.join()==='3,3'&&e.nose===1&&e.bumps[0].n===1&&e.lips.join()==='0,1'&&!r.cheeks.some(Boolean),'五官独立')
     for(let i=0;i<12;i++)cheek(0,'shoe')
     check(!pig.level&&r.cheeks.join()==='3,0','单侧误触')
     const gap=1500-523-(reduce?1:travel.slap)
     for(const interrupt of [eye,nose,mouth,head,()=>hit(512,939,'coat'),()=>hit(511,1240,'coat',false),miss,()=>a.step(gap+1),()=>cheek(0)]){
      cheek(0);cheek(1);cheek(0);interrupt();cheek(1)
      check(!pig.level,'中断后提前升级')
      miss()
     }
     const stages=[]
     for(let j=0;j<4;j++){
      for(let i=0;i<4;i++){
       if(!j&&i===3)a.step(gap)
       const m=cheek((i+j)%2,i===1?'shoe':'slap')
       check(pig.level===j+Number(i===3),'双腮升级时机')
       if(i===3)stages.push(m.pig)
      }
      if(!j){
       cheek(0);cheek(1);cheek(0);hit(222,430);cheek(1)
       check(pig.level===1&&!pig.lit,'猪耳未中断或提前点亮')
       miss()
      }
     }
     check(r.eyes.join()==='3,3'&&e.nose===2&&e.bumps[0].n===2&&e.lips.join()==='0,2'&&r.cheeks.join()==='3,3','满档覆盖已有反应')
     check(nose().toot===1&&nose().toot===2&&nose().pig==='sneeze','猪鼻喷嚏')
     check(pig.sneezeAt===a.clock(),'喷嚏触发')
     a.step(291)
     const nod=a.pose.face.f
     a.step(12000);a.recover();a.step(1)
     check(pig.level===4,'长停顿或重绘后退档')
     const one=hit(165,430)
     check(one.pig==='other'&&pig.lit===1,'左耳')
     const probe=document.createElement('canvas').getContext('2d')
     for(let f=0;f<13;f++){
      a.step(1000/30)
      const path=new Path2D()
      for(const ear of pig.paths)path.addPath(ear,a.pose.face)
      for(let y=125;y<810;y+=5)check(!probe.isPointInPath(path,1,y)&&!probe.isPointInPath(path,1023,y),'甩头时耳尖出界')
     }
     check(!hit(80,551).pig&&pig.lit===1,'同耳重复')
     a.step(5030);a.recover()
     check(hit(944,551).pig==='bank'&&pig.lit===3,'右耳环')
     const gold=()=>check(nose().pig==='gold'&&pig.lit===0&&pig.goldAt===a.clock(),'金币')
     gold();a.step(2110)
     check(hit(859,430).pig==='other'&&pig.lit===2,'反序第一个')
     check(hit(165,430).pig==='bank','反序第二个');gold();a.step(2100)
     check(nose().toot===1&&nose().toot===2,'前两次猪哼')
     a.step(1510);check(nose().toot===1,'超时未取消')
     miss();check(nose().toot===1,'落空未取消')
     hit(512,934,'coat')
     check(nose().toot===1&&nose().toot===2&&nose().pig==='sneeze','身体中断后重试')
     check(pig.level===4,'满档后越界')
     const tally=k=>a.marks.filter(m=>m.pig===k).length
     return {stages,nod,gold:tally('gold'),sneeze:tally('sneeze'),count:a.score.count}
    },reduce)
    assert.deepEqual(result.stages,['ears','snout','puff','ready'])
    assert.equal(result.gold,2);assert.equal(result.sneeze,2)
    assert.equal(Math.abs(result.nod)<1,reduce)
    assert.deepEqual(errors,[])
    console.log(engine.name(),reduce?'减弱动态':'常规',result.count,'次着陆，分区、叠加、双腮交替、中断、四档、双序金币、双喷嚏、落空超时、满档重绘、单击计分通过')
    await p.close()
   }
  }finally{await b.close()}
 }
}finally{await server.close()}
