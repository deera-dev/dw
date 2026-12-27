import { type ErrorComponentProps, Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { PageTitle } from '@/shared/ui/page-title'

export function NotFoundPage() {
  return (
    <>
      <PageTitle title={messages.errors.pageMissing} />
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
    <>
      <PageTitle title={messages.errors.notOpened} />
      <div className="px-gutter">
        <Button onClick={reset}>{messages.actions.retry}</Button>
      </div>
    </>
  )
}
