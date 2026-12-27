import { useEffect, useRef } from 'react'
import { setReceiptLines, useReceiptStore } from './receipt-store'
import { useLines } from './use-lines'
import { useReceiptReading } from './use-receipt-reading'

const noop = () => undefined

export function useReceiptBox() {
  const { lines, pictures, progress, report, unread } = useReceiptStore()
  const { read } = useReceiptReading()
  const isHere = useRef(true)
  const box = useLines({
    review: 'receipt-review',
    lines,
    setLines: setReceiptLines,
    onSaved: noop,
    onUndone: noop,
  })

  useEffect(() => {
    isHere.current = true
    return () => {
      isHere.current = false
    }
  }, [])

  async function submit(files: File[]) {
    if (files.length === 0 || progress) return
    box.begin()
    await read(files)
    if (isHere.current && useReceiptStore.getState().lines.length > 0) box.openReview()
  }

  const retry = unread.length > 0 ? () => submit(unread) : null

  return { ...box, pictures, progress, report, submit, retry }
}
