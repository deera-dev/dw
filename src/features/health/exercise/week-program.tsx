import { messages } from '@/shared/messages'
import type { BmiCategory } from '../bmi'
import type { Gender } from './moves'
import { describeAmount, phases, weeklyProgram } from './program'

type WeekProgramProps = {
  category: BmiCategory | null
  gender: Gender | null
  phase: number
}

export function WeekProgram({ category, gender, phase }: WeekProgramProps) {
  return (
    <details className="mt-3 border-line border-y px-gutter">
      <summary className="flex min-h-13 cursor-pointer items-center font-bold">
        {messages.health.wholeWeek}
      </summary>
      <dl className="flex flex-col gap-3 pb-4">
        {weeklyProgram(category, gender, phase).map((items, index) => (
          <div key={messages.health.weekdays[index]}>
            <dt className="font-bold">{messages.health.weekdays[index]}</dt>
            {items.slice(1, -1).map((item) => (
              <dd key={item.activity} className="text-muted">
                {item.activity}, {describeAmount(item)}
              </dd>
            ))}
          </div>
        ))}
      </dl>
      <h3 className="font-bold">{messages.health.phases}</h3>
      <ol className="pb-4">
        {phases.map(({ name, weeks }, index) => (
          <li
            key={name}
            aria-current={index === phase ? 'step' : undefined}
            className="text-muted aria-[current=step]:font-bold aria-[current=step]:text-ink"
          >
            {messages.health.phase(name, weeks)}
          </li>
        ))}
      </ol>
    </details>
  )
}
