import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CheckCircle2,
  Flame,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { CATEGORY_META } from '../data/exercises'
import { formatDurationShort } from '../engine/workoutGenerator'
import type { DailyWorkout, EffortRating, Exercise } from '../types'
import {
  playCountdownTick,
  playRestStart,
  playWorkStart,
  playWorkoutComplete,
  unlockAudio,
} from '../utils/audio'
import { ExerciseIllustration } from './ExerciseIllustration'

interface Step {
  type: 'prep' | 'work' | 'rest' | 'round-rest'
  durationSec: number
  round: number
  exerciseIndex: number
  exercise: Exercise
  nextExercise?: Exercise
}

interface Props {
  workout: DailyWorkout
  soundEnabled: boolean
  onToggleSound: () => void
  onCancel: () => void
  onComplete: (effort: EffortRating, actualDurationSec: number) => void
}

function buildSteps(workout: DailyWorkout): Step[] {
  const steps: Step[] = []
  const exs = workout.exercises

  // 5-second get-ready countdown
  steps.push({
    type: 'prep',
    durationSec: 5,
    round: 1,
    exerciseIndex: 0,
    exercise: exs[0],
    nextExercise: exs[0],
  })

  for (let round = 1; round <= workout.rounds; round++) {
    for (let i = 0; i < exs.length; i++) {
      const current = exs[i]
      const next =
        i + 1 < exs.length
          ? exs[i + 1]
          : round < workout.rounds
            ? exs[0]
            : undefined

      steps.push({
        type: 'work',
        durationSec: workout.workSec,
        round,
        exerciseIndex: i,
        exercise: current,
        nextExercise: next,
      })

      const isLastMoveInRound = i === exs.length - 1
      const isLastRound = round === workout.rounds

      if (!isLastMoveInRound) {
        steps.push({
          type: 'rest',
          durationSec: workout.restSec,
          round,
          exerciseIndex: i + 1,
          exercise: exs[i + 1],
          nextExercise: exs[i + 1],
        })
      } else if (!isLastRound) {
        steps.push({
          type: 'round-rest',
          durationSec: workout.roundRestSec,
          round: round + 1,
          exerciseIndex: 0,
          exercise: exs[0],
          nextExercise: exs[0],
        })
      }
    }
  }

  return steps
}

