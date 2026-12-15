import { EXERCISES } from '../data/exercises'
import type { DailyWorkout, Exercise, ExerciseCategory } from '../types'

function getPhase(day: number): { number: number; name: string } {
  if (day <= 7) return { number: 1, name: 'Ignition' }
  if (day <= 14) return { number: 2, name: 'Fat Burn' }
  if (day <= 21) return { number: 3, name: 'Core Sculpt' }
  if (day <= 30) return { number: 4, name: 'Shred Peak' }
  return { number: 5, name: 'Mastery' }
}

/**
 * Deterministic picker so a given programDay always generates the same
 * structured workout, while rotating variations cleanly day-to-day.
 */
function pickByCategory(
  category: ExerciseCategory,
  maxTier: 1 | 2 | 3,
  minTier: 1 | 2 | 3,
  seed: number,
  usedIds: Set<string>
): Exercise {
  let candidates = EXERCISES.filter(
    (e) => e.category === category && e.tier >= minTier && e.tier <= maxTier && !usedIds.has(e.id)
  )
  if (candidates.length === 0) {
    candidates = EXERCISES.filter(
      (e) => e.category === category && e.tier <= maxTier && !usedIds.has(e.id)
    )
  }
  if (candidates.length === 0) {
    candidates = EXERCISES.filter((e) => e.category === category && !usedIds.has(e.id))
  }
  const picked = candidates[Math.abs(seed) % candidates.length]
  usedIds.add(picked.id)
  return picked
}

function computeParameters(day: number, difficultyOffset: number) {
  const effectiveLevel = Math.max(1, day + difficultyOffset * 2)

  // Work interval scales smoothly from 25s (Day 1) up to 48s (Mastery)
  const workSec = Math.min(48, 24 + Math.ceil(effectiveLevel * 0.8))

  // Rest tightens smoothly from 20s (Day 1) down to 10s as conditioning builds
  const restSec = Math.max(10, 20 - Math.floor((effectiveLevel - 1) / 3))

  // Rounds progress: 2 -> 3 -> 4
  const rounds = effectiveLevel <= 7 ? 2 : effectiveLevel <= 21 ? 3 : 4

  // Moves per circuit: 5 -> 6 -> 7 -> 8
  const moveCount =
    effectiveLevel <= 4 ? 5 : effectiveLevel <= 11 ? 6 : effectiveLevel <= 22 ? 7 : 8

  const roundRestSec = effectiveLevel <= 10 ? 45 : 35

  const maxTier: 1 | 2 | 3 = effectiveLevel <= 3 ? 1 : effectiveLevel <= 12 ? 2 : 3
  const minTier: 1 | 2 | 3 = effectiveLevel <= 8 ? 1 : effectiveLevel <= 22 ? 2 : 2

  return { effectiveLevel, workSec, restSec, rounds, moveCount, roundRestSec, maxTier, minTier }
}

function estimateCalories(exercises: Exercise[], workSec: number, rounds: number, weightKg = 78): number {
  const avgMet = exercises.reduce((sum, e) => sum + e.met, 0) / exercises.length
  const totalWorkMinutes = (exercises.length * workSec * rounds) / 60
  // Standard kcal/min formula: MET * 3.5 * weightKg / 200 (plus EPOC/rest heart-rate carry ~15%)
  const kcal = avgMet * 3.5 * (weightKg / 200) * totalWorkMinutes * 1.15
  return Math.round(kcal)
}

function totalWorkoutSeconds(
  exerciseCount: number,
  workSec: number,
  restSec: number,
  rounds: number,
  roundRestSec: number
): number {
  const perRound = exerciseCount * workSec + Math.max(0, exerciseCount - 1) * restSec
  return perRound * rounds + Math.max(0, rounds - 1) * roundRestSec
}

