import { Button } from '../../../components/ui/button/button'
import { Field } from '../../../components/ui/field/field'
import { HeroBanner } from '../../../components/ui/hero-banner/hero-banner'
import { Label } from '../../../components/ui/label/label'
import { Loading } from '../../../components/ui/loading/loading'
import { Page } from '../../../components/ui/page/page'
import { colors, APP_CONFIG, PROFILE_LEVEL_OPTIONS } from '../../../constants'
import { displayFontFamily } from '../../../components/ui/ui.constants'
import { getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle4, getExtractedStyle5, getExtractedStyle6, getExtractedStyle7, getExtractedStyle8, getExtractedStyle9, getExtractedStyle10, getExtractedStyle11, getExtractedStyle12, getExtractedStyle13, getExtractedStyle14, getExtractedStyle15, getExtractedStyle16, getExtractedStyle17, getExtractedStyle18, getExtractedStyle19, getExtractedStyle20, getExtractedStyle21, getExtractedStyle22, getExtractedStyle23, getExtractedStyle24, getExtractedStyle25, getExtractedStyle26, getExtractedStyle27, getExtractedStyle28, getExtractedStyle29, getExtractedStyle30, getExtractedStyle31, getExtractedStyle32, getExtractedStyle33, getExtractedStyle34, getExtractedStyle35, getExtractedStyle36, getExtractedStyle37, getExtractedStyle38, getExtractedStyle39, getExtractedStyle40, getExtractedStyle41, getExtractedStyle42, getExtractedStyle43, getExtractedStyle44, getExtractedStyle45, getExtractedStyle46 } from './index.styles'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { Lucide } from '@react-native-vector-icons/lucide'








import { clearSession, logout, request, restoreSession, type UserProfile } from '../../../lib/api'
import { PROFILE_TEXT } from '../../../text.constants'
import { getLatestWeight, getProfileInitials, roundMeasurement, splitFullName } from '../../../lib/workout-utils'

type Progress = {
  completed: number
  currentWeight?: number
  weightEntries?: { id: string; weight: number; recordedAt: string }[]
  workouts: { id: string; title: string; duration: number; completedAt: string | null }[]
}

