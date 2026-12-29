import {useText,Locale,useLanguage,initialLanguage} from './i18n'
import {lazy,Suspense,useEffect,useState} from 'react'
import {defaultProfile, preferredPlan, routineFor, routines, sessionSummary} from './preferences'
import {
  Activity, ArrowRight, Bell, ChartNoAxesColumn, Check, Dumbbell, Flame, Globe2, House, MessageCircle,
  Clock3, Settings2, Zap, Armchair, Footprints, Wind,
} from 'lucide-react'
import useAutoSave from './components/AutoSave'
import Backup from './components/Backup'
import Account from './components/Account'
import {supabase,useSync,type Member} from './useSync'
import {validateSnapshot,type Snapshot} from './backup'
import BetweenClasses from './components/BetweenClasses'
import {download,reviewPlan} from './breaks'
import WorkoutPlan from './components/WorkoutPlan'
import Session from './components/Session'
import type {SavedChat} from './components/AICoach'
import Onboarding,{type FitnessProfile} from './components/Onboarding'
import {clock,languageNames,languages,modeKeys,modes,type Plan} from './exercises'
import {dateKey,read,stats,type Entry} from './training'

const AICoach=lazy(()=>import('./components/AICoach'))

const nav=[
  {name:'Today',icon:House},{name:'Workouts',icon:Dumbbell},
  {name:'Progress',icon:ChartNoAxesColumn},{name:'AI Coach',icon:MessageCircle},
]
const routes=[...nav.map(x=>x.name),'Settings','Session','Notifications']
const icons={quiet:Wind,desk:Armchair,strength:Dumbbell,cardio:Footprints}
const guest=defaultProfile
function currentPage(){
  const hash=location.hash.slice(1).replaceAll('%20',' ')
  if(hash==='My Workouts'||hash==='Library')return 'Workouts'
  return routes.includes(hash)?hash:'Today'
}
function Week({log,goal,open}:{log:Entry[];goal:number;open?:()=>void}){
  const t=useText()
  const {activityData,completed,minutes,percent,streak}=stats(log,goal)
  const today=activityData.findIndex(d=>d.today)
  return <section className="week paper">
    <div className="weekly">
      <div className="row"><h3>{t("This week")}</h3><strong>{completed} / {goal} {t("days")}</strong></div>
      <div className="meter"><i style={{width:percent+'%'}}/></div>
      <div className="days">{activityData.map(({day,done,seconds},i)=>
        <div key={day} title={t(day)+' · '+clock(seconds)} className={(done?'hit ':'')+(today===i?'today':'')}>
          <span>{t(day)}</span><b>{done?<Check size={15}/>:today===i?'•':''}</b>
        </div>)}</div>
    </div>
    <div className="metrics">
      <div><Clock3/><b>{minutes}</b><span>{t("Minutes this week")}</span></div>
      <div><Flame/><b>{streak}</b><span>{t("Day streak")}</span></div>
      <div><Activity/><b>{log.length}</b><span>{t("Sessions total")}</span></div>
    </div>
    {open&&<button className="icon-btn" aria-label={t("View progress")} onClick={open}><ArrowRight/></button>}
  </section>
}
export default function Dashboard({member}:{member:Member|null}){
  const [profile,setProfile]=useState<FitnessProfile & {coachChats?:SavedChat[]}>(()=>member?(member.initial?.profile??{...guest,language:initialLanguage()}):read<FitnessProfile>('fitsaathi_profile',guest))
  const [log,setLog]=useState(()=>member?(member.initial?.log??[]):read<Entry[]>('fitsaathi_sessions',[]))
  const t=useLanguage(profile.language)
  const sync=useSync(member,{profile,log})
  const [hasGuest]=useState(()=>!!read('fitsaathi_profile',null)||!!read<Entry[]>('fitsaathi_sessions',[]).length)
  function importGuest(){
    if(!member||!sync.canImport||!window.confirm('Copy this browser’s guest data, including measurements, into your account? The guest copy will remain on this device.'))return
    try{
      const data=validateSnapshot({profile:read('fitsaathi_profile',guest),log:read('fitsaathi_sessions',[])})
      setProfile(data.profile);setLog(data.log);setPlan(preferredPlan(data.profile,data.log[0]))
    }catch{setError('Cannot read this guest profile. Your account is unchanged.')}
  }
  const [plan,setPlan]=useState<Plan>(()=>reviewPlan(location.hash)??preferredPlan(profile,log[0]))
  const [page,setPage]=useState(currentPage)
  const [session,setSession]=useState<Plan|null>(null)
  const [linked,setLinked]=useState(()=>!!read("fitsaathi_autosave",null))
  const [backups,setBackups]=useState(false)
  const automatic=useAutoSave({snapshot:{profile,log},visible:!member&&backups,onLinked:setLinked})
  const [cloud,setCloud]=useState(false)
  const [error,setError]=useState('')
  const [saved,setSaved]=useState(false)
  const [day,setDay]=useState(dateKey)
  const [connecting,setConnecting]=useState(location.protocol!=='file:')
  const [attempt,setAttempt]=useState(0)
  const routine=routineFor(profile)
  useEffect(()=>{
    function update(){
      const proposed=reviewPlan(location.hash)
      if(proposed)setPlan(proposed)
      setPage(currentPage())
      window.scrollTo(0,0)
      if(currentPage()!=='Session')setSession(null)
    }
    window.addEventListener('hashchange',update)
    const onFocus=()=>setDay(dateKey())
    const tick=setInterval(onFocus,60000)
    window.addEventListener('focus',onFocus)
    return ()=>{
      clearInterval(tick)
      window.removeEventListener('focus',onFocus)
      window.removeEventListener('hashchange',update)
    }
  },[])
  useEffect(()=>{
    if(location.protocol==='file:')return
    const controller=new AbortController()
    const check=()=>setAttempt(count=>count+1)
    window.addEventListener('online',check)
    async function status(){
      setConnecting(true)
      try{
        const response=await fetch('/api/status',{cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(45000)])})
        const json=await response.json()
        if(controller.signal.aborted)return
        setCloud(json.configured===true)
        setBackups(json.backups===true&&window.isSecureContext&&!!window.crypto.subtle)
      }catch{if(!controller.signal.aborted)setCloud(false)}
      finally{if(!controller.signal.aborted)setConnecting(false)}
    }
    const timer=setTimeout(status,0)
    return ()=>{
      clearTimeout(timer)
      controller.abort()
      window.removeEventListener('online',check)
    }
  },[attempt])
  function store(key:string,data:unknown){
    if(member)return
    try{localStorage.setItem(key,JSON.stringify(data))}
    catch{setError('Storage is unavailable. Changes will last only in this tab.')}
  }
  function go(to:string,replace=false){
    if(to!=='Progress')setSaved(false)
    if(replace)location.replace('#'+to)
    else location.hash=to
    setPage(to)
    window.scrollTo(0,0)
  }
  function saveProfile(p:FitnessProfile){
    store('fitsaathi_profile',p)
    setProfile(old=>({...old,...p}))
  }
  function restore(snapshot:Snapshot){
    if(member)return false
    const profileKey='fitsaathi_profile'
    try{
      const oldProfile=localStorage.getItem(profileKey)
      localStorage.setItem(profileKey,JSON.stringify(snapshot.profile))
      try{
        localStorage.setItem('fitsaathi_sessions',JSON.stringify(snapshot.log))
      }catch{
        if(oldProfile===null)localStorage.removeItem(profileKey)
        else localStorage.setItem(profileKey,oldProfile)
        return false
      }
    }catch{return false}
    setSaved(false)
    setError('')
    setProfile(snapshot.profile)
    setLog(snapshot.log)
    setPlan(preferredPlan(snapshot.profile,snapshot.log[0]))
    return true
  }
  function save(entry:Entry){
    const next=[entry,...log]
    store('fitsaathi_sessions',next)
    setLog(next)
    setSession(null)
    setSaved(true)
    setPlan({...plan,gentle:profile.pace==='gentle'||entry.effort==='hard'})
    go('Progress',true)
  }
  function start(){
    setSession(plan)
    go('Session')
  }
  const home=()=>go('Today')
  const today=log.find(x=>x.day===day)
  const current=page==='Session'&&!session?'Today':page
  if(profile.name.trim()&&current==='Session'&&session)return <Locale.Provider value={profile.language}><Session plan={session} language={profile.language} cloud={cloud} save={save}
    exit={()=>{setSession(null);go('Today',true)}}/></Locale.Provider>
  if(profile.name.trim()&&current==='AI Coach')return <Suspense fallback={<main className="frame body">{t("Opening coach…")}</main>}><AICoach chats={profile.coachChats??[]} onChats={coachChats=>setProfile(old=>({...old,coachChats}))} plan={plan} apply={p=>{setPlan(p);home()}} profile={profile} onBack={home} cloud={cloud}
    session={sessionSummary(plan)}/></Suspense>
  const account=<Account member={member} sync={sync} importGuest={hasGuest?importGuest:undefined}/>
  if(member&&!profile.name.trim())return <Onboarding
    initial={{...profile,name:String(member.user.user_metadata?.given_name||member.user.user_metadata?.full_name||'').trim().slice(0,32)}}
    onComplete={p=>{saveProfile(p);setPlan(preferredPlan(p,log[0]));home()}}>
    {error&&<p role="alert" className="notice">{t(error)}</p>}{account}
  </Onboarding>
  if(current==='Settings')return <Onboarding initial={profile} onCancel={home}
    onComplete={p=>{saveProfile(p);setPlan(preferredPlan(p,log[0]));home()}}>
    <p role="status" className="muted">{t(sync.state)}</p>
    {sync.state==='Offline'&&<button onClick={()=>void sync.queue?.retry()}>{t("Retry save")}</button>}
    {['Offline','Conflict'].includes(sync.state)&&<button onClick={()=>download('FitSaathi-private.json',new Blob([JSON.stringify({profile,log})],{type:'application/json'}))}>{t("Download unsaved data (private)")}</button>}
    {account}
  </Onboarding>
  const name=profile.name.trim().split(' ')[0]
  return <Locale.Provider value={profile.language}><div className="app" lang={t.code}>
    <header className="top">
      <div className="frame">
        <button className="brand" onClick={home}><span><Zap fill="currentColor" size={21}/></span>FitSaathi<span>.</span></button>
        <nav>{nav.map(({name,icon:Icon})=><button key={name} onClick={()=>go(name)} aria-current={current===name?'page':undefined}><Icon size={17}/>{t(name)}</button>)}</nav>
        <div className="account">
          <label className="language"><Globe2 size={16}/>
            <select aria-label={t("Coach language")} value={profile.language} onChange={e=>saveProfile({...profile,language:e.target.value})}>
              {languageNames.map((lang,i)=><option key={lang} value={lang}>{languages[i]}</option>)}
            </select>
          </label>
          <button className="icon-btn" aria-label={t("Notifications")} onClick={()=>go('Notifications')}><Bell size={18}/></button>
          <button className="profile" aria-label={t("Settings")} title={t("Profile and settings")} onClick={()=>go('Settings')}>{name?name[0].toUpperCase():<Settings2 size={18}/>}</button>
        </div>
      </div>
    </header>
    <main className="frame body">
      {error&&<div className="notice">{t(error)}</div>}
      <div className="intro">
        <div><p className="eyebrow">{new Date(day+"T12:00:00").toLocaleDateString(t.code+'-IN',{weekday:'long',day:'numeric',month:'long'}).toUpperCase()}</p>
          <h1>{current==='Today'?(name?t.code==='en'?'Ready, '+name+'?':t('Hello')+', '+name:t('Move on your time.')) :current==='Progress'?t('Your progress'):current==='Workouts'?t('Choose a workout'):t(current)}</h1>
        </div>
        <div className="status" role="status"><i className={cloud?'on':''}/>{cloud?'Sarvam AI':connecting?t('Connecting…'):<button onClick={()=>setAttempt(n=>n+1)}>{t("Local mode · Retry AI")}</button>}</div>
      </div>
      <div className="identity-bar">
        <button className="routine-link" onClick={()=>go('Settings')}><Settings2 size={16}/>{profile.routine?t(routines[routine].label):t('Choose your routine')}</button>
        {member&&<button disabled={sync.state==='Saving…'} onClick={async()=>{if(sync.queue?.dirty()&&!window.confirm(t('Unsaved changes will be lost. Sign out anyway?')))return;const {error}=await supabase.auth.signOut({scope:'local'});if(error)setError(error.message)}}>{t("Sign out")}</button>}
        {member&&<span role="status">{sync.state==='Offline'?t('Unsaved · Check connection'):sync.state==='Conflict'?t('Another device saved changes. Reload to use them.'):t(sync.state)}</span>}
        {member&&['Offline','Conflict'].includes(sync.state)&&<button onClick={()=>download('FitSaathi-private.json',new Blob([JSON.stringify({profile,log})],{type:'application/json'}))}>{t("Download unsaved data (private)")}</button>}
        {sync.state==='Offline'&&<button onClick={()=>void sync.queue?.retry()}>{t("Retry save")}</button>}
      </div>
      {current==='Today'&&<>
        <WorkoutPlan profile={profile} plan={plan} update={setPlan} start={start} cloud={cloud} lastHard={log[0]?.effort==='hard'}/>
        <BetweenClasses routine={routine} plan={plan} apply={setPlan} cloud={cloud} language={profile.language}/>
        <Week log={log} goal={profile.days} open={()=>go('Progress')}/>
        <div className="row shortcuts">
          <button onClick={()=>go('Settings')}><Settings2/>{profile.name?t('Edit preferences'):t('Personalise your profile')}</button>
          <button onClick={()=>go('AI Coach')}><MessageCircle/>{t("Ask your coach")} <ArrowRight/></button>
        </div>
      </>}
      {current==='Workouts'&&<div className="catalog">{modeKeys.map(key=>{
        const Icon=icons[key]
        const suggested=preferredPlan(profile,log[0])
        const minutes=suggested.minutes
        return <section key={key} className={'paper '+key}><Icon size={34}/><h2>{t(modes[key].name)}</h2>
          <p>{t(modes[key].note)} · {minutes} {t("min")}</p>
          <p className="muted">{{quiet:t('Move quietly in a small space without jumping.'),desk:t('Stay seated for ankle pumps, wrist circles and gentle marches.'),strength:t('Use a wall for a short bodyweight circuit.'),cardio:t('Try marching, side taps and shadow punches.')}[key]}</p>
          <button className="primary" onClick={()=>{setPlan({mode:key,minutes,gentle:suggested.gentle});home()}}>{t("Use this plan")} <ArrowRight size={16}/></button>
        </section>
      })}</div>}
      {current==='Progress'&&<>
        {saved&&<div className="notice" role="status">{member?t('Workout recorded.'):error?'Session recorded in this tab.':t('Workout saved.')} {log[0]?.effort==='hard'?t('Your next session has more rest.'):''}</div>}
        <Week log={log} goal={profile.days}/>

        {!member&&automatic}
        {!member&&backups&&!linked&&<Backup snapshot={{profile,log}} restore={restore}/>}
        <section className="paper history">
          <h2>{t("Session history")}</h2>
          {!log.length&&<p className="muted">{t("Finish a workout and rate your effort to log your first session.")}</p>}
          {log.map((x,i)=><div className="row" key={i}><div><strong>{t(x.name)}</strong><p className="muted">{x.day} · {x.count} {t(x.count===1?'move':'moves')}{x.effort?' · '+(x.effort==='right'?t('Just right'):t(x.effort==='hard'?'Hard':'Easy')):''}</p></div><b>{clock(x.seconds)}</b></div>)}
          <button className="primary" onClick={home}>{t("Plan a workout")} <ArrowRight size={16}/></button>
        </section>
      </>}
      {current==='Notifications'&&<section className="paper history">
        <h2>{today?t('Workout saved')+' · '+t(today.name):t('Your session is ready')}</h2>
        <p>{today?t('Today counts toward your weekly goal.'):t(modes[plan.mode].name)+' · '+t(plan.minutes+' minutes')}</p>
        <button className="primary" onClick={()=>go(today?'Progress':'Today')}>{today?t('Check progress'):t('Review session')}<ArrowRight size={16}/></button>
      </section>}
      <footer>{cloud?t('Voice and text requests go to Sarvam.'):t('Workouts run locally. Voice and AI coaching need a connection.')} <a href="/privacy/">{t("Privacy")}</a></footer>
    </main>
  </div></Locale.Provider>
}
