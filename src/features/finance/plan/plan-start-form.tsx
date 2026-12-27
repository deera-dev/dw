import { useState } from 'react'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { isBetween, readDecimal } from '@/shared/read-number'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { toAmount, toAmountText } from '../amount-text'
import { useMoneyNow } from './draft/use-money-draft'
import type { MoneyPlan } from './plan'
import { useSavePlanStart } from './use-plan'

const LAST_START_DAY = 28

function moneyIn({ unassigned, pockets }: MoneyPlan): number {
  return pockets.reduce((sum, { available }) => sum + available, unassigned)
}

type PlanStartFormProps = { plan: MoneyPlan | null; onClose: () => void }

export function PlanStartForm({ plan, onClose }: PlanStartFormProps) {
  const [startDay, setStartDay] = useState(String(plan?.monthStartDay ?? 1))
  const { amount: moneyNow } = useMoneyNow()
  const [typed, setMoney] = useState(plan ? formatNumber(moneyIn(plan)) : null)
  const money = typed ?? (moneyNow && moneyNow > 0 ? formatNumber(moneyNow) : '')
  const savePlanStart = useSavePlanStart()

  function save() {
    const day = readDecimal(startDay)
    if (day === null || !Number.isInteger(day) || !isBetween(day, 1, LAST_START_DAY)) {
      return messages.plan.startDayWrong
    }
    return savePlanStart.mutateAsync({ startDay: day, moneyNow: toAmount(money) })
  }

  return (
    <EntryForm onSave={save} onClose={onClose}>
      <Field
        label={messages.plan.startDay}
        inputMode="numeric"
        autoComplete="off"
        value={startDay}
        onChange={({ target }) => setStartDay(target.value)}
      />
      <div>
        <Field
          label={messages.plan.moneyNow}
          inputMode="numeric"
          autoComplete="off"
          value={money}
          onChange={({ target }) => setMoney(toAmountText(target.value))}
        />
        <p className="pt-1.5 text-faint text-sm">{messages.plan.moneyNowHint}</p>
      </div>
    </EntryForm>
  )
}
