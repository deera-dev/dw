import { useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { handOver } from '@/shared/hand-over'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { SectionTitle } from '@/shared/ui/section-title'
import { collectData } from './export-data'

const text = messages.settings

export function ExportSection() {
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  async function prepare() {
    setBusy(true)
    setProblem(null)
    try {
      setFile(await collectData())
    } catch (error) {
      setProblem(`${messages.errors.exportFailed}. ${describeError(error)}`)
    }
    setBusy(false)
  }

  return (
    <section className="flex flex-col gap-3 px-gutter">
      <SectionTitle title={text.data} />
      <p className="text-muted">{file ? text.exportReady : text.exportHint}</p>
      <FormMessage problem={problem} />
      {file ? (
        <Button onClick={() => handOver([file])}>{text.saveFile}</Button>
      ) : (
        <Button quiet className="bg-raised" busy={busy} onClick={prepare}>
          {text.prepareExport}
        </Button>
      )}
    </section>
  )
}
