// 在同一页切换横竖屏。只在本机开发服务器注入长连击和高分状态。
import {createServer} from 'vite'
import {chromium,webkit,firefox} from 'playwright'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const sizes=[
 [320,250],[360,285],[374,296],[384,320],[385,320],[432,320],[480,320],[520,320],[521,320],[550,330],[590,340],[591,360],[720,561],[739,560],[1024,600],[568,321],
 [280,653],[653,280],[320,568],[568,320],[375,667],[667,375],[390,844],[844,390],
 [412,915],[915,412],[344,882],[882,344],[540,720],[720,540],[320,320],[375,812],[812,375],[768,1024],[1024,768],
 [820,1180],[1180,820],[960,800],[961,800],[1024,560],[1024,561],[1280,720],[1366,768],[1440,900],[1920,1080]
]
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error',plugins:[{
 name:'布局检查',enforce:'pre',transform(code,id){
  if(id.endsWith('/src/main.ts'))return code+'\nObject.assign(window,{challenge,hud,regions})'
 }
}]})
await server.listen()
try{
 for(const engine of [chromium,webkit,firefox]){
  if(process.argv[2]&&engine.name()!==process.argv[2])continue
  const browser=await engine.launch()
  try{
   const p=await browser.newPage({locale:'zh-CN',hasTouch:true,reducedMotion:'reduce'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/pack/*.webp',r=>r.fulfill({path:resolve(process.env.LOCAL_PACK || 'artwork',r.request().url().split('/').pop())}))
   await p.route('**/api/**',r=>r.fulfill({status:503}))
   await p.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
   await p.waitForFunction(()=>window.__arcade&&document.querySelector('#game[data-ready]'))
   await p.evaluate(()=>__arcade.freeze())
   let count=0
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    const result=await p.evaluate(async()=>{
     const {languages,useLanguage}=await import('/src/i18n.ts')
     const {gameText}=await import('/src/game-text.ts')
     const by=id=>document.getElementById(id)
     const {score}=__arcade
     const failures=new Map()
     const tags=Object.keys(languages)
     let runs=0
     for(const active of [false,true]){
      regions(active?{'@CN':1,'@DE':2,'@FR':3,'@BR':4,'@JP':5}:{})
      if(active)by('challenge').click()
      else{challenge.ends=0;by('tasks').hidden=true}
      score.count=score.chain=active?123456:0;score.last=__arcade.clock();score.points=active?12345:0
      hud()
      for(const lang of tags){
       if(active)challenge.cards=gameText[lang].goals.map((s,name)=>({name,done:false})).sort((a,b)=>gameText[lang].goals[b.name].length-gameText[lang].goals[a.name].length).slice(0,3)
       useLanguage(lang)
       if(active)by('history').textContent=gameText[lang].history+' · '+(12345).toLocaleString(lang,{useGrouping:false})
       const check=()=>{
        runs++
        const issue=msg=>{if(!failures.has(msg))failures.set(msg,lang+' '+(active?'挑战':'自由'))}
        const boxes=[]
        const ids=['rankButton','settings','mute','langButton','restore','guideButton','history','speak','challenge']
        if(by('world').offsetWidth)ids.push('world')
        const tools=[...document.querySelectorAll('.tool')].filter(el=>el.offsetWidth)
        const extra=!by('extra').hidden
        if(by('more')){
         if(!tools.includes(by('more')))issue('更多入口不可用')
         const selected=tools.filter(el=>el.parentElement===by(extra?'extra':'tools')&&el.dataset.tool)
         if(selected.length!==(extra?6:5))issue(extra?'额外道具不全':'常用道具不全')
        }else if(tools.length!==11)issue('道具不全')
        for(const el of [...ids.map(by),...tools]){
         const id=el.id||el.dataset.tool
         const r=el.getBoundingClientRect()
         if(!r.width||!r.height||r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5)issue(id+'越界')
         if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issue(id+'不可点')
         for(const [other,q] of boxes)if(Math.min(r.right,q.right)-Math.max(r.left,q.left)>1&&Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>1)issue(other+'遮挡'+id)
         if(!el.dataset.tool&&!['more','rankButton'].includes(id)&&el.scrollWidth>el.clientWidth+1)issue(id+'内容溢出')
         boxes.push([id,r])
        }
        for(const id of ['social','tasks','rack','streak']){
         const el=by(id),r=el.getBoundingClientRect()
         if(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5)issue(id+'越界')
         if(id==='tasks'&&(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1))issue('任务溢出')
        }
       }
       if(by('extra').hidden){
        const stage=by('game').getBoundingClientRect()
        if(stage.width<40||!by('game').contains(document.elementFromPoint(stage.x+stage.width/2,stage.y+stage.height*.39)))failures.set('角色中心不可达',lang)
       }
       check()
       if(by('more')){
        by('more').click();check()
        by('more').click()
        if(!by('extra').hidden||[...document.querySelectorAll('#tools [data-tool]')].filter(el=>el.offsetWidth).length!==5)throw Error('收起后常用道具未恢复')
       }
      }
     }
     return {runs,tags:tags.length,issues:[...failures]}
    })
    assert.equal(result.tags,14)
    count+=result.runs
    if(result.issues.length)errors.push([width,height,...result.issues])
   }
   for(const issue of errors)console.log(JSON.stringify(issue))
   console.log(engine.name(),sizes.length,'种窗口切换，14 语，共',count,'项，异常',errors.length)
   assert.equal(errors.length,0)
  }finally{await browser.close()}
 }
}finally{await server.close()}