export default function ProfileScreen() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [progress, setProgress] = useState<Progress | null>(null)
  const [checking, setChecking] = useState(true)
  const [signedIn, setSignedIn] = useState(false)
  const [editing, setEditing] = useState(false)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [height, setHeight] = useState('')
  const [weight, setWeight] = useState('')
  const [isTrainer, setIsTrainer] = useState(false)
  const [searchVisible, setSearchVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [avatarBusy, setAvatarBusy] = useState(false)

  useFocusEffect(useCallback(() => {
    let active = true
    setChecking(true)
    restoreSession().then(async (ok) => {
      if (!active) return
      setSignedIn(ok)
      if (!ok) {
        setUser(null)
        setProgress(null)
        router.replace('/(tabs)/login')
        return
      }
      try {
        const [profile, summary] = await Promise.all([request<UserProfile>('/profile'), request<Progress>('/progress')])
        if (active) {
          setUser(profile)
          setProgress(summary)
        }
      } catch {
        if (active) setProgress(null)
      }
    }).catch(() => {
      if (active) setSignedIn(false)
    }).finally(() => {
      if (active) setChecking(false)
    })
    return () => { active = false }
  }, []))

  function openEditor() {
    const nameParts = splitFullName(user?.fullName ?? '')
    setFirstName(nameParts.firstName)
    setLastName(nameParts.lastName)
    setHeight(user?.height ? String(user.height) : '')
    setWeight(user?.weight ? String(user.weight) : '')
    setIsTrainer(user?.role === 'trainer')
    setSearchVisible(user?.searchVisible ?? false)
    setEditing(true)
  }

  async function saveProfile() {
    if (!firstName.trim()) {
      Alert.alert(PROFILE_TEXT.editTitle, PROFILE_TEXT.invalidName)
      return
    }
    const parsedHeight = height.trim() ? Number(height.replace(',', '.')) : 0
    const parsedWeight = weight.trim() ? Number(weight.replace(',', '.')) : 0
    if (!Number.isFinite(parsedHeight) || parsedHeight < 0 || parsedHeight > 300 || !Number.isFinite(parsedWeight) || parsedWeight < 0 || parsedWeight > 500) {
      Alert.alert(PROFILE_TEXT.editTitle, PROFILE_TEXT.invalidMeasurements)
      return
    }
    setBusy(true)
    try {
      const updated = await request<UserProfile>('/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: [firstName.trim(), lastName.trim()].filter(Boolean).join(' '),
          height: roundMeasurement(parsedHeight),
          weight: roundMeasurement(parsedWeight),
          role: user?.role === 'administrator' ? 'administrator' : isTrainer ? 'trainer' : 'athlete',
          searchVisible,
        }),
      })
      setUser(updated)
      setEditing(false)
      Alert.alert(PROFILE_TEXT.saveSuccess)
    } catch (error) {
      Alert.alert(PROFILE_TEXT.saveError, error instanceof Error ? error.message : PROFILE_TEXT.saveError)
    } finally {
      setBusy(false)
    }
  }

  async function changeAvatar() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.9 })
    if (result.canceled) return
    const asset = result.assets[0]
    const form = new FormData()
    form.append('avatar', { uri: asset.uri, name: asset.fileName ?? 'profile.jpg', type: asset.mimeType ?? 'image/jpeg' } as unknown as Blob)
    setAvatarBusy(true)
    try {
      setUser(await request<UserProfile>('/profile/avatar', { method: 'POST', body: form }))
      Alert.alert(PROFILE_TEXT.avatarSuccess)
    } catch (error) {
      Alert.alert(PROFILE_TEXT.avatarError, error instanceof Error ? error.message : PROFILE_TEXT.avatarError)
    } finally {
      setAvatarBusy(false)
    }
  }

  async function changeLevel(level: string) {
    if (!user || user.level === level) return
    setBusy(true)
    try {
      setUser(await request<UserProfile>('/profile/level', { method: 'PATCH', body: JSON.stringify({ level }) }))
    } catch (error) {
      Alert.alert(PROFILE_TEXT.levelError, error instanceof Error ? error.message : PROFILE_TEXT.levelError)
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    try { await logout() } catch { await clearSession() }
    setSignedIn(false)
    setUser(null)
    setProgress(null)
    router.replace('/(tabs)/login')
  }

  if (checking) return <Page><Loading /></Page>
  const displayName = user?.fullName || PROFILE_TEXT.guestName
  const latestWeight = getLatestWeight(progress?.weightEntries, progress?.currentWeight, user?.weight)
  const initials = getProfileInitials(displayName)

  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
    <View style={getExtractedStyle0(14, 10)}><Text style={getExtractedStyle1(colors.red, 15, '900', 12, 8)}>{PROFILE_TEXT.header}</Text></View>
    <HeroBanner compact eyebrow={PROFILE_TEXT.eyebrow} title={displayName.toUpperCase()} />

    {!signedIn || !user ? <View style={getExtractedStyle2(14)}><View style={panelStyle}>
      <Text style={getExtractedStyle3('#ddd', 13, 20, 14)}>{PROFILE_TEXT.loginMessage}</Text>
      <Button title={PROFILE_TEXT.login} onPress={() => router.push('/(tabs)/login')} />
    </View></View> : <View style={getExtractedStyle4(14)}>
      <View style={[panelStyle, getExtractedStyle5('row', 'center', 13)]}>
        <Pressable accessibilityRole="button" accessibilityLabel={PROFILE_TEXT.avatar} onPress={() => void changeAvatar()} disabled={avatarBusy} style={getExtractedStyle6(72, 72, 36, 2, colors.red, 'center', 'center', '#292a2e', 'hidden')}>
          {user.avatarUrl ? <Image source={{ uri: user.avatarUrl }} style={getExtractedStyle7('100%', '100%')} /> : <Text style={getExtractedStyle8('#fff', displayFontFamily, 25, '900')}>{initials}</Text>}
          <View style={getExtractedStyle9('absolute', 0, 0, 25, 25, 13, colors.red, 'center', 'center')}><Lucide name={avatarBusy ? 'loader-circle' : 'camera'} size={13} color="#fff" /></View>
        </Pressable>
        <View style={getExtractedStyle10(1)}>
          <Label>{PROFILE_TEXT.account}</Label>
          <Text style={getExtractedStyle11('#fff', displayFontFamily, 21, '900')}>{displayName}</Text>
          <Text style={getExtractedStyle12('#aaa', 12, 3)}>{user.email}</Text>
          <Text style={getExtractedStyle13('#aaa', 11, 6)}>{progress?.completed ?? 0} {PROFILE_TEXT.completed}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={PROFILE_TEXT.edit} onPress={openEditor} style={getExtractedStyle14(38, 38, 'center', 'center', 1, '#414146', 20)}><Lucide name="pencil-line" size={17} color="#fff" /></Pressable>
      </View>

      {editing && <View style={panelStyle}>
        <View style={getExtractedStyle15('row', 'space-between', 'center', 13)}>
          <Text style={getExtractedStyle16('#fff', displayFontFamily, 17, '900')}>{PROFILE_TEXT.editTitle}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={PROFILE_TEXT.closeEditor} onPress={() => setEditing(false)}><Lucide name="x" size={20} color="#aaa" /></Pressable>
        </View>
        <Field accessibilityLabel={PROFILE_TEXT.firstName} placeholder={PROFILE_TEXT.firstNamePlaceholder} value={firstName} onChangeText={setFirstName} />
        <Field accessibilityLabel={PROFILE_TEXT.lastName} placeholder={PROFILE_TEXT.lastNamePlaceholder} value={lastName} onChangeText={setLastName} />
        <View style={getExtractedStyle17('row', 9)}>
          <View style={getExtractedStyle18(1)}><Label>{PROFILE_TEXT.height}</Label><Field accessibilityLabel={PROFILE_TEXT.height} keyboardType="decimal-pad" value={height} onChangeText={setHeight} placeholder={APP_CONFIG.measurementPlaceholder} /></View>
          <View style={getExtractedStyle19(1)}><Label>{PROFILE_TEXT.weight}</Label><Field accessibilityLabel={PROFILE_TEXT.weight} keyboardType="decimal-pad" value={weight} onChangeText={setWeight} placeholder={APP_CONFIG.measurementPlaceholder} /></View>
        </View>
        {user.role !== 'administrator' && <>
          <ToggleRow label={PROFILE_TEXT.roleTrainer} value={isTrainer} onPress={() => setIsTrainer((value) => !value)} />
          <ToggleRow label={PROFILE_TEXT.searchVisible} value={searchVisible} onPress={() => setSearchVisible((value) => !value)} />
        </>}
        <View style={getExtractedStyle20('row', 8, 12)}>
          <Pressable accessibilityRole="button" onPress={() => setEditing(false)} style={actionButton}><Text style={actionText}>{PROFILE_TEXT.cancel}</Text></Pressable>
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => void saveProfile()} style={[actionButton, getExtractedStyle21(colors.red, colors.red)]}><Text style={[actionText, getExtractedStyle22('#fff')]}>{busy ? PROFILE_TEXT.saving : PROFILE_TEXT.save}</Text></Pressable>
        </View>
      </View>}

      <View style={[panelStyle, getExtractedStyle23(13)]}>
        <Label>{PROFILE_TEXT.level}</Label>
        <View style={getExtractedStyle24('row', 7)}>
          {PROFILE_LEVEL_OPTIONS.map((item) => {
            const selected = user.level === item.value
            return <Pressable key={item.value} accessibilityRole="button" accessibilityState={{ selected, disabled: busy }} onPress={() => void changeLevel(item.value)} style={getExtractedStyle25(1, 43, 'center', 'center', 5, 5, selected ? colors.red : '#292a2e')}><Text style={getExtractedStyle26('#fff', 10, '800', 'center')}>{item.label}</Text></Pressable>
          })}
        </View>
      </View>

      <View style={getExtractedStyle27('row', 9, 12)}>
        <StatCard icon="move-vertical" label={PROFILE_TEXT.height} value={user.height || '—'} unit={PROFILE_TEXT.heightUnit} />
        <StatCard icon="scale" label={PROFILE_TEXT.weight} value={latestWeight || '—'} unit={PROFILE_TEXT.weightUnit} />
      </View>

      <View style={getExtractedStyle28('row', 'center', 'space-between', 10)}>
        <Text style={getExtractedStyle29('#111113', displayFontFamily, 16, '900')}>{PROFILE_TEXT.history}</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/progress')}><Text style={getExtractedStyle30(colors.red, 10, '900')}>{PROFILE_TEXT.seeAll}</Text></Pressable>
      </View>
      {progress?.workouts?.length ? progress.workouts.slice(0, 5).map((workout) => <View key={workout.id} style={historyCard}>
        <View style={getExtractedStyle31(38, 38, 19, 'center', 'center', '#27282d')}><Lucide name="dumbbell" size={17} color={colors.red} /></View>
        <View style={getExtractedStyle32(1)}><Text numberOfLines={1} style={getExtractedStyle33('#fff', 13, '800')}>{workout.title}</Text><Text style={getExtractedStyle34('#aaa', 10, 4)}>{workout.completedAt ? PROFILE_TEXT.date(workout.completedAt) : PROFILE_TEXT.completed}</Text></View>
        <Text style={getExtractedStyle35('#ddd', 11, '800')}>{PROFILE_TEXT.duration(workout.duration)}</Text>
      </View>) : <View style={panelStyle}><Text style={getExtractedStyle36('#aaa', 12)}>{PROFILE_TEXT.emptyHistory}</Text></View>}

      <Pressable accessibilityRole="button" onPress={() => void signOut()} style={getExtractedStyle37(15, 'center')}><Text style={getExtractedStyle38(colors.red, 11, '900')}>{PROFILE_TEXT.logout}</Text></Pressable>
    </View>}
  </ScrollView></Page>
}

