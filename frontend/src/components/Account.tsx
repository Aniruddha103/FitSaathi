import {useText,initialLanguage,translator} from '../i18n'
import {useEffect,useState,type ReactNode} from 'react'
import {type User} from '@supabase/supabase-js'
import {validateSnapshot} from '../backup'
import Welcome from './Welcome'
import {supabase,type Member,type useSync} from '../useSync'

type Render=(member:Member|null)=>ReactNode

export function AccountGate({children}:{children:Render}){
  const t=translator(initialLanguage())
  const [user,setUser]=useState<User|null|undefined>()
  useEffect(()=>{
    const {data}=supabase.auth.onAuthStateChange((_,session)=>setUser(old=>old?.id===session?.user.id&&old!==undefined?old:session?.user??null))
    return ()=>data.subscription.unsubscribe()
  },[])
  if(user===undefined)return <main className="frame body">{t("Opening FitSaathi…")}</main>
  return user?<Load key={user.id} user={user}>{children}</Load>: <Welcome/>
}

function Load({user,children}:{user:User;children:Render}){
  const t=translator(initialLanguage())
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
    {failed?t('Could not open your account. No data was overwritten.'):t('Loading your workouts…')}
    {failed&&<button className="primary" onClick={()=>location.reload()}>{t("Retry")}</button>}
    <button onClick={()=>void supabase.auth.signOut({scope:'local'})}>{t("Sign out")}</button>
  </section></main>
}

export default function Account({member,sync,importGuest}:{member:Member|null;sync?:ReturnType<typeof useSync>;importGuest?:()=>void}){
  const t=useText()
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  if(!member)return null
  async function signOut(){
    if(busy)return
    if(sync?.queue?.dirty()&&!window.confirm(t('Unsaved changes will be lost. Sign out anyway?')))return
    setBusy(true)
    try{
      const {error}=await supabase.auth.signOut({scope:'local'})
      if(error)throw error
    }catch{setNotice('Unable to sign out. Check your connection and retry.')}
    finally{setBusy(false)}
  }
  return <section className="paper identity">
    <div>
      <strong>{member.user.email}</strong>
      <p className="muted">{t("Your profile, workout history and coach chats sync to your account.")}</p>
      {sync?.canImport&&importGuest&&<button className="secondary" onClick={importGuest}>{t("Copy guest profile and workouts")}</button>}
      {notice&&<p role="alert">{t(notice)}</p>}
    </div>
    <button className="secondary" disabled={busy||sync?.state==='Saving…'} onClick={()=>void signOut()}>{t("Sign out")}</button>
  </section>
}
