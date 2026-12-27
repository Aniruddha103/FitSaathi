import {useEffect,useState} from 'react'
import {
  Activity, ArrowRight, Bell, ChartNoAxesColumn, Check, Dumbbell, Flame, Globe2, House, MessageCircle,
  Clock3, Settings2, Zap, Armchair, Footprints, Wind,
} from 'lucide-react'
import useAutoSave from './components/AutoSave'
import Backup from './components/Backup'
import Account,{AccountGate} from './components/Account'
import {supabase,useSync,type Member} from './useSync'
import {validateSnapshot,type Snapshot} from './backup'
import BetweenClasses from './components/BetweenClasses'
import {download,reviewPlan} from './breaks'
import WorkoutPlan from './components/WorkoutPlan'
import Session from './components/Session'
import AICoach,{type SavedChat} from './components/AICoach'
import Onboarding,{type FitnessProfile} from './components/Onboarding'
import {clock,languageNames,languages,modeKeys,modes,type Plan} from './exercises'
import {dateKey,read,stats,type Entry} from './training'
import './dashboard.css'

const nav=[
  {name:'Today',icon:House},{name:'Workouts',icon:Dumbbell},
  {name:'Progress',icon:ChartNoAxesColumn},{name:'AI Coach',icon:MessageCircle},
]
const routes=[...nav.map(x=>x.name),'Settings','Session','Notifications']
const icons={quiet:Wind,desk:Armchair,strength:Dumbbell,cardio:Footprints}
const guest:FitnessProfile={name:'',age:'',weight:'',height:'',days:3,level:'Beginner',language:'English',
  equipment:['No equipment'],duration:'5 minutes',goal:'General Fitness'}
