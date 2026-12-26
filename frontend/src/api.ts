export async function request(path:string, body:unknown, signal?:AbortSignal) {
  const response=await fetch('/api/'+path,{
    method:'POST',
    headers:{'Content-Type':'application/json','X-FitSaathi':'1'},
    body:JSON.stringify(body),
    signal:signal?AbortSignal.any([signal,AbortSignal.timeout(24000)]):AbortSignal.timeout(24000),
  })
  if (!response.ok) throw Error(response.status===429?'Voice limit reached. Please wait a minute.':'Could not connect to Sarvam. Please try again.')
  return response
}

export async function ask<T>(path:string, body:unknown, signal?:AbortSignal):Promise<T> {
  return (await request(path,body,signal)).json()
}
