import {useText,initialLanguage,translator,Locale,cleanAnswer} from '../i18n'
import {examplesFor} from '../preferences'
import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,AudioLines,LoaderCircle,Send,Trash2,Zap} from 'lucide-react'
import {Component,type ReactNode} from 'react'
import {coachContext,routineFor,routines,type FitnessProfile} from '../preferences'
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
  const t=useText()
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
      <small>{t(language||'English')}{detected?' ✓':''}</small>
      {sections.length>1&&<select aria-label={t("Audio section")} value={part} onChange={e=>setPart(+e.target.value)}>
        {sections.map((_,i)=><option key={i} value={i}>{t("Part")} {i+1} / {sections.length}</option>)}
      </select>}
      <Listen key={part} text={sections[part].trim()} language={language}/>
      {language!=='English'&&<button disabled={busy} onClick={()=>void convert()}>{busy?t('Converting…'):roman?t('Hide Roman script'):t('Roman script')}</button>}
    </div>
    {roman&&<p className="roman" dir="ltr">{roman}</p>}
    {error&&<small role="alert">{t("Could not convert this reply. Please retry.")}</small>}
  </>
}

function StyleMatch({text,plan,apply}:{text:string;plan:Plan;apply:(p:Plan)=>void}){
  const t=useText()
  const [mode,setMode]=useState<Mode|null>(null)
  const [pending,setPending]=useState(false)
  const [note,setNote]=useState('')
  if(caution(text))return null
  async function match(){
    setPending(true);setNote('')
    try{
      const response=await ask<{mode:Mode|null}>('style',{text})
      setMode(response.mode)
      if(!response.mode)setNote(t('No clear match. Describe your space or the kind of workout you want.'))
    }catch{setNote(t('Prism unavailable. You can still choose a workout on Today.'))}
    finally{setPending(false)}
  }
  const next=localRequest(text,plan).plan
  return <div className="match">
    {mode?<button onClick={()=>apply({...next,mode})}>{t("Review")} {t(modes[mode].name)} · {next.minutes} {t('min')} →</button>:
      <button disabled={pending} onClick={()=>void match()}>{pending?t('Matching…'):t('Find a workout with Prism')}</button>}
    {note&&<small role="status">{t(note)}</small>}
  </div>
}
class ChatBoundary extends Component<{children:ReactNode;back:()=>void},{failed:boolean}>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
  const t=translator(initialLanguage())
    if(!this.state.failed)return this.props.children
    return <main className="studio"><section className="paper wrapup">
      <h1>{t("Chat couldn’t display this message")}</h1>
      <button className="primary" onClick={()=>this.setState({failed:false})}>{t("Restart chat")}</button>
      <button className="subtle" onClick={this.props.back}>{t("Back to dashboard")}</button>
    </section></main>
  }
}

export default function AICoach(props:Props){
  return <Locale.Provider value={props.profile.language}><ChatBoundary back={props.onBack}><Chat {...props}/></ChatBoundary></Locale.Provider>
}

