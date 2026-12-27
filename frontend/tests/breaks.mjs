import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gaps,calendar,sample,reviewPlan,studioScript} from '../src/breaks.ts'
test('class breaks keep travel time even when session is shortened',()=>{
  assert.deepEqual(gaps(sample,10).slots.map(x=>x.end-x.start),[8,5,10])
})
test('overlaps, out-of-order and nested lectures merge before planning',()=>{
  assert.deepEqual(gaps('09:10-09:30,10:06-12:00,09:00-10:00',5).slots,[{start:602,end:604,free:2}])
  assert.equal(gaps('०९:००-१०:००\n१०:०४-११:००',5).slots.length,0)
})
test('reject broken times instead of silently ignoring a class',()=>{
  for(const input of ['24:30-25:20','16:00-12:00','oops','11:99-12:00']){
    assert.equal(gaps(sample+'\n'+input,5).slots.length,0)
  }
})
test('calendar contains no source timetable and uses local wall time',()=>{
  const slot=gaps(sample,5).slots[0]
  const data=calendar('2026-12-28',slot,{mode:'desk',minutes:5,gentle:true})
  assert.match(data,/DTSTART:20261228T100200\r\nDTEND:20261228T100700/)
  assert.ok(!data.includes('09:00'))
})
test('agent links only propose bounded gentle plans',()=>{
  assert.equal(reviewPlan('#break/desk/31'),undefined)
  assert.equal(reviewPlan('#break/unknown/3'),undefined)
  assert.deepEqual(reviewPlan('#break/quiet/3'),{mode:'quiet',minutes:3,gentle:true})
})
test('narration includes each exercise only once',()=>{
  const script=studioScript({mode:'desk',minutes:30,gentle:true},'Marathi')
  assert.match(script,/[अ-ह]/)
  assert.ok(script.length<650)
})
