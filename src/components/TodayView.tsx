import { useState } from 'react'
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Droplets,
  Flame,
  Footprints,
  Play,
  Repeat,
  RotateCcw,
  Sparkles,
  TrendingUp,
  Utensils,
} from 'lucide-react'
import { CATEGORY_META } from '../data/exercises'
import { formatDurationShort } from '../engine/workoutGenerator'
import type { BurnMode, DailyHabits, DailyWorkout, WorkoutLog } from '../types'
import { ExerciseIllustration } from './ExerciseIllustration'

interface Props {
  workout: DailyWorkout
  todayCompletion?: WorkoutLog
  currentStreak: number
  habits: DailyHabits
  burnMode: BurnMode
  onChangeBurnMode: (mode: BurnMode) => void
  onStartWorkout: () => void
  onToggleHabit: (key: keyof DailyHabits) => void
}

export function TodayView({
  workout,
  todayCompletion,
  currentStreak,
  habits,
  burnMode,
  onChangeBurnMode,
  onStartWorkout,
  onToggleHabit,
}: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const completedCount = [habits.deficit, habits.water, habits.steps].filter(Boolean).length

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <header className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF7A45] to-[#FF4229] shadow-lg shadow-[#FF5A36]/25">
            <Flame className="h-5 w-5 text-white" strokeWidth={2.4} />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white leading-none">CoreBurn</h1>
            <p className="text-xs text-[#8A94A6] mt-0.5">
              Phase {workout.phaseNumber} · {workout.phaseName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-full border border-[#232938] bg-[#141821] px-3 py-1.5">
          <Flame
            className={`h-4 w-4 ${currentStreak > 0 ? 'text-[#FF6B3D]' : 'text-[#5A6478]'}`}
            fill={currentStreak > 0 ? 'currentColor' : 'none'}
          />
          <span className="text-sm font-bold tabular-nums text-white">{currentStreak}</span>
          <span className="text-xs text-[#8A94A6]">day{currentStreak === 1 ? '' : 's'}</span>
        </div>
      </header>

      {/* Main Workout Hero Card */}
      <section className="relative overflow-hidden rounded-3xl border border-[#232938] bg-gradient-to-b from-[#171C27] to-[#12161F] p-5 shadow-xl">
        {/* Subtle ambient glow */}
        <div
          className={`pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full blur-3xl ${
            workout.isRecovery ? 'bg-[#22D3A6]/15' : 'bg-[#FF5A36]/15'
          }`}
        />

        <div className="relative space-y-4">
          {/* Day badge & status */}
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase ${
                workout.isRecovery
                  ? 'bg-[#22D3A6]/15 text-[#22D3A6] border border-[#22D3A6]/30'
                  : 'bg-[#FF5A36]/15 text-[#FF7A45] border border-[#FF5A36]/30'
              }`}
            >
              {workout.isRecovery ? (
                <Sparkles className="h-3.5 w-3.5" />
              ) : (
                <TrendingUp className="h-3.5 w-3.5" />
              )}
              Day {workout.programDay}
            </span>

            {todayCompletion ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#22D3A6]/15 border border-[#22D3A6]/30 px-2.5 py-1 text-xs font-semibold text-[#22D3A6]">
                <Check className="h-3.5 w-3.5" strokeWidth={2.8} />
                Done Today
              </span>
            ) : (
              <span className="text-xs font-medium text-[#8A94A6]">
                Intensity {workout.intensityScore}%
              </span>
            )}
          </div>

          {/* Title */}
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white leading-tight">
              {workout.title}
            </h2>
            <p className="mt-1.5 text-sm text-[#9BA5B7] leading-relaxed">{workout.subtitle}</p>
          </div>

          {/* Progressive overload indicator */}
          <div className="flex items-center gap-2 rounded-xl bg-[#0D1017]/80 border border-[#202636] px-3 py-2">
            <TrendingUp className="h-4 w-4 shrink-0 text-[#22D3A6]" />
            <p className="text-xs font-medium text-[#CBD5E1]">{workout.progressionNote}</p>
          </div>

          {/* Key workout stats */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-[#0E121A] border border-[#1E2433] p-3">
              <div className="flex items-center gap-1 text-[#8A94A6]">
                <Clock className="h-3.5 w-3.5" />
                <span className="text-[11px] font-medium">Duration</span>
              </div>
              <p className="mt-1 text-base font-bold tabular-nums text-white">
                {formatDurationShort(workout.totalDurationSec)}
              </p>
            </div>

            <div className="rounded-2xl bg-[#0E121A] border border-[#1E2433] p-3">
              <div className="flex items-center gap-1 text-[#8A94A6]">
                <Repeat className="h-3.5 w-3.5" />
                <span className="text-[11px] font-medium">Circuit</span>
              </div>
              <p className="mt-1 text-base font-bold tabular-nums text-white">
                {workout.rounds}× · {workout.workSec}s/{workout.restSec}s
              </p>
            </div>

            <div className="rounded-2xl bg-[#0E121A] border border-[#1E2433] p-3">
              <div className="flex items-center gap-1 text-[#8A94A6]">
                <Flame className="h-3.5 w-3.5 text-[#FF7A45]" />
                <span className="text-[11px] font-medium">Est. Burn</span>
              </div>
              <p className="mt-1 text-base font-bold tabular-nums text-white">
                ~{workout.estimatedCalories} <span className="text-xs font-medium text-[#8A94A6]">kcal</span>
              </p>
            </div>
          </div>

          {/* Intensity Mode Switcher */}
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#0D1017] border border-[#1E2433] p-1">
            {(
              [
                { id: 'standard', label: 'Standard' },
                { id: 'hard', label: 'Hard Burn' },
                { id: 'beast', label: 'Beast 🔥' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeBurnMode(m.id)}
                className={`flex-1 rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
                  burnMode === m.id
                    ? m.id === 'beast'
                      ? 'bg-gradient-to-r from-[#FF4229] to-[#FF7A45] text-white shadow-sm'
                      : 'bg-[#1F2636] text-white'
                    : 'text-[#6F7B91] hover:text-[#CBD5E1]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* CTA Button */}
          <button
            type="button"
            onClick={onStartWorkout}
            className={`group flex w-full items-center justify-center gap-2.5 rounded-2xl py-4 text-base font-bold tracking-tight transition active:scale-[0.98] cursor-pointer ${
              todayCompletion
                ? 'border border-[#2A3245] bg-[#1A202E] text-white hover:bg-[#212838]'
                : workout.isRecovery
                  ? 'bg-gradient-to-r from-[#22D3A6] to-[#10B981] text-[#071310] shadow-lg shadow-[#22D3A6]/20'
                  : 'bg-gradient-to-r from-[#FF6B3D] to-[#FF4229] text-white shadow-lg shadow-[#FF5A36]/25'
            }`}
          >
            {todayCompletion ? (
              <>
                <RotateCcw className="h-5 w-5" />
                Train Day {workout.programDay} Now
              </>
            ) : (
              <>
                <Play className="h-5 w-5 fill-current" />
                Start Day {workout.programDay} Workout
              </>
            )}
          </button>
        </div>
      </section>

      {/* Daily Fat-Loss Habits Strip (compact & high-impact) */}
      <section className="rounded-2xl border border-[#202636] bg-[#141821] p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-white">Daily Fat-Loss Habits</h3>
          <span className="text-xs font-medium tabular-nums text-[#8A94A6]">{completedCount}/3 today</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { key: 'deficit' as const, label: 'Calorie Goal', icon: Utensils },
            { key: 'water' as const, label: '2L+ Water', icon: Droplets },
            { key: 'steps' as const, label: '8k Steps', icon: Footprints },
          ].map(({ key, label, icon: Icon }) => {
            const active = habits[key]
            return (
              <button
                key={key}
                type="button"
                onClick={() => onToggleHabit(key)}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-center transition active:scale-95 cursor-pointer ${
                  active
                    ? 'border-[#22D3A6]/45 bg-[#22D3A6]/12 text-[#22D3A6]'
                    : 'border-[#232938] bg-[#0E121A] text-[#8A94A6] hover:border-[#323B50]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="text-[11px] font-semibold leading-tight">{label}</span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Today's Circuit Preview */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-semibold text-white">
            Today&apos;s Circuit ({workout.exercises.length} moves)
          </h3>
          <span className="text-xs text-[#8A94A6]">Tap move for form tips</span>
        </div>

        <div className="space-y-2">
          {workout.exercises.map((ex, idx) => {
            const meta = CATEGORY_META[ex.category]
            const isOpen = expandedId === ex.id
            return (
              <div
                key={`${ex.id}-${idx}`}
                className="overflow-hidden rounded-2xl border border-[#202636] bg-[#141821] transition"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : ex.id)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0E121A] text-xs font-bold tabular-nums text-[#8A94A6]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{ex.name}</p>
                      <div className="mt-0.5 flex items-center gap-2">
                        <span
                          className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${meta.bg} ${meta.color} ${meta.border}`}
                        >
                          {meta.label}
                        </span>
                        <span className="text-[11px] tabular-nums text-[#8A94A6]">
                          {workout.workSec}s work
                        </span>
                      </div>
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-[#6F7B91]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#6F7B91]" />
                  )}
                </button>

                {isOpen && (
                  <div className="flex items-center gap-3 border-t border-[#1E2433] bg-[#0E121A]/70 px-4 py-3">
                    <ExerciseIllustration pose={ex.pose} className="w-20 h-14 shrink-0" />
                    <ul className="space-y-1 text-xs text-[#B6C0D2]">
                      {ex.cues.map((cue) => (
                        <li key={cue} className="flex items-start gap-1.5">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#FF6B3D]" />
                          <span>{cue}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
