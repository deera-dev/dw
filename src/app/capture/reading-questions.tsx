import type { Measure } from '@/features/capture/check-display'
import { settleReading, withReading } from '@/features/capture/find-missing'
import type { NoteLine, Reading } from '@/features/capture/note-line'
import { isPossible } from '@/features/capture/read-body'
import { formatDecimal, formatMoment } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { usePeople } from '@/shared/use-people'
import { type Option, Question } from './question'

const text = messages.capture.readings

function describeMeasure(measure: Measure): string {
  if (measure.kind === 'weight') {
    return messages.home.kilograms(formatDecimal(measure.kilograms))
  }
  const { systolic, diastolic, pulse } = measure
  return pulse
    ? `${systolic}/${diastolic}, ${messages.health.withPulse(pulse)}`
    : text.withoutPulse(`${systolic}/${diastolic}`)
}

type ReadingQuestionsProps = {
  line: NoteLine
  measure: Measure
  reading: Reading
  onAnswer: (line: NoteLine) => void
  onOther: () => void
}

export function ReadingQuestions(props: ReadingQuestionsProps) {
  const { line, measure, reading, onAnswer, onOther } = props
  const people = usePeople()
  const now = new Date()
  const read: Option[] = isPossible(measure)
    ? [
        {
          label: describeMeasure(measure),
          choose: () => onAnswer(settleReading(line, 'figures')),
        },
      ]
    : []
  return (
    <>
      {reading.doubts.includes('figures') ? (
        <Question
          asked={read.length > 0 ? text.askSame : text.askFigures}
          options={[...read, { label: text.type, choose: onOther }]}
        />
      ) : null}
      {reading.doubts.includes('owner') ? (
        <Question
          asked={text.askOwner}
          options={people.map(({ id, name }) => ({
            label: name,
            choose: () =>
              onAnswer(withReading(settleReading(line, 'owner'), { ownerId: id })),
          }))}
        />
      ) : null}
      {reading.doubts.includes('taken') ? (
        <Question
          asked={text.askTaken}
          options={[
            {
              label: formatMoment(reading.takenAt, toDateKey(now)),
              choose: () => onAnswer(settleReading(line, 'taken')),
            },
            {
              label: text.justNow,
              choose: () =>
                onAnswer(
                  withReading(settleReading(line, 'taken'), {
                    takenAt: now.toISOString(),
                  }),
                ),
            },
          ]}
        />
      ) : null}
    </>
  )
}
