import type { BmiCategory } from '../bmi'

export type MoveKind = 'reps' | 'hold' | 'steps' | 'stairs' | 'flex'

export type Move = {
  activity: string
  lowImpactActivity?: string
  lowImpactKind?: MoveKind
  note: string
  kind: MoveKind
}

export const moves = {
  pushUp: {
    activity: 'Push-up',
    lowImpactActivity: 'Push-up dari lutut (knee push-up)',
    note: 'Untuk dada, bahu, dan lengan. Jaga punggung tetap lurus.',
    kind: 'reps',
  },
  chairDip: {
    activity: 'Tricep dip pakai kursi',
    note: 'Pegangan di tepi kursi, tekuk siku ke belakang lalu dorong naik.',
    kind: 'reps',
  },
  plank: {
    activity: 'Plank',
    note: 'Tahan badan lurus dari kepala sampai tumit, perut dikencangkan.',
    kind: 'hold',
  },
  sidePlank: {
    activity: 'Side plank (kanan-kiri)',
    note: 'Latih otot samping perut, boleh lutut ditekuk kalau masih berat.',
    kind: 'hold',
  },
  squat: {
    activity: 'Squat bodyweight',
    note: 'Turun seperti mau duduk, lutut jangan melewati ujung jari kaki.',
    kind: 'reps',
  },
  lunge: {
    activity: 'Lunge bergantian kaki',
    note: 'Jaga keseimbangan, lutut depan tertekuk sekitar 90 derajat.',
    kind: 'reps',
  },
  gluteBridge: {
    activity: 'Glute bridge (angkat pinggul)',
    note: 'Kencangkan otot bokong dan paha belakang waktu di atas.',
    kind: 'reps',
  },
  wallSit: {
    activity: 'Wall sit (duduk bersandar tembok)',
    note: 'Posisi seperti duduk di kursi, punggung menempel ke tembok.',
    kind: 'hold',
  },
  sitUp: {
    activity: 'Sit-up / crunch',
    note: 'Kencangkan perut, jangan menarik leher.',
    kind: 'reps',
  },
  bicycleCrunch: {
    activity: 'Bicycle crunch',
    note: 'Gerakan siku ke lutut berlawanan pelan-pelan.',
    kind: 'reps',
  },
  jumpingJack: {
    activity: 'Jumping jack',
    lowImpactActivity: 'Jalan cepat di tempat',
    lowImpactKind: 'steps',
    note: 'Gerakan ringan untuk seluruh tubuh.',
    kind: 'reps',
  },
  mountainClimber: {
    activity: 'Mountain climber',
    lowImpactActivity: 'Marching in place (jalan di tempat, lutut naik)',
    lowImpactKind: 'steps',
    note: 'Posisi plank, tarik lutut bergantian ke arah dada.',
    kind: 'reps',
  },
  jalanCepat: {
    activity: 'Jalan cepat di tempat / keliling rumah',
    note: 'Pastikan masih bisa mengobrol sambil jalan.',
    kind: 'steps',
  },
  naikTurunTangga: {
    activity: 'Naik-turun tangga rumah',
    note: 'Sesuaikan kecepatan dengan napas.',
    kind: 'stairs',
  },
  yoga: {
    activity: 'Yoga / peregangan',
    note: 'Meredakan pegal dan membuat badan lebih lentur.',
    kind: 'flex',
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
