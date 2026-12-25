
import { useState, useEffect } from 'react'
import WorkoutPlan from './components/WorkoutPlan'
import AICoach from './components/AICoach'
import Onboarding, { type FitnessProfile } from './components/Onboarding'
import {
  Activity, ArrowUpRight, Bell, CalendarDays, ChevronRight,
  Clock3, Dumbbell, Flame, HeartPulse, Home, Menu,
  MessageCircle, Play, Settings, Target, TrendingUp,
  UserRound, X, Zap
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis
} from 'recharts'

const activityData = [
  { day: 'Mon', minutes: 30 },
  { day: 'Tue', minutes: 45 },
  { day: 'Wed', minutes: 20 },
  { day: 'Thu', minutes: 55 },
  { day: 'Fri', minutes: 40 },
  { day: 'Sat', minutes: 65 },
  { day: 'Sun', minutes: 35 },
]

const workouts = [
  { name: 'Upper Body Strength', type: 'Strength', time: '25 min', level: 'Beginner', icon: Dumbbell },
  { name: 'Morning Cardio', type: 'Cardio', time: '15 min', level: 'Easy', icon: HeartPulse },
  { name: 'Full Body Mobility', type: 'Recovery', time: '12 min', level: 'Easy', icon: Activity },
]

const navItems = [
  { name: 'Overview', icon: Home },
  { name: 'My Workouts', icon: Dumbbell },
  { name: 'Progress', icon: TrendingUp },
  { name: 'AI Coach', icon: MessageCircle },
]

