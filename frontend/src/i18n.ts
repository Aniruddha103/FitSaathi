import {createContext,useContext,useEffect} from 'react'
import {languages,languageNames} from './exercises.ts'
import {messages} from './messages.ts'

const codes=['en','mr','hi','ta','te','bn','kn','ml','gu','pa','or']
export const Locale=createContext('English')
export function initialLanguage(){
  try{
    const saved=localStorage.getItem('fit-ui')
    if(saved&&languageNames.includes(saved))return saved
  }catch{/* private browsing */}
  return 'English'
}
export function translator(language:string){
  const index=Math.max(0,languageNames.indexOf(language))
  const code=codes[index]
  function t(key:string):string{
    if(!index||!key)return key
    const result=messages[key]?.[index-1]
    if(result)return result
    const i=languageNames.indexOf(key)
    if(i>=0)return languages[i]
    const day=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(key)
    if(day>=0)return new Date(2024,0,1+day).toLocaleDateString(code+'-IN',{weekday:'short'})
    if(/^\d+ minutes?$/.test(key))return key.split(' ')[0]+' '+t('min')
    if(key.includes(' · ')&&key.includes(' rest per minute'))return key.split(' · ').map(s=>t(s).replace(/ min$/,' '+t('min')).replace('s rest per minute',' '+t('sec')+' '+t('Rest')+' / '+t('min'))).join(' · ')
    if(key.startsWith('Check “'))return t('Check')+' · 09:00–10:00'
    return key
  }
  return Object.assign(t,{code,language,pace:(work:number)=>index?
    work+' '+t('sec')+' '+t('move')+' · '+(60-work)+' '+t('sec')+' '+t('Rest'):work+'s move · '+(60-work)+'s rest'})
}
export function useText(){return translator(useContext(Locale))}
export function useLanguage(language:string,persist=true){
  const t=translator(language)
  useEffect(()=>{
    const previous=document.documentElement.lang
    document.documentElement.lang=t.code
    if(persist)try{localStorage.setItem('fit-ui',language)}catch{/* storage disabled */}
    return ()=>{document.documentElement.lang=previous}
  },[language,t.code,persist])
  return t
}
export function cleanAnswer(value:string){
  return value.replace(/^\s*(?:\*{0,2}(?:hey|hello|hi)[!,.:\s👋]*\*{0,2})?\s*\*{0,2}(?:i['’]?m|i am|this is)\s+\*{0,2}fit\s*saathi\b\**(?:,\s*your\s+(?:ai\s+)?fitness coach)?[.!,:—\s👋]*/iu,'').trim()
}
