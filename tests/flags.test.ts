import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {test} from 'node:test'
import {countryCode,flagUrl} from '../src/region'

test('地区码与 249 个图标入口一一对应，未知值不生成地区',()=>{
  const files=readdirSync('public/flags').filter(f=>f.endsWith('.svg')).sort()
  const codes:string[]=[]
  for(const a of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')for(const b of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){
    const code=countryCode(a+b)
    if(code)codes.push(code.toLowerCase()+'.svg')
  }
  assert.equal(files.length,249)
  assert.deepEqual(codes,files)
  for(const raw of ['','T1','XX','ZZ','zh','zh-TW','419'])assert.equal(countryCode(raw),'')
})

test('台湾地区仅替换旗帜，旧地址同图，其他地区保持原映射',()=>{
  for(const file of readdirSync('public/flags').filter(f=>f.endsWith('.svg'))){
    const code=countryCode(file.slice(0,2))
    assert.equal(code,file.slice(0,2).toUpperCase())
    const target=code==='TW'?'cn.svg':file
    assert.equal(flagUrl(code),'/flags/'+target)
    assert.equal(flagUrl(code.toLowerCase()),'/flags/'+target)
    assert.deepEqual(readFileSync('public/flags/'+file),readFileSync('public/flags/'+target))
  }
})
