// Always offer the configured Google flow, even if a settings lookup would time out.
export function googleOptions(origin:string){
  return {provider:'google' as const,options:{redirectTo:origin+'/',queryParams:{prompt:'select_account'}}}
}

export function callbackMessage(hash:string,search:string){
  const query=new URLSearchParams(search)
  const fragment=new URLSearchParams(hash.slice(1))
  const code=query.get('error')||fragment.get('error')
  if(!code)return ''
  return code==='access_denied'?'Sign-in was cancelled. You can try again when you’re ready.':
    'Google sign-in didn’t finish. Check your connection and try again.'
}
