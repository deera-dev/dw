import {
  Text as NativeText,
  TextInput as NativeTextInput,
  type TextInputProps,
  type TextProps,
} from 'react-native'
import { colors } from '../theme/colors'
import { withTextDefaults } from './textDefaults'

export function Text({ className, ...rest }: TextProps) {
  return <NativeText className={withTextDefaults(className)} {...rest} />
}

export function TextInput({ className, ...rest }: TextInputProps) {
  return (
    <NativeTextInput
      className={withTextDefaults(className)}
      placeholderTextColor={colors.faint}
      selectionColor={colors.muted}
      {...rest}
    />
  )
}
