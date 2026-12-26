export type Entry = { day: string; name: string; seconds: number; count: number; effort?: 'easy'|'right'|'hard'; mode?: string }
export function dateKey(offset = 0) {
  const date = new Date()
  date.setDate(date.getDate()+offset)
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
}
export function read<T>(key:string, fallback:T):T {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback }
  catch { return fallback }
}
export function stats(log:Entry[], goal:number) {
  const monday = -((new Date().getDay()+6)%7)
  const days = new Set(log.map(item=>item.day))
  let streak=0
  const start=days.has(dateKey()) ? 0 : -1
  while(days.has(dateKey(start-streak))) streak++
  const activityData=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day,i)=>{
    const key=dateKey(monday+i)
    const seconds=log.filter(item=>item.day===key).reduce((sum,item)=>sum+item.seconds,0)
    return {day,today:key===dateKey(), minutes:Math.round(seconds/6)/10, done:days.has(key), seconds}
  })
  const total=activityData.reduce((sum,d)=>sum+d.seconds,0)
  const completed=activityData.filter(d=>d.done).length
  return {activityData,completed,streak,minutes:total>0 && total<60 ? '<1' : Math.floor(total/60),percent:Math.min(100,Math.round(completed*100/goal))}
}
