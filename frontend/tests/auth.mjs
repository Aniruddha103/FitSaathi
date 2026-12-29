import {test} from 'node:test'
import assert from 'node:assert/strict'
import {googleOptions,callbackMessage} from '../src/authOptions.ts'

test('Google returns to this deployment and offers the account chooser',()=>{
  const origin='https://fitsaathi101.netlify.app'
  assert.deepEqual(googleOptions(origin),{provider:'google',options:{redirectTo:origin+'/',queryParams:{prompt:'select_account'}}})
})
test('cancellation is retryable, errors do not reflect arbitrary provider text',()=>{
  assert.match(callbackMessage('#error=access_denied',''),/cancelled/)
  assert.doesNotMatch(callbackMessage('','?error=server_error&error_description=secret'),/secret/)
  assert.equal(callbackMessage('#Today',''),'')
})
