import { useMemo, useRef, useState } from 'react'
import {
  Activity,
  Clock,
  Download,
  Flame,
  Minus,
  Plus,
  Scale,
  SlidersHorizontal,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
} from 'lucide-react'
import type { AppState } from '../types'
import { displayToKg, kgToDisplay } from '../utils/storage'

interface Props {
  state: AppState
  todayKey: string
  onLogWeight: (weightKg: number, dateKey: string) => void
  onDeleteWeight: (dateKey: string) => void
  onUpdateUnit: (unit: 'kg' | 'lb') => void
  onToggleSound: () => void
  onAdjustDifficulty: (delta: number) => void
  onImportState: (next: AppState) => void
  onResetAll: () => void
}

export function ProgressView({
  state,
  todayKey,
  onLogWeight,
  onDeleteWeight,
  onUpdateUnit,
  onToggleSound,
  onAdjustDifficulty,
  onImportState,
  onResetAll,
}: Props) {
  const unit = state.settings.unit
  const [weightInput, setWeightInput] = useState('')
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const stats = useMemo(() => {
    const logs = Object.values(state.completions)
    const totalWorkouts = logs.length
    const totalMinutes = Math.round(logs.reduce((acc, l) => acc + l.durationSec, 0) / 60)
    const totalCalories = logs.reduce((acc, l) => acc + l.calories, 0)
    return { totalWorkouts, totalMinutes, totalCalories }
  }, [state.completions])

  const sortedWeights = useMemo(
    () => [...state.weights].sort((a, b) => a.date.localeCompare(b.date)),
    [state.weights]
  )

  const latestWeight = sortedWeights[sortedWeights.length - 1]
  const firstWeight = sortedWeights[0]
  const weightDeltaDisplay =
    latestWeight && firstWeight && sortedWeights.length >= 2
      ? Math.round(
          (kgToDisplay(latestWeight.value, unit) - kgToDisplay(firstWeight.value, unit)) * 10
        ) / 10
      : null

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const num = parseFloat(weightInput)
    if (Number.isNaN(num) || num < 25 || num > 400) return
    onLogWeight(displayToKg(num, unit), todayKey)
    setWeightInput('')
    setStatusMsg(`Saved ${num} ${unit} for today`)
    window.setTimeout(() => setStatusMsg(null), 2500)
  }

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `coreburn-backup-${todayKey}.json`
    a.click()
    URL.revokeObjectURL(url)
    setStatusMsg('Backup file downloaded')
    window.setTimeout(() => setStatusMsg(null), 2500)
  }

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState
        if (typeof parsed.programDay !== 'number' || typeof parsed.completions !== 'object') {
          throw new Error('Invalid backup')
        }
        onImportState(parsed)
        setStatusMsg('Progress restored!')
        window.setTimeout(() => setStatusMsg(null), 2500)
      } catch {
        setStatusMsg('Could not read backup file')
        window.setTimeout(() => setStatusMsg(null), 2500)
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  // Minimalist SVG Weight Chart coordinates
  const chartData = useMemo(() => {
    const recent = sortedWeights.slice(-14)
    if (recent.length < 2) return null
    const values = recent.map((w) => kgToDisplay(w.value, unit))
    const minVal = Math.min(...values)
    const maxVal = Math.max(...values)
    const pad = Math.max(0.5, (maxVal - minVal) * 0.2)
    const lo = minVal - pad
    const hi = maxVal + pad

    const W = 300
    const H = 100
    const points = recent.map((entry, idx) => {
      const x = (idx / (recent.length - 1)) * (W - 16) + 8
      const val = kgToDisplay(entry.value, unit)
      const y = H - 12 - ((val - lo) / (hi - lo)) * (H - 24)
      return { x, y, val, date: entry.date }
    })

    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${H} L ${points[0].x.toFixed(1)} ${H} Z`
    return { points, linePath, areaPath, W, H }
  }, [sortedWeights, unit])

  const difficultyLabel =
    state.difficultyOffset === 0
      ? 'Auto'
      : state.difficultyOffset > 0
        ? `+${state.difficultyOffset} Harder`
        : `${state.difficultyOffset} Lighter`

  return (
    <div className="space-y-5">
      <header className="pt-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-white">Progress</h1>
        <p className="text-xs text-[#8A94A6] mt-0.5">Track your body weight, burn, and settings.</p>
      </header>

      {statusMsg && (
        <div className="rounded-xl border border-[#22D3A6]/35 bg-[#22D3A6]/12 px-3.5 py-2.5 text-xs font-semibold text-[#22D3A6]">
          {statusMsg}
        </div>
      )}

      {/* Lifetime Stats */}
      <section className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-[#232938] bg-[#141821] p-4">
          <div className="flex items-center gap-1.5 text-[#FF7A45]">
            <Flame className="h-4 w-4" />
            <span className="text-xs font-medium text-[#8A94A6]">Est. Calories</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-white">
            {stats.totalCalories.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-[#232938] bg-[#141821] p-4">
          <div className="flex items-center gap-1.5 text-[#22D3A6]">
            <Clock className="h-4 w-4" />
            <span className="text-xs font-medium text-[#8A94A6]">Active Minutes</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-white">{stats.totalMinutes}</p>
        </div>

        <div className="rounded-2xl border border-[#232938] bg-[#141821] p-4">
          <div className="flex items-center gap-1.5 text-[#38BDF8]">
            <Activity className="h-4 w-4" />
            <span className="text-xs font-medium text-[#8A94A6]">Workouts Done</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-white">{stats.totalWorkouts}</p>
        </div>

        <div className="rounded-2xl border border-[#232938] bg-[#141821] p-4">
          <div className="flex items-center gap-1.5 text-[#A78BFA]">
            <TrendingUp className="h-4 w-4" />
            <span className="text-xs font-medium text-[#8A94A6]">Program Level</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-white">Day {state.programDay}</p>
        </div>
      </section>

      {/* Weight Tracker */}
      <section className="rounded-3xl border border-[#232938] bg-[#141821] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-[#22D3A6]" />
            <h2 className="text-sm font-bold text-white">Weight Log</h2>
          </div>

          {weightDeltaDisplay !== null && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                weightDeltaDisplay <= 0
                  ? 'bg-[#22D3A6]/15 text-[#22D3A6]'
                  : 'bg-[#FF5A36]/15 text-[#FF7A45]'
              }`}
            >
              {weightDeltaDisplay <= 0 ? (
                <TrendingDown className="h-3.5 w-3.5" />
              ) : (
                <TrendingUp className="h-3.5 w-3.5" />
              )}
              {weightDeltaDisplay > 0 ? `+${weightDeltaDisplay}` : weightDeltaDisplay} {unit}
            </span>
          )}
        </div>

        {/* Log weight form */}
        <form onSubmit={handleWeightSubmit} className="flex gap-2">
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            min="25"
            max="400"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            placeholder={
              latestWeight
                ? `Current: ${kgToDisplay(latestWeight.value, unit)} ${unit}`
                : `Enter weight (${unit})`
            }
            className="flex-1 rounded-xl border border-[#232938] bg-[#0E121A] px-3.5 py-2.5 text-sm text-white placeholder-[#5E6A80] focus:border-[#FF6B3D] focus:outline-none tabular-nums"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#FF5A36] px-4 py-2.5 text-sm font-bold text-white transition active:scale-95 cursor-pointer"
          >
            Log
          </button>
        </form>

        {/* Trend Chart */}
        {chartData ? (
          <div className="rounded-2xl border border-[#1E2433] bg-[#0E121A] p-3">
            <svg viewBox={`0 0 ${chartData.W} ${chartData.H}`} className="w-full h-28 overflow-visible">
              <defs>
                <linearGradient id="weightArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22D3A6" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#22D3A6" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <path d={chartData.areaPath} fill="url(#weightArea)" />
              <path
                d={chartData.linePath}
                fill="none"
                stroke="#22D3A6"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {chartData.points.map((pt) => (
                <circle key={pt.date} cx={pt.x} cy={pt.y} r="3.2" fill="#0B0D12" stroke="#22D3A6" strokeWidth="2" />
              ))}
            </svg>
            <div className="mt-1 flex items-center justify-between text-[11px] text-[#6F7B91] tabular-nums">
              <span>{chartData.points[0].date}</span>
              <span className="font-semibold text-white">
                {kgToDisplay(latestWeight.value, unit)} {unit}
              </span>
              <span>{chartData.points[chartData.points.length - 1].date}</span>
            </div>
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-[#232938] bg-[#0E121A]/60 py-4 text-center text-xs text-[#6F7B91]">
            {sortedWeights.length === 1
              ? `Latest: ${kgToDisplay(sortedWeights[0].value, unit)} ${unit} — log one more day to see your trend line.`
              : 'Log your morning weight once or twice a week to watch your fat-loss trend.'}
          </p>
        )}

        {/* Recent entries */}
        {sortedWeights.length > 0 && (
          <div className="space-y-1.5 max-h-36 overflow-y-auto">
            {[...sortedWeights]
              .reverse()
              .slice(0, 6)
              .map((entry) => (
                <div
                  key={entry.date}
                  className="flex items-center justify-between rounded-xl bg-[#0E121A] px-3 py-2 text-xs"
                >
                  <span className="text-[#8A94A6] tabular-nums">{entry.date}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-bold tabular-nums text-white">
                      {kgToDisplay(entry.value, unit)} {unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteWeight(entry.date)}
                      aria-label={`Delete ${entry.date} weight`}
                      className="text-[#5E6A80] hover:text-[#FF7A45] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>

      {/* Settings & Backup */}
      <section className="rounded-3xl border border-[#232938] bg-[#141821] p-4 space-y-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#8A94A6]" />
          <h2 className="text-sm font-bold text-white">Preferences & Backup</h2>
        </div>

        {/* Difficulty Offset */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-white">Daily Intensity</p>
            <p className="text-[11px] text-[#8A94A6]">Auto-scales every day · fine-tune here</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onAdjustDifficulty(-1)}
              disabled={state.difficultyOffset <= -3}
              aria-label="Decrease difficulty"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#232938] bg-[#0E121A] text-white disabled:opacity-35 cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-16 text-center text-xs font-bold text-[#E2E8F0]">{difficultyLabel}</span>
            <button
              type="button"
              onClick={() => onAdjustDifficulty(1)}
              disabled={state.difficultyOffset >= 5}
              aria-label="Increase difficulty"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#232938] bg-[#0E121A] text-white disabled:opacity-35 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Weight Unit */}
        <div className="flex items-center justify-between border-t border-[#1E2433] pt-3.5">
          <p className="text-sm font-medium text-white">Weight Unit</p>
          <div className="flex rounded-xl border border-[#232938] bg-[#0E121A] p-0.5">
            {(['kg', 'lb'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => onUpdateUnit(u)}
                className={`rounded-lg px-3 py-1 text-xs font-bold uppercase transition cursor-pointer ${
                  unit === u ? 'bg-[#FF5A36] text-white' : 'text-[#8A94A6]'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        {/* Sound */}
        <div className="flex items-center justify-between border-t border-[#1E2433] pt-3.5">
          <p className="text-sm font-medium text-white">Timer Sound Cues</p>
          <button
            type="button"
            onClick={onToggleSound}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              state.settings.soundEnabled
                ? 'bg-[#22D3A6]/15 text-[#22D3A6] border border-[#22D3A6]/35'
                : 'bg-[#0E121A] text-[#8A94A6] border border-[#232938]'
            }`}
          >
            {state.settings.soundEnabled ? 'On' : 'Muted'}
          </button>
        </div>

        {/* Backup / Restore */}
        <div className="grid grid-cols-2 gap-2 border-t border-[#1E2433] pt-3.5">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#232938] bg-[#0E121A] py-2.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#323B50] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export Backup
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#232938] bg-[#0E121A] py-2.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#323B50] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Restore Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {/* Reset */}
        <div className="border-t border-[#1E2433] pt-3">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full py-1.5 text-center text-xs font-medium text-[#6F7B91] hover:text-[#FF7A45] cursor-pointer"
            >
              Reset all progress
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FF4229]/30 bg-[#FF4229]/10 p-2.5">
              <span className="text-xs font-semibold text-[#FF7A45]">Erase all data?</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg bg-[#1A202E] px-3 py-1 text-xs font-semibold text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetAll()
                    setConfirmReset(false)
                  }}
                  className="rounded-lg bg-[#FF4229] px-3 py-1 text-xs font-semibold text-white cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
