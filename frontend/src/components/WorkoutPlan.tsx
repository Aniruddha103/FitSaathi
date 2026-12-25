
import { useState } from 'react'
import {
  ArrowLeft,
  Clock,
  Dumbbell,
  Flame,
  CheckCircle2,
  Circle,
  Play,
  RotateCcw,
  Target,
  Timer,
} from 'lucide-react'
import type { FitnessProfile } from './Onboarding'

interface WorkoutPlanProps {
  profile: FitnessProfile
  onBack: () => void
  onStartWorkout: () => void
}

interface Exercise {
  id: number
  name: string
  muscle: string
  sets: number
  reps: string
  rest: number
  instructions: string
}

const exercises: Exercise[] = [
  {
    id: 1,
    name: 'Bodyweight Squats',
    muscle: 'Legs',
    sets: 3,
    reps: '12 reps',
    rest: 60,
    instructions: 'Keep your chest up and lower your hips comfortably.',
  },
  {
    id: 2,
    name: 'Push-ups',
    muscle: 'Chest',
    sets: 3,
    reps: '8 reps',
    rest: 60,
    instructions: 'Maintain a straight body line. Use knee push-ups if needed.',
  },
  {
    id: 3,
    name: 'Glute Bridges',
    muscle: 'Glutes',
    sets: 3,
    reps: '12 reps',
    rest: 45,
    instructions: 'Raise your hips while keeping your core engaged.',
  },
  {
    id: 4,
    name: 'Plank',
    muscle: 'Core',
    sets: 3,
    reps: '20 sec',
    rest: 45,
    instructions: 'Keep your body aligned and avoid arching your back.',
  },
  {
    id: 5,
    name: 'Jumping Jacks',
    muscle: 'Full Body',
    sets: 2,
    reps: '30 sec',
    rest: 45,
    instructions: 'Maintain a comfortable pace and land softly.',
  },
]

export default function WorkoutPlan({
  profile,
  onBack,
  onStartWorkout,
}: WorkoutPlanProps) {
  const [completed, setCompleted] = useState<number[]>([])

  const progress = Math.round(
    (completed.length / exercises.length) * 100
  )

  const toggleExercise = (id: number) => {
    setCompleted((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    )
  }

  const goalLabels: Record<string, string> = {
    'Lose weight': 'Weight Loss',
    'Build muscle': 'Muscle Building',
    'Stay fit': 'General Fitness',
    'Improve endurance': 'Endurance',
  }

  return (
    <div className="min-h-screen bg-vyam-bg text-white p-5 md:p-8">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-vyam-muted hover:text-white mb-8"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-8">
          <div>
            <p className="text-vyam-lime text-sm font-semibold mb-2">
              YOUR FITNESS JOURNEY
            </p>
            <h1 className="text-3xl md:text-4xl font-bold">
              Today's Workout
            </h1>
            <p className="text-vyam-muted mt-2">
              Let's get moving, {profile.name || 'Athlete'}.
            </p>
          </div>

          <button
            onClick={() => setCompleted([])}
            className="flex items-center gap-2 border border-white/10 rounded-xl px-4 py-3 hover:bg-white/5"
          >
            <RotateCcw size={16} />
            Reset Progress
          </button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <SummaryCard
            icon={<Clock size={20} />}
            label="Duration"
            value={`${profile.duration} min`}
          />
          <SummaryCard
            icon={<Dumbbell size={20} />}
            label="Exercises"
            value={`${exercises.length}`}
          />
          <SummaryCard
            icon={<Flame size={20} />}
            label="Experience"
            value={profile.level}
          />
          <SummaryCard
            icon={<Target size={20} />}
            label="Goal"
            value={goalLabels[profile.goal] || profile.goal}
          />
        </div>

        {/* Progress */}
        <div className="bg-vyam-card border border-white/5 rounded-2xl p-5 mb-8">
          <div className="flex justify-between mb-3">
            <div>
              <h2 className="font-semibold">Workout Progress</h2>
              <p className="text-sm text-vyam-muted mt-1">
                {completed.length} of {exercises.length} completed
              </p>
            </div>
            <span className="text-vyam-lime font-bold text-xl">
              {progress}%
            </span>
          </div>

          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-vyam-lime rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Exercise list */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
            <h2 className="text-xl font-bold">Exercise Schedule</h2>
            <span className="text-xs text-vyam-muted">
              SAMPLE PLAN · AI INTEGRATION PENDING
            </span>
          </div>

          <div className="space-y-4">
            {exercises.map((exercise) => {
              const isDone = completed.includes(exercise.id)

              return (
                <div
                  key={exercise.id}
                  className={`bg-vyam-card border rounded-2xl p-5 transition ${
                    isDone
                      ? 'border-vyam-lime/40'
                      : 'border-white/5'
                  }`}
                >
                  <div className="flex gap-4">
                    <button
                      onClick={() => toggleExercise(exercise.id)}
                      className="mt-1 text-vyam-lime"
                      aria-label="Toggle exercise completion"
                    >
                      {isDone
                        ? <CheckCircle2 size={24} />
                        : <Circle size={24} />}
                    </button>

                    <div className="flex-1">
                      <div className="flex justify-between gap-3 flex-wrap">
                        <div>
                          <h3 className={`font-semibold text-lg ${
                            isDone
                              ? 'line-through text-vyam-muted'
                              : ''
                          }`}>
                            {exercise.name}
                          </h3>
                          <p className="text-sm text-vyam-muted mt-1">
                            {exercise.muscle}
                          </p>
                        </div>

                        <span className="text-xs bg-white/5 rounded-lg px-3 py-2 h-fit">
                          {exercise.sets} × {exercise.reps}
                        </span>
                      </div>

                      <p className="text-sm text-vyam-muted mt-3">
                        {exercise.instructions}
                      </p>

                      <div className="flex items-center gap-2 text-xs text-vyam-lime mt-3">
                        <Timer size={14} />
                        Rest: {exercise.rest} seconds
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Start workout */}
        <div className="bg-vyam-card border border-white/5 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h3 className="font-bold text-lg">
              {progress === 100
                ? 'All exercises checked!'
                : 'Ready to begin?'}
            </h3>
            <p className="text-sm text-vyam-muted mt-1">
              Start your session and follow the exercise instructions.
            </p>
          </div>

          <button
            onClick={onStartWorkout}
            className="flex items-center gap-2 bg-vyam-lime text-black font-semibold px-6 py-3 rounded-xl hover:opacity-90"
          >
            <Play size={18} />
            Start Workout
          </button>
        </div>

        <p className="text-xs text-vyam-muted text-center mt-5">
          Sample workout only. Adjust exercises to your ability and stop if
          you experience pain.
        </p>
      </div>
    </div>
  )
}

function SummaryCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div className="bg-vyam-card border border-white/5 rounded-2xl p-4">
      <div className="text-vyam-lime mb-3">{icon}</div>
      <p className="text-xs text-vyam-muted">{label}</p>
      <p className="font-bold mt-1 capitalize">{value}</p>
    </div>
  )
}
