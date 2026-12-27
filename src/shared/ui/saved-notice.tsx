import { useLocation, useRouter } from '@tanstack/react-router'
import { useCallback, useEffect } from 'react'
import { create } from 'zustand'
import { Cat } from '@/shared/cats/cat'
import { messages } from '@/shared/messages'

const SHOWN_MS = 6000
const NEW_ENTRY = /-new$/

type Again = { href: string; overlay: string }
type NoticeState = { notice: { again: Again | null } | null }

const useNoticeStore = create<NoticeState>(() => ({ notice: null }))

export function dismissSaved() {
  useNoticeStore.setState({ notice: null })
}

export function useSaved() {
  const router = useRouter()
  return useCallback(() => {
    const { href, state } = router.state.location
    const { overlay } = state
    const again = overlay && NEW_ENTRY.test(overlay) ? { href, overlay } : null
    useNoticeStore.setState({ notice: { again } })
  }, [router])
}

export function SavedNotice() {
  const router = useRouter()
  const notice = useNoticeStore((state) => state.notice)
  const isMoney = useLocation({ select: ({ pathname }) => pathname.startsWith('/money') })

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(dismissSaved, SHOWN_MS)
    return () => clearTimeout(timer)
  }, [notice])

  function openAgain({ href, overlay }: Again) {
    dismissSaved()
    router.history.push(href, { overlay })
  }

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--tabs-space)+4.75rem)] z-30 mx-auto flex max-w-120 justify-center px-gutter"
    >
      {notice ? (
        <div className="notice-in pointer-events-auto flex min-h-14 items-center gap-2 rounded-full bg-raised py-1.5 pr-1.5 pl-2 font-bold shadow-raised">
          <Cat
            who={isMoney ? 'joji' : 'jejen'}
            mood="happy"
            pose="head"
            alt=""
            className="size-11"
          />
          <span className="pr-3.5">{messages.actions.saved}</span>
          {notice.again ? (
            <button
              type="button"
              onClick={() => notice.again && openAgain(notice.again)}
              className="press min-h-11 rounded-full bg-action px-4 text-on-action"
            >
              {messages.actions.addAnother}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
