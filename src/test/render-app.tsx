import { createMemoryHistory } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '@/app/app'
import { createAppRouter } from '@/app/router'

export function renderApp(path = '/') {
  const history = createMemoryHistory({ initialEntries: [path] })
  render(<App router={createAppRouter(history)} />)
  return { user: userEvent.setup(), history }
}