function currentPage(){
  const hash=location.hash.slice(1).replaceAll('%20',' ')
  if(hash==='My Workouts'||hash==='Library')return 'Workouts'
  return routes.includes(hash)?hash:'Today'
}
function defaultPlan(profile:FitnessProfile,last?:Entry):Plan{
  const strength=['Build Strength','Muscle Gain'].includes(profile.goal)
  return {mode:strength?'strength':profile.goal==='Weight Loss'?'cardio':'quiet',
    minutes:Math.min(30,parseInt(profile.duration)||5),gentle:last?.effort==='hard'}
}
function Week({log,goal,open}:{log:Entry[];goal:number;open?:()=>void}){
  const {activityData,completed,minutes,percent,streak}=stats(log,goal)
  const today=activityData.findIndex(d=>d.today)
  return <section className="week paper">
    <div className="weekly">
      <div className="row"><h3>This week</h3><strong>{completed} / {goal} days</strong></div>
      <div className="meter"><i style={{width:percent+'%'}}/></div>
      <div className="days">{activityData.map(({day,done,seconds},i)=>
        <div key={day} title={day+' · '+clock(seconds)} className={(done?'hit ':'')+(today===i?'today':'')}>
          <span>{day}</span><b>{done?<Check size={15}/>:today===i?'•':''}</b>
        </div>)}</div>
    </div>
    <div className="metrics">
      <div><Clock3/><b>{minutes}</b><span>Minutes this week</span></div>
      <div><Flame/><b>{streak}</b><span>Day streak</span></div>
      <div><Activity/><b>{log.length}</b><span>Sessions total</span></div>
    </div>
    {open&&<button className="icon-btn" aria-label="View progress" onClick={open}><ArrowRight/></button>}
  </section>
}
function App(){
  return <AccountGate>{member=><Dashboard key={member?.user.id??'guest'} member={member}/>}</AccountGate>
}
function Dashboard({member}:{member:Member|null}){
  const [profile,setProfile]=useState<FitnessProfile & {coachChats?:SavedChat[]}>(()=>member?(member.initial?.profile??guest):read<FitnessProfile>('fitsaathi_profile',guest))
  const [log,setLog]=useState(()=>member?(member.initial?.log??[]):read<Entry[]>('fitsaathi_sessions',[]))
  const sync=useSync(member,{profile,log})
  const [hasGuest]=useState(()=>!!read('fitsaathi_profile',null)||!!read<Entry[]>('fitsaathi_sessions',[]).length)
  function importGuest(){
    if(!member||!sync.canImport||!window.confirm('Copy this browser’s guest data, including measurements, into your account? The guest copy will remain on this device.'))return
    try{
      const data=validateSnapshot({profile:read('fitsaathi_profile',guest),log:read('fitsaathi_sessions',[])})
      setProfile(data.profile);setLog(data.log);setPlan(defaultPlan(data.profile,data.log[0]))
    }catch{setError('Cannot read this guest profile. Your account is unchanged.')}
  }
  const [plan,setPlan]=useState<Plan>(()=>reviewPlan(location.hash)??defaultPlan(profile,log[0]))
  const [page,setPage]=useState(currentPage)
  const [session,setSession]=useState<Plan|null>(null)
  const [linked,setLinked]=useState(()=>!!read("fitsaathi_autosave",null))
  const [backups,setBackups]=useState(false)
  const automatic=useAutoSave({snapshot:{profile,log},visible:!member&&backups,onLinked:setLinked})
  const [cloud,setCloud]=useState(false)
  const [error,setError]=useState('')
  const [saved,setSaved]=useState(false)
  const [day,setDay]=useState(dateKey)
  useEffect(()=>{
    function update(){
      const proposed=reviewPlan(location.hash)
      if(proposed)setPlan(proposed)
      setPage(currentPage())
      window.scrollTo(0,0)
      if(currentPage()!=='Session')setSession(null)
    }
    window.addEventListener('hashchange',update)
    const controller=new AbortController()
    async function status(){
      setDay(dateKey())
      if(location.protocol==='file:')return
      try{
        const response=await fetch('/api/status',{cache:'no-store',signal:controller.signal})
        const json=await response.json()
        setCloud(json.configured===true)
        setBackups(json.backups===true&&window.isSecureContext&&!!window.crypto.subtle)
      }catch{if(!controller.signal.aborted)setCloud(false)}
    }
    void status()
    const id=setInterval(status,15000)
    window.addEventListener('focus',status)
    return ()=>{
      controller.abort()
      clearInterval(id)
      window.removeEventListener('focus',status)
      window.removeEventListener('hashchange',update)
    }
  },[page])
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
    setPlan(defaultPlan(snapshot.profile,snapshot.log[0]))
    return true
  }
  function save(entry:Entry){
    const next=[entry,...log]
    store('fitsaathi_sessions',next)
    setLog(next)
    setSession(null)
    setSaved(true)
    setPlan({...plan,gentle:entry.effort==='hard'})
    go('Progress',true)
  }
  function start(){
    setSession(plan)
    go('Session')
  }
  const home=()=>go('Today')
  const today=log.find(x=>x.day===day)
  const current=page==='Session'&&!session?'Today':page
  if(profile.name.trim()&&current==='Session'&&session)return <Session plan={session} language={profile.language} cloud={cloud} save={save}
    exit={()=>{setSession(null);go('Today',true)}}/>
  if(profile.name.trim()&&current==='AI Coach')return <AICoach chats={profile.coachChats??[]} onChats={coachChats=>setProfile(old=>({...old,coachChats}))} plan={plan} apply={p=>{setPlan(p);home()}} profile={profile} onBack={home} cloud={cloud}
    session={modes[plan.mode].name+', '+plan.minutes+' min, '+(plan.gentle?'30s':'20s')+' rest per minute'}/>
  if(member&&!profile.name.trim())return <div>
    <main className="app frame body"><Account member={member} sync={sync} importGuest={hasGuest?importGuest:undefined}/></main>
    <Onboarding onComplete={p=>{saveProfile(p);setPlan(defaultPlan(p,log[0]));home()}}/>
  </div>
  if(current==='Settings')return <main className="app frame body">
    <button className="secondary" onClick={home}>← Dashboard</button>
    <h1 style={{fontSize:32,fontWeight:700,margin:'20px 0'}}>My profile</h1>
    <ProfileEditor profile={profile} save={p=>{saveProfile(p);setPlan(defaultPlan(p,log[0]))}}/>
    <p role="status" className="muted">{sync.state}</p>
    {sync.state==='Offline'&&<button onClick={()=>void sync.queue?.retry()}>Retry save</button>}
    {['Offline','Conflict'].includes(sync.state)&&<button onClick={()=>download('FitSaathi-private.json',new Blob([JSON.stringify({profile,log})],{type:'application/json'}))}>Download unsaved data (private)</button>}
    <Account member={member} sync={sync} importGuest={hasGuest?importGuest:undefined}/>
  </main>
  const name=profile.name.trim().split(' ')[0]
  return <div className="app">
    <header className="top">
      <div className="frame">
        <button className="brand" onClick={home}><span><Zap fill="currentColor" size={21}/></span>FitSaathi<span>.</span></button>
        <nav>{nav.map(({name,icon:Icon})=><button key={name} onClick={()=>go(name)} aria-current={current===name?'page':undefined}><Icon size={17}/>{name}</button>)}</nav>
        <div className="account">
          <label className="language"><Globe2 size={16}/>
            <select aria-label="Coach language" value={profile.language} onChange={e=>saveProfile({...profile,language:e.target.value})}>
              {languageNames.map((lang,i)=><option key={lang} value={lang}>{languages[i]}</option>)}
            </select>
          </label>
          <button className="icon-btn" aria-label="Notifications" onClick={()=>go('Notifications')}><Bell size={18}/></button>
          <button className="profile" aria-label="Settings" title="Profile and settings" onClick={()=>go('Settings')}>{name?name[0].toUpperCase():<Settings2 size={18}/>}</button>
        </div>
      </div>
    </header>
    <main className="frame body">
      {error&&<div className="notice">{error}</div>}
      <div className="intro">
        <div><p className="eyebrow">{new Date(day+"T12:00:00").toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'}).toUpperCase()}</p>
          <h1>{current==='Today'?(name?'Ready, '+name+'?':'Make time to move.') :current==='Progress'?'Your progress':current==='Workouts'?'Choose a workout':current}</h1>
        </div>
        <div className="status" title={cloud?'Server key configured':'Set SARVAM_API_KEY on the server to enable voice'}><i className={cloud?'on':''}/>{cloud?'Sarvam AI':'Local mode'}</div>
      </div>
      <div className="identity-bar">
        <button onClick={()=>go('Settings')}>{member?'My account':'Guest · Sign in'}</button>
        {member&&<button disabled={sync.state==='Saving…'} onClick={async()=>{if(sync.queue?.dirty()&&!window.confirm('Unsaved changes will be lost. Sign out anyway?'))return;const {error}=await supabase.auth.signOut({scope:'local'});if(error)setError(error.message)}}>Sign out</button>}
        {member&&<span role="status">{sync.state==='Offline'?'Unsaved · Check connection':sync.state==='Conflict'?'Another device saved changes. Reload to use them.':sync.state}</span>}
        {member&&['Offline','Conflict'].includes(sync.state)&&<button onClick={()=>download('FitSaathi-private.json',new Blob([JSON.stringify({profile,log})],{type:'application/json'}))}>Download unsaved data (private)</button>}
        {sync.state==='Offline'&&<button onClick={()=>void sync.queue?.retry()}>Retry save</button>}
      </div>
      {current==='Today'&&<>
        <WorkoutPlan profile={profile} plan={plan} update={setPlan} start={start} cloud={cloud} lastHard={log[0]?.effort==='hard'}/>
        <BetweenClasses plan={plan} apply={setPlan} cloud={cloud} language={profile.language}/>
        <Week log={log} goal={profile.days} open={()=>go('Progress')}/>
        <div className="row shortcuts">
          <button onClick={()=>go('Settings')}><Settings2/>{profile.name?'Edit preferences':'Personalise your profile'}</button>
          <button onClick={()=>go('AI Coach')}><MessageCircle/>Ask your coach <ArrowRight/></button>
        </div>
      </>}
      {current==='Workouts'&&<div className="catalog">{modeKeys.map((key,i)=>{
        const Icon=icons[key]
        const minutes=[5,3,10,8][i]
        return <section key={key} className={'paper '+key}><Icon size={34}/><h2>{modes[key].name}</h2>
          <p>{modes[key].note} · {minutes} min</p>
          <p className="muted">{['Keep the room quiet while your roommate sleeps.','Take a seated break between study sessions.','Use a wall for a short strength circuit.','Move in place between classes.'][i]}</p>
          <button className="primary" onClick={()=>{setPlan({mode:key,minutes,gentle:key==='desk'||log[0]?.effort==='hard'});home()}}>Use this plan <ArrowRight size={16}/></button>
        </section>
      })}</div>}
      {current==='Progress'&&<>
        <Account member={member} sync={sync} importGuest={hasGuest?importGuest:undefined}/>
        {saved&&<div className="notice" role="status">{member?'Workout recorded.':error?'Session recorded in this tab.':'Workout saved.'} {log[0]?.effort==='hard'?'Your next session has more rest.':''}</div>}
        <Week log={log} goal={profile.days}/>

        {!member&&automatic}
        {!member&&backups&&!linked&&<Backup snapshot={{profile,log}} restore={restore}/>}
        <section className="paper history">
          <h2>Session history</h2>
          {!log.length&&<p className="muted">Finish a workout and rate your effort to log your first session.</p>}
          {log.map((x,i)=><div className="row" key={i}><div><strong>{x.name}</strong><p className="muted">{x.day} · {x.count} {x.count===1?'move':'moves'}{x.effort?' · '+(x.effort==='right'?'Just right':x.effort):''}</p></div><b>{clock(x.seconds)}</b></div>)}
          <button className="primary" onClick={home}>Plan a workout <ArrowRight size={16}/></button>
        </section>
      </>}
      {current==='Notifications'&&<section className="paper history">
        <h2>{today?'Workout saved · '+today.name:'Your session is ready'}</h2>
        <p>{today?'Today counts toward your weekly goal.':modes[plan.mode].name+' · '+plan.minutes+' minutes'}</p>
        <button className="primary" onClick={()=>go(today?'Progress':'Today')}>{today?'Check progress':'Review session'}<ArrowRight size={16}/></button>
      </section>}
      <footer>{cloud?'Voice and text requests go to Sarvam. Backups are optional.':'Workouts run locally. Connect Sarvam for voice, translation and AI coaching.'}</footer>
    </main>
  </div>
}
function ProfileEditor({profile,save}:{profile:FitnessProfile;save:(p:FitnessProfile)=>void}){
  const fields:{key:Exclude<keyof FitnessProfile,'equipment'>;label:string;options?:string[];min?:number;max?:number}[]=[
    {key:'name',label:'Name'},{key:'age',label:'Age',min:13,max:100},{key:'height',label:'Height (cm)',min:50,max:250},{key:'weight',label:'Weight (kg)',min:20,max:350},
    {key:'goal',label:'Fitness goal',options:['General Fitness','Weight Loss','Muscle Gain','Build Strength']},
    {key:'level',label:'Experience',options:['Beginner','Intermediate','Advanced']},
    {key:'days',label:'Workout days per week',options:['1','2','3','4','5','6','7']},
    {key:'duration',label:'Workout duration',options:['3 minutes','5 minutes','10 minutes','15 minutes','20 minutes','30 minutes']},
    {key:'language',label:'Preferred language',options:languageNames}
  ]
  const [editing,setEditing]=useState<keyof FitnessProfile|null>(null)
  const [value,setValue]=useState('')
  const [equipment,setEquipment]=useState<string[]>([])
  return <section className="paper backup">
    {fields.map(f=><div className="history" key={f.key}>
      <div className="row"><div><strong>{f.label}</strong><p className="muted">{profile[f.key]||'Not provided'}</p></div><button className="secondary" onClick={()=>{setEditing(f.key);setValue(String(profile[f.key]))}}>Edit</button></div>
      {editing===f.key&&<form onSubmit={e=>{e.preventDefault();if(f.key==='name'&&!value.trim())return;save({...profile,[f.key]:f.key==='days'?Number(value):value.trim()});setEditing(null)}}>
        {f.options?<select aria-label={f.label} className="secondary" value={value} onChange={e=>setValue(e.target.value)}>{f.options.map(o=><option key={o}>{o}</option>)}</select>:<input aria-label={f.label} type={f.min?'number':'text'} min={f.min} max={f.max} step={f.key==='weight'?'0.1':1} maxLength={f.key==='name'?32:undefined} required={f.key==='name'} value={value} onChange={e=>setValue(e.target.value)}/>}
        <div className="samples"><button className="primary" type="submit">Save</button><button type="button" onClick={()=>setEditing(null)}>Cancel</button></div>
      </form>}
    </div>)}
    <div className="history"><div className="row"><div><strong>Equipment</strong><p className="muted">{profile.equipment.join(', ')}</p></div><button className="secondary" onClick={()=>{setEquipment([...profile.equipment]);setEditing('equipment')}}>Edit</button></div>
    {editing==='equipment'&&<><div className="choices">{['No equipment','Dumbbells','Resistance bands','Gym access'].map(item=><button key={item} aria-pressed={equipment.includes(item)} onClick={()=>setEquipment(old=>{const next=item==='No equipment'?[item]:old.includes(item)?old.filter(x=>x!==item):[...old.filter(x=>x!=='No equipment'),item];return next.length?next:['No equipment']})}>{item}</button>)}</div><div className="samples"><button className="primary" onClick={()=>{save({...profile,equipment});setEditing(null)}}>Save</button><button onClick={()=>setEditing(null)}>Cancel</button></div></>}
    </div>
  </section>
}
export default App
