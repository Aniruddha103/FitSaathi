import {useState} from 'react'
import {Database,Copy} from 'lucide-react'
import {ask} from '../api'
import {encrypt,decrypt,parseCode,type Snapshot} from '../backup'

export default function Backup({snapshot,restore}:{snapshot:Snapshot;restore:(value:Snapshot)=>boolean}){
  const [code,setCode]=useState('')
  const [preview,setPreview]=useState<Snapshot|null>(null)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [created,setCreated]=useState(false)
  const [confirm,setConfirm]=useState<'restore'|'delete'|null>(null)
  async function run(action:'save'|'load'|'remove'){
    setBusy(true)
    setMessage('')
    try{
      if(action==='save'){
        const sealed=await encrypt(snapshot)
        await ask('backups/save',sealed.body)
        setCode(sealed.code)
        setCreated(true)
        setMessage('Saved. Keep the code somewhere private before leaving this page. It cannot be recovered.')
      }else{
        const {token}=parseCode(code)
        if(action==='load'){
          const result=await ask<{data:string}>('backups/load',{token})
          const data=await decrypt(code,result.data)
          setPreview(data)
          setMessage('Backup opened · '+data.log.length+' sessions · '+data.profile.language)
        }else{
          await ask('backups/remove',{token})
          setPreview(null);setCode('');setCreated(false)
          setMessage('Backup deleted. Browser history is unchanged.')
        }
      }
    }catch{
      setMessage(action==='save'?'Backup failed. Check the server and snapshot size.':'Check the code and make sure you’re on the same FitSaathi server.')
    }finally{setBusy(false);setConfirm(null)}
  }
  return <details className="paper backup">
    <summary><Database size={18}/> Backup and restore</summary>
    <p className="muted">Save an encrypted copy of your profile, measurements and workout history to this server. Each snapshot has its own code. Anyone with the code can read or delete that copy.</p>
    <fieldset disabled={busy}>
      {!code&&<button className="primary" onClick={()=>void run('save')}>Create encrypted backup</button>}
      <label>Recovery code
        <input type="password" autoComplete="off" spellCheck={false} placeholder="Paste a code to restore" readOnly={created}
          value={code} onChange={e=>{setCode(e.target.value);setPreview(null);setConfirm(null);setMessage('')}}/>
      </label>
      {created&&<><button className="secondary" onClick={async()=>{
        try{await navigator.clipboard.writeText(code);setMessage('Code copied. Save it privately.')}
        catch{setMessage('Open Show code to copy manually.')}
      }}><Copy size={15}/> Copy code</button>
      <details><summary>Show code</summary><code>{code}</code></details>
      <button className="subtle" onClick={()=>{setCreated(false);setCode('');setMessage('')}}>I saved my code</button></>}
      {code&&!created&&!preview&&<button className="secondary" onClick={()=>void run('load')}>Preview backup</button>}
      {preview&&!confirm&&<div className="samples">
        <button onClick={()=>setConfirm('restore')}>Restore on this browser</button>
        <button onClick={()=>setConfirm('delete')}>Delete server copy</button>
      </div>}
      {confirm&&<div className="notice">
        <p>{confirm==='restore'?'Replace this browser’s profile and all workout history with the backup?':'Permanently delete this snapshot from the server?'}</p>
        <div className="samples"><button onClick={()=>{
          if(confirm==='delete')void run('remove')
          else{
            const ok=restore(preview!)
            setMessage(ok?'Profile and sessions restored.':'Storage full. Could not restore the backup.')
            setConfirm(null)
            if(ok){setPreview(null);setCode('')}
          }
        }}>{confirm==='restore'?'Replace local data':'Permanently delete'}</button>
        <button onClick={()=>setConfirm(null)}>Cancel</button></div>
      </div>}
    </fieldset>
    <p role="status">{busy?'Working…':message}</p>
  </details>
}
