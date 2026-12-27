import { useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import type { LogTable } from '../api'
import { useRemoveLog } from '../use-health'
import type { LogEntry } from './log-sheet'

type RemoveLogSheetProps = { table: LogTable; entries: LogEntry[] }

export function RemoveLogSheet({ table, entries }: RemoveLogSheetProps) {
  const { overlay, close } = useOverlay()
  const removeLog = useRemoveLog(table)
  const [problem, setProblem] = useState<string | null>(null)
  const entry = entries.find(({ id }) => id === overlay)

  async function remove(id: string) {
    try {
      await removeLog.mutateAsync(id)
      close()
    } catch (error) {
      setProblem(`${messages.errors.notRemoved}. ${describeError(error)}`)
    }
  }

  return (
    <Sheet
      title={messages.health.deleteLog}
      open={Boolean(entry)}
      onClose={() => {
        setProblem(null)
        close()
      }}
    >
      {entry ? (
        <div className="flex flex-col gap-4">
          <p>{entry.label}</p>
          <FormMessage problem={problem} />
          <div className="flex gap-2">
            <Button quiet className="bg-raised" onClick={close}>
              {messages.actions.keep}
            </Button>
            <Button busy={removeLog.isPending} onClick={() => remove(entry.id)}>
              {messages.actions.remove}
            </Button>
          </div>
        </div>
      ) : null}
    </Sheet>
  )
}
