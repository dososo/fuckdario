// 只阻断本机测试副本的静态请求。
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const host='http://127.0.0.1:8792'
const b=await chromium.launch()
try{
 const p=await b.newPage({locale:'zh-CN'})
 const failed=[]
 p.on('requestfailed',r=>failed.push(new URL(r.url()).pathname))
 await p.route('**/pack/actor.webp',route=>route.abort(),{times:1})
 await p.goto(host)
 await p.waitForSelector('#game[data-ready="1"] canvas')
 assert.ok(failed.includes('/pack/actor.webp'))
 assert.equal(await p.isVisible('#loadRetry'),false)
 console.log('首次立绘失败后恢复')
 const q=await b.newPage({locale:'fr-FR'})
 await q.route('**/assets/index-*.js',route=>route.abort(),{times:1})
 await q.goto(host)
 assert.equal(await q.isVisible('#loadRetry'),false)
 await q.waitForSelector('#loadRetry',{timeout:13500})
 await q.click('#loadRetry')
 await q.waitForSelector('#game[data-ready="1"] canvas')
 assert.equal(await q.isVisible('#loadRetry'),false)
 console.log('脚本失败出现重载入口，主动重载恢复')
}finally{await b.close()}
