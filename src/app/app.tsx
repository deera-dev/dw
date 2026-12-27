import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { type AnyRouter, RouterProvider } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useSessionStore } from '@/shared/session/session-store'

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
  })
}

export function App({ router }: { router: AnyRouter }) {
  const [queryClient] = useState(createQueryClient)
  const userId = useSessionStore((state) => state.session?.user.id)
  const start = useSessionStore((state) => state.start)

  useEffect(start, [start])

  useEffect(() => {
    if (!userId) queryClient.clear()
  }, [userId, queryClient])

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}
