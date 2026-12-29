import { useEffect, useState } from 'react'

export function useObjectUrl(file: Blob | undefined): string | null {
  const [address, setAddress] = useState<string | null>(null)

  useEffect(() => {
    if (!file) return
    const next = URL.createObjectURL(file)
    setAddress(next)
    return () => {
      URL.revokeObjectURL(next)
      setAddress(null)
    }
  }, [file])

  return address
}
