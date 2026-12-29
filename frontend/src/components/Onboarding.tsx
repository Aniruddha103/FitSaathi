import {useText,Locale,useLanguage} from '../i18n'
import {useState,type ReactNode} from 'react'
import {
  ArrowLeft,ArrowRight,BriefcaseBusiness,CalendarDays,Check,Clock3,Coffee,
  GraduationCap,House,Settings2,Sun,UserRound,
} from 'lucide-react'
import {languageNames,languages,modeKeys,modes} from '../exercises'
import {
  defaultProfile,preferredPlan,routineFor,routineKeys,routines,sessionSummary,
  type FitnessProfile,type Routine,
} from '../preferences'

export type {FitnessProfile} from '../preferences'

const icons={flexible:CalendarDays,home:House,work:BriefcaseBusiness,student:GraduationCap,shift:Clock3,retired:Sun}
const goals=['General Fitness','Build Strength','Muscle Gain','Weight Loss']
const equipmentOptions=['No equipment','Dumbbells','Resistance bands','Gym access']
const durations=['3 minutes','5 minutes','10 minutes','15 minutes','20 minutes','30 minutes']
const levels=['Beginner','Intermediate','Advanced']

function Choices({title,options,value,onChange}:{title:string;options:string[];value:string;onChange:(v:string)=>void}){
  const t=useText()
  return <fieldset className="pref-group">
    <legend>{t(title)}</legend>
    <div className="pref-options">{options.map(o=>
      <button type="button" key={o} aria-pressed={value===o} onClick={()=>onChange(o)}>{t(o)}</button>)}</div>
  </fieldset>
}

function RoutinePicker({value,onChange}:{value:Routine;onChange:(v:Routine)=>void}){
  const t=useText()
  return <fieldset className="pref-group">
    <legend>{t("What does a typical day look like?")}</legend>
    <div className="routines">
      {routineKeys.map(key=>{
        const Icon=icons[key]
        return <button type="button" key={key} aria-pressed={value===key} onClick={()=>onChange(key)}>
          <Icon size={18}/>{t(routines[key].label)}{value===key&&<Check size={16}/>}
        </button>
      })}
    </div>
    <p className="muted" aria-live="polite">{t(routines[value].hint)}</p>
  </fieldset>
}

