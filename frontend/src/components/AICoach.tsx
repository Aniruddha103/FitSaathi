import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,AudioLines,LoaderCircle,Send,Trash2,Zap} from 'lucide-react'
import {Component,type ReactNode} from 'react'
import type {FitnessProfile} from './Onboarding'
import {localCoach} from '../localCoach'
import {caution,localRequest,modes,type Mode,type Plan} from '../exercises'
import {ask} from '../api'
import {Dictate,Listen} from './Voice'

interface Props{
  profile:FitnessProfile
  session:string
  plan:Plan
  apply:(plan:Plan)=>void
  cloud:boolean
  onBack:()=>void
  chats?:SavedChat[]
  onChats?:(chats:SavedChat[])=>void
}
type Message={role:'assistant'|'user';content:string;language?:string;detected?:boolean}

export type SavedChat={id:string;title:string;messages:Message[]}

function Answer({text}:{text:string}){
  function inline(line:string){
    return line.split(/(\*\*[^*]+\*\*)/g).map((part,i)=>
      i%2?<strong key={i}>{part.slice(2,-2)}</strong>:part)
  }
  return <div className="answer">{text.split(/\r?\n/).map((line,i)=>{
    const value=line.trim()
    if(!value||value==='---')return null
    if(/^#{1,4}\s/.test(value))return <h3 key={i}>{inline(value.replace(/^#+\s*/,''))}</h3>
    const step=value.match(/^(?:(\d{1,3})[.)]|[-•*])\s+(.+)/)
    if(step)return <div key={i} className="coach-step"><b>{step[1]||'•'}</b><div>{inline(step[2])}</div></div>
    return <p key={i}>{inline(value)}</p>
  })}</div>
}

