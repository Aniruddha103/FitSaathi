import {initialLanguage,useLanguage} from '../i18n'
import {useEffect, useState} from 'react'
import {AudioLines, ArrowRight, ShieldCheck, Zap} from 'lucide-react'
import {callbackMessage,googleOptions} from '../authOptions'
import {supabase} from '../useSync'
import {languages,languageNames,cue,localRequest,modes,movesFor} from '../exercises'
import {defaultProfile,examplesFor,preferredPlan} from '../preferences'

const examples = [
  {lang:'Marathi',code:'mr',label:'मराठी',index:0},
  {lang:'Hindi',code:'hi',label:'हिन्दी',index:1},
  {lang:'English',code:'en',label:'English',index:2},
]
const initialNotice=callbackMessage(location.hash,location.search)

function GoogleIcon(){
  return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.07 5.07 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.74 3.27-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.99.66-2.25 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84z"/>
    <path fill="#EA4335" d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.56 10.56 0 0 0 12 1a11 11 0 0 0-9.82 6.05l3.66 2.84C6.71 7.29 9.14 5.36 12 5.36z"/>
  </svg>
}

export default function Welcome(){
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState(initialNotice)
  const [ui,setUi]=useState(initialLanguage)
  const t=useLanguage(ui)
  const [selected,setSelected]=useState(()=>examples.findIndex(x=>x.lang===ui))
  const {lang,code,index}=examples[selected]??{lang:ui,code:t.code,index:0}
  const request=examplesFor({...defaultProfile,language:lang})[index].text
  const {plan}=localRequest(selected<0?examplesFor(defaultProfile)[0].text:request,preferredPlan(defaultProfile))
  const first=cue(movesFor(plan)[0],lang)
  useEffect(()=>{
    const reset=()=>setBusy(false)
    window.addEventListener('pageshow',reset)
    return ()=>window.removeEventListener('pageshow',reset)
  },[])
  async function signIn(){
    if(busy)return
    setBusy(true)
    setNotice('')
    try{
      const {error}=await supabase.auth.signInWithOAuth(googleOptions(location.origin))
      if(error)throw error
    }catch{
      setNotice(t('Couldn’t reach Google. Check your connection and try again.'))
      setBusy(false)
    }
  }
  return <main className="welcome">
    <header>
      <div className="brand"><span><Zap size={21} fill="currentColor"/></span>FitSaathi<span>.</span></div>
      <select className="language" aria-label={t('Language')} value={ui} onChange={e=>{setUi(e.target.value);setSelected(examples.findIndex(x=>x.lang===e.target.value))}}>
        {languageNames.map((n,i)=><option key={n} value={n}>{languages[i]}</option>)}
      </select><a href="/privacy/">{t("Privacy")}</a>
    </header>
    <div className="welcome-grid">
      <section className="welcome-copy">
        <p className="eyebrow"><AudioLines size={19}/> {t("Powered by Sarvam AI")}</p>
        <h1>{ui==='English'?<>Move on<br/>your <em>time.</em></>:t('Move on your time.')}</h1>
        <p>{t("Tell FitSaathi how many minutes you have, in your own language. Get a guided workout with breaks built in.")}</p>
        <button className="google-btn" disabled={busy} onClick={()=>void signIn()}>
          <GoogleIcon/>{busy?t('Opening Google…'):t('Continue with Google')}<ArrowRight size={18}/>
        </button>
        {notice&&<p role="alert" className="notice">{t(notice)}</p>}
        <small><ShieldCheck size={16}/>{t("Sign in to save your preferences and progress.")}</small>
      </section>
      <section className={'demo '+plan.mode} aria-label={t("Workout examples")}>
        <div className="demo-choices" role="group" aria-label={t("Example language")}>
          {examples.map(({label,code},i)=><button lang={code} key={label} aria-pressed={selected===i} onClick={()=>{setSelected(i);setUi(examples[i].lang)}}>{t(label)}</button>)}
        </div>
        <div className="demo-content" key={lang} aria-live="polite">
          <p lang={code} className="demo-quote">“{request}”</p>
          <div className="demo-clock"><b>{String(plan.minutes).padStart(2,'0')}</b> {t("min")}</div>
          <h2>{t(modes[plan.mode].name)}</h2>
          <p className="demo-meta">{t.pace(plan.gentle?30:40)}</p>
          <div className="demo-cue">
            <AudioLines size={23}/><div><strong>{t('First move')} · {t(first.name)}</strong><p lang={code}>{selected<0?t('Gentle'):first.text}</p></div>
          </div>
        </div>
      </section>
    </div>
    <div className="welcome-foot"><span>{t("1–30 minute sessions")}</span><span>{t("11 coach languages")}</span><span>{t("Voice & text")}</span></div>
  </main>
}
