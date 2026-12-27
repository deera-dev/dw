import { useState } from 'react'
import type { Measure } from '@/features/capture/check-display'
import { settleReading } from '@/features/capture/find-missing'
import type { NoteLine } from '@/features/capture/note-line'
import { formatDecimal } from '@/shared/format'
import { messages } from '@/shared/messages'
import { readDecimal } from '@/shared/read-number'
import { Field } from '@/shared/ui/field'

const text = messages.health

type NumberFieldProps = {
  label: string
  value: number | null
  onChange: (value: number | null) => void
}

function NumberField({ label, value, onChange }: NumberFieldProps) {
  const [written, setWritten] = useState(value ? formatDecimal(value) : '')
  return (
    <Field
      className="flex-1"
      label={label}
      inputMode="decimal"
      autoComplete="off"
      value={written}
      onChange={({ target }) => {
        setWritten(target.value)
        onChange(target.value.trim() ? readDecimal(target.value) : null)
      }}
    />
  )
}

type ReadingEditorProps = {
  line: NoteLine
  measure: Measure
  onChange: (line: NoteLine) => void
}

export function ReadingEditor({ line, measure, onChange }: ReadingEditorProps) {
  const change = (entry: Measure) =>
    onChange({ ...settleReading(line, 'figures'), entry })
  if (measure.kind === 'weight') {
    return (
      <div className="py-3">
        <NumberField
          label={text.weight}
          value={measure.kilograms}
          onChange={(kilograms) => change({ ...measure, kilograms: kilograms ?? 0 })}
        />
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-4 py-3">
      <div className="flex gap-3">
        <NumberField
          label={text.systolic}
          value={measure.systolic}
          onChange={(systolic) => change({ ...measure, systolic: systolic ?? 0 })}
        />
        <NumberField
          label={text.diastolic}
          value={measure.diastolic}
          onChange={(diastolic) => change({ ...measure, diastolic: diastolic ?? 0 })}
        />
      </div>
      <NumberField
        label={text.pulse}
        value={measure.pulse}
        onChange={(pulse) => change({ ...measure, pulse })}
      />
    </div>
  )
}
