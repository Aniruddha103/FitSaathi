import {useState,useEffect,useRef,useEffectEvent} from 'react'
import {Database} from 'lucide-react'
import {ask} from '../api'
import {encrypt,type Snapshot} from '../backup'
import {read} from '../training'

const storageKey='fitsaathi_autosave'
type Link={code:string;revision:string;updated:string}
type Props={snapshot:Snapshot;visible:boolean;onLinked:(value:boolean)=>void}

export default function useAutoSave({snapshot,visible,onLinked}:Props){
  const [link,setLink]=useState(()=>read<Link|null>(storageKey,null))
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [copied,setCopied]=useState('Copy code')
  const [pending,setPending]=useState(false)
  const last=useRef(snapshot)
  const active=useRef(false)
  function remember(code:string,revision:string){
    const value={code,revision,updated:new Date().toISOString()}
    setLink(value)
    onLinked(true)
    localStorage.setItem(storageKey,JSON.stringify(value))
  }
  async function save(){
    if(active.current)return
    if(read<Link|null>(storageKey,null)?.revision!==link?.revision){
      setError('Settings changed in another tab. Reload before saving.')
      return
    }
    active.current=true
    setBusy(true);setError('')
    try{
      const {code,body}=await encrypt(snapshot,link?.code)
      const result=link
        ?await ask<{revision:string}>('backups/update',{...body,revision:link.revision})
        :await ask<{revision:string}>('backups/save',body)
      remember(code,result.revision)
      last.current=snapshot
      setPending(false)
    }catch{
      setError('Save failed. Check the connection or open the latest backup using your code. Your local data is unchanged.')
    }finally{active.current=false;setBusy(false)}
  }
  const saveChanges=useEffectEvent(save)
  useEffect(()=>{
    if(!link||busy||error||!visible)return
    if(last.current.log!==snapshot.log||last.current.profile!==snapshot.profile){
      setPending(true)
      void saveChanges()
    }
  },[snapshot.log,snapshot.profile,link,busy,error,visible])
  function disable(){
    localStorage.removeItem(storageKey)
    setLink(null);onLinked(false);setError('');setCopied('Copy code');setPending(false)
  }
  if(!visible)return null
  return <section className="paper backup">
    <div className="row"><h3>Automatic saves</h3><Database size={19}/></div>
    {link?<><p role="status">{busy||pending&&!error?'Saving…':'Last saved · '+new Date(link.updated).toLocaleString()}</p>
      <p className="muted">Keep your code private. Use Backup and restore on another browser to retrieve your latest save.</p>
      <details><summary>Show recovery code</summary><code>{link.code}</code></details>
      <div className="samples">
        <button onClick={async()=>{
          try{await navigator.clipboard.writeText(link.code);setCopied('Copied')}
          catch{setCopied('Use Show recovery code')}
        }}>{copied}</button>
        <button disabled={busy} onClick={()=>void save()}>Save now</button>
        <button disabled={busy} onClick={()=>{if(window.confirm('Save your recovery code first. Disable automatic saves and forget the code on this device? The server copy will remain.'))disable()}}>Turn off</button>
      </div></>:<>
      <p className="muted">Automatically back up your profile, measurements and finished sessions to this server. The browser encrypts them and remembers the recovery code. Only enable on a private device.</p>
      <button className="secondary" disabled={busy} onClick={()=>void save()}>{busy?'Saving…':'Enable automatic saves'}</button>
    </>}
    {error&&<p role="alert" className="notice">{error}</p>}
  </section>
}
