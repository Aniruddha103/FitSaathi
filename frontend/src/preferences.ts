import {modeKeys, modes, type Mode, type Plan} from './exercises.ts'
import {sample} from './breaks.ts'
import type {Entry} from './training.ts'

export type FitnessProfile = {
  name:string
  age:string
  height:string
  weight:string
  goal:string
  level:string
  equipment:string[]
  days:number
  duration:string
  language:string
  routine?:Routine
  style?:'auto'|Mode
  pace?:'standard'|'gentle'
}

export const defaultProfile:FitnessProfile={
  name:'',age:'',height:'',weight:'',goal:'General Fitness',level:'Beginner',
  equipment:['No equipment'],days:3,duration:'5 minutes',language:'English',
  routine:'flexible',style:'auto',pace:'standard',
}

export const routines={
  flexible:{
    label:'Flexible day',title:'Find a free moment',hint:'Fit a session between the things on your calendar.',
    example:'I have five quiet minutes before I head out.',
    times:'08:00-09:30\n09:45-11:00\n11:10-12:00',buffer:2,
    quiet:'Quiet moment',chair:'Seated break',coach:'Give me a quick workout for a busy day.',
  },
  home:{
    label:'Home & family',title:'A break at home',hint:'Find time to move between chores, errands and family plans.',
    example:'Five quiet minutes at home. No jumping.',
    times:'07:00-08:30\n08:42-10:30\n10:45-12:00',buffer:1,
    quiet:'Quiet at home',chair:'Chair break',coach:'Plan a quiet workout at home without equipment.',
  },
  work:{
    label:'Workday',title:'Between meetings',hint:'Use a gap between calls or blocks of focused work.',
    example:'Three seated minutes before my next call.',
    times:'09:00-10:15\n10:25-11:30\n11:45-12:30',buffer:2,
    quiet:'Office quiet',chair:'Desk break',coach:'Can I do a seated workout at my desk between calls?',
  },
  student:{
    label:'Student',title:'Between classes',hint:'Find space in your timetable and leave time to change rooms.',
    example:'Just five minutes. My roommate is asleep. No jumping.',
    times:sample,buffer:2,
    quiet:'Hostel',chair:'Study break',coach:'Can I do a quiet workout in my hostel?',
  },
  shift:{
    label:'Shift work',title:'On a shift break',hint:'Fit a short session between work blocks on the same day.',
    example:'A three-minute seated break during my shift.',
    times:'13:00-15:00\n15:15-18:00\n18:20-21:00',buffer:3,
    quiet:'Small space',chair:'Shift break',coach:'Suggest a short seated workout for my shift break.',
  },
  retired:{
    label:'Retired',title:'Time for yourself',hint:'Plan a session around outings, appointments and hobbies.',
    example:'Five minutes of gentle movement before my walk.',
    times:'07:30-08:30\n08:50-10:00\n10:15-11:30',buffer:2,
    quiet:'Quiet start',chair:'Seated break',coach:'Give me a gentle workout I can do at home.',
  },
}
export type Routine=keyof typeof routines
export const routineKeys=Object.keys(routines) as Routine[]

// Never infer someone's occupation, schedule or ability from their age.
export function routineFor(p:Pick<FitnessProfile,'routine'>):Routine{
  return p.routine && routineKeys.includes(p.routine)?p.routine:'flexible'
}

export function preferredPlan(p:FitnessProfile,last?:Entry):Plan{
  const mode=p.style&&p.style!=='auto'&&modeKeys.includes(p.style)?p.style:
    ['Build Strength','Muscle Gain'].includes(p.goal)?'strength':
    p.goal==='Weight Loss'?'cardio':'quiet'
  return {mode,minutes:Math.max(1,Math.min(30,parseInt(p.duration,10)||5)),
    gentle:p.pace==='gentle'||last?.effort==='hard'}
}

export function sessionSummary(plan:Plan){
  return modes[plan.mode].name+' · '+plan.minutes+' min · '+(plan.gentle?'30s':'20s')+' rest per minute'
}

export function coachContext(p:FitnessProfile,plan:Plan){
  const routine=routines[routineFor(p)]
  return sessionSummary(plan)+'. Daily routine: '+routine.label+'. '+p.days+' days/week.'
}

