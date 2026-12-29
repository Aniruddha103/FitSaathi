import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaultProfile,routineFor,routines,routineKeys,preferredPlan,examplesFor,coachContext} from '../src/preferences.ts'
import {languageNames,localRequest} from '../src/exercises.ts'
import {gaps} from '../src/breaks.ts'
import {validateSnapshot} from '../src/backup.ts'

const profile={...defaultProfile,age:'49',name:'Demo',routine:undefined}
test('an existing age-49 profile defaults to a neutral day without modifying saved data',()=>{
  const existing=JSON.parse(JSON.stringify({profile,log:[]}))
  const original=JSON.stringify(existing)
  const verified=validateSnapshot(existing)
  assert.equal(routineFor(verified.profile),'flexible')
  assert.equal(JSON.stringify(verified),original)
  assert.equal(routineFor({...profile,routine:'other'}),'flexible')
  assert.equal(routineFor({...profile,routine:'constructor'}),'flexible')
  assert.equal(routineFor({...profile,age:'19'}),'flexible')
})
test('student vocabulary appears only for an explicitly selected student schedule',()=>{
  for(const routine of routineKeys){
    const p={...profile,routine}
    const r=routines[routineFor(p)]
    const copy=JSON.stringify([r,examplesFor(p),coachContext(p,preferredPlan(p))])
    assert.equal(/student|class(es)?|hostel|roommate|study break/i.test(copy),routine==='student')
    assert.ok(gaps(r.times,10,r.buffer).slots.length>0)
  }
})
test('equipment and measurements never get appended to the coach context',()=>{
  const p={...profile,routine:'home',equipment:['TestGear'],height:'169',weight:'57'}
  const context=coachContext(p,preferredPlan(p))
  assert.match(context,/Home & family/)
  assert.doesNotMatch(context,/49|169|57|Demo|TestGear/)
  assert.ok(context.length<=160)
})
test('goal, chosen style, duration and recovery preferences persist with history',()=>{
  const user={...profile,goal:'Build Strength',duration:'10 minutes',routine:'work',coachChats:[{title:'Earlier chat'}]}
  assert.equal(preferredPlan(user).mode,'strength')
  const data=validateSnapshot(JSON.parse(JSON.stringify({profile:{...user,style:'desk',pace:'gentle'},log:[]})))
  assert.deepEqual(data.profile.coachChats,user.coachChats)
  assert.deepEqual(preferredPlan(data.profile,{effort:'easy'}),{mode:'desk',minutes:10,gentle:true})
  assert.equal(preferredPlan({...user,pace:'standard'},{effort:'hard'}).gentle,true)
  assert.equal(preferredPlan({...user,duration:'45 minutes'}).minutes,30)
})
test('all built-in samples produce the intended preview and local plan',()=>{
  for(const language of ['Marathi','Hindi','English']){
    const items=examplesFor({...profile,language})
    const plans=items.map(({text})=>localRequest(text,{mode:'strength',minutes:20,gentle:false}).plan)
    assert.deepEqual(plans,[
      {minutes:5,mode:'quiet',gentle:false},
      {minutes:3,mode:'desk',gentle:true},
      {minutes:8,mode:'cardio',gentle:true},
    ])
  }
})
test('the time buffer applies on both sides, including when the user selects zero',()=>{
  const times='09:00-10:00\n10:12-11:00'
  for(const buffer of [0,1,2,3,5]){
    const {slots}=gaps(times,30,buffer)
    assert.equal(slots[0].start,600+buffer)
    assert.equal(slots[0].end,612-buffer)
  }
})

test('all eleven languages have distinct presets and a reliable local fallback',()=>{
  const firstRequests=new Set()
  for(const language of languageNames){
    const items=examplesFor({...profile,language})
    firstRequests.add(items[0].text)
    assert.ok(items.every(item=>item.text.length>0&&item.text.length<=500))
    assert.deepEqual(items.map(item=>localRequest(item.local,preferredPlan(profile)).plan.mode),['quiet','desk','cardio'])
  }
  assert.equal(firstRequests.size,11)
})
