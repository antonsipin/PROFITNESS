import { Button } from '../../../components/ui/button/button'
import { Page } from '../../../components/ui/page/page'
import { Title } from '../../../components/ui/title/title'
import { colors } from '../../../constants'
import { getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle4, getExtractedStyle5 } from './index.styles'
import { useCallback, useState } from 'react'
import { Alert, ScrollView, Text, View } from 'react-native'
import { useFocusEffect } from 'expo-router'




import { clearErrorLog, errorLogFile, readErrorLog } from '../../../lib/error-logger'
import { ERROR_LOG_TEXT } from '../../../text.constants'

export default function DiagnosticsScreen() {
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setContent(await readErrorLog())
    } catch (error) {
      setContent(`${ERROR_LOG_TEXT.globalError}: ${error instanceof Error ? error.message : String(error)}`)
    } finally {
      setLoading(false)
    }
  }, [])

  useFocusEffect(useCallback(() => { void refresh() }, [refresh]))

  function confirmClear() {
    Alert.alert(ERROR_LOG_TEXT.clearConfirmTitle, ERROR_LOG_TEXT.clearConfirmMessage, [
      { text: ERROR_LOG_TEXT.cancel, style: 'cancel' },
      { text: ERROR_LOG_TEXT.clear, style: 'destructive', onPress: () => { void clearErrorLog().then(() => setContent('')) } },
    ])
  }

  return <Page><ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
    <Title>{ERROR_LOG_TEXT.title}</Title>
    <Text style={getExtractedStyle0(colors.muted, 13, 19, 8)}>{ERROR_LOG_TEXT.description}</Text>
    <Text selectable style={getExtractedStyle1(colors.muted, 10, 12)}>{errorLogFile.uri}</Text>
    <View style={getExtractedStyle2('row', 8, 14)}>
      <View style={getExtractedStyle3(1)}><Button title={ERROR_LOG_TEXT.refresh} onPress={() => { void refresh() }} /></View>
      <View style={getExtractedStyle4(1)}><Button title={ERROR_LOG_TEXT.clear} secondary onPress={confirmClear} /></View>
    </View>
    <Text selectable style={getExtractedStyle5(colors.ink, '#f2f2f2', 12, 'monospace', 11, 16)}>
      {loading ? ERROR_LOG_TEXT.loading : content || ERROR_LOG_TEXT.empty}
    </Text>
  </ScrollView></Page>
}