// Preset requests have an English equivalent for the local rules engine.
// Free text still goes to the intent service in its original language.
const prompts:Record<string,string[]>={
  English:['Five quiet minutes, no jumping.','Three minutes of gentle seated movement.','I’m tired. Give me an easy 8 minute cardio session.'],
  Marathi:['फक्त पाच मिनिटे आहेत. आवाज नको, उड्या नकोत.','खुर्चीवर बसून तीन मिनिटे हलका व्यायाम करायचा आहे.','आज थकवा जाणवतोय. आठ मिनिटे हलका कार्डिओ हवा आहे.'],
  Hindi:['सिर्फ पाँच मिनट हैं। बिना शोर और बिना कूदे व्यायाम करना है।','कुर्सी पर बैठकर तीन मिनट हल्का व्यायाम करना है।','आज थकान है। आठ मिनट हल्का कार्डियो करना है।'],
  Tamil:['குதிக்காமல், சத்தமின்றி 5 நிமிடம் உடற்பயிற்சி செய்ய வேண்டும்.','நாற்காலியில் அமர்ந்து 3 நிமிடம் மெதுவாகப் பயிற்சி செய்ய வேண்டும்.','சோர்வாக இருக்கிறது. 8 நிமிடம் எளிய கார்டியோ பயிற்சி வேண்டும்.'],
  Telugu:['దూకకుండా, శబ్దం లేకుండా 5 నిమిషాలు వ్యాయామం చేయాలి.','కుర్చీలో కూర్చుని 3 నిమిషాలు తేలికగా వ్యాయామం చేయాలి.','అలసటగా ఉంది. 8 నిమిషాల తేలికపాటి కార్డియో కావాలి.'],
  Bengali:['লাফ না দিয়ে নিঃশব্দে ৫ মিনিট ব্যায়াম করতে চাই।','চেয়ারে বসে ৩ মিনিট হালকা ব্যায়াম করতে চাই।','ক্লান্ত লাগছে। ৮ মিনিট হালকা কার্ডিও করতে চাই।'],
  Kannada:['ಜಿಗಿಯದೆ, ಸದ್ದು ಮಾಡದೆ 5 ನಿಮಿಷ ವ್ಯಾಯಾಮ ಮಾಡಬೇಕು.','ಕುರ್ಚಿಯಲ್ಲಿ ಕುಳಿತು 3 ನಿಮಿಷ ಹಗುರವಾದ ವ್ಯಾಯಾಮ ಮಾಡಬೇಕು.','ದಣಿವಾಗಿದೆ. 8 ನಿಮಿಷ ಹಗುರವಾದ ಕಾರ್ಡಿಯೋ ಬೇಕು.'],
  Malayalam:['ചാടാതെ, ശബ്ദമുണ്ടാക്കാതെ 5 മിനിറ്റ് വ്യായാമം ചെയ്യണം.','കസേരയിൽ ഇരുന്ന് 3 മിനിറ്റ് ലളിതമായ വ്യായാമം ചെയ്യണം.','ക്ഷീണമുണ്ട്. 8 മിനിറ്റ് ലളിതമായ കാർഡിയോ വേണം.'],
  Gujarati:['કૂદ્યા વગર શાંતિથી ૫ મિનિટ કસરત કરવી છે.','ખુરશી પર બેસીને ૩ મિનિટ હળવી કસરત કરવી છે.','થાક લાગ્યો છે. ૮ મિનિટ હળવો કાર્ડિયો કરવો છે.'],
  Punjabi:['ਬਿਨਾਂ ਛਾਲਾਂ ਮਾਰੇ ਚੁੱਪਚਾਪ 5 ਮਿੰਟ ਕਸਰਤ ਕਰਨੀ ਹੈ।','ਕੁਰਸੀ ਉੱਤੇ ਬੈਠ ਕੇ 3 ਮਿੰਟ ਹਲਕੀ ਕਸਰਤ ਕਰਨੀ ਹੈ।','ਥਕਾਵਟ ਹੈ। 8 ਮਿੰਟ ਹਲਕਾ ਕਾਰਡੀਓ ਕਰਨਾ ਹੈ।'],
  Odia:['ନ ଡେଇଁ ଶବ୍ଦ ନ କରି ୫ ମିନିଟ୍ ବ୍ୟାୟାମ କରିବାକୁ ଚାହୁଁଛି।','ଚେୟାରରେ ବସି ୩ ମିନିଟ୍ ହାଲୁକା ବ୍ୟାୟାମ କରିବାକୁ ଚାହୁଁଛି।','ଥକା ଲାଗୁଛି। ୮ ମିନିଟ୍ ହାଲୁକା କାର୍ଡିଓ କରିବାକୁ ଚାହୁଁଛି।'],
}

export function examplesFor(p:FitnessProfile){
  const r=routines[routineFor(p)]
  const texts=Object.hasOwn(prompts,p.language)?prompts[p.language]:prompts.English
  return [r.quiet,r.chair,'Low energy'].map((label,i)=>({label,text:texts[i],local:prompts.English[i]}))
}
