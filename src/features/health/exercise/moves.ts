import type { BmiCategory } from '../bmi'
import type { PictureIds } from './pictures'

export type MoveKind = 'reps' | 'hold' | 'steps' | 'stairs' | 'flex'

export type Move = {
  activity: string
  lowImpactActivity?: string
  lowImpactKind?: MoveKind
  kind: MoveKind
  pictures: PictureIds
  lowImpactPictures?: PictureIds
}

export const moves = {
  pushUp: {
    activity: 'Push-up',
    lowImpactActivity: 'Push-up dari lutut (knee push-up)',
    kind: 'reps',
    pictures: ['push-up'],
    lowImpactPictures: ['knee-push-up'],
  },
  chairDip: {
    activity: 'Tricep dip pakai kursi',
    kind: 'reps',
    pictures: ['chair-dip'],
  },
  plank: {
    activity: 'Plank',
    kind: 'hold',
    pictures: ['plank'],
  },
  sidePlank: {
    activity: 'Side plank (kanan-kiri)',
    kind: 'hold',
    pictures: ['side-plank'],
  },
  squat: {
    activity: 'Squat bodyweight',
    kind: 'reps',
    pictures: ['squat'],
  },
  lunge: {
    activity: 'Lunge bergantian kaki',
    kind: 'reps',
    pictures: ['lunge'],
  },
  gluteBridge: {
    activity: 'Glute bridge (angkat pinggul)',
    kind: 'reps',
    pictures: ['glute-bridge'],
  },
  wallSit: {
    activity: 'Wall sit (duduk bersandar tembok)',
    kind: 'hold',
    pictures: ['wall-sit'],
  },
  sitUp: {
    activity: 'Sit-up / crunch',
    kind: 'reps',
    pictures: ['sit-up'],
  },
  bicycleCrunch: {
    activity: 'Bicycle crunch',
    kind: 'reps',
    pictures: ['bicycle-crunch'],
  },
  jumpingJack: {
    activity: 'Jumping jack',
    lowImpactActivity: 'Jalan cepat di tempat',
    lowImpactKind: 'steps',
    kind: 'reps',
    pictures: ['jumping-jack'],
    lowImpactPictures: ['walk'],
  },
  mountainClimber: {
    activity: 'Mountain climber',
    lowImpactActivity: 'Marching in place (jalan di tempat, lutut naik)',
    lowImpactKind: 'steps',
    kind: 'reps',
    pictures: ['mountain-climber'],
    lowImpactPictures: ['march'],
  },
  jalanCepat: {
    activity: 'Jalan cepat di tempat / keliling rumah',
    kind: 'steps',
    pictures: ['walk'],
  },
  naikTurunTangga: {
    activity: 'Naik-turun tangga rumah',
    kind: 'stairs',
    pictures: ['stairs'],
  },
  yoga: {
    activity: 'Yoga / peregangan',
    kind: 'flex',
    pictures: ['cat-cow', 'childs-pose', 'butterfly'],
  },
} as const satisfies Record<string, Move>

type MoveId = keyof typeof moves

export type Tier = {
  repsSets: number
  repsCount: number
  holdSets: number
  holdSeconds: number
  stepsSets: number
  stepsCount: number
  stairsSets: number
  stairsCount: number
  flexSets: number
  flexSeconds: number
  lowImpact: boolean
  cue: string
}

export const tiers: Record<BmiCategory, Tier> = {
  kurus: {
    repsSets: 3,
    repsCount: 15,
    holdSets: 3,
    holdSeconds: 35,
    stepsSets: 3,
    stepsCount: 50,
    stairsSets: 3,
    stairsCount: 25,
    flexSets: 5,
    flexSeconds: 20,
    lowImpact: false,
    cue: 'Kalau sudah terasa ringan, tambah pelan-pelan tiap minggu.',
  },
  normal: {
    repsSets: 3,
    repsCount: 12,
    holdSets: 3,
    holdSeconds: 30,
    stepsSets: 3,
    stepsCount: 45,
    stairsSets: 3,
    stairsCount: 20,
    flexSets: 5,
    flexSeconds: 20,
    lowImpact: false,
    cue: 'Yang penting rutin.',
  },
  berisiko: {
    repsSets: 3,
    repsCount: 10,
    holdSets: 3,
    holdSeconds: 25,
    stepsSets: 3,
    stepsCount: 50,
    stairsSets: 3,
    stairsCount: 20,
    flexSets: 4,
    flexSeconds: 20,
    lowImpact: false,
    cue: 'Lakukan dengan napas yang masih nyaman.',
  },
  obesitas_1: {
    repsSets: 2,
    repsCount: 10,
    holdSets: 2,
    holdSeconds: 20,
    stepsSets: 3,
    stepsCount: 40,
    stairsSets: 2,
    stairsCount: 15,
    flexSets: 4,
    flexSeconds: 15,
    lowImpact: true,
    cue: 'Gerakannya ringan untuk lutut. Berhenti kalau sakit.',
  },
  obesitas_2: {
    repsSets: 2,
    repsCount: 8,
    holdSets: 2,
    holdSeconds: 15,
    stepsSets: 2,
    stepsCount: 30,
    stairsSets: 2,
    stairsCount: 10,
    flexSets: 3,
    flexSeconds: 15,
    lowImpact: true,
    cue: 'Sedikit dulu, yang penting rutin. Berhenti kalau sakit.',
  },
}

export type Gender = 'pria' | 'wanita'

export const movesByDay: Record<Gender | 'netral', MoveId[][]> = {
  pria: [
    ['pushUp', 'plank'],
    ['squat', 'lunge'],
    ['jumpingJack', 'naikTurunTangga'],
    ['chairDip', 'sitUp'],
    ['pushUp', 'squat', 'mountainClimber'],
    ['jalanCepat'],
    ['yoga'],
  ],
  wanita: [
    ['squat', 'gluteBridge'],
    ['sitUp', 'bicycleCrunch'],
    ['jumpingJack', 'naikTurunTangga'],
    ['lunge', 'wallSit'],
    ['squat', 'pushUp', 'plank'],
    ['jalanCepat'],
    ['yoga'],
  ],
  netral: [
    ['pushUp', 'squat'],
    ['plank', 'sitUp'],
    ['jumpingJack', 'naikTurunTangga'],
    ['squat', 'lunge'],
    ['pushUp', 'squat', 'mountainClimber'],
    ['jalanCepat'],
    ['yoga'],
  ],
}
