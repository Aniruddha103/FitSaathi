import {test} from 'node:test'
import assert from 'node:assert/strict'
import {localRequest,caution,clock,phase,movesFor,modeKeys,cue} from '../src/exercises.ts'
const plan={mode:'strength',minutes:10,gentle:false}
test('Marathi hostel request selects quiet moves and five minutes',()=>{
  for(const n of ['पाच','५','5']){
    const {plan:p}=localRequest('फक्त '+n+' मिनिटे आहेत. आवाज नको, उड्या नकोत.',plan)
    assert.deepEqual(p,{minutes:5,mode:'quiet',gentle:false})
    assert.equal(movesFor(p).length,5)
  }
})
test('Hindi seated request enables longer rests',()=>{
  const {plan:p}=localRequest('कुर्सी पर बैठकर तीन मिनट हल्का व्यायाम करना है।',plan)
  assert.deepEqual(p,{minutes:3,mode:'desk',gentle:true})
  assert.equal(phase(p,30).resting,true)
})
test('English duration, mode, energy and bounds',()=>{
  assert.deepEqual(localRequest('I’m tired. Give me an easy 8 minute standing cardio session.',plan).plan,
    {minutes:8,mode:'cardio',gentle:true})
  assert.equal(localRequest('100 minutes',plan).plan.minutes,30)
  assert.equal(localRequest('unknown',plan).matched,false)
})
test('pause prompts for pain and illness',()=>{
  for(const text of ['My arm hurts, pain','माझा पाय दुखतो','मुझे चक्कर आ रहे हैं'])assert.ok(caution(text))
})
test('timer boundaries include recovery in the budget',()=>{
  assert.equal(phase(plan,39).remaining,1)
  assert.equal(phase(plan,40).remaining,20)
  assert.equal(phase(plan,60).index,1)
  assert.equal(phase(plan,599).done,false)
  assert.equal(phase(plan,600).done,true)
  assert.equal(clock(601),'10:01')
})
test('all styles have 30 slots with built-in cues',()=>{
  for(const mode of modeKeys){
    const moves=movesFor({...plan,mode,minutes:30})
    assert.equal(moves.length,30)
    for(const move of moves){
      assert.match(cue(move,'Marathi').text,/[अ-ह]/)
      assert.match(cue(move,'Hindi').text,/[अ-ह]/)
    }
  }
})
import {localCoach} from '../src/localCoach.ts'
test('local coach can hand off a plan or adjust rest without cloud access',()=>{
  const proposed=localCoach('chair workout for three minutes',plan,'Marathi')
  assert.equal(proposed.plan.minutes,3)
  assert.equal(proposed.plan.mode,'desk')
  assert.match(proposed.reply,/सेकंद/)
  assert.equal(localCoach('more rest',proposed.plan,'English').plan.gentle,true)
  assert.equal(localCoach('exercise with pain',plan,'Hindi').plan,undefined)
})
test('greetings are short and plans include formatted movement instructions',()=>{
  const hello=localCoach('hi',plan,'English').reply
  assert.match(hello,/Hi!/)
  const workout=localCoach('5 minutes in my hostel',plan,'English').reply
  assert.match(workout,/## Start here/)
  assert.match(workout,/1\. \*\*Shoulder rolls/)
  assert.ok(workout.length>hello.length)
})
