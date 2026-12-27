import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import type { Tables } from '@/lib/database.types'
import { describeError } from '@/shared/describe-error'
import { formatDate, formatDecimal, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { CheckRow } from '@/shared/ui/check-row'
import { type Detail, DetailList } from '@/shared/ui/detail-list'
import { FormMessage } from '@/shared/ui/form-message'
import { SectionTitle } from '@/shared/ui/section-title'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { usePeople } from '@/shared/use-people'
import { ExportSection } from './export-section'
import { ProfileForm } from './profile-form'
import { TargetsForm } from './targets-form'
import { ThisPhoneRow } from './this-phone-row'
import { useUpdateProfile } from './use-settings'

const text = messages.settings

function describeDate(date: string | null): string {
  return date ? `${formatDate(date)} ${date.slice(0, 4)}` : text.notFilled
}

function profileDetails(profile: Tables<'profiles'>): Detail[] {
  const gender = text.genders[profile.gender as keyof typeof text.genders]
  return [
    { id: 'name', label: text.name, value: profile.name },
    { id: 'birth', label: text.birthDate, value: describeDate(profile.birth_date) },
    {
      id: 'marriage',
      label: text.marriageDate,
      value: describeDate(profile.marriage_date),
    },
    {
      id: 'height',
      label: messages.health.heightField,
      value: profile.height_cm ? formatDecimal(profile.height_cm) : text.notFilled,
    },
    { id: 'gender', label: text.gender, value: gender ?? text.notFilled },
  ]
}

function targetDetails(profile: Tables<'profiles'>): Detail[] {
  const details = [
    {
      id: 'water',
      label: text.drink,
      value: text.glassesADay(profile.daily_water_target_glasses),
    },
    {
      id: 'exercise',
      label: messages.health.tabs.exercise,
      value: text.minutesAWeek(profile.weekly_exercise_target_minutes),
    },
  ]
  const price = text.pricePerPack(
    formatRupiah(profile.cigarette_pack_price),
    profile.cigarettes_per_pack,
  )
  return [
    ...details,
    {
      id: 'smoking',
      label: text.smoking,
      value: profile.is_smoker ? price : text.smokesNot,
    },
  ]
}

function EditableSection({
  title,
  editLabel,
  onEdit,
  children,
}: {
  title: string
  editLabel: string
  onEdit: () => void
  children: ReactNode
}) {
  return (
    <section>
      <div className="px-gutter">
        <SectionTitle title={title} />
      </div>
      <div className="panel">
        {children}
        <button type="button" onClick={onEdit} className="pill mt-3 w-full">
          {editLabel}
        </button>
      </div>
    </section>
  )
}

export function SettingsPage() {
  const { overlay, open, close } = useOverlay()
  const profile = usePeople().find(({ isMe }) => isMe)?.profile
  const updateProfile = useUpdateProfile()

  return (
    <div className="pb-8">
      <BackTitle title={messages.menu.settings} to="/menu" />
      {profile ? (
        <>
          <EditableSection
            title={text.profile}
            editLabel={text.editProfile}
            onEdit={() => open('profile')}
          >
            <DetailList details={profileDetails(profile)} />
          </EditableSection>
          <EditableSection
            title={text.targets}
            editLabel={text.editTargets}
            onEdit={() => open('targets')}
          >
            <DetailList details={targetDetails(profile)} />
          </EditableSection>
          <section>
            <div className="px-gutter">
              <SectionTitle title={text.notifications} />
              <FormMessage
                problem={
                  updateProfile.isError
                    ? `${messages.errors.notSaved}. ${describeError(updateProfile.error)}`
                    : null
                }
              />
            </div>
            <ul>
              <ThisPhoneRow />
              <CheckRow
                label={text.exactReminders}
                checked={profile.notify_urgent}
                disabled={updateProfile.isPending}
                onChange={(checked) => updateProfile.mutate({ notify_urgent: checked })}
              />
              <CheckRow
                label={text.digest}
                detail={text.digestTimes}
                checked={profile.notify_digest}
                disabled={updateProfile.isPending}
                onChange={(checked) => updateProfile.mutate({ notify_digest: checked })}
              />
            </ul>
            <div className="px-gutter pt-3">
              <Link to="/settings/notifications" className="pill w-full">
                {text.allNotifications}
              </Link>
            </div>
          </section>
          <ExportSection />
          <Sheet title={text.editProfile} open={overlay === 'profile'} onClose={close}>
            <ProfileForm profile={profile} onClose={close} />
          </Sheet>
          <Sheet title={text.editTargets} open={overlay === 'targets'} onClose={close}>
            <TargetsForm profile={profile} onClose={close} />
          </Sheet>
        </>
      ) : null}
    </div>
  )
}
