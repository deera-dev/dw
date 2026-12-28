import { Link, useSearch } from '@tanstack/react-router'
import { DayRecords } from '@/features/finance/day-check/day-records'
import { MissedEntry } from '@/features/finance/day-check/missed-entry'
import { useDayCheck, useSaveDayCheck } from '@/features/finance/day-check/use-day-check'
import { describeError } from '@/shared/describe-error'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { PictureButton } from './capture/picture-button'
import { ReceiptReview } from './capture/receipt-review'
import { ReceiptStrips } from './capture/receipt-strips'
import { useReceiptBox } from './capture/use-receipt-box'

const text = messages.missed

export function MissedPage() {
  const { day = toDateKey(new Date()) } = useSearch({ from: '/money/missed' })
  const { data: check } = useDayCheck(day)
  const save = useSaveDayCheck()
  const receipts = useReceiptBox()
  const isChecked = Boolean(check)

  return (
    <div className="pb-8">
      <BackTitle title={text.title} to="/" />
      <p className="px-gutter pb-4 text-muted">{text.usual}</p>
      <div className="flex flex-col gap-3 px-gutter pb-4">
        {isChecked ? (
          <>
            <p className="text-lg">{text.checked}</p>
            <Link
              to="/"
              replace
              className="press flex min-h-15 items-center justify-center rounded-full bg-raised font-bold text-lg"
            >
              {messages.question.home}
            </Link>
          </>
        ) : (
          <Button
            quiet
            className="bg-raised"
            busy={save.isPending}
            onClick={() => save.mutate(day)}
          >
            {text.nothing}
          </Button>
        )}
        <FormMessage
          problem={
            save.isError
              ? `${messages.errors.notSaved}. ${describeError(save.error)}`
              : null
          }
        />
      </div>
      <div className="panel flex flex-col gap-4 py-5">
        <MissedEntry day={day} onSaved={() => save.mutate(day)} />
        <PictureButton busy={receipts.progress !== null} onChoose={receipts.submit} />
      </div>
      <ReceiptStrips box={receipts} />
      <ReceiptReview box={receipts} />
      <DayRecords day={day} />
    </div>
  )
}