export function generateDailyWorkout(
  programDay: number,
  difficultyOffset = 0,
  userWeightKg = 78
): DailyWorkout {
  const safeDay = Math.max(1, programDay)
  const phase = getPhase(safeDay)
  const isRecovery = safeDay % 7 === 0

  if (isRecovery) {
    const recoveryExercises = EXERCISES.filter((e) => e.category === 'recovery')
    const workSec = 35
    const restSec = 15
    const rounds = 2
    const roundRestSec = 30
    const totalDurationSec = totalWorkoutSeconds(
      recoveryExercises.length,
      workSec,
      restSec,
      rounds,
      roundRestSec
    )
    return {
      programDay: safeDay,
      title: 'Active Recovery & Deep Core',
      subtitle: 'Restore your spine, flush soreness, and keep your streak alive.',
      phaseName: phase.name,
      phaseNumber: phase.number,
      isRecovery: true,
      workSec,
      restSec,
      roundRestSec,
      rounds,
      exercises: recoveryExercises,
      totalDurationSec,
      estimatedCalories: estimateCalories(recoveryExercises, workSec, rounds, userWeightKg),
      intensityScore: 30,
      progressionNote: 'Scheduled recovery day — tomorrow steps up in intensity',
    }
  }

  const params = computeParameters(safeDay, difficultyOffset)
  const prevParams = safeDay > 1 ? computeParameters(safeDay - 1, difficultyOffset) : null

  // Alternate training emphasis across non-recovery days so fat burn + full abs stay balanced
  const focusCycle = (safeDay - Math.floor(safeDay / 7)) % 3
  const focusTemplates: {
    title: string
    subtitle: string
    pattern: ExerciseCategory[]
  }[] = [
    {
      title: 'Metabolic Fat Burn & Full Abs',
      subtitle: 'HIIT bursts paired with upper & lower ab sculptors.',
      pattern: [
        'fat-burn',
        'upper-abs',
        'fat-burn',
        'lower-abs',
        'deep-core',
        'fat-burn',
        'obliques',
        'lower-abs',
      ],
    },
    {
      title: 'Lower Belly & Oblique Shred',
      subtitle: 'Targets stubborn lower abs and waist while torching calories.',
      pattern: [
        'fat-burn',
        'lower-abs',
        'obliques',
        'fat-burn',
        'lower-abs',
        'deep-core',
        'fat-burn',
        'obliques',
      ],
    },
    {
      title: 'HIIT Core Torch Circuit',
      subtitle: 'High-tempo fat-loss intervals with deep core finishers.',
      pattern: [
        'fat-burn',
        'deep-core',
        'fat-burn',
        'upper-abs',
        'obliques',
        'fat-burn',
        'lower-abs',
        'deep-core',
      ],
    },
  ]

  const template = focusTemplates[focusCycle]
  const usedIds = new Set<string>()
  const exercises: Exercise[] = []

  for (let i = 0; i < params.moveCount; i++) {
    const category = template.pattern[i % template.pattern.length]
    const ex = pickByCategory(category, params.maxTier, params.minTier, safeDay * 3 + i, usedIds)
    exercises.push(ex)
  }

  const totalDurationSec = totalWorkoutSeconds(
    exercises.length,
    params.workSec,
    params.restSec,
    params.rounds,
    params.roundRestSec
  )

  const intensityScore = Math.min(
    100,
    Math.round(
      ((params.workSec / 48) * 35 +
        ((21 - params.restSec) / 10) * 20 +
        (params.rounds / 4) * 25 +
        (params.moveCount / 8) * 20)
    )
  )

  // Clear human-readable badge showing HOW today got harder than yesterday
  const deltas: string[] = []
  if (!prevParams || (safeDay - 1) % 7 === 0) {
    if (safeDay === 1) {
      deltas.push('Day 1 baseline — builds automatically every day')
    } else {
      deltas.push(`Fresh week step-up · ${params.workSec}s work / ${params.restSec}s rest`)
    }
  } else {
    if (params.rounds > prevParams.rounds) deltas.push(`+1 round (${params.rounds} total)`)
    if (params.moveCount > prevParams.moveCount) deltas.push(`+1 exercise (${params.moveCount} moves)`)
    if (params.workSec > prevParams.workSec)
      deltas.push(`+${params.workSec - prevParams.workSec}s work interval`)
    if (params.restSec < prevParams.restSec)
      deltas.push(`-${prevParams.restSec - params.restSec}s rest`)
    if (params.maxTier > prevParams.maxTier) deltas.push(`Tier ${params.maxTier} moves unlocked`)
    if (deltas.length === 0) deltas.push('Rotated core angles for progressive overload')
  }

  return {
    programDay: safeDay,
    title: template.title,
    subtitle: template.subtitle,
    phaseName: phase.name,
    phaseNumber: phase.number,
    isRecovery: false,
    workSec: params.workSec,
    restSec: params.restSec,
    roundRestSec: params.roundRestSec,
    rounds: params.rounds,
    exercises,
    totalDurationSec,
    estimatedCalories: estimateCalories(exercises, params.workSec, params.rounds, userWeightKg),
    intensityScore,
    progressionNote: deltas.slice(0, 2).join(' · '),
  }
}

export function formatDurationShort(totalSec: number): string {
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  if (secs === 0) return `${mins}m`
  return `${mins}m ${secs}s`
}

export function formatClock(totalSec: number): string {
  const clamped = Math.max(0, Math.ceil(totalSec))
  const mins = Math.floor(clamped / 60)
  const secs = clamped % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
