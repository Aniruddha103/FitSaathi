import {useText} from '../i18n'
import {useState} from 'react'
import {ask} from '../api'

const languages = { 'mr-IN':'मराठी', 'hi-IN':'हिन्दी', 'ta-IN':'தமிழ்', 'kn-IN':'ಕನ್ನಡ', 'bn-IN':'বাংলা', 'te-IN':'తెలుగు' }
type Status = {status:'processing';progress:number}|{status:'ready';url:string}|{status:'failed'}

export default function StudioDub({script,disabled}:{script:string;disabled:boolean}){
  const t=useText()
  const [target,setTarget]=useState('mr-IN')
  const [ticket,setTicket]=useState('')
  const [busy,setBusy]=useState(false)
  const [url,setUrl]=useState('')
  const [message,setMessage]=useState('')
  async function submit(){
    if(busy||disabled)return
    setBusy(true)
    setMessage(ticket?t('Checking export…'):t('Creating audio…'))
    try{
      if(!ticket){
        const result=await ask<{ticket:string}>('dub',{text:script,target})
        setTicket(result.ticket)
        setMessage(t('Dub requested. Check again in a minute. Keep this panel open.'))
      }else{
        const result=await ask<Status>('dub-status',{ticket})
        if(result.status==='ready'){
          setUrl(result.url)
          setMessage(t('Ready to listen. Save a copy before the link expires.'))
        }else if(result.status==='failed'){
          setTicket('')
          setMessage(t('Dubbing failed. You can still use the original preview.'))
        }else setMessage(result.progress===100?t('Finishing the audio export…'):'Dubbing · '+result.progress+'%')
      }
    }catch(e){
      setMessage(e instanceof Error?e.message:t('Could not reach Content Studio.'))
    }finally{setBusy(false)}
  }
  return <details className="gap-tools">
    <summary>{t("Dub a workout preview · Content Studio")}</summary>
    <small>{t("Sends the English cues below to Bulbul and Sarvam Dubbing. Uses a preset voice, one planner slot and provider credits. No microphone needed.")}</small>
    <p className="gap-script">{script}</p>
    <div className="gap-actions">
      <label htmlFor="dub-language">{t("Listen in")}</label>
      <select id="dub-language" value={target} disabled={busy||!!ticket} onChange={e=>setTarget(e.target.value)}>
        {Object.entries(languages).map(([code,name])=><option key={code} value={code}>{name}</option>)}
      </select>
      {!url&&<button disabled={busy||disabled} onClick={submit}>{ticket?t('Check audio'):t('Create dub')}</button>}
      {url&&<a href={url} target="_blank" rel="noreferrer">{t("Open audio")}</a>}
      {ticket&&<button disabled={busy} onClick={()=>{setTicket('');setUrl('');setMessage('')}}>{t("Clear preview")}</button>}
    </div>
    {url&&<audio controls preload="none" src={url} style={{maxWidth:'100%'}}/>}
    <div role="status">{t(message)}</div>
    {ticket&&<small>{t("Changing the routine or leaving this screen clears the link. Clearing it won’t cancel the job.")}</small>}
  </details>
}
