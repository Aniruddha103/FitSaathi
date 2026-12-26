import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,AudioLines,LoaderCircle,Send,Trash2,Zap} from 'lucide-react'
import {Component,type ReactNode} from 'react'
import type {FitnessProfile} from './Onboarding'
import {localCoach} from '../localCoach'
import type {Plan} from '../exercises'
import {ask} from '../api'
import {Dictate,Listen} from './Voice'

interface Props{
  profile:FitnessProfile
  session:string
  plan:Plan
  apply:(plan:Plan)=>void
  cloud:boolean
  onBack:()=>void
}
type Message={role:'assistant'|'user';content:string}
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

function Chat({profile,session,cloud,onBack,plan,apply}:Props){
  const {language,level,goal}=profile
  const [suggestion,setSuggestion]=useState<Plan|null>(null)
  const [messages,setMessages]=useState<Message[]>([])
  const [question,setQuestion]=useState('')
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState('')
  const end=useRef<HTMLDivElement>(null)
  const control=useRef<AbortController|null>(null)
  useEffect(()=>()=>control.current?.abort(),[])
  useEffect(()=>{
    const panel=end.current?.parentElement
    if(panel)panel.scrollTop=panel.scrollHeight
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
      const answer=response?.reply??local??(await ask<{reply:string}>('coach',{
        question:text,goal,level,session,language,history:messages.slice(-6).map(m=>({...m,content:m.content.slice(0,1500)})),
      },control.current.signal)).reply
      if(typeof answer!=='string'||!answer.trim())throw Error('No text received from the coach.')
      setMessages([...messages,user,{role:'assistant',content:answer}])
    }catch(e){
      setMessages(messages);setQuestion(text)
      setError((e instanceof Error?e.message:'No response from Sarvam.')+' Your question is ready to retry.')
    }finally{setLoading(false)}
  }
  return <main className="conversation frame">
    <header className="row">
      <button aria-label="Back to Dashboard" className="icon-btn" onClick={onBack}><ArrowLeft/></button>
      <div><h1>FitSaathi Coach</h1><p>{cloud?'Sarvam AI · '+language:'Local guide · '+(['English','Hindi','Marathi'].includes(language)?language:'English')}</p></div>
      <button className="icon-btn" disabled={loading} title="Clear chat" onClick={()=>{setMessages([]);setSuggestion(null);setError('');setQuestion('')}}><Trash2 size={18}/></button>
    </header>
    <section className="paper chat" aria-live="polite">
      <div className="eyebrow"><Zap size={16}/> TODAY'S PLAN</div>
      <h2>{session}</h2>
      <p className="muted">{cloud?'Ask about your session in '+language+'. I’ll keep your goal and recent messages in mind.':'Ask for a workout, more rest or streak help. Local replies use preset rules. For live AI, restart Start.command with a fresh Sarvam key.'}</p>
      {messages.map(({content,role},i)=><div key={i} className={'bubble '+role}>
        <div style={{whiteSpace:'pre-wrap'}}>{role==='user'?content:content.split(/(\*\*[^*]+\*\*)/g).map((chunk,j)=>
          j%2?<strong key={j}>{chunk.slice(2,-2)}</strong>:chunk
        )}</div>
        {role==='assistant'&&cloud&&<Listen text={content} language={language}/>}
      </div>)}
      {suggestion&&<button className="primary" onClick={()=>apply(suggestion)}>Review this plan →</button>}
      {loading&&<p className="eyebrow"><AudioLines/> Thinking…</p>}
      {error&&<p role="alert" className="notice">{error}</p>}
      <div ref={end}/>
    </section>
    <div className="samples">{tips.map(([q,a])=><button key={q} disabled={loading} onClick={()=>void send(q,cloud?undefined:a)}>{q}</button>)}</div>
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
