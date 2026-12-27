import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { messages } from '../../../shared/messages'
import FadeIn from '../../../shared/ui/FadeIn'
import ScreenTitle from '../../../shared/ui/ScreenTitle'
import SegmentedTabs from '../../../shared/ui/SegmentedTabs'
import ImportantDatesSection from '../../profile/components/ImportantDatesSection'
import RemindersCalendar from '../components/RemindersCalendar'
import RemindersScreen from './RemindersScreen'

type Section = 'kalender' | 'pengingat' | 'tanggal_penting'

export default function ReminderCalendarScreen() {
  const [section, setSection] = useState<Section>('kalender')

  return (
    <View className="flex-1 bg-surface">
      <ScreenTitle title={messages.tabs.calendar} />

      <SegmentedTabs
        value={section}
        onChange={(v) => setSection(v as Section)}
        options={[
          { value: 'kalender', label: 'Kalender' },
          { value: 'pengingat', label: 'Pengingat' },
          { value: 'tanggal_penting', label: 'Tanggal Penting' },
        ]}
      />

      <FadeIn key={section}>
        {section === 'kalender' && (
          <ScrollView className="flex-1" contentContainerStyle={{ paddingTop: 12 }}>
            <RemindersCalendar />
          </ScrollView>
        )}
        {section === 'pengingat' && <RemindersScreen />}
        {section === 'tanggal_penting' && (
          <ScrollView className="flex-1" contentContainerStyle={{ padding: 16 }}>
            <ImportantDatesSection />
          </ScrollView>
        )}
      </FadeIn>
    </View>
  )
}
