import {useText} from '../i18n'
import {useEffect,useRef,useState} from 'react'
import {Mic,Square,Volume2,LoaderCircle} from 'lucide-react'
import {ask,request} from '../api'

export function Dictate({onText,disabled=false,endpoint="listen",onBusy}:{onText:(value:string)=>void;disabled?:boolean;endpoint?:"listen"|"dictate";onBusy?:(busy:boolean)=>void}){
  const t=useText()
  const recorder=useRef<MediaRecorder|null>(null)
  const [stage,setStage]=useState('idle')
  const [error,setError]=useState('')
  const alive=useRef(true)
  useEffect(()=>{
    alive.current=true
    return ()=>{
      alive.current=false
      const r=recorder.current
      if(r){r.onstop=null;r.stream.getTracks().forEach(t=>t.stop())}
    }
  },[])
  async function toggle(){
    if(stage==='recording'){recorder.current?.stop();return}
    onBusy?.(true)
    setError('')
    setStage('waiting')
    let stream:MediaStream|undefined
    try{
      const mime=['audio/webm','audio/mp4','audio/ogg'].find(x=>MediaRecorder.isTypeSupported(x))
      if(!mime)throw Error()
      stream=await navigator.mediaDevices.getUserMedia({audio:true})
      if(!alive.current){stream.getTracks().forEach(t=>t.stop());return}
      const r=new MediaRecorder(stream,{mimeType:mime,audioBitsPerSecond:64000})
      recorder.current=r
      const chunks:Blob[]=[]
      r.ondataavailable=e=>chunks.push(e.data)
      const timeout=window.setTimeout(()=>{if(r.state==='recording')r.stop()},15000)
      r.onstop=async()=>{
        clearTimeout(timeout)
        r.stream.getTracks().forEach(t=>t.stop())
        if(!alive.current)return
        setStage('waiting')
        try{
          const blob=new Blob(chunks,{type:mime})
          const url=await new Promise<string>((resolve,reject)=>{
            const reader=new FileReader()
            reader.onload=()=>resolve(String(reader.result))
            reader.onerror=reject
            reader.readAsDataURL(blob)
          })
          const {text}=await ask<{text:string}>(endpoint,{audio:url.split(',')[1],mime})
          if(!text)throw Error()
          if(alive.current)onText(text)
        }catch{setError(t('No transcript. Try speaking again or type your request.'))}
        finally{setStage('idle');onBusy?.(false)}
      }
      r.start()
      setStage('recording')
    }catch{
      stream?.getTracks().forEach(t=>t.stop())
      onBusy?.(false)
      setError(t('Mic unavailable. Allow microphone access on HTTPS or localhost, or type instead.'))
      setStage('idle')
    }
  }
  return <span className="voice-control">
    <button type="button" className={'icon-btn '+(stage==='recording'?'live':'')} disabled={disabled||stage==='waiting'}
      title={t("Dictate up to 15 seconds with Sarvam")} aria-label={stage==='recording'?t('Stop recording'):t('Speak your request')} onClick={toggle}>
      {stage==='recording'?<Square size={17} fill="currentColor"/>:stage==='waiting'?<LoaderCircle className="animate-spin"/>:<Mic size={19}/>}
    </button>
    {(error||stage==='recording')&&<span className="voice-tip" role="status" onClick={()=>setError('')}>{error?t(error):'Listening · Tap to stop'}</span>}
  </span>
}

export function Listen({text,language,auto=false}:{text:string;language:string;auto?:boolean}){
  const t=useText()
  const [manual,setManual]=useState(false)
  const [error,setError]=useState(false)
  const [busy,setBusy]=useState(false)
  const [playing,setPlaying]=useState(false)
  const [muted,setMuted]=useState(false)
  const active=manual||(auto&&!muted)
  useEffect(()=>{
    if(!active)return
    const controller=new AbortController()
    const player=new Audio()
    let url=''
    function done(){
      setBusy(false);setPlaying(false);setManual(false);setMuted(true)
    }
    async function speak(){
      setBusy(true);setError(false)
      try{
        const response=await request('speak',{text:text.replace(/[*#_]/g,''),language},controller.signal)
        const audio=await response.blob()
        if(controller.signal.aborted)return
        url=URL.createObjectURL(audio)
        player.src=url
        player.onended=done
        await player.play()
        if(!controller.signal.aborted){setBusy(false);setPlaying(true)}
      }catch{
        if(!controller.signal.aborted){done();setError(true)}
      }
    }
    void speak()
    return ()=>{controller.abort();player.pause();if(url)URL.revokeObjectURL(url)}
  },[active,text,language])
  return <span className="listen"><button type="button" onClick={()=>{
    if(active){setManual(false);setMuted(true);setBusy(false);setPlaying(false)}
    else{setManual(true);setMuted(false)}
  }}>{busy?<LoaderCircle className="animate-spin" size={15}/>:playing?<Square size={13}/>:<Volume2 size={16}/>}
    {busy?t('Loading voice'):playing?t('Stop audio'):t('Listen')}</button>{error&&<small role="alert">{t("Audio unavailable. Tap to retry.")}</small>}</span>
}
