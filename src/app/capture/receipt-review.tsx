import { messages } from '@/shared/messages'
import { Sheet } from '@/shared/ui/sheet'
import { ReviewForm } from './review-form'
import type { useReceiptBox } from './use-receipt-box'

export function ReceiptReview({ box }: { box: ReturnType<typeof useReceiptBox> }) {
  return (
    <Sheet
      title={box.isChanging ? messages.capture.changing : messages.capture.asking}
      open={box.isReviewing}
      onClose={box.closeReview}
    >
      <ReviewForm
        box={box}
        intro={box.isChanging ? null : box.report}
        pictures={box.pictures}
      />
    </Sheet>
  )
}
