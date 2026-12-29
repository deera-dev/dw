import { type ReactNode, useState } from 'react'
import { LoadError } from '@/shared/ui/load-error'
import type { Access } from './api'
import { NewPinForm } from './new-pin-form'
import { UnlockForm } from './unlock-form'
import { useAccess, useIsOpen } from './use-pin'

type PinGateProps = { keepsDraft?: boolean; children: ReactNode }

function PinQuestion({ access }: { access: Access }) {
  const [isForgotten, setIsForgotten] = useState(false)
  if (!access.hasPin) return <NewPinForm proof="none" />
  return isForgotten ? (
    <NewPinForm proof="password" />
  ) : (
    <UnlockForm access={access} onForgotten={() => setIsForgotten(true)} />
  )
}

export function PinGate({ keepsDraft = false, children }: PinGateProps) {
  const { data: access, isError } = useAccess()
  const isOpen = useIsOpen(access?.openUntil ?? 0)

  if (!access) {
    return isError ? <LoadError /> : <div aria-hidden className="h-40" />
  }
  return (
    <>
      {isOpen ? null : <PinQuestion access={access} />}
      {isOpen || keepsDraft ? <div hidden={!isOpen}>{children}</div> : null}
    </>
  )
}
