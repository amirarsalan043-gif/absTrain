import type { AppState, DailyHabits, WorkoutLog } from '../types'

const STORAGE_KEY = 'coreburn_state_v1'

export const DEFAULT_STATE: AppState = {
  programDay: 1,
  difficultyOffset: 0,
  completions: {},
  habits: {},
  weights: [],
  settings: {
    unit: 'kg',
    soundEnabled: true,
    burnMode: 'hard',
  },
}

/** Local YYYY-MM-DD key so midnight matches the user's phone clock */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  dt.setDate(dt.getDate() + delta)
  return getLocalDateKey(dt)
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_STATE
    const parsed = JSON.parse(raw) as Partial<AppState>
    return {
      programDay: typeof parsed.programDay === 'number' && parsed.programDay >= 1 ? parsed.programDay : 1,
      difficultyOffset:
        typeof parsed.difficultyOffset === 'number'
          ? Math.max(-3, Math.min(5, parsed.difficultyOffset))
          : 0,
      completions: parsed.completions && typeof parsed.completions === 'object' ? parsed.completions : {},
      habits: parsed.habits && typeof parsed.habits === 'object' ? parsed.habits : {},
      weights: Array.isArray(parsed.weights) ? parsed.weights : [],
      settings: {
        unit: parsed.settings?.unit === 'lb' ? 'lb' : 'kg',
        soundEnabled: parsed.settings?.soundEnabled ?? true,
        burnMode:
          parsed.settings?.burnMode === 'standard' ||
          parsed.settings?.burnMode === 'hard' ||
          parsed.settings?.burnMode === 'beast'
            ? parsed.settings.burnMode
            : 'hard',
        goalWeightKg:
          typeof parsed.settings?.goalWeightKg === 'number' ? parsed.settings.goalWeightKg : undefined,
      },
    }
  } catch {
    return DEFAULT_STATE
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getTodayHabits(state: AppState, dateKey: string): DailyHabits {
  return state.habits[dateKey] ?? { deficit: false, water: false, steps: false }
}

export function calculateStreaks(completions: Record<string, WorkoutLog>, todayKey: string): {
  currentStreak: number
  bestStreak: number
} {
  const keys = Object.keys(completions).sort()
  if (keys.length === 0) return { currentStreak: 0, bestStreak: 0 }

  // Best streak across all recorded dates
  let best = 1
  let run = 1
  for (let i = 1; i < keys.length; i++) {
    if (addDays(keys[i - 1], 1) === keys[i]) {
      run += 1
      if (run > best) best = run
    } else {
      run = 1
    }
  }

  // Current streak: counts back from today (or yesterday if today isn't done yet)
  let current = 0
  let cursor = completions[todayKey] ? todayKey : addDays(todayKey, -1)
  while (completions[cursor]) {
    current += 1
    cursor = addDays(cursor, -1)
  }

  return { currentStreak: current, bestStreak: Math.max(best, current) }
}

export function kgToDisplay(kg: number, unit: 'kg' | 'lb'): number {
  const val = unit === 'lb' ? kg * 2.20462 : kg
  return Math.round(val * 10) / 10
}

export function displayToKg(val: number, unit: 'kg' | 'lb'): number {
  const kg = unit === 'lb' ? val / 2.20462 : val
  return Math.round(kg * 100) / 100
}
