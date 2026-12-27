import type {FitnessProfile} from './components/Onboarding'
import type {Entry} from './training'
import {languageNames} from './exercises.ts'

export type Snapshot={profile:FitnessProfile;log:Entry[]}
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')

export function parseCode(code:string){
  const clean=code.trim()
  if(!/^fs1-[a-f0-9]{48}-[a-f0-9]{64}$/.test(clean))throw Error('Check the full recovery code.')
  const [,token,key]=clean.split('-')
  return {token,key:Uint8Array.from(key.match(/../g)!,x=>parseInt(x,16))}
}

export async function encrypt(snapshot:Snapshot, existing?:string){
  const saved=existing?parseCode(existing):null
  const token=saved?.token??hex(crypto.getRandomValues(new Uint8Array(24)))
  const key=saved
    ?await crypto.subtle.importKey('raw',saved.key,'AES-GCM',true,['encrypt'])
    :await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt'])
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const plain=new TextEncoder().encode(JSON.stringify(snapshot))
  if(plain.length>674960)throw Error('Backup exceeds the server limit.')
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plain)
  const raw=new Uint8Array(await crypto.subtle.exportKey('raw',key))
  const bytes=new Uint8Array(iv.length+encrypted.byteLength)
  bytes.set(iv)
  bytes.set(new Uint8Array(encrypted),iv.length)
  let binary=''
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return {code:'fs1-'+token+'-'+hex(raw),body:{token,data:btoa(binary)}}
}

export async function decrypt(code:string,data:string):Promise<Snapshot>{
  const key=await crypto.subtle.importKey('raw',parseCode(code).key,'AES-GCM',false,['decrypt'])
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))
  const snapshot:Snapshot=JSON.parse(new TextDecoder().decode(plain))
  return validateSnapshot(snapshot)
}

export function validateSnapshot(snapshot:Snapshot){
  const {profile:p,log}=snapshot
  if(!p||typeof p.name!=='string'||!Number.isInteger(p.days)||p.days<1||p.days>7||
    !languageNames.includes(p.language)||!Array.isArray(p.equipment)||
    ![p.level,p.goal,p.duration,p.age,p.height,p.weight,...p.equipment].every(x=>typeof x==='string')||
    !Array.isArray(log)||!log.every(e=>e&&typeof e.day==='string'&&typeof e.name==='string'&&
      Number.isInteger(e.seconds)&&e.seconds>0&&Number.isInteger(e.count)&&
      (!e.effort||['hard','easy','right'].includes(e.effort))))throw Error('Invalid backup.')
  return snapshot
}
