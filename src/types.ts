export type ExerciseCategory =
  | 'fat-burn'
  | 'upper-abs'
  | 'lower-abs'
  | 'obliques'
  | 'deep-core'
  | 'recovery'

export type ExercisePose =
  | 'high-knees'
  | 'jumping-jacks'
  | 'squat'
  | 'mountain-climber'
  | 'burpee'
  | 'skater'
  | 'crunch'
  | 'leg-raise'
  | 'flutter'
  | 'bicycle'
  | 'twist'
  | 'plank'
  | 'side-plank'
  | 'dead-bug'
  | 'v-up'
  | 'stretch'

export interface Exercise {
  id: string
  name: string
  category: ExerciseCategory
  tier: 1 | 2 | 3
  met: number
  cues: [string, string]
  pose: ExercisePose
}

export interface DailyWorkout {
  programDay: number
  title: string
  subtitle: string
  phaseName: string
  phaseNumber: number
  isRecovery: boolean
  workSec: number
  restSec: number
  roundRestSec: number
  rounds: number
  exercises: Exercise[]
  totalDurationSec: number
  estimatedCalories: number
  intensityScore: number
  progressionNote: string
}

export type EffortRating = 'easy' | 'just-right' | 'hard'

export interface WorkoutLog {
  date: string // YYYY-MM-DD
  programDay: number
  title: string
  phaseName: string
  isRecovery: boolean
  durationSec: number
  calories: number
  rounds: number
  workSec: number
  restSec: number
  exercisesCount: number
  effort?: EffortRating
  completedAt: string
}

export interface DailyHabits {
  deficit: boolean
  water: boolean
  steps: boolean
}

export interface WeightEntry {
  date: string // YYYY-MM-DD
  value: number // stored in user's current unit or kg? Store in kg internally, convert for display!
}

export type BurnMode = 'standard' | 'hard' | 'beast'

export interface UserSettings {
  unit: 'kg' | 'lb'
  soundEnabled: boolean
  burnMode: BurnMode
  goalWeightKg?: number
}

export interface AppState {
  programDay: number
  difficultyOffset: number
  completions: Record<string, WorkoutLog>
  habits: Record<string, DailyHabits>
  weights: WeightEntry[]
  settings: UserSettings
}
