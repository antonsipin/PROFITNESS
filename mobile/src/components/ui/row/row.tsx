import type { ReactNode } from 'react'
import { View } from 'react-native'
import { rowStyles } from './row.styles'

export function Row({ children }: { children: ReactNode }) {
  return <View style={rowStyles.row}>{children}</View>
}
