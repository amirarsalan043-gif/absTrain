import { useEffect, useMemo, useState } from 'react'
import { BarChart3, CalendarDays, Flame } from 'lucide-react'
import { CalendarView } from './components/CalendarView'
import { ProgressView } from './components/ProgressView'
import { TodayView } from './components/TodayView'
import { WorkoutPlayer } from './components/WorkoutPlayer'
import { generateDailyWorkout } from './engine/workoutGenerator'
import type { AppState, BurnMode, DailyHabits, EffortRating } from './types'
import {
  calculateStreaks,
  DEFAULT_STATE,
  getLocalDateKey,
  getTodayHabits,
  loadState,
  saveState,
} from './utils/storage'

type Tab = 'today' | 'track' | 'progress'

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState())
  const [activeTab, setActiveTab] = useState<Tab>('today')
  const [isPlaying, setIsPlaying] = useState(false)

  // Keep localStorage synced automatically on every state change
  useEffect(() => {
    saveState(state)
  }, [state])

  const todayKey = getLocalDateKey()
  const todayCompletion = state.completions[todayKey]
  const todayHabits = getTodayHabits(state, todayKey)

  const latestWeightKg = useMemo(() => {
    if (state.weights.length === 0) return 78
    const sorted = [...state.weights].sort((a, b) => a.date.localeCompare(b.date))
    return sorted[sorted.length - 1].value
  }, [state.weights])

  const workout = useMemo(
    () =>
      generateDailyWorkout(
        state.programDay,
        state.difficultyOffset,
        latestWeightKg,
        state.settings.burnMode
      ),
    [state.programDay, state.difficultyOffset, latestWeightKg, state.settings.burnMode]
  )

  const { currentStreak, bestStreak } = useMemo(
    () => calculateStreaks(state.completions, todayKey),
    [state.completions, todayKey]
  )

  const handleToggleHabit = (key: keyof DailyHabits) => {
    setState((prev) => {
      const current = getTodayHabits(prev, todayKey)
      return {
        ...prev,
        habits: {
          ...prev.habits,
          [todayKey]: {
            ...current,
            [key]: !current[key],
          },
        },
      }
    })
  }

  const handleCompleteWorkout = (effort: EffortRating, actualDurationSec: number) => {
    setState((prev) => {
      const delta = effort === 'easy' ? 1 : effort === 'hard' ? -1 : 0
      const nextOffset = Math.max(-3, Math.min(5, prev.difficultyOffset + delta))

      return {
        ...prev,
        programDay: prev.programDay + 1,
        difficultyOffset: nextOffset,
        completions: {
          ...prev.completions,
          [todayKey]: {
            date: todayKey,
            programDay: workout.programDay,
            title: workout.title,
            phaseName: workout.phaseName,
            isRecovery: workout.isRecovery,
            durationSec: actualDurationSec,
            calories: workout.estimatedCalories,
            rounds: workout.rounds,
            workSec: workout.workSec,
            restSec: workout.restSec,
            exercisesCount: workout.exercises.length,
            effort,
            completedAt: new Date().toISOString(),
          },
        },
      }
    })
    setIsPlaying(false)
  }

  const handleLogWeight = (weightKg: number, dateKey: string) => {
    setState((prev) => {
      const filtered = prev.weights.filter((w) => w.date !== dateKey)
      return {
        ...prev,
        weights: [...filtered, { date: dateKey, value: weightKg }],
      }
    })
  }

  const handleDeleteWeight = (dateKey: string) => {
    setState((prev) => ({
      ...prev,
      weights: prev.weights.filter((w) => w.date !== dateKey),
    }))
  }

  const handleToggleSound = () => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        soundEnabled: !prev.settings.soundEnabled,
      },
    }))
  }

  const handleUpdateUnit = (unit: 'kg' | 'lb') => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        unit,
      },
    }))
  }

  const handleAdjustDifficulty = (delta: number) => {
    setState((prev) => ({
      ...prev,
      difficultyOffset: Math.max(-3, Math.min(5, prev.difficultyOffset + delta)),
    }))
  }

  const handleChangeBurnMode = (burnMode: BurnMode) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        burnMode,
      },
    }))
  }

  return (
    <div className="min-h-dvh bg-[#0B0D12] text-[#F5F7FA]">
      {/* Centered mobile-app shell */}
      <main className="mx-auto w-full max-w-md px-4 pt-safe pb-28">
        {activeTab === 'today' && (
          <TodayView
            workout={workout}
            todayCompletion={todayCompletion}
            currentStreak={currentStreak}
            habits={todayHabits}
            burnMode={state.settings.burnMode}
            onChangeBurnMode={handleChangeBurnMode}
            onStartWorkout={() => setIsPlaying(true)}
            onToggleHabit={handleToggleHabit}
          />
        )}

        {activeTab === 'track' && (
          <CalendarView
            state={state}
            todayKey={todayKey}
            currentStreak={currentStreak}
            bestStreak={bestStreak}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressView
            state={state}
            todayKey={todayKey}
            onLogWeight={handleLogWeight}
            onDeleteWeight={handleDeleteWeight}
            onUpdateUnit={handleUpdateUnit}
            onToggleSound={handleToggleSound}
            onAdjustDifficulty={handleAdjustDifficulty}
            onImportState={(next) => setState(next)}
            onResetAll={() => setState(DEFAULT_STATE)}
          />
        )}
      </main>

      {/* Clean 3-tab Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[#1D2332] bg-[#0B0D12]/90 backdrop-blur-md pb-safe">
        <div className="mx-auto grid max-w-md grid-cols-3 px-4 pt-2">
          {(
            [
              { id: 'today', label: 'Today', icon: Flame },
              { id: 'track', label: 'Track', icon: CalendarDays },
              { id: 'progress', label: 'Progress', icon: BarChart3 },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition cursor-pointer ${
                  active ? 'text-[#FF6B3D]' : 'text-[#6F7B91] hover:text-[#A8B3C7]'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
                <span className="text-[11px] font-semibold">{label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      {/* Fullscreen Guided Workout Player */}
      {isPlaying && (
        <WorkoutPlayer
          workout={workout}
          soundEnabled={state.settings.soundEnabled}
          onToggleSound={handleToggleSound}
          onCancel={() => setIsPlaying(false)}
          onComplete={handleCompleteWorkout}
        />
      )}
    </div>
  )
}
