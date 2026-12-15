import { EXERCISES } from '../data/exercises'
import type { BurnMode, DailyWorkout, Exercise, ExerciseCategory } from '../types'

function getPhase(day: number): { number: number; name: string } {
  if (day <= 7) return { number: 1, name: 'Ignition Shred' }
  if (day <= 14) return { number: 2, name: 'Metabolic Burn' }
  if (day <= 21) return { number: 3, name: 'Core Torch' }
  if (day <= 30) return { number: 4, name: 'Extreme Shred' }
  return { number: 5, name: 'Elite Mastery' }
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

function computeParameters(day: number, difficultyOffset: number, burnMode: BurnMode) {
  const modeBonus = burnMode === 'beast' ? 8 : burnMode === 'hard' ? 3 : 0
  const effectiveLevel = Math.max(1, day + difficultyOffset * 2 + modeBonus)

  // High-burn intervals: starts at 35s on Hard Day 1 (40s+ on Beast) and climbs up to 55s
  const workSec = Math.min(55, 32 + Math.ceil(effectiveLevel * 0.85))

  // Short rest keeps heart rate spiked in the fat-burning zone (15s down to 10s)
  const restSec = Math.max(10, 16 - Math.floor((effectiveLevel - 1) / 4))

  // Higher round volume for real calorie burn: 3 -> 4 -> 5 rounds
  const rounds =
    burnMode === 'beast'
      ? effectiveLevel <= 14
        ? 4
        : 5
      : effectiveLevel <= 9
        ? 3
        : effectiveLevel <= 22
          ? 4
          : 5

  // Exercises per circuit: 6 -> 7 -> 8 -> 9 moves
  const moveCount =
    effectiveLevel <= 6 ? 6 : effectiveLevel <= 14 ? 7 : effectiveLevel <= 24 ? 8 : 9

  const roundRestSec = burnMode === 'beast' ? 25 : effectiveLevel <= 10 ? 35 : 30

  // Unlock Tier 2 & Tier 3 sweat-inducing moves quickly
  const maxTier: 1 | 2 | 3 = effectiveLevel <= 3 ? 2 : effectiveLevel <= 9 ? 2 : 3
  const minTier: 1 | 2 | 3 = effectiveLevel <= 11 ? 1 : 2

  return { effectiveLevel, workSec, restSec, rounds, moveCount, roundRestSec, maxTier, minTier }
}

function estimateCalories(
  exercises: Exercise[],
  workSec: number,
  restSec: number,
  rounds: number,
  weightKg = 78
): number {
  const avgMet = exercises.reduce((sum, e) => sum + e.met, 0) / exercises.length
  const totalWorkMin = (exercises.length * workSec * rounds) / 60
  const totalRestMin = (Math.max(0, exercises.length - 1) * restSec * rounds) / 60
  // Work calories + elevated heart-rate rest calories (active HIIT recovery ~3.8 MET) + 12% EPOC afterburn
  const workKcal = avgMet * 3.5 * (weightKg / 200) * totalWorkMin
  const restKcal = 3.8 * 3.5 * (weightKg / 200) * totalRestMin
  return Math.round((workKcal + restKcal) * 1.12)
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
  userWeightKg = 78,
  burnMode: BurnMode = 'hard'
): DailyWorkout {
  const safeDay = Math.max(1, programDay)
  const phase = getPhase(safeDay)
  const isRecovery = safeDay % 7 === 0

  if (isRecovery) {
    const recoveryExercises = EXERCISES.filter((e) => e.category === 'recovery')
    const workSec = burnMode === 'beast' ? 45 : 40
    const restSec = 12
    const rounds = 3
    const roundRestSec = 25
    const totalDurationSec = totalWorkoutSeconds(
      recoveryExercises.length,
      workSec,
      restSec,
      rounds,
      roundRestSec
    )
    return {
      programDay: safeDay,
      title: 'Active Recovery & Core Flow',
      subtitle: 'Keep burning calories while flushing soreness for tomorrow’s jump.',
      phaseName: phase.name,
      phaseNumber: phase.number,
      isRecovery: true,
      workSec,
      restSec,
      roundRestSec,
      rounds,
      exercises: recoveryExercises,
      totalDurationSec,
      estimatedCalories: estimateCalories(
        recoveryExercises,
        workSec,
        restSec,
        rounds,
        userWeightKg
      ),
      intensityScore: 48,
      progressionNote: 'Active recovery day — tomorrow ramps up even harder',
    }
  }

  const params = computeParameters(safeDay, difficultyOffset, burnMode)
  const prevParams = safeDay > 1 ? computeParameters(safeDay - 1, difficultyOffset, burnMode) : null

  // Heavy fat-burn + abs interleaving (50% high-MET HIIT + 50% hard abs = max calorie torch)
  const focusCycle = (safeDay - Math.floor(safeDay / 7)) % 3
  const focusTemplates: {
    title: string
    subtitle: string
    pattern: ExerciseCategory[]
  }[] = [
    {
      title: 'Max Calorie Torch & Full Abs',
      subtitle: 'Non-stop HIIT fat burners stacked with upper & lower ab shredders.',
      pattern: [
        'fat-burn',
        'upper-abs',
        'fat-burn',
        'lower-abs',
        'fat-burn',
        'deep-core',
        'fat-burn',
        'obliques',
        'fat-burn',
      ],
    },
    {
      title: 'HIIT Belly Fat & Oblique Blast',
      subtitle: 'High-output metabolic bursts targeting stubborn lower abs and waist.',
      pattern: [
        'fat-burn',
        'lower-abs',
        'fat-burn',
        'obliques',
        'fat-burn',
        'lower-abs',
        'fat-burn',
        'deep-core',
        'fat-burn',
      ],
    },
    {
      title: 'Extreme Core Conditioning',
      subtitle: 'Brutal heart-rate spikes paired with deep core & six-pack finishers.',
      pattern: [
        'fat-burn',
        'deep-core',
        'fat-burn',
        'upper-abs',
        'fat-burn',
        'obliques',
        'fat-burn',
        'lower-abs',
        'fat-burn',
      ],
    },
  ]

  const template = focusTemplates[focusCycle]
  const usedIds = new Set<string>()
  const exercises: Exercise[] = []

  for (let i = 0; i < params.moveCount; i++) {
    const category = template.pattern[i % template.pattern.length]
    const ex = pickByCategory(category, params.maxTier, params.minTier, safeDay * 5 + i, usedIds)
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
      (params.workSec / 55) * 35 +
        ((16 - params.restSec) / 6) * 20 +
        (params.rounds / 5) * 25 +
        (params.moveCount / 9) * 20
    )
  )

  const deltas: string[] = []
  if (!prevParams || (safeDay - 1) % 7 === 0) {
    if (safeDay === 1) {
      deltas.push(
        burnMode === 'beast'
          ? 'Beast Mode active — max calorie burn from Day 1'
          : 'High-burn baseline — gets harder every completed day'
      )
    } else {
      deltas.push(`New week jump · ${params.rounds} rounds @ ${params.workSec}s/${params.restSec}s`)
    }
  } else {
    if (params.rounds > prevParams.rounds) deltas.push(`+1 round (${params.rounds} total)`)
    if (params.moveCount > prevParams.moveCount) deltas.push(`+1 move (${params.moveCount} exercises)`)
    if (params.workSec > prevParams.workSec)
      deltas.push(`+${params.workSec - prevParams.workSec}s work interval`)
    if (params.restSec < prevParams.restSec)
      deltas.push(`-${prevParams.restSec - params.restSec}s rest`)
    if (params.maxTier > prevParams.maxTier) deltas.push(`Tier ${params.maxTier} killer moves unlocked`)
    if (deltas.length === 0) deltas.push('Fresh high-MET combos for progressive overload')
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
    estimatedCalories: estimateCalories(
      exercises,
      params.workSec,
      params.restSec,
      params.rounds,
      userWeightKg
    ),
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
