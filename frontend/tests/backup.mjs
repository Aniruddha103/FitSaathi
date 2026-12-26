import test from 'node:test'
import assert from 'node:assert/strict'
import {encrypt,decrypt,parseCode} from '../src/backup.ts'
const sample={profile:{name:'आदित्य',age:'',height:'',weight:'',days:3,language:'Marathi',goal:'Fitness',level:'Beginner',duration:'5 minutes',equipment:[]},
  log:[{day:'2026-12-26',name:'Quiet cardio',seconds:120,count:2}]}
test('browser can recover a snapshot without sending the key',async()=>{
  const {code,body}=await encrypt(sample)
  assert.equal(body.token,parseCode(code).token)
  assert.equal(JSON.stringify(body).includes(code.split('-')[2]),false)
  assert.deepEqual(await decrypt(code,body.data),sample)
})
test('wrong key, edits, invalid profile or malformed code fail',async()=>{
  const {code,body}=await encrypt(sample)
  await assert.rejects(decrypt((await encrypt(sample)).code,body.data))
  await assert.rejects(decrypt(code,(body.data[0]==='a'?'b':'a')+body.data.slice(1)))
  const invalid=await encrypt({...sample,profile:{}})
  await assert.rejects(decrypt(invalid.code,invalid.body.data))
  assert.throws(()=>parseCode('bad'))
})
test('autosave keeps the recovery code and encrypts each update separately',async()=>{
  const original=await encrypt(sample)
  const next={...sample,log:[]}
  const update=await encrypt(next,original.code)
  assert.equal(original.code,update.code)
  assert.notEqual(update.body.data,(await encrypt(next,original.code)).body.data)
  assert.deepEqual(await decrypt(original.code,update.body.data),next)
})
