export const languages = ['English','मराठी','हिन्दी','தமிழ்','తెలుగు','বাংলা','ಕನ್ನಡ','മലയാളം','ગુજરાતી','ਪੰਜਾਬੀ','ଓଡ଼ିଆ']
export const languageNames = ['English','Marathi','Hindi','Tamil','Telugu','Bengali','Kannada','Malayalam','Gujarati','Punjabi','Odia']

// Each cue can run without a connection in English, Marathi and Hindi.
const cues = {
  roll: ['Shoulder rolls', 'Relax your arms. Circle your shoulders slowly, then reverse.',
    'खांदे सैल सोडा. हळूच गोल फिरवा, मग उलट दिशेने फिरवा.',
    'कंधे ढीले रखें। धीरे से गोल घुमाएँ, फिर दिशा बदलें।'],
  reach: ['Side reaches', 'Reach one arm gently overhead. Return to center and switch sides.',
    'एक हात हळूच वर न्या. पुन्हा सरळ व्हा आणि बाजू बदला.',
    'एक हाथ धीरे से ऊपर ले जाएँ। सीधे हों और दूसरी ओर दोहराएँ।'],
  heel: ['Heel raises', 'Stand close to a wall. Lift both heels slowly and lower with control.',
    'भिंतीजवळ उभे राहा. दोन्ही टाचा सावकाश वर उचला आणि खाली ठेवा.',
    'दीवार के पास खड़े हों। दोनों एड़ियाँ धीरे उठाएँ और वापस नीचे रखें।'],
  tap: ['Side taps', 'Keep one foot planted. Tap the other foot out and back, then alternate.',
    'एक पाय स्थिर ठेवा. दुसरा पाय बाजूला नेऊन परत आणा. पाय बदला.',
    'एक पैर टिकाकर रखें। दूसरा पैर बगल में ले जाकर वापस लाएँ। पैर बदलें।'],
  wall: ['Wall push-ups', 'Place your palms against a stable wall at chest height. Bend your elbows slightly, then press back.',
    'छातीच्या उंचीवर तळहात भिंतीवर ठेवा. कोपर थोडे वाकवा आणि पुन्हा सरळ करा.',
    'हथेलियाँ छाती की ऊँचाई पर दीवार पर रखें। कोहनी थोड़ी मोड़ें और फिर सीधी करें।'],
  sit: ['Mini squats', 'Feet comfortably apart. Move your hips back a little, then stand tall.',
    'पायांत थोडे अंतर ठेवा. कंबर थोडी मागे न्या आणि पुन्हा सरळ उभे राहा.',
    'पैरों के बीच थोड़ी दूरी रखें। कूल्हे थोड़े पीछे ले जाएँ और फिर सीधे खड़े हों।'],
  march: ['March in place', 'Take small steps in place. Let your arms swing naturally.',
    'जागेवरच लहान पावले टाका. हात सहज हलू द्या.',
    'जगह पर छोटे कदम लें। हाथों को आराम से हिलने दें।'],
  box: ['Shadow punches', 'Stand relaxed. Slowly reach forward with alternate fists without locking your elbows.',
    'आरामात उभे राहा. कोपर पूर्ण ताठ न करता एकेक हात पुढे न्या.',
    'आराम से खड़े हों। कोहनी पूरी तरह सीधी किए बिना बारी-बारी से हाथ आगे बढ़ाएँ।'],
  ankles: ['Seated ankle pumps', 'Sit on a stable chair. Keep heels down, lift your toes, then lower.',
    'स्थिर खुर्चीवर बसा. टाचा जमिनीवर ठेवून पंजे उचला आणि खाली ठेवा.',
    'मज़बूत कुर्सी पर बैठें। एड़ियाँ ज़मीन पर रखें और पंजे ऊपर नीचे करें।'],
  seated: ['Seated marches', 'Stay seated. Lift one foot slightly, set it down, then switch.',
    'बसूनच एक पाय थोडा उचला, खाली ठेवा आणि दुसरा पाय उचला.',
    'बैठे हुए एक पैर थोड़ा उठाएँ, नीचे रखें और फिर दूसरा पैर उठाएँ।'],
  wrist: ['Wrist circles', 'Relax your hands and draw small circles with your wrists. Change direction halfway.',
    'हात सैल सोडा आणि मनगटे हळूच गोल फिरवा. मग दिशा बदला.',
    'हाथ ढीले छोड़ें और कलाइयाँ धीरे घुमाएँ। फिर दिशा बदलें।'],
  rest: ['Rest', 'Take a break. Breathe normally and get ready for the next move.',
    'थोडा आराम करा. सहज श्वास घ्या आणि पुढच्या हालचालीसाठी तयार व्हा.',
    'थोड़ा आराम करें। सामान्य साँस लें और अगली गतिविधि के लिए तैयार हों।'],
} as const
export type Move = keyof typeof cues
export type Mode = 'quiet'|'desk'|'strength'|'cardio'
export type Plan = {minutes:number; mode:Mode; gentle:boolean}
export const modes:Record<Mode,{name:string; note:string; moves:Move[]}> = {
  quiet: {name:'Quiet cardio',note:'Small space · No jumping',moves:['roll','tap','reach','heel','sit','tap']},
  desk: {name:'Chair reset',note:'Seated · Stable chair',moves:['roll','ankles','wrist','seated','reach']},
  strength: {name:'Wall strength',note:'Bodyweight · Stable wall',moves:['roll','wall','sit','heel','reach','wall']},
  cardio: {name:'Energy boost',note:'Standing · No equipment',moves:['march','tap','box','march','reach','tap']},
}
export const modeKeys = Object.keys(modes) as Mode[]
export function cue(move:Move, language='English') {
  const [name,en,mr,hi]=cues[move]
  return {name, text:language==='Marathi'?mr:language==='Hindi'?hi:en}
}
export function movesFor(plan:Plan) {
  const moves=modes[plan.mode].moves
  return Array.from({length:plan.minutes},(_,i)=>moves[i%moves.length])
}
export function clock(seconds:number) {
  return [Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':')
}
export function phase(plan:Plan, seconds:number) {
  const work=plan.gentle?30:40
  const index=Math.floor(seconds/60)
  const within=seconds%60
  const resting=within>=work
  const length=resting?60-work:work
  return {index, resting, length, remaining: (resting?60:work)-within, done:index>=plan.minutes}
}

