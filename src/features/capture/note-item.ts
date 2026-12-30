import { z } from 'zod'
import { FACT_KINDS } from '@/shared/household-fact'

const quote = z.string()
const date = z.string()
const time = z.string()
const isPartner = z.boolean()

export const noteItem = z.union([
  z.object({ kind: z.literal('water'), quote, isPartner, glasses: z.number() }),
  z.object({ kind: z.literal('smoking'), quote, isPartner, cigarettes: z.number() }),
  z.object({ kind: z.literal('weight'), quote, isPartner, kilograms: z.number() }),
  z.object({
    kind: z.literal('pressure'),
    quote,
    isPartner,
    systolic: z.number(),
    diastolic: z.number(),
    pulse: z.number().nullable(),
  }),
  z.object({
    kind: z.literal('exercise'),
    quote,
    isPartner,
    activity: z.string(),
    minutes: z.number(),
  }),
  z.object({
    kind: z.literal('money'),
    quote,
    direction: z.enum(['in', 'out']),
    amount: z.number(),
    label: z.string(),
    account: z.string().nullable(),
    date,
  }),
  z.object({
    kind: z.literal('reminder'),
    quote,
    title: z.string(),
    category: z.enum(['umum', 'obat', 'tagihan', 'cek_kesehatan', 'kontrol_dokter']),
    recurrence: z.enum(['sekali', 'harian', 'mingguan']),
    date,
    time,
    otherTime: time.nullable(),
    place: z.string(),
    bring: z.array(z.string()),
  }),
  z.object({
    kind: z.literal('errand'),
    quote,
    title: z.string(),
    forWhom: z.enum(['writer', 'partner', 'anyone']),
    date: z.string(),
    time: z.string(),
    otherTime: z.string(),
  }),
  z.object({
    kind: z.literal('fact'),
    quote,
    title: z.string(),
    about: z.enum(FACT_KINDS),
    detail: z.string(),
    endsOn: z.string(),
    lastDoneOn: z.string(),
  }),
  z.object({
    kind: z.literal('meal'),
    quote,
    meal: z.enum(['sarapan', 'siang', 'malam']),
    menu: z.string(),
    date,
  }),
  z.object({ kind: z.literal('important_date'), quote, title: z.string(), date }),
  z.object({
    kind: z.literal('trip'),
    quote,
    destination: z.string(),
    date: date.nullable(),
  }),
  z.object({ kind: z.literal('wish'), quote, place: z.string() }),
  z.object({ kind: z.literal('shopping'), quote, title: z.string() }),
  z.object({ kind: z.literal('note'), quote }),
])

export type NoteItem = z.infer<typeof noteItem>
