import {languageNames} from "../exercises"

import { useState } from 'react'
import {
  ArrowLeft, ArrowRight, Dumbbell, HeartPulse,
  Activity, Trophy, Check
} from 'lucide-react'

export interface FitnessProfile {
  name: string
  age: string
  height: string
  weight: string
  goal: string
  level: string
  equipment: string[]
  days: number
  duration: string
  language: string
}

interface Props {
  initial?: FitnessProfile
  onComplete: (profile: FitnessProfile) => void
}

const goals = [
  { name: 'Muscle Gain', icon: Dumbbell, description: 'Build muscle and size' },
  { name: 'Weight Loss', icon: HeartPulse, description: 'Improve body composition' },
  { name: 'General Fitness', icon: Activity, description: 'Stay healthy and active' },
  { name: 'Build Strength', icon: Trophy, description: 'Become stronger' },
]

const equipmentOptions = ['No equipment', 'Dumbbells', 'Resistance bands', 'Gym access']

const initialProfile: FitnessProfile = {
  name: '',
  age: '',
  height: '',
  weight: '',
  goal: '',
  level: 'Beginner',
  equipment: ['No equipment'],
  days: 3,
  duration: '30 minutes',
  language: 'English',
}

export default function Onboarding({ onComplete, initial }: Props) {
  const [step, setStep] = useState(1)
  const [profile, setProfile] = useState<FitnessProfile>(initial ?? initialProfile)

  const update = (key: keyof FitnessProfile, value: string | number) => {
    setProfile(prev => ({ ...prev, [key]: value }))
  }

  const toggleEquipment = (item: string) => {
    setProfile(prev => {
      const selected = item === "No equipment" ? [item] : prev.equipment.includes(item)
        ? prev.equipment.filter(x => x !== item)
        : [...prev.equipment.filter(x => x !== 'No equipment'), item]

      return {
        ...prev,
        equipment: selected.length ? selected : ['No equipment']
      }
    })
  }

  const next = () => setStep(s => Math.min(s + 1, 4))
  const back = () => setStep(s => Math.max(s - 1, 1))

  const inputClass =
    'mt-2 w-full rounded-xl border border-white/10 bg-[#19231B] px-4 py-3 text-sm text-white outline-none focus:border-[#C5F36B]'

  const optionClass = (selected: boolean) =>
    `rounded-xl border p-4 text-left transition ${
      selected
        ? 'border-[#C5F36B] bg-[#C5F36B]/10'
        : 'border-white/10 bg-[#111713] hover:border-white/30'
    }`

  return (
    <div className="min-h-screen bg-[#090d0b] px-4 py-8 text-white sm:px-8">

      <div className="mx-auto max-w-3xl">

        <header className="mb-12 flex items-center justify-between">
          <h1 className="text-2xl font-black">
            FitSaathi<span className="text-[#C5F36B]">.</span>
          </h1>
          <span className="text-xs text-gray-400">YOUR FITNESS JOURNEY</span>
        </header>

        <div className="mb-8">
          <div className="mb-3 flex justify-between text-xs text-gray-400">
            <span>STEP {step} OF 4</span>
            <span>{step * 25}% completed</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#C5F36B] transition-all"
              style={{ width: `${step * 25}%` }}
            />
          </div>
        </div>

        <div className="mb-9">
          <p className="mb-3 text-sm font-semibold text-[#C5F36B]">
            LET'S GET TO KNOW YOU
          </p>

          <h2 className="text-3xl font-bold sm:text-4xl">
            {step === 1 && 'First, tell us about yourself.'}
            {step === 2 && 'What do you want to achieve?'}
            {step === 3 && 'How do you currently train?'}
            {step === 4 && 'Make it fit your lifestyle.'}
          </h2>

          <p className="mt-3 text-sm text-gray-400">
            {step === 1 && 'Only your name is required. Body measurements are optional and stay in this browser.'}
            {step === 2 && 'Choose the fitness goal that matters most to you.'}
            {step === 3 && 'Tell us about your experience and available equipment.'}
            {step === 4 && 'Choose a realistic schedule and your preferred language.'}
          </p>
        </div>

        {/* STEP 1 */}
        {step === 1 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="text-sm text-gray-300">Your name</span>
              <input
                className={inputClass}
                maxLength={32} placeholder="Enter your name"
                value={profile.name}
                onChange={e => update('name', e.target.value)}
              />
            </label>

            <label>
              <span className="text-sm text-gray-300">Age (optional)</span>
              <input
                type="number"
                min="13"
                max="100"
                className={inputClass}
                placeholder="e.g. 20"
                value={profile.age}
                onChange={e => update('age', e.target.value)}
              />
            </label>

            <label>
              <span className="text-sm text-gray-300">Height (cm)</span>
              <input
                type="number"
                min="50"
                max="250"
                className={inputClass}
                placeholder="e.g. 175"
                value={profile.height}
                onChange={e => update('height', e.target.value)}
              />
            </label>

            <label>
              <span className="text-sm text-gray-300">Weight (kg)</span>
              <input
                type="number"
                min="20"
                max="350"
                step="0.1"
                className={inputClass}
                placeholder="e.g. 65"
                value={profile.weight}
                onChange={e => update('weight', e.target.value)}
              />
            </label>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {goals.map(goal => {
              const Icon = goal.icon
              const selected = profile.goal === goal.name

              return (
                <button
                  key={goal.name}
                  onClick={() => update('goal', goal.name)}
                  className={optionClass(selected)}
                >
                  <div className="mb-4 flex justify-between">
                    <Icon size={25} className="text-[#C5F36B]" />
                    {selected && <Check className="text-[#C5F36B]" />}
                  </div>
                  <h3 className="font-semibold">{goal.name}</h3>
                  <p className="mt-1 text-xs text-gray-400">{goal.description}</p>
                </button>
              )
            })}
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="space-y-8">
            <div>
              <h3 className="mb-4 font-semibold">Experience level</h3>
              <div className="grid grid-cols-3 gap-3">
                {['Beginner', 'Intermediate', 'Advanced'].map(level => (
                  <button
                    key={level}
                    onClick={() => update('level', level)}
                    className={optionClass(profile.level === level)}
                  >
                    <span className="text-sm font-semibold">{level}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-4 font-semibold">Available equipment</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {equipmentOptions.map(item => (
                  <button
                    key={item}
                    onClick={() => toggleEquipment(item)}
                    className={optionClass(profile.equipment.includes(item))}
                  >
                    <span className="flex items-center justify-between text-sm">
                      {item}
                      {profile.equipment.includes(item) && (
                        <Check size={18} className="text-[#C5F36B]" />
                      )}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && (
          <div className="space-y-7">
            <div>
              <h3 className="mb-3 font-semibold">Workout days per week</h3>
              <div className="grid grid-cols-6 gap-2">
                {[1, 2, 3, 4, 5, 6].map(day => (
                  <button
                    key={day}
                    onClick={() => update('days', day)}
                    className={optionClass(profile.days === day)}
                  >
                    <span className="font-semibold">{day}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-3 font-semibold">Workout duration</h3>
              <div className="grid grid-cols-2 gap-3">
                {["3 minutes","5 minutes","10 minutes","15 minutes","20 minutes","30 minutes"].map(time => (
                  <button
                    key={time}
                    onClick={() => update('duration', time)}
                    className={optionClass(profile.duration === time)}
                  >
                    <span className="text-sm font-semibold">{time}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-3 font-semibold">Preferred language</h3>
              <select
                value={profile.language}
                onChange={e => update('language', e.target.value)}
                className={inputClass}
              >
                {languageNames.map(language => (
                  <option key={language} value={language}>{language}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="mt-12 flex justify-between border-t border-white/10 pt-6">
          <button
            onClick={back}
            disabled={step === 1}
            className="flex items-center gap-2 rounded-xl px-5 py-3 text-sm text-gray-400 hover:bg-white/5 disabled:invisible"
          >
            <ArrowLeft size={17} /> Back
          </button>

          <button
            onClick={() => {
              if (step === 4) {
                onComplete(profile)
              } else {
                next()
              }
            }}
            disabled={
              (step === 1 && (
                !profile.name.trim() ||
                (!!profile.age && Number(profile.age) < 13) ||
                Number(profile.age) > 100 ||
                (!!profile.height && Number(profile.height) < 50) ||
                Number(profile.height) > 250 ||
                (!!profile.weight && Number(profile.weight) < 20) ||
                Number(profile.weight) > 350
              )) ||
              (step === 2 && !profile.goal)
            }
            className="flex items-center gap-2 rounded-xl bg-[#C5F36B] px-6 py-3 text-sm font-bold text-black transition hover:bg-[#d5ff82] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {step === 4 ? (initial ? "Save settings" : "Create my profile") : 'Continue'}
            <ArrowRight size={17} />
          </button>
        </div>

      </div>
    </div>
  )
}
