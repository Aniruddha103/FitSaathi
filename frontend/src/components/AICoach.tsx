import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,AudioLines,LoaderCircle,Send,Trash2,Zap} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import type {FitnessProfile} from './Onboarding'
import {ask} from '../api'
import {Dictate,Listen} from './Voice'

interface Props{
  profile:FitnessProfile
  session:string
  cloud:boolean
  onBack:()=>void
}
type Message={role:'assistant'|'user';content:string}
const tips=[
  ['Can I do this in a hostel?','On Today, choose Quiet cardio. The session uses small steps and no jumps. Use Chair reset if you prefer to sit.'],
  ['How do I get more rest?','Turn on Gentle before starting. You get 30 seconds of rest every minute. You can also tap Make it easier during the workout.'],
  ['How is my streak counted?','Save a workout by rating it at the end. Each local calendar day counts once, even if you train twice.'],
]
export default function AICoach({profile,session,cloud,onBack}:Props){
  const {language,level,goal}=profile
  const [messages,setMessages]=useState<Message[]>([])
  const [question,setQuestion]=useState('')
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState('')
  const end=useRef<HTMLDivElement>(null)
  const control=useRef<AbortController|null>(null)
  useEffect(()=>()=>control.current?.abort(),[])
  useEffect(()=>end.current?.scrollIntoView({block:'nearest'}),[messages,loading])
  async function send(value:string,local?:string){
    const text=value.trim()
    if(!text||loading)return
    setQuestion('');setLoading(true);setError('')
    const user:Message={role:'user',content:text}
    setMessages([...messages,user])
    control.current=new AbortController()
    try{
      const answer=local??(await ask<{reply:string}>('coach',{
        question:text,goal,level,session,language,history:messages.slice(-6),
      },control.current.signal)).reply
      setMessages([...messages,user,{role:'assistant',content:answer}])
    }catch{
      setMessages(messages);setQuestion(text)
      setError('No response from Sarvam. Your question is ready to retry.')
    }finally{setLoading(false)}
  }
  return <main className="conversation frame">
    <header className="row">
      <button aria-label="Back to Dashboard" className="icon-btn" onClick={onBack}><ArrowLeft/></button>
      <div><h1>FitSaathi Coach</h1><p>{cloud?'Sarvam AI · '+language:'Local tips · English'}</p></div>
      <button className="icon-btn" disabled={loading} title="Clear chat" onClick={()=>{setMessages([]);setError('');setQuestion('')}}><Trash2 size={18}/></button>
    </header>
    <section className="paper chat" aria-live="polite">
      <div className="eyebrow"><Zap size={16}/> TODAY'S PLAN</div>
      <h2>{session}</h2>
      <p className="muted">{cloud?'Ask about your session in '+language+'. I’ll keep your goal and recent messages in mind.':'Try a quick question below. Free-form chat and voice need a configured Sarvam key.'}</p>
      {messages.map(({content,role},i)=><div key={i} className={'bubble '+role}>
        <ReactMarkdown allowedElements={['p','strong','em','ol','ul','li','br','h1','h2','h3','blockquote']} unwrapDisallowed>{content}</ReactMarkdown>
        {role==='assistant'&&cloud&&<Listen text={content} language={language}/>}
      </div>)}
      {loading&&<p className="eyebrow"><AudioLines/> Thinking…</p>}
      {error&&<p role="alert" className="notice">{error}</p>}
      <div ref={end}/>
    </section>
    <div className="samples">{tips.map(([q,a])=><button key={q} disabled={loading} onClick={()=>void send(q,cloud?undefined:a)}>{q}</button>)}</div>
    {cloud&&<form className="ask" onSubmit={e=>{e.preventDefault();void send(question)}}>
      <textarea aria-label="Question" placeholder="Ask about your plan…" maxLength={900} disabled={loading} rows={2} value={question}
        onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>{
          if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send(question)}
        }}/>
      <div className="ask-actions">
        <Dictate onText={setQuestion} disabled={loading}/>
        <button type="submit" className="icon-btn bright" aria-label="Send" disabled={loading||!question.trim()}>{loading?<LoaderCircle className="animate-spin"/>:<Send size={17}/>}</button>
      </div>
    </form>}
    <p className="fine">{cloud?'Sarvam receives submitted recordings, messages and plan context. ':''}General fitness only. Stop if you feel pain.</p>
  </main>
}
