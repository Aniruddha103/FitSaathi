import {messages} from './messages.ts'
import {caution, cue, localRequest, modes, movesFor, type Plan} from './exercises.ts'

export function localCoach(question:string, plan:Plan, language:string){
  const q=question.toLowerCase().trim()
  const lang=language==='Marathi'?1:language==='Hindi'?2:0
  const label=(key:string)=>messages[key]?.[lang-1]??key
  function say(en:string,mr:string,hi:string){return [en,mr,hi][lang]}
  if(/^(hi|hello|hey|नमस्कार|नमस्ते)[!. ]*$/.test(q))return {reply:say(
    'Hi! You have a **'+plan.minutes+' minute** session ready. Want a quiet workout or a seated break? Tell me how much time you have and where you are.',
    'नमस्कार! आज तुम्हाला किती वेळ आहे? आपण शांत व्यायाम करू शकतो किंवा खुर्चीवर बसून हालचाली करू शकतो.',
    'नमस्ते! आज आपके पास कितना समय है? हम शांत व्यायाम कर सकते हैं या कुर्सी पर बैठकर शुरुआत कर सकते हैं।')}
  if(caution(q))return {reply:say('Pause your workout and seek qualified medical guidance.','व्यायाम थांबवा आणि वैद्यकीय सल्ला घ्या.','व्यायाम रोकें और चिकित्सकीय सलाह लें।')}
  if(/streak|progress|history|प्रगती|प्रगति/.test(q))return {reply:say(
    'Rate the session when you finish to save it. Each day counts once toward your streak. Open Progress to see your history.',
    'शेवटी व्यायाम कसा वाटला ते निवडा. प्रत्येक दिवस एकदाच मोजला जातो. इतिहासासाठी प्रगती उघडा.',
    'अंत में बताइए कि सत्र कैसा लगा। हर दिन एक बार गिना जाता है। इतिहास के लिए प्रगति खोलें।')}
  if(/more rest|breaks|longer rest|विश्रांती|ज्यादा आराम/.test(q))return {
    reply:say('Gentle gives you 30 seconds of movement and 30 seconds of rest each minute.','सौम्य गतीने दर मिनिटाला ३० सेकंद हालचाल आणि ३० सेकंद विश्रांती मिळते.','हल्की गति में हर मिनट ३० सेकंड गतिविधि और ३० सेकंड आराम मिलता है।'),
    plan:{...plan,gentle:true}}
  const {matched,plan:next}=localRequest(q,plan)
  if(matched||/plan|workout|exercise|routine|session|व्यायाम|कसरत/.test(q)){
    const moves=[...new Set(movesFor(next))].slice(0,3)
    const guide=moves.map((m,i)=>{
      const move=cue(m,language)
      return (i+1)+'. **'+label(move.name)+'** — '+move.text
    }).join('\n')
    const title=label(modes[next.mode].name)+' · '+next.minutes+' '+label('min')
    const rest=next.gentle?30:20
    const timing=say(`Move for ${60-rest}s, rest for ${rest}s.`,`${60-rest} सेकंद हालचाल, ${rest} सेकंद विश्रांती.`,`${60-rest} सेकंड गतिविधि, ${rest} सेकंड आराम।`)
    return {reply:'**'+title+'**\n\n'+timing+'\n\n'+'## '+say('Start here','इथून सुरुवात करा','यहाँ से शुरू करें')+'\n'+guide+'\n\n'+say('Review the full timeline below. Use Gentle for longer breaks or Swap move to change an exercise.','पूर्ण वेळापत्रक पाहा. जास्त विश्रांतीसाठी सौम्य गती निवडा.','पूरा क्रम देखें। अधिक आराम के लिए हल्की गति चुनें।'),plan:next}
  }
  return {reply:say(
    'I’m using local workout rules. Try “5 quiet minutes”, “chair workout”, “more rest” or “show my plan”. Full chat will return when Sarvam connects.',
    'स्थानिक मार्गदर्शन सुरू आहे. “पाच मिनिटे, आवाज नको”, “खुर्चीवर व्यायाम” किंवा “विश्रांती” असे विचारा. AI साठी Sarvam की आवश्यक आहे.',
    'स्थानीय मार्गदर्शन चालू है। “पाँच मिनट शांत व्यायाम”, “कुर्सी पर व्यायाम” या “ज्यादा आराम” लिखें। AI के लिए Sarvam की चाहिए।')}
}
