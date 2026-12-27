import { useState } from 'react'
import { formatDay } from '@/shared/format'
import { groupByDay } from '@/shared/group-by-day'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { useAutomaticEntries } from './automation/use-automatic-entries'
import { dayOf, type MoneyRecord } from './transaction-list'
import { TransactionRow } from './transaction-row'
import { TransferRow } from './transfer-row'

const SHOWN_AT_ONCE = 60

type RecordListProps = {
  records: MoneyRecord[]
  accountName: (id: string | null) => string | undefined
  isGrouped: boolean
  onOpen: (id: string) => void
}

export function RecordList({ records, accountName, isGrouped, onOpen }: RecordListProps) {
  const [limit, setLimit] = useState(SHOWN_AT_ONCE)
  const today = toDateKey(new Date())
  const automatic = useAutomaticEntries()
  const shown = records.slice(0, limit)

  function row(record: MoneyRecord) {
    const day = isGrouped ? null : formatDay(dayOf(record), today)
    const open = () => onOpen(record.id)
    return 'transfer_date' in record ? (
      <TransferRow
        key={record.id}
        transfer={record}
        accountName={accountName}
        day={day}
        isAutomatic={automatic.has(record.id)}
        onOpen={open}
      />
    ) : (
      <TransactionRow
        key={record.id}
        transaction={record}
        accountName={accountName(record.account_id)}
        day={day}
        isAutomatic={automatic.has(record.id)}
        onOpen={open}
      />
    )
  }

  return (
    <>
      {isGrouped ? (
        groupByDay(shown, dayOf).map(({ date, items }) => (
          <section key={date}>
            <h2 className="px-gutter pt-6 pb-2 font-bold text-muted">
              {formatDay(date, today)}
            </h2>
            <ul>{items.map(row)}</ul>
          </section>
        ))
      ) : (
        <ul className="pt-4">{shown.map(row)}</ul>
      )}
      {records.length > limit ? (
        <div className="px-gutter pt-4">
          <Button
            quiet
            className="bg-raised"
            onClick={() => setLimit(limit + SHOWN_AT_ONCE)}
          >
            {messages.list.showMore}
          </Button>
        </div>
      ) : null}
    </>
  )
}
