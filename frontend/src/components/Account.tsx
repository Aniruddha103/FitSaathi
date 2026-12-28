import {useEffect,useState,type ReactNode} from 'react'
import {type User} from '@supabase/supabase-js'
import {validateSnapshot} from '../backup'
import {signInMessage} from '../authOptions'
import {googleAvailable,supabase,type Member,type useSync} from '../useSync'

type Render=(member:Member|null)=>ReactNode

export function AccountGate({children}:{children:Render}){
  const [user,setUser]=useState<User|null|undefined>()
  useEffect(()=>{
    const {data}=supabase.auth.onAuthStateChange((_,session)=>setUser(old=>old?.id===session?.user.id&&old!==undefined?old:session?.user??null))
    return ()=>data.subscription.unsubscribe()
  },[])
  if(user===undefined)return <main className="frame body">Opening FitSaathi…</main>
  return user?<Load key={user.id} user={user}>{children}</Load>: <main className="app frame body" style={{maxWidth:480,minHeight:'100dvh',display:'flex',flexDirection:'column',justifyContent:'center'}}>
    <h1 style={{fontSize:36,fontWeight:800,marginBottom:16}}>FitSaathi<span style={{color:'var(--lime)'}}>.</span></h1>
    <Account member={null}/>
  </main>
}

function Load({user,children}:{user:User;children:Render}){
  const [member,setMember]=useState<Member>()
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    let active=true
    async function load(){
      try{
        const {data,error}=await supabase.from('user_data').select('profile,sessions,updated_at').eq('user_id',user.id).maybeSingle()
        if(error)throw error
        const initial=data?validateSnapshot({profile:data.profile,log:data.sessions}):null
        if(active)setMember({user,initial,version:data?.updated_at??null})
      }catch{if(active)setFailed(true)}
    }
    void load()
    return ()=>{active=false}
  },[user])
  if(member)return children(member)
  return <main className="app frame body"><section className="paper backup">
    {failed?'Could not open your account. No data was overwritten.':'Loading your workouts…'}
    {failed&&<button className="primary" onClick={()=>location.reload()}>Retry</button>}
    <button onClick={()=>void supabase.auth.signOut({scope:'local'})}>Sign out</button>
  </section></main>
}

export default function Account({member,sync,importGuest}:{member:Member|null;sync?:ReturnType<typeof useSync>;importGuest?:()=>void}){
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [signup,setSignup]=useState(false)
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  const [google,setGoogle]=useState(false)
  useEffect(()=>{
    if(member)return
    const controller=new AbortController()
    void googleAvailable(controller.signal).then(enabled=>{
      if(!controller.signal.aborted)setGoogle(enabled)
    })
    return ()=>controller.abort()
  },[member])
  async function startGoogle(){
    if(busy||!google)return
    setBusy(true)
    setNotice('')
    try{
      const {error}=await supabase.auth.signInWithOAuth({
        provider:'google',options:{redirectTo:location.origin+'/'},
      })
      if(error)throw error
    }catch{
      setNotice('Google sign-in could not start. Try again or sign in with email.')
    }finally{setBusy(false)}
  }
  async function submit(){
    if(busy)return
    setBusy(true);setNotice('')
    try{
      if(member){
        if(sync?.queue?.dirty()&&!window.confirm('Unsaved changes will be lost. Sign out anyway?'))return
        const {error}=await supabase.auth.signOut({scope:'local'})
        if(error)throw error
        return
      }
      const credentials={email:email.trim(),password}
      const {data,error}=signup?await supabase.auth.signUp({...credentials,options:{emailRedirectTo:location.origin}})
        :await supabase.auth.signInWithPassword(credentials)
      if(error)throw error
      setPassword('')
      if(!data.session){setNotice('Check your email for a confirmation link, then sign in.');setSignup(false)}
    }catch(e){setNotice(signInMessage(e,google))}
    finally{setBusy(false)}
  }
  return <section className="paper backup identity">
    <h2>{member?'Your account':signup?'Create your account':'Sign in to FitSaathi'}</h2>
    {member?<><p>{member.user.email}</p>
      <p className="muted">Your profile, measurements and finished workouts sync automatically. Sign out on shared devices.</p>
      {sync?.canImport&&importGuest&&<button className="primary" onClick={importGuest}>Copy guest profile and workouts</button>}
      <button className="secondary" disabled={busy||sync?.state==='Saving…'} onClick={()=>void submit()}>Sign out</button></>:
      <form onSubmit={e=>{e.preventDefault();void submit()}}>
        <p className="muted">Sync your profile, measurements and completed workouts across devices. An account is required to access FitSaathi. Existing local data can be imported after signing in.</p>
        {google&&<>
          <button className="primary" type="button" style={{width:'100%',justifyContent:'center',margin:'16px 0 10px'}} disabled={busy} onClick={()=>void startGoogle()}>Continue with Google</button>
          <p className="muted" style={{textAlign:'center',marginBottom:12}}>or use email and password</p>
        </>}
        <fieldset disabled={busy}>
          <label>Email<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
          <label>Password<input type="password" required minLength={6} autoComplete={signup?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)}/></label>
          <div className="samples"><button className="primary" type="submit">{signup?'Create account':'Sign in'}</button>
          <button type="button" onClick={()=>{setSignup(!signup);setNotice('')}}>{signup?'Already registered? Sign in':'Create account'}</button></div>
        </fieldset>
      </form>}
    <p role="status">{busy?'Working…':notice}</p>
  </section>
}