export function WorkoutPlayer({
  workout,
  soundEnabled,
  onToggleSound,
  onCancel,
  onComplete,
}: Props) {
  const steps = useMemo(() => buildSteps(workout), [workout])
  const [stepIdx, setStepIdx] = useState(0)
  const [timeLeft, setTimeLeft] = useState(steps[0].durationSec)
  const [paused, setPaused] = useState(false)
  const [finished, setFinished] = useState(false)
  const [effort, setEffort] = useState<EffortRating>('just-right')
  const [confirmExit, setConfirmExit] = useState(false)

  const startedAtRef = useRef<number>(Date.now())
  const soundRef = useRef(soundEnabled)
  soundRef.current = soundEnabled

  const currentStep = steps[stepIdx]

  // Unlock mobile audio immediately on mount
  useEffect(() => {
    unlockAudio()
  }, [])

  // Keep phone screen awake while actively working out
  useEffect(() => {
    let wakeLock: { release: () => Promise<void> } | null = null
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> }
    }
    if (nav.wakeLock) {
      nav.wakeLock
        .request('screen')
        .then((lock) => {
          wakeLock = lock
        })
        .catch(() => {})
    }
    return () => {
      wakeLock?.release().catch(() => {})
    }
  }, [])

  // Countdown tick engine
  useEffect(() => {
    if (paused || finished) return

    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = prev - 1

        if (soundRef.current && next > 0 && next <= 3) {
          playCountdownTick()
        }

        if (next <= 0) {
          // Advance step
          if (stepIdx + 1 >= steps.length) {
            if (soundRef.current) playWorkoutComplete()
            setFinished(true)
            return 0
          }
          const nextIdx = stepIdx + 1
          const nextStep = steps[nextIdx]
          if (soundRef.current) {
            if (nextStep.type === 'work') playWorkStart()
            else playRestStart()
          }
          setStepIdx(nextIdx)
          return nextStep.durationSec
        }

        return next
      })
    }, 1000)

    return () => window.clearInterval(id)
  }, [paused, finished, stepIdx, steps])

  const jumpToStep = (targetIdx: number) => {
    if (targetIdx < 0) {
      setStepIdx(0)
      setTimeLeft(steps[0].durationSec)
      return
    }
    if (targetIdx >= steps.length) {
      if (soundRef.current) playWorkoutComplete()
      setFinished(true)
      return
    }
    setStepIdx(targetIdx)
    setTimeLeft(steps[targetIdx].durationSec)
  }

  // ── COMPLETION SCREEN ───────────────────────────────────────────────────
  if (finished) {
    const actualSec = Math.max(
      60,
      Math.min(workout.totalDurationSec + 120, Math.round((Date.now() - startedAtRef.current) / 1000))
    )

    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0D12] px-6 py-8 pt-safe pb-safe">
        <div className="w-full max-w-md space-y-6 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#22D3A6]/15 border border-[#22D3A6]/40 shadow-lg shadow-[#22D3A6]/15">
            <CheckCircle2 className="h-10 w-10 text-[#22D3A6]" />
          </div>

          <div>
            <p className="text-xs font-bold tracking-widest uppercase text-[#22D3A6]">
              Day {workout.programDay} Complete
            </p>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-white">
              Great Work!
            </h2>
            <p className="mt-1.5 text-sm text-[#9BA5B7]">
              Tomorrow unlocks Day {workout.programDay + 1} with fresh progression.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-[#232938] bg-[#141821] p-3.5">
              <p className="text-[11px] text-[#8A94A6]">Time</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-white">
                {formatDurationShort(workout.totalDurationSec)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#232938] bg-[#141821] p-3.5">
              <p className="text-[11px] text-[#8A94A6]">Est. Burn</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-[#FF7A45]">
                ~{workout.estimatedCalories}
              </p>
            </div>
            <div className="rounded-2xl border border-[#232938] bg-[#141821] p-3.5">
              <p className="text-[11px] text-[#8A94A6]">Rounds</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-white">{workout.rounds}</p>
            </div>
          </div>

          {/* Adaptive progression feedback */}
          <div className="rounded-2xl border border-[#232938] bg-[#141821] p-4 text-left">
            <p className="text-xs font-semibold text-white">How hard did today feel?</p>
            <p className="text-[11px] text-[#8A94A6] mt-0.5">
              Used to fine-tune tomorrow&apos;s difficulty automatically.
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'easy', label: 'Too Easy', sub: 'Push harder' },
                  { id: 'just-right', label: 'Just Right', sub: 'Steady ramp' },
                  { id: 'hard', label: 'Very Hard', sub: 'Ease pace' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setEffort(opt.id)}
                  className={`rounded-xl border px-2 py-2.5 text-center transition cursor-pointer ${
                    effort === opt.id
                      ? 'border-[#FF6B3D] bg-[#FF5A36]/15 text-white'
                      : 'border-[#232938] bg-[#0E121A] text-[#9BA5B7]'
                  }`}
                >
                  <p className="text-xs font-bold">{opt.label}</p>
                  <p className="text-[10px] opacity-75 mt-0.5">{opt.sub}</p>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onComplete(effort, actualSec)}
            className="w-full rounded-2xl bg-gradient-to-r from-[#22D3A6] to-[#10B981] py-4 text-base font-bold text-[#071310] shadow-lg shadow-[#22D3A6]/20 transition active:scale-[0.98] cursor-pointer"
          >
            Save Progress & Finish
          </button>
        </div>
      </div>
    )
  }

  // ── ACTIVE TIMER SCREEN ─────────────────────────────────────────────────
  const isWork = currentStep.type === 'work'
  const isPrep = currentStep.type === 'prep'
  const isRoundRest = currentStep.type === 'round-rest'

  const progressRatio = currentStep.durationSec > 0 ? timeLeft / currentStep.durationSec : 0
  const ringRadius = 88
  const circumference = 2 * Math.PI * ringRadius
  const dashOffset = circumference * (1 - progressRatio)

  const overallPercent = Math.round(((stepIdx + (1 - progressRatio)) / steps.length) * 100)
  const accentHex = isWork ? '#FF5A36' : '#22D3A6'
  const categoryMeta = CATEGORY_META[currentStep.exercise.category]

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0B0D12] pt-safe pb-safe">
      <div className="mx-auto flex h-full w-full max-w-md flex-col justify-between px-5 py-4">
        {/* Top bar */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setConfirmExit(true)}
              aria-label="Exit workout"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#232938] bg-[#141821] text-[#B6C0D2] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-[#8A94A6]">
                Round {currentStep.round} of {workout.rounds}
              </p>
              <p className="text-xs text-[#5E6A80] tabular-nums">
                Move {currentStep.exerciseIndex + 1}/{workout.exercises.length} · Day {workout.programDay}
              </p>
            </div>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#232938] bg-[#141821] text-[#B6C0D2] cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5 text-[#5E6A80]" />}
            </button>
          </div>

          {/* Overall progress bar */}
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#191F2C]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FF6B3D] to-[#22D3A6] transition-all duration-300"
              style={{ width: `${Math.min(100, overallPercent)}%` }}
            />
          </div>
        </div>

        {/* Center Timer & Exercise Guide */}
        <div className="flex flex-col items-center justify-center space-y-4 my-auto py-2">
          {/* Phase status pill */}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold tracking-widest uppercase ${
              isWork
                ? 'bg-[#FF5A36]/15 text-[#FF7A45] border border-[#FF5A36]/35'
                : 'bg-[#22D3A6]/15 text-[#22D3A6] border border-[#22D3A6]/35'
            }`}
          >
            {isWork && <Flame className="h-3.5 w-3.5" />}
            {isPrep ? 'Get Ready' : isWork ? 'Work' : isRoundRest ? 'Round Rest' : 'Rest'}
          </span>

          {/* Circular Countdown Ring */}
          <div className="relative flex items-center justify-center">
            <svg className="h-52 w-52 -rotate-90" viewBox="0 0 200 200">
              <circle
                cx="100"
                cy="100"
                r={ringRadius}
                fill="none"
                stroke="#1A202E"
                strokeWidth="10"
              />
              <circle
                cx="100"
                cy="100"
                r={ringRadius}
                fill="none"
                stroke={accentHex}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-700 ease-linear"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-6xl font-extrabold tracking-tight tabular-nums text-white">
                {timeLeft}
              </span>
              <span className="mt-1 text-xs font-medium uppercase tracking-widest text-[#8A94A6]">
                {paused ? 'Paused' : 'Seconds'}
              </span>
            </div>
          </div>

          {/* Active or Upcoming Exercise Card */}
          <div className="w-full rounded-3xl border border-[#232938] bg-[#141821] p-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-2xl bg-[#0D1017] border border-[#1E2433]">
                <ExerciseIllustration
                  pose={currentStep.exercise.pose}
                  className="w-22 h-14"
                  accent={accentHex}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8A94A6]">
                  {isWork ? 'Now Performing' : 'Up Next'}
                </p>
                <h3 className="mt-0.5 text-lg font-bold text-white leading-snug">
                  {currentStep.exercise.name}
                </h3>
                <span
                  className={`mt-1 inline-block rounded-md border px-2 py-0.5 text-[10px] font-semibold ${categoryMeta.bg} ${categoryMeta.color} ${categoryMeta.border}`}
                >
                  {categoryMeta.label}
                </span>
              </div>
            </div>

            <div className="mt-3 space-y-1 border-t border-[#1E2433] pt-3">
              {currentStep.exercise.cues.map((cue) => (
                <p key={cue} className="flex items-start gap-2 text-xs text-[#B6C0D2]">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: accentHex }}
                  />
                  <span>{cue}</span>
                </p>
              ))}
            </div>
          </div>

          {/* Next Up Preview while working */}
          {isWork && currentStep.nextExercise && (
            <p className="text-xs text-[#8A94A6]">
              Next: <span className="font-semibold text-[#D5DDE9]">{currentStep.nextExercise.name}</span>
            </p>
          )}
        </div>

        {/* Bottom Thumb Controls */}
        <div className="flex items-center justify-center gap-4 pt-2">
          <button
            type="button"
            onClick={() => jumpToStep(stepIdx - 1)}
            aria-label="Previous step"
            className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#232938] bg-[#141821] text-[#CBD5E1] transition active:scale-95 cursor-pointer"
          >
            <SkipBack className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Resume' : 'Pause'}
            className="flex h-16 flex-1 items-center justify-center gap-2 rounded-2xl bg-white text-[#0B0D12] text-base font-bold shadow-lg transition active:scale-[0.98] cursor-pointer"
          >
            {paused ? (
              <>
                <Play className="h-5 w-5 fill-current" />
                Resume
              </>
            ) : (
              <>
                <Pause className="h-5 w-5 fill-current" />
                Pause
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => jumpToStep(stepIdx + 1)}
            aria-label="Skip step"
            className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#232938] bg-[#141821] text-[#CBD5E1] transition active:scale-95 cursor-pointer"
          >
            <SkipForward className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Confirm Exit Modal */}
      {confirmExit && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/75 px-6 backdrop-blur-xs">
          <div className="w-full max-w-xs rounded-3xl border border-[#232938] bg-[#141821] p-5 text-center space-y-4">
            <h3 className="text-lg font-bold text-white">End workout early?</h3>
            <p className="text-sm text-[#9BA5B7]">
              Your current timer session won&apos;t be saved if you exit now.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmExit(false)}
                className="rounded-xl border border-[#2A3245] bg-[#1B2231] py-3 text-sm font-semibold text-white cursor-pointer"
              >
                Keep Going
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="rounded-xl bg-[#FF4229]/20 border border-[#FF4229]/40 py-3 text-sm font-semibold text-[#FF7A45] cursor-pointer"
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
