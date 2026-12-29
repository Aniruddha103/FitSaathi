import test from 'node:test'
import assert from 'node:assert/strict'
import {messages} from '../src/messages.ts'
import {translator,cleanAnswer} from '../src/i18n.ts'
import {languageNames,modes} from '../src/exercises.ts'
import {sessionSummary,routines} from '../src/preferences.ts'

test('each language has every interface entry and renders the session summary',()=>{
  for(const [key,row] of Object.entries(messages)){
    assert.equal(row.length,languageNames.length-1,key)
    assert.ok(row.every(x=>x.trim().length),key)
  }
  for(const language of languageNames.slice(1)){
    const t=translator(language)
    for(const item of Object.values(routines))assert.notEqual(t(item.title),item.title)
    for(const mode of Object.keys(modes)){
      const summary=t(sessionSummary({mode,minutes:5,gentle:true}))
      assert.ok(summary.includes(t(modes[mode].name)))
      assert.doesNotMatch(summary,/rest per minute| min /)
    }
    assert.notEqual(t('Today'),'Today')
    assert.equal(t('12:30'),'12:30')
  }
})
test('remove stock coach openings while retaining answers and later mentions',()=>{
  for(const intro of ["Hey! I'm FitSaathi.","Hey! I’m FitSaathi, your AI fitness coach!",'**Hi!** I am **FitSaathi**.']){
    assert.equal(cleanAnswer(intro+' Try seated marches.'),'Try seated marches.')
  }
  assert.equal(cleanAnswer('Ask FitSaathi about rest.'),'Ask FitSaathi about rest.')
})
