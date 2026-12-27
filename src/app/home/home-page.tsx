import { WaterPanel } from '@/features/health/water-panel'
import { formatToday } from '@/shared/format'
import { PageTitle } from '@/shared/ui/page-title'
import { usePeople } from '@/shared/use-people'
import { NoteBox } from '../capture/note-box'
import { MoneyPanel } from './money-panel'
import { QuickEntries } from './quick-entries'
import { TodayList } from './today-list'
import { WeightTrend } from './weight-trend'

export function HomePage() {
  const people = usePeople()

  return (
    <>
      <PageTitle title={formatToday(new Date())} />
      <div className="pb-8">
        <TodayList />
        <div className="flex min-h-59 gap-3 px-gutter pt-3">
          {people.map((person) => (
            <WaterPanel key={person.id} person={person} />
          ))}
        </div>
        <MoneyPanel />
        <QuickEntries />
        <WeightTrend people={people} />
      </div>
      <NoteBox />
    </>
  )
}