interface Props {
  initial?:FitnessProfile
  onComplete:(profile:FitnessProfile)=>void
  onCancel?:()=>void
  children?:ReactNode
}
export default function Onboarding({initial,onComplete,onCancel,children}:Props){
  const editing=!!onCancel
  const [step,setStep]=useState(1)
  const [draft,setDraft]=useState<FitnessProfile>(()=>({...defaultProfile,...initial,routine:routineFor(initial??defaultProfile)}))
  const t=useLanguage(draft.language,!editing)
  function change(update:Partial<FitnessProfile>){
    setDraft(p=>({...p,...update}))
  }
  function toggle(item:string){
    const next=item==='No equipment'?[item]:draft.equipment.includes(item)?
      draft.equipment.filter(x=>x!==item):[...draft.equipment.filter(x=>x!=='No equipment'),item]
    change({equipment:next.length?next:['No equipment']})
  }
  function showStep(next:number){
    setStep(next)
    window.scrollTo(0,0)
  }
  const plan=preferredPlan(draft)
  const input=(key:'age'|'height'|'weight',label:string,min:number,max:number)=>
    <label>{t(label)}<input type="number" min={min} max={max} step={key==='weight'?0.1:1}
      value={draft[key]} onChange={e=>change({[key]:e.target.value})}/></label>
  return <Locale.Provider value={draft.language}><main lang={t.code} className="app frame preferences">
    <header className="row">
      {editing?<button className="back-home" onClick={onCancel}><ArrowLeft size={17}/>{t("Today")}</button>:
        <strong>FitSaathi<span>.</span></strong>}
      <div className="eyebrow">{editing?<><Settings2 size={16}/> {t("Preferences")}</>:t('Step')+' '+step+(t.code==='en'?' of ':' / ')+'2'}</div>
    </header>
    {!editing&&<div className="meter"><i style={{width:step*50+'%'}}/></div>}
    <h1>{editing?t('My profile'):step===1?t('Make it fit your day.'):t('Set your starting pace.')}</h1>
    <p className="muted">{editing?t('Change any setting, then save to update your plan.'):
      step===1?t('Your routine shapes the planner, examples and coaching. You can change it anytime.'):
      t('Choose a weekly rhythm. You can adjust each session before you start.')}</p>
    <form onSubmit={e=>{
      e.preventDefault()
      if(!draft.name.trim())return
      if(step===1&&!editing){showStep(2);return}
      onComplete({...draft,name:draft.name.trim()})
    }}>
      {(editing||step===1)&&<section className="paper">
        <h2><UserRound size={19}/>{t("Your day")}</h2>
        <div className="pref-fields">
          <label>{t("Your name")}<input autoComplete="given-name" required maxLength={32} placeholder={t("First name")}
            value={draft.name} onChange={e=>change({name:e.target.value})}/></label>
          <label>{t("Coach language")}<select value={draft.language} onChange={e=>change({language:e.target.value})}>
            {languageNames.map((name,i)=><option value={name} key={name}>{languages[i]}</option>)}
          </select></label>
        </div>
        <RoutinePicker value={routineFor(draft)} onChange={routine=>change({routine})}/>
        <details className="measurements" open={editing||undefined}>
          <summary>{t("Age & measurements")} <span>{t("Optional")}</span></summary>
          <p className="muted">{t("These details sync to your account. They aren’t automatically shared with the coach.")}</p>
          <div className="pref-fields measurements-grid">
            {input('age','Age',13,100)}{input('height','Height (cm)',50,250)}{input('weight','Weight (kg)',20,350)}
          </div>
        </details>
      </section>}
      {(editing||step===2)&&<>
        <section className="paper">
          <h2><CalendarDays size={19}/>{t("Your week")}</h2>
          <Choices title={t("Fitness goal")} value={draft.goal} options={goals} onChange={goal=>change({goal})}/>
          <div className="pref-fields">
            <label>{t("Experience")}<select value={draft.level} onChange={e=>change({level:e.target.value})}>
              {levels.map(v=><option key={v} value={v}>{t(v)}</option>)}
            </select></label>
            <label>{t("Workout duration")}<select value={draft.duration} onChange={e=>change({duration:e.target.value})}>
              {Array.from(new Set([...durations,draft.duration])).map(v=><option key={v} value={v}>{t(v)}</option>)}
            </select></label>
          </div>
          <Choices title={t("Workout days per week")} value={String(draft.days)} options={['1','2','3','4','5','6','7']} onChange={n=>change({days:Number(n)})}/>
        </section>
        <section className="paper">
          <h2><Coffee size={19}/>{t("How you like to move")}</h2>
          <div className="pref-fields">
            <label>{t("Preferred style")}<select value={draft.style} onChange={e=>change({style:e.target.value as FitnessProfile['style']})}>
              <option value="auto">{t("Based on my goal")}</option>
              {modeKeys.map(m=><option key={m} value={m}>{t(modes[m].name)}</option>)}
            </select></label>
            <label>{t("Workout pace")}<select value={draft.pace} onChange={e=>change({pace:e.target.value as FitnessProfile['pace']})}>
              <option value="standard">{t.pace(40)}</option>
              <option value="gentle">{t.pace(30)}</option>
            </select></label>
          </div>
          <fieldset className="pref-group">
            <legend>{t("Available equipment")}</legend>
            <div className="pref-options">{equipmentOptions.map(e=>
              <button type="button" key={e} aria-pressed={draft.equipment.includes(e)} onClick={()=>toggle(e)}>{t(e)}</button>)}</div>
            <p className="muted">{t("All four guided routines use bodyweight. A chair or wall may be needed.")}</p>
          </fieldset>
          <div className="pref-preview" aria-live="polite"><strong>{t("Your usual plan")}</strong>
            <p>{t(sessionSummary(plan))}</p><small>{t(modes[plan.mode].note)}</small>
          </div>
        </section>
      </>}
      <div className="pref-actions">
        {editing?<button type="button" className="secondary" onClick={onCancel}>{t("Cancel")}</button>:
          step===2&&<button type="button" className="secondary" onClick={()=>showStep(1)}><ArrowLeft size={16}/>{t("Back")}</button>}
        <button className="primary" disabled={!draft.name.trim()} type="submit">
          {editing?t('Save changes'):step===1?t('Continue'):t('Create my profile')}<ArrowRight size={17}/>
        </button>
      </div>
    </form>
    {children}
  </main></Locale.Provider>
}
