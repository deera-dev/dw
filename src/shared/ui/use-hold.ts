import { useEffect, useRef } from 'react'

const HOLD_MS = 400
const REPEAT_MS = 80

export function useHold(isPossible: boolean, action: () => void) {
  const latest = useRef(action)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const isRepeating = useRef(false)

  useEffect(() => {
    latest.current = action
  })
  useEffect(() => {
    if (!isPossible) clearTimeout(timer.current)
    return () => clearTimeout(timer.current)
  }, [isPossible])

  function repeat() {
    isRepeating.current = true
    latest.current()
    timer.current = setTimeout(repeat, REPEAT_MS)
  }

  const stop = () => clearTimeout(timer.current)

  return {
    onPointerDown: () => {
      stop()
      isRepeating.current = false
      timer.current = setTimeout(repeat, HOLD_MS)
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onClick: () => {
      if (!isRepeating.current) action()
      isRepeating.current = false
    },
  }
}
