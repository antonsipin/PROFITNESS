import { useState } from 'react'
import { router } from 'expo-router'
import { Alert, ScrollView, Text } from 'react-native'
import * as Linking from 'expo-linking'
import { Button, Card, Label, Page, Title, colors, styles } from '../../components/ui'
import { request } from '../../lib/api'
import { useAuthenticated } from '../../lib/use-authenticated'
import { GUEST_ACCESS_TEXT } from '../../text.constants'

export default function PremiumScreen() {
  const [busy, setBusy] = useState(false)
  const authenticated = useAuthenticated()
  async function checkout(plan: 'month' | 'quarter' | 'year') { if (!authenticated) { Alert.alert('PRO FITNESS+', GUEST_ACCESS_TEXT.checkout, [{ text: GUEST_ACCESS_TEXT.action, onPress: () => router.push('/(tabs)/login') }, { text: 'ОТМЕНА' }]); return } setBusy(true); try { const result = await request<{ checkoutUrl: string }>('/subscriptions/checkout', { method: 'POST', body: JSON.stringify({ plan }) }); await Linking.openURL(result.checkoutUrl) } catch (e) { Alert.alert('Оформление подписки', e instanceof Error ? e.message : 'Не удалось открыть оплату') } finally { setBusy(false) } }
  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}><Title>PRO FITNESS+</Title><Text style={[styles.body, { color: colors.muted, marginBottom: 18 }]}>Больше возможностей для системного прогресса.</Text>{['Все программы тренировок', 'Персональный ИИ-тренер 24/7', 'Детальная аналитика прогресса', 'Без рекламы'].map((item) => <Card key={item}><Text style={styles.body}>✓  {item}</Text></Card>)}<Label>ВЫБЕРИ ПЛАН</Label>{([['month', '1 месяц'], ['quarter', '3 месяца'], ['year', '1 год']] as const).map(([plan, label]) => <Button key={plan} title={busy ? 'ЗАГРУЗКА…' : label} disabled={busy} onPress={() => void checkout(plan)} />).flatMap((button, index) => index ? [<Text key={`space-${index}`} style={{ height: 10 }} />, button] : [button])}</ScrollView></Page>
}
