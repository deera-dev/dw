import type { Plugin } from 'vite'
import { messages } from '../src/shared/messages.ts'

export function startRecoveryPlugin(): Plugin {
  const { starting, notStarted } = messages.start
  return {
    name: 'start-recovery',
    transformIndexHtml: () => [
      {
        tag: 'script',
        attrs: {
          src: '/recover-start.js',
          'data-starting': starting,
          'data-not-started': notStarted,
          'data-retry': messages.actions.retry,
        },
        injectTo: 'head-prepend',
      },
    ],
  }
}
