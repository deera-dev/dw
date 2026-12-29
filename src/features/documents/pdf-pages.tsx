import { useEffect, useRef, useState } from 'react'
import { messages } from '@/shared/messages'
import { drawPage, openPdf, type Pdf } from './read-pdf'

const text = messages.documents
const SHOWN_AT_FIRST = 10
const PAGE = 'block w-full rounded-control bg-raised'

function PdfPage({ pdf, number, label }: { pdf: Pdf; number: number; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [isBroken, setIsBroken] = useState(false)

  useEffect(() => {
    if (canvas.current) {
      drawPage(pdf, number, canvas.current).catch(() => setIsBroken(true))
    }
  }, [pdf, number])

  if (isBroken) return <p role="alert">{text.pdfNotShown}</p>
  return <canvas ref={canvas} role="img" aria-label={label} className={PAGE} />
}

export function PdfPages({ file, label }: { file: Blob; label: string }) {
  const [pdf, setPdf] = useState<Pdf | null>(null)
  const [isBroken, setIsBroken] = useState(false)
  const [shown, setShown] = useState(SHOWN_AT_FIRST)

  useEffect(() => {
    let isHere = true
    let opened: Pdf | null = null
    openPdf(file)
      .then((next) => {
        opened = next
        if (isHere) setPdf(next)
        else next.loadingTask.destroy()
      })
      .catch(() => isHere && setIsBroken(true))
    return () => {
      isHere = false
      opened?.loadingTask.destroy()
    }
  }, [file])

  if (isBroken) return <p role="alert">{text.pdfNotShown}</p>
  if (!pdf) return <div aria-hidden className={`${PAGE} aspect-[3/4]`} />
  const count = Math.min(shown, pdf.numPages)
  return (
    <>
      {Array.from({ length: count }, (_, index) => index + 1).map((number) => (
        <PdfPage
          key={number}
          pdf={pdf}
          number={number}
          label={text.pageOf(label, number)}
        />
      ))}
      {count < pdf.numPages ? (
        <button
          type="button"
          className="pill self-center"
          onClick={() => setShown(shown + SHOWN_AT_FIRST)}
        >
          {messages.list.showMore}
        </button>
      ) : null}
    </>
  )
}
