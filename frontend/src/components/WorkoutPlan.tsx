import {useText} from '../i18n'
import { useState } from 'react'
import { ArrowRight, AudioLines, Check, Clock3, Feather, LoaderCircle, Play, Sparkles } from 'lucide-react'
import {ask} from '../api'
import { Dictate } from './Voice'
import {caution, cue, localRequest, modeKeys, modes, movesFor, type Plan} from '../exercises'
import {examplesFor,routineFor,routines,type FitnessProfile} from '../preferences'

interface Props {
  plan:Plan
  update:(plan:Plan)=>void
  start:()=>void
  profile:FitnessProfile
  cloud:boolean
  lastHard:boolean
}

export default function WorkoutPlan({plan,update,start,profile,cloud,lastHard}:Props){
  const t=useText()
  const [input,setInput]=useState('')
  const [busy,setBusy]=useState(false)
  const [note,setNote]=useState('')
  const [hold,setHold]=useState(false)
  const [details,setDetails]=useState(false)
  const {language}=profile
  const moves=movesFor(plan)
  const work=plan.gentle?30:40
  function change(part:Partial<Plan>){
    update({...plan,...part})
    setNote('')
  }
  async function interpret(value:string){
    const text=value.trim()
    if(!text||busy)return
    setBusy(true)
    setNote('')
    const preset=examples.find(item=>item.text===text)
    const local=localRequest(preset?.local??text,plan)
    try{
      if(caution(text)){setHold(true);return}
      if(cloud){
        const result=await ask<Plan & {pause:boolean}>('intent',{text,language,...plan})
        if(result.pause){setHold(true);return}
        update({minutes:result.minutes,mode:result.mode,gentle:result.gentle})
        setNote('Sarvam adapted your session. Check the moves before you start.')
      }else{
        update(local.plan)
        setNote(local.matched?t('Local match · Check your time and moves below.'):t('No local match. Pick a duration and style below.'))
      }
      setHold(false)
      setDetails(true)
    }catch{
      if(local.matched){update(local.plan);setDetails(true);setHold(false)}
      setNote(local.matched?t('Sarvam unavailable. Using a local match. Please review it.'):t('Sarvam unavailable. Adjust the options manually.'))
    }finally{setBusy(false)}
  }
  const routine=routines[routineFor(profile)]
  const examples=examplesFor(profile)
  return <>
    <div className="split">
      <section className="paper plan">
        <div className="eyebrow"><AudioLines size={17}/> {t("DAILY CHECK-IN")}</div>
        <h2>{t("What fits your day?")}</h2>
        <p className="muted">{cloud?t.code==='en'?'Speak or type in '+language+'. Review your request before applying.':t('Speak or type'):t('Type a request in English, Hindi or Marathi, or choose below.')}</p>
        <form onSubmit={e=>{e.preventDefault();void interpret(input)}} className="ask">
          <textarea maxLength={500} aria-label={t("Workout request")} rows={2} value={input} disabled={busy} onChange={e=>setInput(e.target.value)}
            placeholder={language==='English'?routine.example:examples[plan.mode==='desk'?1:0].text}/>
          <div className="ask-actions">
            {cloud&&<Dictate onText={setInput} disabled={busy}/>}
            <button type="submit" className="icon-btn bright" disabled={busy||!input.trim()} aria-label={t("Adapt my plan")}>{busy?<LoaderCircle className="animate-spin"/>:<ArrowRight size={19}/>}</button>
          </div>
        </form>
        <div className="samples">{examples.map(({label,text})=><button key={label} title={text} disabled={busy} onClick={()=>{setInput(text);void interpret(text)}}>{t(label)}</button>)}</div>
        {hold?<p role="alert" className="notice">{t("Pause your workout. If you feel unwell or have pain, seek appropriate medical guidance before exercising.")}</p>
          :note?<p role="status" className="notice">{t(note)}</p>:lastHard&&profile.pace!=='gentle'&&plan.gentle?<p className="notice">{t("Last time felt hard, so we added 10 seconds of rest each minute.")}</p>:null}
        <fieldset disabled={busy} className="controls">
          <div className="row"><strong>{t("Time available")}</strong><output>{plan.minutes} {t("min")}</output></div>
          <input type="range" min="1" max="30" aria-label={t("Minutes")} value={plan.minutes} onChange={e=>change({minutes:+e.target.value})}
            style={{background:'linear-gradient(90deg, var(--lime) '+(plan.minutes-1)/29*100+'%, #343c38 0)'}}/>
          <div className="ticks">{[1,5,10,15,20,30].map(n=><button aria-pressed={plan.minutes===n} onClick={()=>change({minutes:n})} key={n} aria-label={t(n+' minutes')}>{n}{t.code==='en'?'m':''}</button>)}</div>
          <div className="row"><strong>{t("Workout style")}</strong><button className="toggle" aria-pressed={plan.gentle} onClick={()=>change({gentle:!plan.gentle})}><Feather size={14}/> {t("Gentle")} <i/></button></div>
          <div className="choices">{modeKeys.map(key=><button key={key} aria-pressed={key===plan.mode} onClick={()=>change({mode:key})}>
            {key===plan.mode&&<Check size={14}/>}{t(modes[key].name)}
          </button>)}</div>
        </fieldset>
        <button className="primary mobile-start" disabled={busy||hold} onClick={start}>
          <Play fill="currentColor" size={15}/>{t("Start")} {t(modes[plan.mode].name)} · {plan.minutes} {t('min')}
        </button>
      </section>
      <section className={'poster '+plan.mode}>
        <div className="eyebrow"><Sparkles size={17}/> {t("YOUR SESSION")}</div>
        <h2>{t(modes[plan.mode].name)}</h2>
        <p>{t(modes[plan.mode].note)}</p>
        <div className="duration"><b>{String(plan.minutes).padStart(2,'0')}</b> {t("min")}</div>
        <p className="timing" aria-live="polite">{t.pace(work)}</p>
        <div className="poster-actions">
          <button className="start" disabled={busy||hold} onClick={start}><Play fill="currentColor" size={16}/>{t("Start workout")}</button>
          <button className="preview" onClick={()=>{setDetails(!details);if(!details)requestAnimationFrame(()=>document.getElementById("timeline")?.scrollIntoView({block:"nearest"}))}} aria-expanded={details}>{details?t('Hide moves'):t('View plan')}</button>
        </div>
      </section>
    </div>
    {details&&<section id="timeline" className="paper schedule">
      <div className="row"><h2>{t("Session timeline")}</h2><span className="muted"><Clock3 size={15}/> {plan.minutes} {t("min")}</span></div>
      <div className="move-list">{moves.map((move,i)=>{
        const c=cue(move,language)
        return <div key={i}><b>{String(i+1).padStart(2,'0')}</b><div><strong>{t(c.name)}</strong><p className="muted">{['English','Marathi','Hindi'].includes(language)?c.text:t.pace(work)}</p></div></div>
      })}</div>
    </section>}
  </>
}
