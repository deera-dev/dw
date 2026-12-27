import React from 'react'
import { Text, TextInput } from 'react-native'
import { darkPalette } from './theme'

type Renderable = { render?: (...args: unknown[]) => React.ReactElement<StyledProps> }
type StyledProps = { style?: unknown; placeholderTextColor?: string }

let patched = false

export function applyGlobalFonts() {
  if (patched) return
  patched = true

  const TextAny = Text as unknown as Renderable
  const originalTextRender = TextAny.render
  if (originalTextRender) {
    TextAny.render = function patchedTextRender(...args: unknown[]) {
      const origin = originalTextRender.apply(this, args)
      return React.cloneElement(origin, {
        style: [{ fontFamily: 'Sleggie', color: darkPalette.ink }, origin.props.style],
      })
    }
  }

  const TextInputAny = TextInput as unknown as Renderable
  const originalInputRender = TextInputAny.render
  if (originalInputRender) {
    TextInputAny.render = function patchedTextInputRender(...args: unknown[]) {
      const origin = originalInputRender.apply(this, args)
      return React.cloneElement(origin, {
        style: [{ fontFamily: 'Sleggie', color: darkPalette.ink }, origin.props.style],
        placeholderTextColor: origin.props.placeholderTextColor ?? darkPalette.subtle,
      })
    }
  }
}
