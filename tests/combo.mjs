// 本机按游戏倒计时触摸 103 次，核对结算、再开和超时。只读界面，不写游戏状态。
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch()
try{
 const p=await browser.newPage({locale:'zh-CN',isMobile:true,hasTouch:true,viewport:{width:375,height:812}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:8792/')
 await p.waitForSelector('#game[data-ready="1"]')
 const challenge=p.locator('#challenge'),streak=p.locator('#streak')
 const wait=n=>p.waitForFunction(n=>Number(document.getElementById('streak').textContent)===n,n,{timeout:4000})
 const {x,y,width,height}=await p.locator('#game').boundingBox()
 const tap=()=>p.touchscreen.tap(x+width*.43,y+height*.71)
 await challenge.tap()
 let count=0
 for(let t=30;t>0;t--){
  await p.waitForFunction(t=>parseInt(document.querySelector('#challenge b').textContent)===t,t,{timeout:5000})
  const n=Math.round(103*(31-t)/30)-count
  for(let k=0;k<n;k++){
   if(k)await p.waitForTimeout(165)
   await tap();count++
  }
 }
 await wait(103)
 await p.waitForSelector('#tasks',{state:'hidden',timeout:3000})
 assert.equal(await streak.textContent(),'103')
 await tap();await wait(104)
 for(const n of [104,105]){
  await challenge.tap()
  assert.equal(await streak.textContent(),String(n))
  await tap();await wait(n+1)
 }
 await wait(0);await tap();await wait(1)
 assert.deepEqual(errors,[])
 console.log('结算保留 103，下一击 104，开始和重开续到 105、106，停手复位后为 1')
}finally{await browser.close()}
