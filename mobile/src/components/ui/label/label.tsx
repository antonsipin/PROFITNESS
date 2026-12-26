import type { PropsWithChildren } from 'react'
import { Text } from 'react-native'
import { labelStyles } from './label.styles'

export function Label({ children }: PropsWithChildren) {
  return <Text style={labelStyles.label}>{children}</Text>
}
