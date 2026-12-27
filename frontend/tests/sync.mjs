import {test} from 'node:test'
import assert from 'node:assert/strict'
import {writer} from '../src/sync.ts'
test('queued changes follow the latest acknowledged version',async()=>{
  const calls=[]
  const q=writer(null,async (data,version)=>{calls.push([data,version]);return String(data)},()=>{})
  await Promise.all([q.save(1),q.save(2),q.save(3)])
  assert.deepEqual(calls,[[1,null],[3,'1']])
  assert.equal(q.dirty(),false)
})
test('a failed write is retriable and a stale version cannot be overwritten',async()=>{
  const states=[]
  let calls=0
  const q=writer('old',async()=>{if(!calls++)throw Error();return null},s=>states.push(s))
  await q.save(1)
  assert.ok(q.dirty())
  await q.retry()
  await q.save(2)
  assert.deepEqual(states,['Saving…','Offline','Saving…','Conflict'])
  assert.equal(calls,2)
})
