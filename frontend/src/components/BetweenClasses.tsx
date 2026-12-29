import {useText} from '../i18n'
import {useEffect,useState} from 'react'
import {CalendarPlus,ChevronDown,Clock3,FileImage,ArrowRight,Download} from 'lucide-react'
import {ask,request} from '../api'
import {calendar,download,gaps,hm,studioScript,type Slot} from '../breaks'
import {routines,type Routine} from '../preferences'
import {dateKey} from '../training'
import {modes,type Plan} from '../exercises'
import StudioDub from './StudioDub'
import {Dictate} from './Voice'

async function jpeg(file:File){
  if(!['image/jpeg','image/png'].includes(file.type)||file.size>5_000_000)throw Error('Choose a JPG or PNG under 5 MB.')
  const photo=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,1400/Math.max(photo.width,photo.height))
  canvas.width=Math.round(photo.width*scale)
  canvas.height=Math.round(photo.height*scale)
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='white'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(photo,0,0,canvas.width,canvas.height)
  photo.close()
  return canvas.toDataURL('image/jpeg',.8).split(',')[1]
}

interface Props {routine:Routine;cloud:boolean;plan:Plan;language:string;apply:(plan:Plan)=>void}
export default function BetweenClasses({routine,cloud,plan,language,apply}:Props){
  const t=useText()
  const settings=routines[routine]
  const [open,setOpen]=useState(false)
  const [buffer,setBuffer]=useState(settings.buffer)
  const [now,setNow]=useState(()=>Date.now())
  useEffect(()=>{
    if(!open)return
    const timer=setInterval(()=>setNow(Date.now()),30000)
    return ()=>clearInterval(timer)
  },[open])
  const [input,setInput]=useState('')
  const [date,setDate]=useState(dateKey(1))
  const [mode,setMode]=useState<'desk'|'quiet'>(plan.mode==='quiet'?'quiet':'desk')
  const [busy,setBusy]=useState('')
  const [notice,setNotice]=useState('')
  const [file,setFile]=useState<File>()
  const [cowork,setCowork]=useState(false)
  useEffect(()=>{
    if(!cloud||!open)return
    const controller=new AbortController()
    fetch('/api/cowork',{signal:controller.signal}).then(r=>r.ok?r.json():null)
      .then(config=>setCowork(config?.available===true)).catch(()=>{})
    return ()=>controller.abort()
  },[cloud,open])
  const [recording,setRecording]=useState(false)
  const [clip,setClip]=useState<{script:string;audio:Blob}>()
  const [review,setReview]=useState(false)
  const {slots,error}=gaps(input,plan.minutes,buffer)
  const locked=!!busy||recording
  const lang=['Marathi','Hindi'].includes(language)?language:'English'
  const script=studioScript({...plan,mode,gentle:true},lang)
  const english=studioScript({...plan,mode,gentle:true},'English')
  function edit(text:string,imported=false){
    setInput(text);setReview(imported);setNotice('')
  }
  async function run(kind:'scan'|'timetable'|'cowork'|'narrate'){
    if(locked)return
    setBusy(kind);setNotice('')
    try{
      if(kind==='narrate'){
        const audio=await (await request(kind,{text:script,language:lang})).blob()
        setClip({script,audio})
        download('FitSaathi-preview.wav',audio)
      }else{
        const body=kind==='scan'?{image:await jpeg(file!)}:{text:input}
        const res=await ask<{text:string}>(kind,body)
        edit(res.text,true)
      }
    }catch(e){setNotice(e instanceof Error?e.message:'Enter your times manually.')}
    finally{setBusy('')}
  }
  function asPlan(slot:Slot):Plan{return {mode,minutes:slot.end-slot.start,gentle:true}}
  return <details className="paper breaks" onToggle={e=>{setOpen(e.currentTarget.open);setNow(Date.now())}}>
    <summary><Clock3 size={22}/><span>{t(settings.title)}<small>{t(settings.hint)}</small></span><ChevronDown size={19}/></summary>
    <div className="gap-grid">
      <div>
        <div className="row"><label htmlFor="periods">{t("Busy times · one day")}</label>
          <button className="gap-link" disabled={locked} onClick={()=>edit(settings.times)}>{t("Try a sample")}</button></div>
        <textarea id="periods" rows={4} maxLength={1200} disabled={locked} value={input} placeholder={settings.times} onChange={e=>edit(e.target.value,review)}/>
        <small>{t("One busy period per line, in 24-hour time. Times stay here unless you choose a cloud tool.")}</small>
        {cloud&&<details className="gap-tools"><summary>{t("Import with Sarvam")}</summary>
          <small>{t("Up to 3 planner requests a day, shared with audio previews. Each action sends only its selected input. Remove names and IDs first.")}</small>
          <div className="row"><span>{t("Dictate busy times · 15s")}</span><Dictate endpoint="dictate" disabled={!!busy} onBusy={setRecording} onText={t=>edit(t,true)}/></div>
          <label>{t("Photo of one day")}<input disabled={locked} type="file" accept="image/png,image/jpeg" onChange={e=>setFile(e.target.files?.[0])}/></label>
          <button disabled={locked||!file} onClick={()=>run('scan')}><FileImage size={16}/>{t("Read photo with Document AI")}</button>
          <button disabled={locked||!input.trim()} onClick={()=>run('timetable')}>{t("Format text with Gemma 4")}</button>
          {cowork&&<>
            <small>{t("Cowork creates a session with your busy times. Remove names and private details.")}</small>
            <button disabled={locked||!input.trim()} onClick={()=>run('cowork')}>{t("Read times with Cowork")}</button>
          </>}
          <small>{t("Imports replace the text above. Check times before choosing a gap.")}</small>
        </details>}
        {review&&<button className="secondary" disabled={locked||!!error} onClick={()=>setReview(false)}>{t("I checked all busy times")}</button>}
      </div>
      <div>
        <div className="row"><label htmlFor="day">{t("Workout date")}</label><input id="day" type="date" min={dateKey()} value={date} onChange={e=>setDate(e.target.value)}/></div>
        <div className="gap-tabs">{(['desk','quiet'] as const).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{t(modes[m].name)}</button>)}</div>
        <div className="row">
          <label htmlFor="buffer">{t("Time on each side")}</label>
          <select id="buffer" value={buffer} onChange={e=>setBuffer(Number(e.target.value))}>
            {[0,1,2,3,5].map(n=><option key={n} value={n}>{n} {t("min")}</option>)}
          </select>
        </div>
        <small>{t.code==='en'?<>Up to {plan.minutes} min per session, including rest. Short gaps get shorter sessions.</>:<>≤ {plan.minutes} {t('min')} · {t('move')} + {t('Rest')}</>}</small>
        {!input.trim()?<p className="muted">{t("Enter at least two busy periods or try the sample to find a break.")}</p>:error?<p role="status">{t(error)}</p>:
          slots.map(slot=>{
            const selected=asPlan(slot)
            const past=!date||new Date(date+'T'+hm(slot.start)).getTime()<=now
            return <div className="gap-slot" key={slot.start}>
              <div><b>{hm(slot.start)} – {hm(slot.end)}</b><small>{selected.minutes} {t('min')} · {past?t('Choose a future date'):t('Gentle')}</small></div>
              <button disabled={locked||review||past} aria-label={t('Save calendar reminder')+' '+hm(slot.start)} title={t("Save calendar reminder")} onClick={()=>download('FitSaathi.ics',new Blob([calendar(date,slot,selected)],{type:'text/calendar'}))}><CalendarPlus size={18}/></button>
              <button disabled={locked||review} onClick={()=>{apply(selected);window.scrollTo(0,0)}}>{t("Use plan")} <ArrowRight size={15}/></button>
            </div>
          })}
      </div>
    </div>
    <details className="gap-tools"><summary>{t("Take your routine offline")}</summary>
      <small>{t(modes[mode].name)} · {t(lang)} · {t('Audio')} × 1</small>
      <p className="gap-script">{script}</p>
      <div className="gap-actions">
        <button onClick={()=>download('FitSaathi-script.txt',new Blob([script],{type:'text/plain'}))}><Download size={16}/>{t("Content Studio script")}</button>
        {cloud&&<button disabled={locked} onClick={()=>clip?.script===script?download('FitSaathi-preview.wav',clip.audio):run('narrate')}>
          {clip?.script===script?t('Save WAV again'):t('Generate WAV · 1 request')}</button>}
        <a href="./fitsaathi-cowork.md" download>{t("Get Cowork instructions")}</a>
      </div>
      <small>{t("Use the instructions with your schedule in Indus Cowork. Paste the returned busy times above.")}</small>
    </details>
    {cloud&&<StudioDub key={english} script={english} disabled={locked}/>}
    <div role="status">{busy?t('Working on your request…'):notice}</div>
  </details>
}
