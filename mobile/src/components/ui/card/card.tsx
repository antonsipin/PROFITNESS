import { colors } from '../../../constants'
import type { PropsWithChildren } from 'react'
import { Pressable } from 'react-native'

import { cardStyles, getHighlightedCardStyle } from './card.styles'

export function Card({ children, onPress, highlighted = false }: PropsWithChildren<{ onPress?: () => void; highlighted?: boolean }>) {
  return <Pressable onPress={onPress} style={[cardStyles.card, highlighted && getHighlightedCardStyle(colors.red)]}>{children}</Pressable>
}
