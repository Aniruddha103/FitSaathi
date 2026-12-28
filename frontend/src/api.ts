export async function request(path:string, body:unknown, signal?:AbortSignal) {
  const timeout=AbortSignal.timeout(['scan','dub','cowork'].includes(path)?75000:path==='coach'||path==='roman'?45000:24000)
  const response=await fetch('/api/'+path,{
    method:'POST',
    headers:{'Content-Type':'application/json','X-FitSaathi':'1'},
    body:JSON.stringify(body),
    signal:signal?AbortSignal.any([signal,timeout]):timeout,
  })
  if (!response.ok) {
    const messages:Record<number,string>={
      404:'Preview expired. Create a new preview.',
      401:'Sarvam rejected the key. Restart with a fresh key.',
      402:'Check your Sarvam account credits.',
      422:'Could not read the complete input. Check your times or type them manually.',
      429:['dub','cowork','narrate','dictate','scan','timetable'].includes(path)?'Planner or service limit reached. Use manual times. The daily planner budget resets at midnight IST.':'Request limit reached. Wait a minute and try again.',
      503:'Sarvam is not configured. Restart Start.command with a fresh key.',
    }
    throw Error(messages[response.status]??'Could not connect to Sarvam. Please try again.')
  }
  return response
}

export async function ask<T>(path:string, body:unknown, signal?:AbortSignal):Promise<T> {
  return (await request(path,body,signal)).json()
}
