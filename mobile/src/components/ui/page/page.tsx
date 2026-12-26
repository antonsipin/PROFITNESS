import type { PropsWithChildren } from 'react'
import { View } from 'react-native'
import { pageStyles } from './page.styles'

export function Page({ children }: PropsWithChildren) {
  return <View style={pageStyles.page}>{children}</View>
}
