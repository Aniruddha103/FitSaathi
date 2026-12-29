import {useText} from '../i18n'
import {useEffect,useRef,useState} from 'react'
import {ArrowLeft, Check, Pause, Play, Volume2, VolumeX, X} from 'lucide-react'
import {ask} from '../api'
import {clock,cue,modes,movesFor,phase,type Move,type Plan} from '../exercises'
import {dateKey,type Entry} from '../training'
import {Listen} from './Voice'

interface Props {
  plan:Plan
  language:string
  cloud:boolean
  save:(entry:Entry)=>void
  exit:()=>void
}

function Guidance({move,language,cloud,auto}:{move:Move;language:string;cloud:boolean;auto:boolean}){
  const t=useText()
  const {text}=cue(move,language)
  const needsTranslation=!['English','Marathi','Hindi'].includes(language)
  const [translation,setTranslation]=useState('')
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    if(!cloud||!needsTranslation)return
    const controller=new AbortController()
    ask<{text:string}>('translate',{text,language},controller.signal)
      .then(r=>setTranslation(r.text)).catch(()=>{if(!controller.signal.aborted)setFailed(true)})
    return ()=>controller.abort()
  },[cloud,needsTranslation,text,language])
  const ready=!needsTranslation||translation
  return <div className="guidance">
    <p>{translation||text}</p>
    {!ready&&<small>{!cloud||failed?t('English cue · Translation unavailable'):t('Translating…')}</small>}
    {cloud&&ready&&<Listen key={String(auto)} text={translation||text} language={language} auto={auto}/>}
  </div>
}

export default function Session({plan,language,cloud,save,exit}:Props){
  const t=useText()
  const [elapsed,setElapsed]=useState(0)
  const [playing,setPlaying]=useState(true)
  const [voice,setVoice]=useState(false)
  const [ending,setEnding]=useState(false)
  const [moves,setMoves]=useState(()=>movesFor(plan))
  const [easy,setEasy]=useState(plan.gentle)
  const [started]=useState(()=>Date.now())
  const base=useRef(started)
  const seconds=Math.floor(elapsed/1000)
  const {index,resting,length,remaining,done}=phase({...plan,gentle:easy},seconds)
  const current=resting?'rest':moves[index]
  const title=modes[plan.mode].name
  const total=plan.minutes*60
  function pause(){
    setElapsed(Date.now()-base.current)
    setPlaying(false)
  }
  function resume(){
    base.current=Date.now()-elapsed
    setEnding(false)
    setPlaying(true)
  }
  useEffect(()=>{
    if(!playing||done)return
    const id=setInterval(()=>setElapsed(Date.now()-base.current),150)
    function visibility(){
      if(document.hidden){setElapsed(Date.now()-base.current);setPlaying(false)}
    }
    document.addEventListener('visibilitychange',visibility)
    return ()=>{clearInterval(id);document.removeEventListener('visibilitychange',visibility)}
  },[playing,done])
  useEffect(()=>{
    const warn=(e:BeforeUnloadEvent)=>e.preventDefault()
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[])
  function finish(effort:Entry['effort']){
    save({day:dateKey(),name:title,seconds:Math.min(seconds,total),count:Math.min(Math.ceil(seconds/60),moves.length),effort,mode:plan.mode})
  }
  if(done||ending)return <main className="studio">
    <section className="paper wrapup">
      <Check size={42} color="var(--lime)"/>
      <h1>{done?t('Session complete'):t('Finish early?')}</h1>
      <p>{t(title)} · {clock(Math.min(seconds,total))}</p>
      {seconds>0&&<>
        <h3>{t("How did that feel?")}</h3>
        <p className="muted">{t("Choose to save your session. A hard day adds more rest to your next plan.")}</p>
        <div className="rating">{(['easy','right','hard'] as const).map((v,i)=><button key={v} onClick={()=>finish(v)}>{t(['Easy','Just right','Hard'][i])}</button>)}</div>
      </>}
      {!done&&<button className="primary" onClick={resume}><ArrowLeft size={17}/>{t("Resume session")}</button>}
      <button className="subtle" onClick={exit}>{t("Discard session")}</button>
    </section>
  </main>
  return <main className="studio">
    <section className="paper timer">
      <div className="row"><strong>{t(title)} · {clock(total-seconds)} {t("left")}</strong><button onClick={()=>{if(playing)pause();setEnding(true)}}><X size={17}/> {t("End session")}</button></div>
      <div className="segments">{moves.map((_,i)=><i key={i} className={i<=index?'on':''}/>)}</div>
      <div className="eyebrow">{playing?(resting?t('RECOVER'):t('MOVE')):t('PAUSED')} · {index+1} / {moves.length}</div>
      <h1 aria-live="polite">{t(cue(current).name)}</h1>
      <div className="dial" style={{background:'conic-gradient('+(resting?'#a5d4fe':'var(--lime)')+' '+100*remaining/length+'%, #29302e 0)'}}>
        <div><b>{clock(remaining)}</b><small>{clock(seconds)} {t("elapsed")}</small></div>
      </div>
      <Guidance key={index+current} move={current} language={language} cloud={cloud} auto={voice&&playing}/>
      <div className="player">
        {cloud&&<button className="icon-btn" aria-pressed={voice} title={t("Automatic voice cues")} aria-label={t("Automatic voice cues")} onClick={()=>setVoice(!voice)}>{voice?<Volume2/>:<VolumeX/>}</button>}
        <button className="primary" onClick={playing?pause:resume}>{playing?<Pause/>:<Play/>}{playing?t('Pause'):t('Resume')}</button>
        {!resting&&<button className="secondary" onClick={()=>setMoves(moves.map((m,i)=>i!==index?m:m==='roll'?'wrist':'roll'))}>{t("Swap move")}</button>}
      </div>
      <p className="muted">{t('Up next')} · {resting?(moves[index+1]?t(cue(moves[index+1]).name):t('Check out')):t('Rest')}</p>
      {!easy&&<button className="subtle" onClick={()=>setEasy(true)}>{t("Make it easier · 30s rest")}</button>}
      <p className="fine">{t("Move at a comfortable pace. Stop if you feel pain.")}</p>
    </section>
  </main>
}
