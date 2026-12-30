import { formatRupiah } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { LoadingRows } from '@/shared/ui/loading-rows'
import { SectionTitle } from '@/shared/ui/section-title'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { DayQuestion } from './day-question'
import { ItemActions } from './item-actions'
import { describeItem, groupItems, nameOf } from './mail-items'
import { useMailItems } from './use-mail'

const text = messages.mail
const LISTS = ['bills', 'parcels', 'visits', 'finished'] as const

export function MailPage() {
  const { overlay, open, close } = useOverlay()
  const { data: items = [], isPending, isError } = useMailItems()
  const today = toDateKey(new Date())
  const { questions, ...lists } = groupItems(items, today)
  const isEmpty = questions.length + LISTS.flatMap((name) => lists[name]).length === 0
  const chosen = items.find(({ id }) => id === overlay)

  return (
    <div className="pb-8">
      <BackTitle title={text.title} to="/calendar" />
      <div className="px-gutter">
        {isError ? <LoadError /> : null}
        {isPending || isError ? null : (
          <p className="text-muted">{isEmpty ? text.nothing : text.hint}</p>
        )}
      </div>
      {isPending ? <LoadingRows /> : null}
      {questions.length > 0 ? (
        <section>
          <div className="px-gutter">
            <SectionTitle title={text.questions} />
          </div>
          <ul>
            {questions.map((item) => (
              <DayQuestion key={item.id} item={item} today={today} />
            ))}
          </ul>
        </section>
      ) : null}
      {LISTS.filter((name) => lists[name].length > 0).map((name) => (
        <section key={name}>
          <div className="px-gutter">
            <SectionTitle title={text[name]} />
          </div>
          <ul aria-label={text[name]}>
            {lists[name].map((item) => (
              <ListRow
                key={item.id}
                title={nameOf(item)}
                detail={describeItem(item, today)}
                value={
                  name === 'bills' && item.amount ? formatRupiah(item.amount) : undefined
                }
                onOpen={() => open(item.id)}
              />
            ))}
          </ul>
        </section>
      ))}
      <Sheet title={chosen ? nameOf(chosen) : ''} open={Boolean(chosen)} onClose={close}>
        {chosen ? <ItemActions item={chosen} today={today} onDone={close} /> : null}
      </Sheet>
    </div>
  )
}
