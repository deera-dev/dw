import { useEffect, useRef } from 'react'
import type { LinesState } from './lines-state'
import { setReceiptLines, useReceiptStore } from './receipt-store'
import { useLines } from './use-lines'
import { useReceiptReading } from './use-receipt-reading'

const noop = () => undefined

function change({ lines, ...rest }: Partial<LinesState>) {
  useReceiptStore.setState(rest)
  if (lines) setReceiptLines(lines)
}

export function useReceiptBox() {
  const state = useReceiptStore()
  const { pictures, progress, report, unread } = state
  const { read } = useReceiptReading()
  const isHere = useRef(true)
  const box = useLines({
    review: 'receipt-review',
    store: { state, read: useReceiptStore.getState, change },
    onSaved: noop,
    onUndone: noop,
  })

  useEffect(() => {
    isHere.current = true
    return () => {
      isHere.current = false
      const { progress: unfinished } = useReceiptStore.getState()
      if (!unfinished) useReceiptStore.setState({ saved: [], problem: null })
    }
  }, [])

  async function submit(files: File[]) {
    if (files.length === 0 || progress) return
    box.begin()
    await read(files)
    if (!(await box.settle()) && isHere.current) box.openReview()
  }

  const retry = unread.length > 0 ? () => submit(unread) : null

  return { ...box, pictures, progress, report, submit, retry }
}
