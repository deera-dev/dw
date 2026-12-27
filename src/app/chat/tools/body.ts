import { z } from 'zod'
import { type BodyLogKind, fetchOwnLogs } from '@/features/health/own-logs'
import { formatDecimal, formatTime } from '@/shared/format'
import { addDays, toDateKey, toIso } from '@/shared/local-date'
import { createTool, dayInput, describeDay } from './tool'

const MOST_LOGS = 40
const KINDS = [
  'weight',
  'pressure',
  'water',
  'smoking',
  'exercise',
] as const satisfies BodyLogKind[]
const SUMMED: BodyLogKind[] = ['water', 'smoking', 'exercise']

export const bodyTools = [
  createTool({
    name: 'body_logs',
    description:
      "The writer's own records of body weight, blood pressure, water, smoking or exercise from one day to another, newest first. There are no records of the partner here.",
    input: z.object({ kind: z.enum(KINDS), from: dayInput, to: dayInput }),
    run: async ({ kind, from, to }, { personId, now }) => {
      const logs = await fetchOwnLogs(kind, {
        personId,
        from: toIso(from),
        until: toIso(addDays(to, 1)),
      })
      return {
        count: logs.length,
        ...(SUMMED.includes(kind) && {
          total: formatDecimal(logs.reduce((sum, log) => sum + log.count, 0)),
        }),
        newest: logs.slice(0, MOST_LOGS).map(({ recordedAt, value }) => ({
          day: describeDay(toDateKey(new Date(recordedAt)), now),
          time: formatTime(recordedAt),
          value,
        })),
      }
    },
  }),
]
