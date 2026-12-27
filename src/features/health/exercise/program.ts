import type { BmiCategory } from '../bmi'
import {
  type Gender,
  type Move,
  type MoveKind,
  moves,
  movesByDay,
  type Tier,
  tiers,
} from './moves'
import type { PictureIds } from './pictures'

export type ProgramUnit = 'kali' | 'detik' | 'langkah' | 'anak tangga'

export type ProgramItem = {
  activity: string
  sets: number
  count: number
  unit: ProgramUnit
  isHeld?: boolean
  pictures: PictureIds
}

export type Phase = { name: string; weeks: string; multiplier: number }

const MS_PER_WEEK = 7 * 86_400_000
const WEEKS_PER_PHASE = 2
const SECONDS_BETWEEN_SETS = 15

export const phases: Phase[] = [
  { name: 'Mulai', weeks: 'minggu 1 dan 2', multiplier: 1 },
  { name: 'Naik sedikit', weeks: 'minggu 3 dan 4', multiplier: 1.2 },
  { name: 'Lebih kuat', weeks: 'minggu 5 dan 6', multiplier: 1.4 },
  { name: 'Bertahan', weeks: 'minggu 7 dan seterusnya', multiplier: 1.5 },
]

const WARM_UP: ProgramItem = {
  activity: 'Pemanasan (peregangan ringan & jalan di tempat)',
  pictures: ['arm-circles', 'shoulder-stretch', 'march'],
  sets: 1,
  count: 60,
  unit: 'detik',
}

const COOL_DOWN: ProgramItem = {
  activity: 'Pendinginan (peregangan penutup)',
  pictures: ['quad-stretch', 'calf-stretch', 'forward-fold'],
  sets: 1,
  count: 60,
  unit: 'detik',
}

const WITHOUT_WEIGHT: ProgramItem = {
  activity: 'Jalan santai di rumah',
  pictures: ['walk'],
  sets: 3,
  count: 40,
  unit: 'langkah',
}

export function currentPhase(firstLogAt: string | null, now: Date): number {
  if (!firstLogAt) return 0
  const weeks = Math.floor((now.getTime() - Date.parse(firstLogAt)) / MS_PER_WEEK)
  return Math.min(phases.length - 1, Math.max(0, Math.floor(weeks / WEEKS_PER_PHASE)))
}

function amountOf(
  kind: MoveKind,
  tier: Tier,
): { sets: number; count: number; unit: ProgramUnit; step: number } {
  switch (kind) {
    case 'reps':
      return { sets: tier.repsSets, count: tier.repsCount, unit: 'kali', step: 1 }
    case 'hold':
      return { sets: tier.holdSets, count: tier.holdSeconds, unit: 'detik', step: 5 }
    case 'steps':
      return { sets: tier.stepsSets, count: tier.stepsCount, unit: 'langkah', step: 5 }
    case 'stairs':
      return {
        sets: tier.stairsSets,
        count: tier.stairsCount,
        unit: 'anak tangga',
        step: 5,
      }
    case 'flex':
      return { sets: tier.flexSets, count: tier.flexSeconds, unit: 'detik', step: 5 }
  }
}

function toItem(move: Move, tier: Tier, multiplier: number): ProgramItem {
  const kind = (tier.lowImpact && move.lowImpactKind) || move.kind
  const { sets, count, unit, step } = amountOf(kind, tier)
  return {
    activity: (tier.lowImpact && move.lowImpactActivity) || move.activity,
    sets,
    count: Math.max(step, Math.round((count * multiplier) / step) * step),
    unit,
    isHeld: kind === 'hold',
    pictures: (tier.lowImpact && move.lowImpactPictures) || move.pictures,
  }
}

export function weeklyProgram(
  category: BmiCategory | null,
  gender: Gender | null,
  phase: number,
): ProgramItem[][] {
  const multiplier = phases[phase]?.multiplier ?? 1
  return movesByDay[gender ?? 'netral'].map((ids) => {
    const items = category
      ? ids.map((id) => toItem(moves[id], tiers[category], multiplier))
      : [WITHOUT_WEIGHT]
    return [WARM_UP, ...items, COOL_DOWN]
  })
}

export function adviceFor(category: BmiCategory | null): string | null {
  return category ? tiers[category].cue : null
}

export function describeAmount({ sets, count, unit, isHeld }: ProgramItem): string {
  const amount = `${isHeld ? 'tahan ' : ''}${count} ${unit}`
  return sets === 1 ? amount : `${sets} set, ${amount}`
}

function secondsOfMoving({ sets, count, unit }: ProgramItem): number {
  const secondsEach = unit === 'detik' ? 1 : unit === 'kali' ? 3 : 0.6
  return sets * count * secondsEach
}

export function estimateMinutes(item: ProgramItem): number {
  return Math.max(1, Math.round(secondsOfMoving(item) / 60))
}

export function estimateSeconds(item: ProgramItem): number {
  return Math.ceil(secondsOfMoving(item) + (item.sets - 1) * SECONDS_BETWEEN_SETS)
}
