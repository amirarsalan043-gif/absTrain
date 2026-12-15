import { useMemo, useState } from 'react'
import {
  Award,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Sparkles,
} from 'lucide-react'
import { formatDurationShort } from '../engine/workoutGenerator'
import type { AppState } from '../types'
import { getLocalDateKey } from '../utils/storage'

interface Props {
  state: AppState
  todayKey: string
  currentStreak: number
  bestStreak: number
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function CalendarView({ state, todayKey, currentStreak, bestStreak }: Props) {
  const now = new Date()
  const [viewYear, setViewYear] = useState(now.getFullYear())
  const [viewMonth, setViewMonth] = useState(now.getMonth()) // 0-indexed
  const [selectedKey, setSelectedKey] = useState<string>(todayKey)

  const totalCompleted = Object.keys(state.completions).length

  const monthData = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1)
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const startOffset = (firstOfMonth.getDay() + 6) % 7
    const label = firstOfMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

    const cells: Array<{ dateKey: string; dayNum: number } | null> = []
    for (let i = 0; i < startOffset; i++) cells.push(null)
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        dateKey: getLocalDateKey(new Date(viewYear, viewMonth, d)),
        dayNum: d,
      })
    }
    return { label, cells }
  }, [viewYear, viewMonth])

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  const selectedLog = state.completions[selectedKey]
  const selectedHabits = state.habits[selectedKey]

  // 30-day cycle window (1-30, 31-60, etc.)
  const cycleStart = Math.floor((state.programDay - 1) / 30) * 30 + 1
  const cycleDays = Array.from({ length: 30 }, (_, i) => cycleStart + i)

  const formatPrettyDate = (key: string) => {
    const [y, m, d] = key.split('-').map(Number)
    return new Date(y, m - 1, d).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
  }

  return (
    <div className="space-y-5">
      <header className="pt-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-white">Day Tracker</h1>
        <p className="text-xs text-[#8A94A6] mt-0.5">Consistency burns fat — never miss twice.</p>
      </header>

      {/* Streak Summary Strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-[#232938] bg-[#141821] p-3.5">
          <div className="flex items-center gap-1.5 text-[#FF7A45]">
            <Flame className="h-4 w-4" />
            <span className="text-[11px] font-semibold">Streak</span>
          </div>
          <p className="mt-1.5 text-xl font-extrabold tabular-nums text-white">{currentStreak}</p>
        </div>

        <div className="rounded-2xl border border-[#232938] bg-[#141821] p-3.5">
          <div className="flex items-center gap-1.5 text-[#FBBF24]">
            <Award className="h-4 w-4" />
            <span className="text-[11px] font-semibold">Best</span>
          </div>
          <p className="mt-1.5 text-xl font-extrabold tabular-nums text-white">{bestStreak}</p>
        </div>

        <div className="rounded-2xl border border-[#232938] bg-[#141821] p-3.5">
          <div className="flex items-center gap-1.5 text-[#22D3A6]">
            <CalendarIcon className="h-4 w-4" />
            <span className="text-[11px] font-semibold">Total Days</span>
          </div>
          <p className="mt-1.5 text-xl font-extrabold tabular-nums text-white">{totalCompleted}</p>
        </div>
      </div>

      {/* Monthly Calendar */}
      <section className="rounded-3xl border border-[#232938] bg-[#141821] p-4">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#232938] bg-[#0E121A] text-[#B6C0D2] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h2 className="text-sm font-bold text-white">{monthData.label}</h2>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#232938] bg-[#0E121A] text-[#B6C0D2] cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center mb-2">
          {WEEKDAYS.map((wd) => (
            <span key={wd} className="text-[10px] font-semibold uppercase tracking-wider text-[#6F7B91]">
              {wd}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {monthData.cells.map((cell, i) => {
            if (!cell) return <div key={`empty-${i}`} className="h-10" />
            const log = state.completions[cell.dateKey]
            const hab = state.habits[cell.dateKey]
            const hasHabit = Boolean(hab && (hab.deficit || hab.water || hab.steps))
            const isToday = cell.dateKey === todayKey
            const isSelected = cell.dateKey === selectedKey

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => setSelectedKey(cell.dateKey)}
                className={`relative flex h-10 flex-col items-center justify-center rounded-xl text-xs font-semibold tabular-nums transition cursor-pointer ${
                  log
                    ? log.isRecovery
                      ? 'bg-[#22D3A6]/20 text-[#22D3A6] border border-[#22D3A6]/40'
                      : 'bg-[#FF5A36] text-white shadow-sm shadow-[#FF5A36]/25'
                    : isToday
                      ? 'bg-[#1D2434] text-white border border-[#475569]'
                      : 'bg-[#0E121A] text-[#8A94A6] border border-transparent hover:border-[#232938]'
                } ${isSelected ? 'ring-2 ring-white/80 ring-offset-2 ring-offset-[#141821]' : ''}`}
              >
                <span>{cell.dayNum}</span>
                {hasHabit && !log && (
                  <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#22D3A6]" />
                )}
              </button>
            )
          })}
        </div>

        {/* Selected Day Details */}
        <div className="mt-4 rounded-2xl border border-[#1F2636] bg-[#0E121A] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white">{formatPrettyDate(selectedKey)}</span>
            {selectedLog ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#22D3A6]">
                <Check className="h-3.5 w-3.5" />
                Day {selectedLog.programDay} Done
              </span>
            ) : (
              <span className="text-[11px] text-[#6F7B91]">No workout logged</span>
            )}
          </div>

          {selectedLog && (
            <div className="mt-2 space-y-1.5">
              <p className="text-sm font-semibold text-[#E2E8F0]">{selectedLog.title}</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#8A94A6] tabular-nums">
                <span>{formatDurationShort(selectedLog.durationSec)}</span>
                <span>·</span>
                <span>~{selectedLog.calories} kcal</span>
                <span>·</span>
                <span>
                  {selectedLog.rounds}× ({selectedLog.workSec}s/{selectedLog.restSec}s)
                </span>
              </div>
            </div>
          )}

          {selectedHabits && (selectedHabits.deficit || selectedHabits.water || selectedHabits.steps) && (
            <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[#1C2230] pt-2.5">
              {selectedHabits.deficit && (
                <span className="rounded-md bg-[#22D3A6]/12 px-2 py-0.5 text-[10px] font-semibold text-[#22D3A6]">
                  Calorie Goal
                </span>
              )}
              {selectedHabits.water && (
                <span className="rounded-md bg-[#22D3A6]/12 px-2 py-0.5 text-[10px] font-semibold text-[#22D3A6]">
                  2L+ Water
                </span>
              )}
              {selectedHabits.steps && (
                <span className="rounded-md bg-[#22D3A6]/12 px-2 py-0.5 text-[10px] font-semibold text-[#22D3A6]">
                  8k Steps
                </span>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 30-Day Progressive Roadmap */}
      <section className="rounded-3xl border border-[#232938] bg-[#141821] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-white">
              {cycleStart === 1 ? '30-Day Progression Map' : `Days ${cycleStart}–${cycleStart + 29}`}
            </h2>
            <p className="text-[11px] text-[#8A94A6]">Every day increases intensity · Day 7, 14, 21, 28 recovery</p>
          </div>
          <span className="text-xs font-bold tabular-nums text-[#FF7A45]">Day {state.programDay}</span>
        </div>

        <div className="grid grid-cols-6 gap-2">
          {cycleDays.map((dayNum) => {
            const isPast = dayNum < state.programDay
            const isCurrent = dayNum === state.programDay
            const isRecovery = dayNum % 7 === 0

            return (
              <div
                key={dayNum}
                className={`flex h-10 flex-col items-center justify-center rounded-xl border text-xs font-bold tabular-nums ${
                  isPast
                    ? 'border-[#22D3A6]/35 bg-[#22D3A6]/15 text-[#22D3A6]'
                    : isCurrent
                      ? 'border-[#FF6B3D] bg-[#FF5A36]/20 text-white shadow-sm shadow-[#FF5A36]/25'
                      : isRecovery
                        ? 'border-[#1E2738] bg-[#0E131D] text-[#5B7D78]'
                        : 'border-[#1D2332] bg-[#0E121A] text-[#5A6478]'
                }`}
              >
                {isPast ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={2.8} />
                ) : isRecovery ? (
                  <Sparkles className="h-3.5 w-3.5" />
                ) : (
                  dayNum
                )}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
