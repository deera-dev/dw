import { View, type ViewProps } from 'react-native'

type CardProps = ViewProps & {
  accent?: boolean
}

export default function Card({
  accent,
  className = '',
  style,
  children,
  ...rest
}: CardProps) {
  return (
    <View
      className={`rounded-2xl bg-card p-4 ${accent ? 'border-l-4 border-primary' : ''} ${className}`}
      style={[
        {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.04,
          shadowRadius: 3,
          elevation: 1,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  )
}
