// 仅跑本地开发版。冻结游戏时钟以区分新出手和已有动画。
import {createServer} from 'vite'
import {chromium,webkit,firefox} from 'playwright'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
const sizes=[[1366,768],[1024,768],[1010,561],[768,1024],[390,844],[320,568],[568,320],[374,296]]
await server.listen()
try{
 for(const engine of [chromium,webkit,firefox]){
  const browser=await engine.launch()
  try{
   const phone=engine===webkit,errors=[]
   const p=await browser.newPage({locale:'zh-CN',hasTouch:phone,viewport:phone?{width:390,height:844}:{width:1366,height:768}})
   p.setDefaultTimeout(20000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/pack/*.webp',r=>r.fulfill({path:resolve(process.env.LOCAL_PACK || 'artwork',r.request().url().split('/').pop())}))
   await p.route('**/api/**',r=>r.fulfill({status:503}))
   await p.goto(server.resolvedUrls.local[0],{waitUntil:"domcontentloaded"})
   await p.waitForFunction(()=>window.__arcade&&document.querySelector('#game[data-ready]'))
   const press=sel=>phone?p.tap(sel):p.click(sel)
   const closed=()=>p.waitForFunction(()=>!document.querySelector('dialog[open]')&&!location.hash)
   await p.evaluate(()=>{
    const a=__arcade
    a.freeze();a.fire({x:418,y:554},'slap');a.step(100);a.step(900)
    window.beforeGuide=a.canvas()
   })
   await p.locator('#guideButton').press('Enter')
   const tabs=p.locator('#guide [role=tab]')
   await tabs.first().press('ArrowRight')
   assert.equal(await tabs.nth(1).getAttribute('aria-selected'),'true')
   await p.keyboard.press('Escape');await closed()
   await press('#guideButton');await p.goBack();await closed()
   await p.evaluate(()=>__arcade.step(330))
   assert.deepEqual(await p.evaluate(()=>[__arcade.score.count,__arcade.reaction.eyes[0],beforeGuide===__arcade.canvas()]),[1,1,true])
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    await p.evaluate(async()=>{
     const {useLanguage,languages}=await import('/src/i18n.ts')
     const {guides}=await import('/src/guide-text.ts')
     const tags=Object.keys(languages),button=document.querySelector('#guideButton')
     const check=(pass,msg)=>{if(!pass)throw Error([innerWidth,innerHeight,document.documentElement.lang,msg].join(' '))}
     const bounds=e=>e.getBoundingClientRect()
     const visible=e=>{
      const r=bounds(e)
      return r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
     }
     check(tags.length===14,'语言数')
     for(const tag of tags){
      useLanguage(tag)
      const r=bounds(button)
      check(visible(button)&&button.getAttribute('aria-label')===guides[tag].title&&button.textContent.trim()===guides[tag].button&&button.scrollWidth<=button.clientWidth+1,'入口')
      for(const el of document.querySelectorAll('#restore,#logo,#tools,#hud,#social,#challenge,#langButton,#tasks,#caption')){
       const q=bounds(el)
       check(!q.width||getComputedStyle(el).visibility==='hidden'||r.right<=q.left||r.bottom<=q.top||r.left>=q.right||r.top>=q.bottom,'入口遮挡 '+el.id)
      }
     }
     button.click()
     const panel=document.querySelector('#guide'),tabs=[...panel.querySelectorAll('[role=tab]')]
     check(panel.open&&tabs.length===3,'弹窗页数')
     for(const tag of tags){
      useLanguage(tag)
      const text=guides[tag]
      check(panel.querySelector('h2').textContent===text.title&&panel.querySelector('.close').getAttribute('aria-label')===text.close&&visible(panel.querySelector('.close')),'标题或关闭')
      for(const [i,tab] of tabs.entries()){
       tab.click()
       check(visible(tab)&&tab.textContent.trim()===text.tabs[i]&&tab.getAttribute('aria-selected')==='true','页签 '+i)
       const rows=[...panel.querySelectorAll('#guidePage article')]
       check(rows.length===4,'内容条数')
       for(const [j,row] of rows.entries()){
        const [title,body]=text.pages[i][j]
        check(title&&body&&row.querySelector('h3').textContent.trim()===title&&row.querySelector('p').textContent.trim()===body,'文案 '+[i,j])
        check(row.scrollWidth<=row.clientWidth+1,'文案越界 '+[i,j])
       }
       const last=rows.at(-1).querySelector('p')
       last.scrollIntoView({block:'end',behavior:'instant'})
       const r=bounds(last)
       check(panel.scrollWidth<=panel.clientWidth+1&&r.bottom<=innerHeight+1&&last.contains(document.elementFromPoint(r.x+r.width/2,r.bottom-2)),'最后一行 '+i)
      }
     }
     useLanguage('zh-CN')
    })
    await press('#guide .close');await closed()
   }
   assert.deepEqual(errors,[])
   console.log(engine.name(),sizes.length*14*3,'页，入口、14 语、滚动、键盘、后退、外观和命中保留通过')
  }finally{await browser.close()}
 }
}finally{await server.close()}