function ReplyTools({content,language,detected}:Message){
  const [part,setPart]=useState(0)
  const sections=content.match(/[\s\S]{1,1600}(?:\s+|$)|[\s\S]{1,1600}/gu)??[content]
  const [roman,setRoman]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  if(!language)return null
  async function convert(){
    if(roman){setRoman('');return}
    setBusy(true);setError(false)
    try{
      const result=await ask<{text:string}>('roman',{language,text:content.replace(/[*#_]/g,'')})
      setRoman(result.text)
    }catch{setError(true)}finally{setBusy(false)}
  }
  return <>
    <div className="reply-tools">
      <small>{language}{detected?' · detected':''}</small>
      {sections.length>1&&<select aria-label="Audio section" value={part} onChange={e=>setPart(+e.target.value)}>
        {sections.map((_,i)=><option key={i} value={i}>Part {i+1} of {sections.length}</option>)}
      </select>}
      <Listen key={part} text={sections[part].trim()} language={language}/>
      {language!=='English'&&<button disabled={busy} onClick={()=>void convert()}>{busy?'Converting…':roman?'Hide Roman script':'Roman script'}</button>}
    </div>
    {roman&&<p className="roman" dir="ltr">{roman}</p>}
    {error&&<small role="alert">Could not convert this reply. Please retry.</small>}
  </>
}

function StyleMatch({text,plan,apply}:{text:string;plan:Plan;apply:(p:Plan)=>void}){
  const [mode,setMode]=useState<Mode|null>(null)
  const [pending,setPending]=useState(false)
  const [note,setNote]=useState('')
  if(caution(text))return null
  async function match(){
    setPending(true);setNote('')
    try{
      const response=await ask<{mode:Mode|null}>('style',{text})
      setMode(response.mode)
      if(!response.mode)setNote('No clear match. Describe your space or the kind of workout you want.')
    }catch{setNote('Prism unavailable. You can still choose a workout on Today.')}
    finally{setPending(false)}
  }
  const next=localRequest(text,plan).plan
  return <div className="match">
    {mode?<button onClick={()=>apply({...next,mode})}>Review {modes[mode].name} · {next.minutes} min →</button>:
      <button disabled={pending} onClick={()=>void match()}>{pending?'Matching…':'Find a workout with Prism'}</button>}
    {note&&<small role="status">{note}</small>}
  </div>
}
const tips=[
  ['Can I do this in a hostel?','On Today, choose Quiet cardio. The session uses small steps and no jumps. Use Chair reset if you prefer to sit.'],
  ['How do I get more rest?','Turn on Gentle before starting. You get 30 seconds of rest every minute. You can also tap Make it easier during the workout.'],
  ['How is my streak counted?','Save a workout by rating it at the end. Each local calendar day counts once, even if you train twice.'],
]
class ChatBoundary extends Component<{children:ReactNode;back:()=>void},{failed:boolean}>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    if(!this.state.failed)return this.props.children
    return <main className="studio"><section className="paper wrapup">
      <h1>Chat couldn’t display this message</h1>
      <button className="primary" onClick={()=>this.setState({failed:false})}>Restart chat</button>
      <button className="subtle" onClick={this.props.back}>Back to dashboard</button>
    </section></main>
  }
}

export default function AICoach(props:Props){
  return <ChatBoundary back={props.onBack}><Chat {...props}/></ChatBoundary>
}

function Chat({profile,session,cloud,onBack,plan,apply,chats=[],onChats}:Props){
  const {language,level,goal}=profile
  const [auto,setAuto]=useState(true)
  const [suggestion,setSuggestion]=useState<Plan|null>(null)
  const [active,setActive]=useState<string|null>(null)
  const [messages,setMessages]=useState<Message[]>([])
  const [historyOpen,setHistoryOpen]=useState(false)
  function persist(next:Message[]){
    const id=active??crypto.randomUUID()
    setActive(id)
    const old=chats.find(x=>x.id===id)
    onChats?.([{id,title:old?.title??next[0].content.slice(0,60),messages:next},...chats.filter(x=>x.id!==id)])
  }
  function openChat(chat?:SavedChat){
    setActive(chat?.id??null);setMessages(chat?.messages??[]);setQuestion('');setSuggestion(null);setError('')
  }
  const [question,setQuestion]=useState('')
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState('')
  const end=useRef<HTMLDivElement>(null)
  const control=useRef<AbortController|null>(null)
  useEffect(()=>()=>control.current?.abort(),[])
  useEffect(()=>{
    const panel=end.current?.parentElement
    if(!panel)return
    const bubbles=panel.querySelectorAll<HTMLElement>('.bubble')
    const latest=bubbles[bubbles.length-1]
    if(latest&&!loading&&!error){
      const top=latest.getBoundingClientRect().top-panel.getBoundingClientRect().top
      panel.scrollTop+=top-16
    }else panel.scrollTop=panel.scrollHeight
  },[messages,loading,error])
  async function send(value:string,local?:string){
    const text=value.trim()
    if(!text||loading)return
    setQuestion('');setLoading(true);setError('');setSuggestion(null)
    const user:Message={role:'user',content:text}
    setMessages([...messages,user])
    control.current=new AbortController()
    try{
      const response=cloud?null:localCoach(text,suggestion??plan,language)
      if(response?.plan)setSuggestion(response.plan)
      const remote=cloud?await ask<{reply:string;language:string;detected:boolean}>('coach',{
        question:text,goal,level,session,language,auto_language:auto,
        history:messages.slice(-6).map(m=>({role:m.role,content:m.content.slice(0,1500)})),
      },control.current.signal):null
      const answer=remote?.reply??response?.reply??local
      if(typeof answer!=='string'||!answer.trim())throw Error('No text received from the coach.')
      if(control.current.signal.aborted)return
      const next:Message[]=[...messages,user,{role:'assistant',content:answer,language:remote?.language,detected:remote?.detected}]
      setMessages(next);persist(next)
    }catch(e){
      setMessages(messages);setQuestion(text)
      setError((e instanceof Error?e.message:'No response from Sarvam.')+' Your question is ready to retry.')
    }finally{setLoading(false)}
  }
  return <main className="conversation frame">
    <header className="row">
      <button aria-label="Back to Dashboard" className="icon-btn" onClick={onBack}><ArrowLeft/></button>
      <div><h1>FitSaathi Coach</h1><p>{cloud?'Sarvam AI · '+language:'Local guide · '+(['English','Hindi','Marathi'].includes(language)?language:'English')}</p></div>
      <button disabled={loading} onClick={()=>setHistoryOpen(x=>!x)}>History</button>
      <button disabled={loading} onClick={()=>openChat()}>New chat</button>
    </header>
    {historyOpen&&<section className="paper backup">
      <h2>Chat history</h2>
      {!chats.length&&<p>No saved conversations yet.</p>}
      {chats.map(chat=><div className="row" key={chat.id}>
        <button disabled={loading} onClick={()=>{openChat(chat);setHistoryOpen(false)}}>{chat.title}</button>
        <button disabled={loading} onClick={()=>{const title=window.prompt('Rename chat',chat.title)?.trim();if(title)onChats?.(chats.map(x=>x.id===chat.id?{...x,title:title.slice(0,100)}:x))}}>Rename</button>
        <button disabled={loading} aria-label="Delete chat" onClick={()=>{if(window.confirm('Delete this conversation?')){onChats?.(chats.filter(x=>x.id!==chat.id));if(active===chat.id)openChat()}}}><Trash2 size={16}/></button>
      </div>)}
    </section>}
    <section className="paper chat" aria-live="polite">
      <div className="eyebrow"><Zap size={16}/> TODAY'S PLAN</div>
      <h2>{session}</h2>
      {!cloud&&location.protocol==='file:'&&<p className="notice">This HTML preview is offline. Run Start.command, then <a className="underline" href="http://127.0.0.1:8000/#AI%20Coach">open the live coach ↗</a>.</p>}
      <p className="muted">{cloud?'Ask about your session. Short or unclear messages use '+language+'.':'Ask for a workout, more rest or streak help. Local replies use preset rules. For live AI, use the server with a key in backend/.env.'}</p>
      {cloud&&<label className="auto-language"><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/> Match my message language</label>}
      {messages.map(({content,role},i)=><div key={i} className={'bubble '+role}>
        {role==='user'?<div style={{whiteSpace:'pre-wrap'}}>{content}</div>:<Answer text={content}/>}
        {role==='assistant'&&cloud&&<ReplyTools {...messages[i]}/>}
        {role==='assistant'&&cloud&&messages[i].language&&i===messages.length-1&&i>0&&
          <StyleMatch text={messages[i-1].content} plan={plan} apply={apply}/>}
      </div>)}
      {suggestion&&<button className="primary" onClick={()=>apply(suggestion)}>Review this plan →</button>}
      {loading&&<p className="eyebrow"><AudioLines/> Thinking…</p>}
      {error&&<p role="alert" className="notice">{error}</p>}
      <div ref={end}/>
    </section>
    {!messages.length&&<div className="samples">{tips.map(([q,a])=><button key={q} disabled={loading} onClick={()=>void send(q,cloud?undefined:a)}>{q}</button>)}</div>}
    <form className="ask" onSubmit={e=>{e.preventDefault();void send(question)}}>
      <textarea aria-label="Question" placeholder="Ask about your plan…" maxLength={900} disabled={loading} rows={2} value={question}
        onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>{
          if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send(question)}
        }}/>
      <div className="ask-actions">
        {cloud&&<Dictate onText={setQuestion} disabled={loading}/>}
        <button type="submit" className="icon-btn bright" aria-label="Send" disabled={loading||!question.trim()}>{loading?<LoaderCircle className="animate-spin"/>:<Send size={17}/>}</button>
      </div>
    </form>
    <p className="fine">{cloud?'Sarvam receives submitted recordings, messages and plan context. ':''}General fitness only. Stop if you feel pain.</p>
  </main>
}
