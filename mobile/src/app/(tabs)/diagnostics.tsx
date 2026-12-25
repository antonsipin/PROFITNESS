import { useCallback, useState } from 'react'
import { Alert, ScrollView, Text, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { Button, Page, Title, colors } from '../../components/ui'
import { clearErrorLog, errorLogFile, readErrorLog } from '../../lib/error-logger'
import { ERROR_LOG_TEXT } from '../../text.constants'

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
    <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, marginBottom: 8 }}>{ERROR_LOG_TEXT.description}</Text>
    <Text selectable style={{ color: colors.muted, fontSize: 10, marginBottom: 12 }}>{errorLogFile.uri}</Text>
    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
      <View style={{ flex: 1 }}><Button title={ERROR_LOG_TEXT.refresh} onPress={() => { void refresh() }} /></View>
      <View style={{ flex: 1 }}><Button title={ERROR_LOG_TEXT.clear} secondary onPress={confirmClear} /></View>
    </View>
    <Text selectable style={{ color: colors.ink, backgroundColor: '#f2f2f2', padding: 12, fontFamily: 'monospace', fontSize: 11, lineHeight: 16 }}>
      {loading ? ERROR_LOG_TEXT.loading : content || ERROR_LOG_TEXT.empty}
    </Text>
  </ScrollView></Page>
}
