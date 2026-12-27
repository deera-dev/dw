import { useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { formatDate } from '@/shared/format'
import { messages } from '@/shared/messages'
import { useOverlay } from '@/shared/use-overlay'
import { usePeople } from '@/shared/use-people'
import { useMoneyPlan, useSavePocket } from '../plan/use-plan'
import { type Advice, hasPlan, type Wish } from './advice'
import {
  useAskAgreement,
  useOpenPurchases,
  useUndoPurchase,
  useWaitFor,
} from './use-assistant'

const BUY = 'purchase-buy'
const text = messages.assistant

export type AnswerSteps = ReturnType<typeof useAnswerSteps>

export function useAnswerSteps(wish: Wish, advice: Advice, knownId: string | undefined) {
  const { overlay, open, close } = useOverlay()
  const [purchaseId] = useState(() => knownId ?? crypto.randomUUID())
  const [done, setDone] = useState<string | null>(null)
  const [isBought, setIsBought] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const other = usePeople().find(({ isMe }) => !isMe)
  const { data: purchases = [] } = useOpenPurchases()
  const { data: plan } = useMoneyPlan()
  const waitFor = useWaitFor()
  const askAgreement = useAskAgreement()
  const savePocket = useSavePocket()
  const undoPurchase = useUndoPurchase()
  const otherName = other?.name ?? text.otherPerson

  async function run(step: () => Promise<unknown>, success: string, failure: string) {
    setProblem(null)
    setBusy(true)
    try {
      await step()
      setDone(success)
    } catch (error) {
      setProblem(`${failure}. ${describeError(error)}`)
    }
    setBusy(false)
  }

  function waitForIt() {
    const readyOn = hasPlan(advice) ? advice.readyOn : null
    if (!readyOn) return
    const values = { ...wish, readyOn, reminderTitle: text.reminder(wish.name) }
    run(
      () => waitFor.mutateAsync(values),
      text.waiting(formatDate(readyOn)),
      messages.errors.notSaved,
    )
  }

  function makeGoal() {
    const name = wish.name.slice(0, 40).trim()
    const isTaken = plan?.pockets.some(
      (pocket) => pocket.name.toLowerCase() === name.toLowerCase(),
    )
    if (isTaken) return setProblem(messages.plan.nameTaken)
    const pocket = {
      id: null,
      name,
      kind: 'goal' as const,
      leftover: 'carry' as const,
      dueDay: null,
      targetAmount: wish.price,
      categories: [name],
    }
    run(
      () => savePocket.mutateAsync(pocket),
      messages.actions.saved,
      messages.errors.notSaved,
    )
  }

  function undo() {
    setIsBought(false)
    run(
      () => undoPurchase.mutateAsync(purchaseId),
      messages.capture.undone,
      messages.capture.notUndone,
    )
  }

  return {
    purchaseId,
    otherName,
    done,
    problem,
    busy,
    isAgreed: purchases.some(
      ({ id, status, price }) =>
        id === knownId && status === 'agreed' && price >= wish.price,
    ),
    isBuying: overlay === BUY,
    startBuying: () => open(BUY),
    closeBuying: close,
    finishBuying: (message: string) => {
      setDone(message)
      setIsBought(true)
    },
    waitForIt,
    makeGoal,
    askOther: () =>
      run(
        () => askAgreement.mutateAsync(wish),
        text.asked(otherName),
        messages.errors.notSaved,
      ),
    undo: isBought ? undo : null,
  }
}
