import { messages } from '@/shared/messages'
import { LIST_ITEM, ROW } from '@/shared/ui/list-row'
import { SectionTitle } from '@/shared/ui/section-title'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { ContactForm } from './contact-form'
import { useContacts } from './use-pregnancy'

const NEW = 'contact-new'
const text = messages.pregnancy

export function ContactsSection() {
  const { overlay, open, close } = useOverlay()
  const { data: contacts } = useContacts()
  const edited = contacts?.find(({ id }) => id === overlay)

  return (
    <section>
      <div className="px-gutter">
        <SectionTitle title={text.contacts} />
        {contacts?.length === 0 ? <p className="text-muted">{text.noContacts}</p> : null}
      </div>
      <ul>
        {contacts?.map((contact) => (
          <li key={contact.id} className={`${LIST_ITEM} flex items-center gap-2 pr-4`}>
            <button
              type="button"
              onClick={() => open(contact.id)}
              className={`${ROW} min-w-0 flex-1 active:bg-raised`}
            >
              <span className="min-w-0">
                <span className="block break-words font-bold text-lg leading-snug">
                  {contact.name}
                </span>{' '}
                <span className="text-faint text-sm">
                  {[contact.role, contact.phone].filter(Boolean).join(', ')}
                </span>
              </span>
            </button>
            <a
              href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
              aria-label={text.callPerson(contact.name)}
              className="press flex min-h-11 items-center rounded-full bg-action px-4 font-bold text-on-action"
            >
              {text.call}
            </a>
          </li>
        ))}
      </ul>
      <div className="px-gutter pt-3">
        <button
          type="button"
          onClick={() => open(NEW)}
          className="press min-h-13 w-full rounded-full bg-raised font-bold"
        >
          {text.addContact}
        </button>
      </div>
      <Sheet
        title={edited ? text.editContact : text.newContact}
        open={overlay === NEW || Boolean(edited)}
        onClose={close}
      >
        <ContactForm edited={edited} onClose={close} />
      </Sheet>
    </section>
  )
}
