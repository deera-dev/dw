import { useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { FormMessage } from '@/shared/ui/form-message'
import { Sheet } from '@/shared/ui/sheet'
import { openChat, useChatStore } from '../chat/chat-store'
import { BoxForm } from './box-form'
import { NoticeStrip } from './notice-strip'
import { PictureButton } from './picture-button'
import { ReceiptReview } from './receipt-review'
import { ReceiptStrips } from './receipt-strips'
import { ReviewForm } from './review-form'
import { SavedStrip } from './saved-strip'
import { useNoteBox } from './use-note-box'
import { useReceiptBox } from './use-receipt-box'

function ChatStrip() {
  const navigate = useNavigate()
  const personId = useUserId()
  const count = useChatStore(
    ({ turns }) => turns.filter(({ from }) => from === 'me').length,
  )
  useEffect(() => openChat(personId), [personId])
  if (count === 0) return null
  return (
    <NoticeStrip
      actions={[{ label: messages.chat.open, run: () => navigate({ to: '/chat' }) }]}
    >
      {messages.chat.today(count)}
    </NoticeStrip>
  )
}

export function NoteBox() {
  const box = useNoteBox()
  const receipts = useReceiptBox()

  return (
    <div className="above-tabs z-10 mt-auto rounded-t-panel bg-surface">
      <ReceiptStrips box={receipts} />
      <SavedStrip
        lines={box.saved}
        busy={box.busy}
        onChange={box.startChanging}
        onUndo={box.undo}
      />
      {box.isUndone ? <NoticeStrip>{messages.capture.undone}</NoticeStrip> : null}
      {box.saved.length === 0 && !box.isUndone ? <ChatStrip /> : null}
      <BoxForm
        text={box.text}
        busy={box.busy}
        isWorking={box.busy && !box.isReviewing}
        onWrite={box.write}
        onSubmit={box.submit}
        whenEmpty={
          <PictureButton busy={receipts.progress !== null} onChoose={receipts.submit} />
        }
      >
        {box.problem && !box.isReviewing ? (
          <div className="pb-3">
            <FormMessage problem={box.problem} />
          </div>
        ) : null}
      </BoxForm>
      <Sheet
        title={box.isChanging ? messages.capture.changing : messages.capture.asking}
        open={box.isReviewing}
        onClose={box.closeReview}
      >
        <ReviewForm box={box} intro={null} />
      </Sheet>
      <ReceiptReview box={receipts} />
    </div>
  )
}
