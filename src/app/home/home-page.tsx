import { useCurrentBalance, useCurrentMonthExpense } from '@/features/finance/use-finance'
import { WaterPanel } from '@/features/health/water-panel'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Figure } from '@/shared/ui/figure'
import { LoadError } from '@/shared/ui/load-error'
import { usePeople } from '@/shared/use-people'
import { NoteBox } from '../capture/note-box'
import { SpendingTrend } from './spending-trend'
import { TodayList } from './today-list'
import { WeightTrend } from './weight-trend'

export function HomePage() {
  const people = usePeople()
  const balance = useCurrentBalance()
  const expense = useCurrentMonthExpense()
  const spent = expense.data?.total_pengeluaran_bulan_ini ?? 0

  return (
    <>
      <h1 className="sr-only">{messages.tabs.home}</h1>
      <div className="px-gutter py-5">
        <Figure
          label={messages.home.balance}
          value={balance.data ? formatRupiah(balance.data.balance ?? 0) : null}
        />
        <p className="min-h-6">
          {expense.data ? (
            <>
              {messages.home.spentThisMonth}{' '}
              <span className="font-bold">{formatRupiah(spent)}</span>
            </>
          ) : null}
        </p>
        {balance.isError || expense.isError ? <LoadError /> : null}
      </div>
      <div className="flex min-h-59">
        {people.map((person) => (
          <WaterPanel key={person.id} person={person} />
        ))}
      </div>
      <div className="px-gutter pb-8">
        <TodayList />
        <SpendingTrend />
        <WeightTrend people={people} />
      </div>
      <NoteBox />
    </>
  )
}
