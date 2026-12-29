import {cue,modes,movesFor,type Plan} from './exercises.ts'

const pad=(n:number)=>String(n).padStart(2,'0')
export const hm=(n:number)=>pad(Math.floor(n/60))+':'+pad(n%60)
const minutes=(s:string)=>Number(s.slice(0,2))*60+Number(s.slice(3))
export const sample='09:00-10:00\n10:12-11:15\n11:24-13:00\n13:15-14:00'
export type Slot={start:number;end:number;free:number}

export function gaps(text:string,goal:number,buffer=2){
  const slots:Slot[]=[]
  const rows=text.trim().replace(/[०-९]/g,n=>String(n.charCodeAt(0)-2406)).split(/[\n,;]+/).filter(s=>s.trim())
  if(rows.length<2||rows.length>16)return {slots,error:'Enter 2 to 16 busy periods from the same day.'}
  const busy=[]
  for(const row of rows){
    const match=row.trim().match(/^([01]\d:[0-5]\d|2[0-3]:[0-5]\d)\s*[-–—]\s*([01]\d:[0-5]\d|2[0-3]:[0-5]\d)$/)
    if(!match||minutes(match[1])>=minutes(match[2]))return {slots,error:'Check “'+row.slice(0,30)+'”. Use 24-hour times like 09:00-10:00.'}
    busy.push([minutes(match[1]),minutes(match[2])])
  }
  busy.sort((a,b)=>a[0]-b[0])
  let until=busy[0][1]
  for(const [next,end] of busy.slice(1)){
    const free=next-until-2*buffer
    if(free>0)slots.push({start:until+buffer,end:until+buffer+Math.min(free,goal),free})
    until=Math.max(until,end)
  }
  return {slots,error:slots.length?'':'No room for a full minute. Adjust the buffer or try another day.'}
}

export function reviewPlan(hash:string){
  const match=hash.match(/^#break\/(quiet|desk)\/([1-9]|[12]\d|30)$/)
  if(match)return {mode:match[1] as 'quiet'|'desk',minutes:Number(match[2]),gentle:true}
}
export function calendar(date:string,slot:Slot,plan:Plan){
  const at=(n:number)=>date.replaceAll('-','')+'T'+hm(n).replace(':','')+'00'
  const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//FitSaathi//Breaks//EN','BEGIN:VEVENT',
    'UID:'+at(slot.start)+'@fitsaathi','DTSTAMP:'+stamp,'DTSTART:'+at(slot.start),'DTEND:'+at(slot.end),
    'SUMMARY:FitSaathi - '+modes[plan.mode].name,'DESCRIPTION:Move for 30s and rest for 30s each minute.',
    'BEGIN:VALARM','TRIGGER:-PT2M','ACTION:DISPLAY','DESCRIPTION:Workout break','END:VALARM',
    'END:VEVENT','END:VCALENDAR',''].join('\r\n')
}
export function studioScript(plan:Plan,language:string){
  const cues=[...new Set(movesFor(plan))].map(m=>cue(m,language).text)
  return cues.join('\n\n')
}
export function download(filename:string,data:Blob){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(data)
  a.download=filename
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
