import {test} from 'node:test'
import assert from 'node:assert/strict'
import {hasGoogle,signInMessage} from '../src/authOptions.ts'
test('Google button requires an explicitly enabled provider',async t=>{
  const signal=new AbortController().signal
  for(const flag of [true,false,undefined,'true']){
    t.mock.method(globalThis,'fetch',async (url,options)=>{
      assert.equal(url,'https://example.org/auth/v1/settings')
      assert.equal(options.headers.apikey,'public')
      return Response.json({external:{google:flag}})
    })
    assert.equal(await hasGoogle('https://example.org','public',signal),flag===true)
    t.mock.restoreAll()
  }
})
test('email stays available on settings failure',async t=>{
  t.mock.method(globalThis,'fetch',async()=>{throw Error('offline')})
  assert.equal(await hasGoogle('https://example.org','public',new AbortController().signal),false)
})
test('email errors only suggest a configured alternative',()=>{
  const e=Object.assign(Error('Limit'),{status:429,code:'over_email_send_rate_limit'})
  assert.match(signInMessage(e,true),/Google/)
  assert.doesNotMatch(signInMessage(e,false),/Google/)
  assert.match(signInMessage(Error('email rate limit exceeded'),false),/inbox/)
  assert.equal(signInMessage(Error('Invalid credentials'),true),'Invalid credentials')
})
