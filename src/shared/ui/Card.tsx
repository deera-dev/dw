import { View, type ViewProps } from 'react-native'

export default function Card({ className = '', ...rest }: ViewProps) {
  return <View className={`bg-raised p-4 ${className}`} {...rest} />
}
