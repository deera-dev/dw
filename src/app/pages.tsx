import { type ErrorComponentProps, Link } from '@tanstack/react-router'
import { Cat } from '@/shared/cats/cat'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { PageCat } from '@/shared/ui/page-cat'
import { PageTitle } from '@/shared/ui/page-title'

function LostCat() {
  return (
    <Cat
      who="jejen"
      mood="thinking"
      pose="whole"
      alt={messages.cats.names.jejen}
      className="mx-auto h-64 w-auto pb-5"
    />
  )
}

export function NotFoundPage() {
  return (
    <>
      <PageTitle title={messages.errors.pageMissing} />
      <LostCat />
      <Link
        to="/"
        className="press mx-gutter flex min-h-15 items-center justify-center rounded-full bg-action font-bold text-lg text-on-action"
      >
        {messages.actions.backHome}
      </Link>
    </>
  )
}

export function ErrorPage({ reset }: Pick<ErrorComponentProps, 'reset'>) {
  return (
    <PageCat value={null}>
      <PageTitle title={messages.errors.notOpened} />
      <LostCat />
      <div className="px-gutter">
        <Button onClick={reset}>{messages.actions.retry}</Button>
      </div>
    </PageCat>
  )
}
