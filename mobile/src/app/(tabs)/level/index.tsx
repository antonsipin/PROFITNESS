import { Button } from '../../../components/ui/button/button'
import { HeroBanner } from '../../../components/ui/hero-banner/hero-banner'
import { Label } from '../../../components/ui/label/label'
import { Page } from '../../../components/ui/page/page'
import { colors, TRAINING_LEVEL_OPTIONS } from '../../../constants'
import { getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle4, getExtractedStyle5, getExtractedStyle6, getExtractedStyle7, getExtractedStyle8, getExtractedStyle9, getExtractedStyle10, getExtractedStyle11, getExtractedStyle12 } from './index.styles'
import { router } from 'expo-router'
import { useState } from 'react'
import { Alert, Pressable, ScrollView, Text, View } from 'react-native'





import { request } from '../../../lib/api'
import { GuestAccessOverlay } from '../../../components/guest-access/guest-access'
import { useAuthenticated } from '../../../lib/use-authenticated'
import { LEVEL_TEXT } from '../../../text.constants'
import { FRONT_ERRORS } from '../../../errors'

export default function LevelScreen() {
  const [level, setLevel] = useState('prepared')
  const [saving, setSaving] = useState(false)
  const authenticated = useAuthenticated()
  async function save() {
    if (!authenticated) return
    setSaving(true)
    try { await request('/profile/level', { method: 'PATCH', body: JSON.stringify({ level }) }); router.push('/(tabs)/training') }
    catch (error) { Alert.alert(LEVEL_TEXT.errorTitle, error instanceof Error ? error.message : FRONT_ERRORS.levelSaveFallback); router.push('/(tabs)/training') }
    finally { setSaving(false) }
  }
  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}><View style={getExtractedStyle0(14, 10)}><Text style={getExtractedStyle1(colors.red, 15, '900', 12, 8)}>{LEVEL_TEXT.sectionTitle}</Text></View><HeroBanner compact eyebrow={LEVEL_TEXT.heroEyebrow} title={LEVEL_TEXT.heroTitle} /><View style={getExtractedStyle2('relative', 14)}><Text style={getExtractedStyle3(colors.muted, 13, 19, 14)}>{LEVEL_TEXT.description}</Text>{TRAINING_LEVEL_OPTIONS.map((item, index) => { const selected = item.value === level; return <Pressable key={item.value} onPress={() => setLevel(item.value)} style={getExtractedStyle4(selected ? colors.red : '#111113', 68, 12, 9, 'row', 'center', 12)}><Text style={getExtractedStyle5(selected ? '#fff' : '#777', 10, '900')}>0{index + 1}</Text><Text style={getExtractedStyle6('#fff', 20)}>{item.icon}</Text><View style={getExtractedStyle7(1)}><Text style={getExtractedStyle8('#fff', '900', 13)}>{item.title}</Text><Text style={getExtractedStyle9('#ddd', 11, 4)}>{item.detail}</Text></View><Text style={getExtractedStyle10('#fff', 18)}>{selected ? '✓' : '◯'}</Text></Pressable> })}<View style={getExtractedStyle11(colors.soft, 13, 10)}><Label>{LEVEL_TEXT.selectedLabel}</Label><Text style={getExtractedStyle12(colors.ink, '800')}>{TRAINING_LEVEL_OPTIONS.find((item) => item.value === level)?.title}</Text></View><Button title={saving ? LEVEL_TEXT.saving : LEVEL_TEXT.saveAndContinue} disabled={saving} onPress={() => void save()} />{!authenticated && <GuestAccessOverlay onLogin={() => router.push('/(tabs)/login')} />}</View></ScrollView></Page>
}
