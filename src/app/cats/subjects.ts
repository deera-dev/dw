import { messages } from '@/shared/messages'

declare module '@tanstack/react-router' {
  interface HistoryState {
    about?: { subject: Subject; question?: string }
  }
}

const { questions } = messages.cats

export const SUBJECTS = {
  day: { page: '/', questions: questions.day },
  money: { page: '/money', questions: questions.money },
  meals: { page: '/meals', questions: questions.meals },
  health: { page: '/health', questions: questions.health },
  travel: { page: '/travel', questions: questions.travel },
  menu: { page: '/menu', questions: questions.day },
} as const

export type Subject = keyof typeof SUBJECTS