function StatCard({ icon, label, value, unit }: { icon: 'move-vertical' | 'scale'; label: string; value: number | string; unit: string }) {
  return <View style={getExtractedStyle39(1, 88, 12, 8, '#111113')}>
    <View style={getExtractedStyle40('row', 'center', 6)}><Lucide name={icon} size={13} color={colors.red} /><Text style={getExtractedStyle41('#aaa', 9, '800')}>{label}</Text></View>
    <Text style={getExtractedStyle42('#fff', displayFontFamily, 26, '900', 8)}>{value}<Text style={getExtractedStyle43('#aaa', 11)}> {unit}</Text></Text>
  </View>
}

function ToggleRow({ label, value, onPress }: { label: string; value: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: value }} onPress={onPress} style={getExtractedStyle44(42, 'row', 'center', 9)}>
    <View style={getExtractedStyle45(20, 20, 'center', 'center', 1, value ? colors.red : '#777', 4, value ? colors.red : 'transparent')}>{value && <Lucide name="check" size={14} color="#fff" />}</View>
    <Text style={getExtractedStyle46(1, '#ddd', 12)}>{label}</Text>
  </Pressable>
}

const panelStyle = { padding: 13, marginBottom: 11, borderRadius: 10, backgroundColor: '#111113' } as const
const historyCard = { minHeight: 61, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, paddingHorizontal: 11, marginBottom: 7, borderRadius: 7, backgroundColor: '#111113' }
const actionButton = { flex: 1, minHeight: 43, alignItems: 'center' as const, justifyContent: 'center' as const, paddingHorizontal: 10, borderWidth: 1, borderColor: '#55565a', borderRadius: 4 }
const actionText = { color: '#ddd', fontSize: 10, fontWeight: '900' as const }
