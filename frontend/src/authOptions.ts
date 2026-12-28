export async function hasGoogle(url:string, publicKey:string, signal:AbortSignal) {
  try {
    const response=await fetch(url+'/auth/v1/settings',{
      headers:{apikey:publicKey},cache:'no-store',
      signal:AbortSignal.any([signal,AbortSignal.timeout(6500)]),
    })
    return response.ok && (await response.json())?.external?.google===true
  } catch { return false }
}

export function signInMessage(error:unknown,google:boolean){
  if(error instanceof Error){
    if(('code' in error && error.code==='over_email_send_rate_limit') || /email rate limit/i.test(error.message)){
      return 'Confirmation emails are temporarily limited. '+(google?'Continue with Google using the same email, or try email signup later.':'Check your inbox and spam folder for an existing link, or try again later.')
    }
    if('status' in error && error.status===429)return 'Too many attempts. Please wait before trying again.'
    return error.message
  }
  return 'Unable to connect. Please retry.'
}
