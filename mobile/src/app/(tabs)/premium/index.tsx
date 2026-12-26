import { Button } from '../../../components/ui/button/button'
import { Card } from '../../../components/ui/card/card'
import { Label } from '../../../components/ui/label/label'
import { Page } from '../../../components/ui/page/page'
import { Title } from '../../../components/ui/title/title'
import { colors, PREMIUM_BENEFITS, PREMIUM_PLANS } from '../../../constants'
import { getExtractedStyle0, getExtractedStyle1 } from './index.styles'
import { useState } from 'react'
import { router } from 'expo-router'
import { Alert, ScrollView, Text, View } from 'react-native'
import * as Linking from 'expo-linking'






import { loadingStyles } from '../../../components/ui/loading/loading.styles'
import { request } from '../../../lib/api'
import { useAuthenticated } from '../../../lib/use-authenticated'
import { GUEST_ACCESS_TEXT, PREMIUM_TEXT } from '../../../text.constants'
import { FRONT_ERRORS } from '../../../errors'

export default function PremiumScreen() {
  const [busy, setBusy] = useState(false)
  const authenticated = useAuthenticated()
  async function checkout(plan: 'month' | 'quarter' | 'year') {
    if (!authenticated) { Alert.alert(PREMIUM_TEXT.title, GUEST_ACCESS_TEXT.checkout, [{ text: GUEST_ACCESS_TEXT.action, onPress: () => router.push('/(tabs)/login') }, { text: PREMIUM_TEXT.cancel }]); return }
    setBusy(true)
    try { const result = await request<{ checkoutUrl: string }>('/subscriptions/checkout', { method: 'POST', body: JSON.stringify({ plan }) }); await Linking.openURL(result.checkoutUrl) }
    catch (error) { Alert.alert(PREMIUM_TEXT.checkoutTitle, error instanceof Error ? error.message : FRONT_ERRORS.checkout) }
    finally { setBusy(false) }
  }

  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}><Title>{PREMIUM_TEXT.title}</Title><Text style={[loadingStyles.body, getExtractedStyle0(colors.muted, 18)]}>{PREMIUM_TEXT.description}</Text>{PREMIUM_BENEFITS.map((item) => <Card key={item}><Text style={loadingStyles.body}>✓  {item}</Text></Card>)}<Label>{PREMIUM_TEXT.choosePlan}</Label>{PREMIUM_PLANS.map(([plan, label], index) => <View key={plan} style={getExtractedStyle1(index === PREMIUM_PLANS.length - 1 ? 0 : 10)}><Button title={busy ? PREMIUM_TEXT.loading : label} disabled={busy} onPress={() => void checkout(plan)} /></View>)}</ScrollView></Page>
}
