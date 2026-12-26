import type { PropsWithChildren } from 'react'
import { Text } from 'react-native'
import { titleStyles } from './title.styles'

export function Title({ children }: PropsWithChildren) {
  return <Text style={titleStyles.title}>{children}</Text>
}
