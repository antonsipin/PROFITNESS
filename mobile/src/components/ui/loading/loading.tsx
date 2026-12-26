import { colors } from '../../../constants'
import { ActivityIndicator, Text, View } from 'react-native'

import { ERROR_LOG_TEXT } from '../../../text.constants'
import { loadingStyles } from './loading.styles'

export function Loading({ message = ERROR_LOG_TEXT.defaultLoading }: { message?: string }) {
  return <View style={loadingStyles.loading}><ActivityIndicator color={colors.red} /><Text style={loadingStyles.body}>{message}</Text></View>
}