function Chat({profile,session,cloud,onBack,plan,apply,chats=[],onChats}:Props){
  const t=useText()
  const {language,level,goal}=profile
  const routine=routines[routineFor(profile)]
  const tips=language==='Marathi'?
    ['आजचा व्यायाम समजावून सांगा.','अधिक विश्रांती कशी घेऊ?','माझी प्रगती कशी मोजली जाते?']:
    language==='Hindi'?['आज की कसरत समझाइए।','ज्यादा आराम कैसे करूँ?','मेरी प्रगति कैसे मापी जाती है?']:
    language!=='English'?examplesFor(profile).map(x=>x.text):[routine.coach,'How do I get more rest?','How is my streak counted?']
  const [auto,setAuto]=useState(false)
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
    setHistoryOpen(false);setActive(chat?.id??null);setMessages(chat?.messages.map(m=>m.role==='assistant'?{...m,content:cleanAnswer(m.content)||t('Ask your coach')}:m)??[]);setQuestion('');setSuggestion(null);setError('')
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
  async function send(value:string){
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
        question:text,goal,level,session:coachContext(profile,plan),language,auto_language:auto&&!tips.includes(text),
        history:messages.slice(-6).map(m=>({role:m.role,content:m.content.slice(0,1500)})),
      },control.current.signal):null
      const answer=remote?cleanAnswer(remote.reply)||t('Ask your coach'):response?.reply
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
      <button aria-label={t("Back to Dashboard")} className="icon-btn" onClick={onBack}><ArrowLeft/></button>
      <div><h1>{t("FitSaathi Coach")}</h1><p>{cloud?'Sarvam AI · '+t(language):t('Local guide')+' · '+t(['English','Hindi','Marathi'].includes(language)?language:'English')}</p></div>
      <button disabled={loading} onClick={()=>setHistoryOpen(x=>!x)}>{t("History")}</button>
      <button disabled={loading} onClick={()=>openChat()}>{t("New chat")}</button>
    </header>
    {historyOpen&&<section className="paper backup">
      <h2>{t("Chat history")}</h2>
      {!chats.length&&<p>{t("No saved conversations yet.")}</p>}
      {chats.map(chat=><div className="row" key={chat.id}>
        <button disabled={loading} onClick={()=>{openChat(chat);setHistoryOpen(false)}}>{chat.title}</button>
        <button disabled={loading} onClick={()=>{const title=window.prompt(t('Rename chat'),chat.title)?.trim();if(title)onChats?.(chats.map(x=>x.id===chat.id?{...x,title:title.slice(0,100)}:x))}}>{t("Rename")}</button>
        <button disabled={loading} aria-label={t("Delete chat")} onClick={()=>{if(window.confirm(t('Delete this conversation?'))){onChats?.(chats.filter(x=>x.id!==chat.id));if(active===chat.id)openChat()}}}><Trash2 size={16}/></button>
      </div>)}
    </section>}
    <section className="paper chat" aria-live="polite">
      <div className="eyebrow"><Zap size={16}/> {t("TODAY'S PLAN")}</div>
      <h2>{t(session)}</h2>
      <p className="coach-context">{t(routine.label)} · {t(level)} · {t(goal)}</p>
      {!cloud&&location.protocol==='file:'&&<p className="notice">This HTML preview is offline. Run Start.command, then <a className="underline" href="http://127.0.0.1:8000/#AI%20Coach">open the live coach ↗</a>.</p>}
      <p className="muted">{cloud?t.code==='en'?'Ask about your session. Short or unclear messages use '+language+'.':t('Ask your coach')+' · '+t(language):t('Ask for a workout, more rest or streak help. Local replies use built-in workout guidance.')}</p>
      {cloud&&<label className="auto-language"><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/> {t("Match my message language")}</label>}
      {messages.map(({content,role},i)=><div key={i} className={'bubble '+role}>
        {role==='user'?<div style={{whiteSpace:'pre-wrap'}}>{content}</div>:<Answer text={content}/>}
        {role==='assistant'&&cloud&&<ReplyTools {...messages[i]}/>}
        {role==='assistant'&&cloud&&messages[i].language&&i===messages.length-1&&i>0&&
          <StyleMatch text={messages[i-1].content} plan={plan} apply={apply}/>}
      </div>)}
      {suggestion&&<button className="primary" onClick={()=>apply(suggestion)}>{t('Review this plan')} →</button>}
      {loading&&<p className="eyebrow"><AudioLines/> {t("Thinking…")}</p>}
      {error&&<p role="alert" className="notice">{t(error)}</p>}
      <div ref={end}/>
    </section>
    {!messages.length&&<div className="samples">{tips.map(q=><button key={q} disabled={loading} onClick={()=>void send(q)}>{q}</button>)}</div>}
    <form className="ask" onSubmit={e=>{e.preventDefault();void send(question)}}>
      <textarea aria-label={t("Question")} placeholder={t("Ask about your plan…")} maxLength={900} disabled={loading} rows={2} value={question}
        onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>{
          if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send(question)}
        }}/>
      <div className="ask-actions">
        {cloud&&<Dictate onText={setQuestion} disabled={loading}/>}
        <button type="submit" className="icon-btn bright" aria-label={t("Send")} disabled={loading||!question.trim()}>{loading?<LoaderCircle className="animate-spin"/>:<Send size={17}/>}</button>
      </div>
    </form>
    <p className="fine">{cloud?t('Sarvam receives submitted recordings, messages and plan context.')+' ':''}{t("General fitness only. Stop if you feel pain.")}</p>
  </main>
}
