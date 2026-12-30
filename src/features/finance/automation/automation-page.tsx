import { formatMoment } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { FormMessage } from '@/shared/ui/form-message'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { RemoveButton } from '@/shared/ui/remove-button'
import { SectionTitle } from '@/shared/ui/section-title'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { useAccounts } from '../use-finance'
import { OriginForm } from './origin-form'
import { listRules, type MailOrigin } from './rules'
import {
  useCategoryRules,
  useForgetRule,
  useKnownParties,
  useMailOrigins,
  useShopCategories,
  useTransferRules,
} from './use-automation'

const { automation } = messages

function describeOrigin({ last_mail_at, unread_count }: MailOrigin): string {
  return [
    automation.lastMail(formatMoment(last_mail_at, toDateKey(new Date()))),
    unread_count > 0 && automation.unread(unread_count),
  ]
    .filter(Boolean)
    .join(' · ')
}

export function AutomationPage() {
  const { overlay, open, close } = useOverlay()
  const { data: accounts = [] } = useAccounts()
  const { data: origins = [], isError, isSuccess } = useMailOrigins()
  const { data: transferRules = [] } = useTransferRules()
  const { data: categoryRules = [] } = useCategoryRules()
  const { data: knownParties = [] } = useKnownParties()
  const { data: shopCategories = [] } = useShopCategories()
  const forget = useForgetRule()
  const accountName = (id: string | null) =>
    accounts.find((account) => account.id === id)?.name
  const rules = listRules(
    { transferRules, categoryRules, knownParties, shopCategories },
    accountName,
  )
  const origin = origins.find(({ id }) => id === overlay)
  const rule = rules.find(({ id }) => id === overlay)

  return (
    <>
      <BackTitle title={automation.title} to="/money/accounts" />
      <div className="px-gutter">
        {isError ? <LoadError /> : null}
        {isSuccess && origins.length + rules.length === 0 ? (
          <p className="py-3 text-muted">{automation.nothing}</p>
        ) : null}
        {origins.length > 0 ? <SectionTitle title={automation.banks} /> : null}
      </div>
      <ul>
        {origins.map((own) => (
          <ListRow
            key={own.id}
            title={`${own.bank}: ${accountName(own.account_id) ?? automation.accountUnknown}`}
            detail={describeOrigin(own)}
            onOpen={() => open(own.id)}
          />
        ))}
      </ul>
      {rules.length > 0 ? (
        <div className="px-gutter">
          <SectionTitle title={automation.rules} />
        </div>
      ) : null}
      <ul>
        {rules.map((own) => (
          <ListRow
            key={own.id}
            title={<span className="capitalize">{own.name}</span>}
            detail={own.result}
            onOpen={() => open(own.id)}
          />
        ))}
      </ul>
      <Sheet title={origin?.bank ?? ''} open={Boolean(origin)} onClose={close}>
        {origin ? <OriginForm origin={origin} onClose={close} /> : null}
      </Sheet>
      <Sheet title={rule?.result ?? ''} open={Boolean(rule)} onClose={close}>
        {rule ? (
          <>
            {rule.table === 'shop_categories' ? (
              <p className="text-muted">{automation.guessedHint}</p>
            ) : null}
            <FormMessage problem={forget.isError ? messages.errors.notRemoved : null} />
            <RemoveButton
              question={automation.forget(rule.name)}
              busy={forget.isPending}
              onRemove={() => forget.mutate(rule, { onSuccess: close })}
            />
          </>
        ) : null}
      </Sheet>
    </>
  )
}
