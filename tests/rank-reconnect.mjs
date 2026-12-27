// 仅拦截本机榜单的 WebSocket。弹幕和本地命中始终应独立可用。
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch()
try{
 const p=await browser.newPage({locale:'zh-CN'})
 p.setDefaultTimeout(9500)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  const sockets=window.testRankSockets=[]
  window.WebSocket=new Proxy(window.WebSocket,{construct(target,args){
   const ws=Reflect.construct(target,args)
   if(String(args[0]).endsWith('/api/rank-live'))sockets.push(ws)
   return ws
  }})
 })
 await p.goto('http://127.0.0.1:8792/')
 await p.waitForSelector('#game[data-ready="1"]')
 await p.waitForSelector('#stream[data-online=true]')
 await p.click('#rankButton');await p.click('#rankJoin')
 const ready=()=>p.waitForSelector('#rankButton[data-status=ready]')
 const leave=async()=>{
  await p.click('#rankLeave');await p.click('#rankConfirm')
  await p.waitForSelector('#rankJoin:enabled')
 }
 await ready()
 await p.evaluate(()=>window.testRankSockets[0].close())
 await p.waitForSelector('#rankButton[data-status=offline]')
 await ready()
 await leave()
 await p.click('#rankJoin')
 await ready()
 assert.equal(await p.evaluate(()=>window.testRankSockets.length),3)
 await leave()
 await p.click('#rankClose')
 await p.keyboard.press('1');await p.keyboard.press('Space')
 await p.waitForFunction(()=>document.querySelector('#streak').textContent==='1')
 assert(await p.isVisible('#stream[data-online=true]'))
 assert.deepEqual(errors,[])
 console.log('断线重连后退出再加入成功，撤榜后本机命中、弹幕在线通过')
}finally{await browser.close()}