function App() {
  

const [active, setActive] = useState('Overview')
  const [started, setStarted] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const [showAICoach, setShowAICoach] = useState(false)
  const [showWorkoutPlan, setShowWorkoutPlan] = useState(false)
  const [showWorkoutSession, setShowWorkoutSession] = useState(false)
  
  useEffect(() => {
  // Create an initial FitSaathi history entry
  window.history.pushState({ fitsaathi: true }, '', window.location.href)

  const handlePopState = () => {
    // Return to the dashboard when browser Back is pressed
    setShowWorkoutPlan(false)
    setShowWorkoutSession(false)
    setShowAICoach(false)
    setActive('Overview')

    // Keep the user inside FitSaathi
    window.history.pushState(
      { fitsaathi: true },
      '',
      window.location.href
    )
  }

  window.addEventListener('popstate', handlePopState)

  return () => {
    window.removeEventListener('popstate', handlePopState)
  }
}, [])

  const [profile, setProfile] = useState<FitnessProfile | null>(() => {
    try {
      const savedProfile = localStorage.getItem('fitsaathi_profile')
      return savedProfile
        ? JSON.parse(savedProfile) as FitnessProfile
        : null
    } catch {
      return null
    }
  })

  // Onboarding
  if (!profile) {
    return (
      <Onboarding
        onComplete={(data) => {
          localStorage.setItem('fitsaathi_profile', JSON.stringify(data))
          setProfile(data)
        }}
      />
    )
  }

  // Workout Plan
  if (showWorkoutPlan) {
    return (
      <WorkoutPlan
        profile={profile}
        onBack={() => {
          setShowWorkoutPlan(false)
          setActive('Overview')
        }}
        onStartWorkout={() => {
          setShowWorkoutPlan(false)
          setShowWorkoutSession(true)
        }}
      />
    )
  }

  // Workout Session
  if (showWorkoutSession) {
    return (
      <div className="min-h-screen bg-vyam-bg text-white flex flex-col items-center justify-center p-6">
        <h1 className="text-3xl font-bold mb-3">Workout Session</h1>
        <p className="text-vyam-muted mb-6">
          Your workout session will be built next.
        </p>
        <button
          onClick={() => {
            setShowWorkoutSession(false)
            setShowWorkoutPlan(true)
          }}
          className="bg-vyam-lime text-black px-5 py-3 rounded-xl font-semibold"
        >
          Back to Workout Plan
        </button>
      </div>
    )
  }

  // AI Coach
  if (showAICoach) {
    return (
      <AICoach
        profile={profile}
        onBack={() => {
          setShowAICoach(false)
          setActive('Overview')
        }}
      />

      
    )

    

}
  return (
    <div className="min-h-screen bg-vyam-bg text-white">
      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside className={`${menuOpen ? 'translate-x-0' : '-translate-x-full'} fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/10 bg-[#0c120e] p-6 transition-transform duration-300 md:static md:translate-x-0`}>
          <div className="mb-12 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-vyam-lime text-black">
                <Zap size={23} fill="currentColor" />
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight">FitSaathi<span className="text-vyam-lime">.</span></h1>
                <p className="text-[10px] uppercase tracking-[3px] text-vyam-muted">AI FITNESS</p>
              </div>
            </div>
            <button className="md:hidden" onClick={() => setMenuOpen(false)}>
              <X />
            </button>
          </div>

          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-vyam-muted">Workspace</p>
          <nav className="space-y-2">
            {navItems.map(item => {
              const Icon = item.icon
              return (
                <button
                  key={item.name}
                  onClick={() => {
  setActive(item.name)
  setMenuOpen(false)

  if (item.name === 'AI Coach') {
    setShowAICoach(true)
  }

  if (item.name === 'My Workouts') {
    setShowWorkoutPlan(true)
  }
}}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                    active === item.name
                      ? 'bg-vyam-lime font-semibold text-black'
                      : 'text-gray-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon size={19} />
                  {item.name}
                  {item.name === 'AI Coach' && (
                    <span className="ml-auto h-2 w-2 rounded-full bg-vyam-lime" />
                  )}
                </button>
              )
            })}
          </nav>

          <div className="mt-auto">
            <div className="mb-5 rounded-2xl border border-vyam-lime/20 bg-vyam-lime/5 p-4">
              <div className="mb-2 flex items-center gap-2 text-vyam-lime">
                <Flame size={17} />
                <span className="text-sm font-semibold">Stay consistent</span>
              </div>
              <p className="text-xs leading-5 text-gray-400">
                Small steps every day create big changes.
              </p>
            </div>
            <button className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-400 hover:bg-white/5">
              <Settings size={19} /> Settings
            </button>
            <div className="mt-4 flex items-center gap-3 border-t border-white/10 pt-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#27352a]">
                <UserRound size={20} className="text-vyam-lime" />
              </div>
              <div>
                <p className="text-sm font-semibold">{profile.name}</p>
                <p className="text-xs text-vyam-muted">
                  {profile.goal} · {profile.level}
                </p>
              </div>
            </div>
          </div>
        </aside>

        {menuOpen && (
          <button
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-40 bg-black/60 md:hidden"
          />
        )}

        {/* Main content */}
        <main className="min-w-0 flex-1 px-5 py-6 sm:px-8 lg:px-10">

          {/* Header */}
          <header className="mb-9 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button className="md:hidden" onClick={() => setMenuOpen(true)}>
                <Menu />
              </button>
              <div>
                              <p className="text-xs text-vyam-muted">
                YOUR FITNESS JOURNEY
              </p>
              <h2 className="mt-1 text-xl font-bold sm:text-2xl">
                Welcome back, {profile.name}
              </h2>
                <h2 className="mt-1 text-xl font-bold sm:text-2xl">{active}</h2>
              </div>
            </div>
            <button className="rounded-xl border border-white/10 p-3 text-gray-400 hover:bg-white/5">
              <Bell size={19} />
            </button>
          </header>

          {active === 'Overview' ? (
            <>
              {/* Hero */}
              <section className="relative mb-7 overflow-hidden rounded-3xl bg-vyam-lime p-6 text-[#111810] sm:p-9">
                <div className="relative z-10 max-w-lg">
                  <span className="rounded-full bg-black/10 px-3 py-1 text-xs font-semibold">
                    YOUR PERSONAL FITNESS SPACE
                  </span>
                  <h2 className="mt-5 text-3xl font-black leading-tight sm:text-4xl">
                    Build strength.<br />Build consistency.
                  </h2>
                 
<p className="mt-3 max-w-sm text-sm text-black/65">
  Your fitness journey starts with one small step. Let's make today count.
</p>

<div className="mt-6 flex flex-wrap gap-3">

  <button
    onClick={() => setShowWorkoutPlan(true)}
    className="flex items-center gap-2 rounded-xl bg-[#111810] px-5 py-3 text-sm font-bold text-white transition hover:bg-black"
  >
    <Dumbbell size={16} />
    View Workout Plan
  </button>

  <button
    onClick={() => setShowAICoach(true)}
    className="flex items-center gap-2 rounded-xl border border-black/20 px-5 py-3 text-sm font-bold text-black transition hover:bg-black/10"
  >
    <MessageCircle size={16} />
    Talk to AI Coach
  </button>

</div>

                </div>
                <div className="pointer-events-none absolute -right-10 -top-10 h-64 w-64 rounded-full border-[35px] border-black/5 sm:right-10 sm:top-0" />
                <div className="pointer-events-none absolute bottom-[-80px] right-20 h-52 w-52 rounded-full bg-black/5" />
                <Zap className="absolute bottom-5 right-8 h-24 w-24 text-black/10 sm:right-24 sm:h-36 sm:w-36" />
              </section>

              {/* Statistics */}
              <section className="mb-7 grid grid-cols-2 gap-4 xl:grid-cols-4">
                {[
                  { label: 'Active minutes', value: '290', unit: 'min', icon: Clock3, change: '+12%' },
                  { label: 'Workout streak', value: '5', unit: 'days', icon: Flame, change: 'Keep it up' },
                  { label: 'Workouts done', value: '12', unit: 'sessions', icon: Dumbbell, change: '+3 this week' },
                  { label: 'Weekly goal', value: '75', unit: '%', icon: Target, change: '3 of 4 days' },
                ].map(stat => {
                  const Icon = stat.icon
                  return (
                    <div key={stat.label} className="rounded-2xl border border-white/10 bg-vyam-card p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <span className="text-xs text-vyam-muted">{stat.label}</span>
                        <Icon size={18} className="text-vyam-lime" />
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-bold">{stat.value}</span>
                        <span className="text-xs text-vyam-muted">{stat.unit}</span>
                      </div>
                      <p className="mt-2 text-xs text-vyam-lime">{stat.change}</p>
                    </div>
                  )
                })}
              </section>

              {/* Chart and Goal */}
              <section className="mb-7 grid gap-5 lg:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-vyam-card p-5 lg:col-span-2">
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold">Activity overview</h3>
                      <p className="mt-1 text-xs text-vyam-muted">Your weekly workout activity</p>
                    </div>
                    <span className="rounded-lg bg-white/5 px-3 py-2 text-xs text-gray-300">This week</span>
                  </div>
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={activityData}>
                        <defs>
                          <linearGradient id="limeGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#c5f36b" stopOpacity={0.3} />
                            <stop offset="100%" stopColor="#c5f36b" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="#ffffff0d" vertical={false} />
                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#87928a', fontSize: 12 }} />
                        <Tooltip contentStyle={{ background: '#172019', border: '1px solid #344438', borderRadius: 12 }} />
                        <Area type="monotone" dataKey="minutes" stroke="#c5f36b" strokeWidth={3} fill="url(#limeGradient)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-vyam-card p-5">
                  <h3 className="font-bold">Weekly goal</h3>
                  <p className="mt-1 text-xs text-vyam-muted">You're making progress</p>
                  <div className="my-7 flex items-center justify-center">
                    <div className="relative flex h-36 w-36 items-center justify-center rounded-full"
                      style={{ background: 'conic-gradient(#c5f36b 0% 75%, #263029 75% 100%)' }}>
                      <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-vyam-card">
                        <span className="text-3xl font-bold">75%</span>
                        <span className="text-xs text-vyam-muted">completed</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-center text-sm text-gray-300">3 of 4 workout days completed</p>
                  <div className="mt-5 flex items-center justify-center gap-2 text-xs text-vyam-lime">
                    <TrendingUp size={15} /> You're on track
                  </div>
                </div>
              </section>

              {/* Workouts */}
              <section className="mb-8">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold">Recommended for you</h3>
                    <p className="mt-1 text-xs text-vyam-muted">Choose a session for today</p>
                  </div>
                  <button onClick={() => setActive('My Workouts')} className="flex items-center gap-1 text-xs font-semibold text-vyam-lime">
                    View all <ArrowUpRight size={15} />
                  </button>
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {workouts.map(workout => {
                    const Icon = workout.icon
                    return (
                      <div key={workout.name} className="rounded-2xl border border-white/10 bg-vyam-card p-5 transition hover:border-vyam-lime/40">
                        <div className="mb-5 flex items-center justify-between">
                          <div className="rounded-xl bg-vyam-lime/10 p-3 text-vyam-lime">
                            <Icon size={22} />
                          </div>
                          <span className="rounded-full bg-white/5 px-3 py-1 text-[10px] text-gray-400">{workout.level}</span>
                        </div>
                        <h4 className="font-bold">{workout.name}</h4>
                        <div className="mt-3 flex items-center gap-4 text-xs text-vyam-muted">
                          <span>{workout.type}</span>
                          <span className="flex items-center gap-1"><Clock3 size={13} /> {workout.time}</span>
                        </div>
                        <button onClick={() => setStarted(true)} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-xs font-semibold hover:bg-vyam-lime hover:text-black">
                          <Play size={14} /> Start workout
                        </button>
                      </div>
                    )
                  })}
                </div>
              </section>
            </>
          ) : (
            <section className="rounded-3xl border border-white/10 bg-vyam-card p-8">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-vyam-lime/10 text-vyam-lime">
                {active === 'AI Coach' ? <MessageCircle size={28} /> : active === 'Progress' ? <TrendingUp size={28} /> : <Dumbbell size={28} />}
              </div>
              <h2 className="text-2xl font-bold">{active}</h2>
              <p className="mt-2 max-w-lg text-sm leading-6 text-vyam-muted">
                This section is part of our next development milestone. We'll implement it with real user data and AI functionality.
              </p>
              <button onClick={() => setActive('Overview')} className="mt-6 flex items-center gap-2 rounded-xl bg-vyam-lime px-5 py-3 text-sm font-bold text-black">
                Back to overview <ChevronRight size={17} />
              </button>
            </section>
          )}

          <footer className="border-t border-white/10 py-6 text-center text-xs text-vyam-muted">
            FitSaathi AI · Your fitness journey, intelligently guided.
          </footer>
        </main>
      </div>
    </div>
  )
}

export default App
