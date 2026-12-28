import {hasGoogle} from './authOptions'
import {useState,useEffect} from 'react'
import {createClient,type User} from '@supabase/supabase-js'
import type {Snapshot} from './backup'
import {writer,type State} from './sync'

const projectUrl='https://trkyssrujgekghupsmuz.supabase.co'
const publicKey='sb_publishable_dcdiUNMh5sBqdXrlhBzZrw_zcSh4m9l'
export const supabase=createClient(projectUrl,publicKey)
export const googleAvailable=(signal:AbortSignal)=>hasGoogle(projectUrl,publicKey,signal)

export type Member={user:User;initial:Snapshot|null;version:string|null}
export function useSync(member:Member|null,{profile,log}:Snapshot){
  const [state,setState]=useState<State>('Saved')
  const [first]=useState({profile,log})
  const [queue]=useState(()=>member&&writer(member.version,async(value,version)=>{
    const id=member.user.id
    const fields={profile:value.profile,sessions:value.log,updated_at:new Date().toISOString()}
    const table=supabase.from('user_data')
    const query=version?table.update(fields).eq('user_id',id).eq('updated_at',version)
      :table.insert({...fields,user_id:id})
    const {data,error}=await query.select('updated_at').maybeSingle()
    if(error?.code==='23505')return null
    if(error)throw error
    return data?.updated_at??null
  },setState))
  useEffect(()=>{
    if(queue&&(profile!==first.profile||log!==first.log))void queue.save({profile,log})
  },[profile,log,first,queue])
  useEffect(()=>{
    if(!queue)return
    const guard=(e:BeforeUnloadEvent)=>{if(queue.dirty()){e.preventDefault();e.returnValue=true}}
    window.addEventListener('beforeunload',guard)
    window.addEventListener('online',queue.retry)
    return ()=>{window.removeEventListener('beforeunload',guard);window.removeEventListener('online',queue.retry)}
  },[queue])
  return {state,queue,canImport:!!member&&!member.initial&&profile===first.profile&&log===first.log}
}
