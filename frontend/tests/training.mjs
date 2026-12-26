import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dateKey,stats} from '../src/training.ts'
const session = offset=>({day:dateKey(offset),seconds:90,name:'Test',count:3})
test('empty history has no streak',()=>assert.equal(stats([],4).streak,0))
test('two sessions today count as one day',()=>{
 const result=stats([session(0),session(0),session(-8)],4)
 assert.equal(result.minutes,3)
 assert.equal(result.completed,1)
 assert.equal(result.percent,25)
})
test('streak continues across week boundaries and stops at gaps',()=>{
 assert.equal(stats([session(0),session(-1),session(-3)],1).streak,2)
 assert.equal(stats([session(-1),session(-2)],3).streak,2)
})
