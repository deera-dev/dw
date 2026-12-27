import { Text } from './Text'

export default function SectionTitle({ title }: { title: string }) {
  return (
    <Text accessibilityRole="header" className="mb-2 mt-8 font-bold">
      {title}
    </Text>
  )
}