export function caution(text:string) {
  return /\b(pain|hurt|injured|injury|dizzy|dizziness|faint|fever|chakkar|dard|dukhta)\b|दुखत|दुखापत|दर्द|चक्कर|चोट|वेदना|बुखार|ताप आहे/i.test(text)
}
export function localRequest(input:string, defaults:Plan) {
  const text=input.trim().toLowerCase().replace(/[०-९]/g,n=>String(n.charCodeAt(0)-2406))
  const words:Record<string,number>={one:1,two:2,three:3,five:5,eight:8,ten:10,fifteen:15,twenty:20,thirty:30,एक:1,दोन:2,दो:2,तीन:3,आठ:8,पाच:5,पाँच:5,पांच:5,दहा:10,दस:10,पंधरा:15,पंद्रह:15,वीस:20,बीस:20,तीस:30,pach:5,paanch:5}
  const unit=text.match(/([\p{L}\p{M}\d]+)\s*[- ]?(?:(?:quiet|seated|gentle)\s+)?(?:min|मिन|मि\.)/u)?.[1]
  const n=unit ? Number(unit)||words[unit] : undefined
  const mode=/chair|seated|desk|खुर्ची|कुर्सी|बसून|बैठ/.test(text)?'desk'
    :/quiet|silent|hostel|jump|no noise|शांत|उड्या|उडी|आवाज|शोर|कूद/.test(text)?'quiet'
    :/strength|muscle|wall|ताकद|शक्ति/.test(text)?'strength'
    :/cardio|energ|active|कार्डिओ|कार्डियो/.test(text)?'cardio':undefined
  const easy=/easy|gentle|tired|slow|low energy|थक|दमलो|हलका|हल्का|हळू|आराम/.test(text)
  return {
    matched:Boolean(n||mode||easy),
    plan:{minutes:n?Math.min(30,n):defaults.minutes,mode:mode??defaults.mode,gentle:easy||defaults.gentle},
  }
}
