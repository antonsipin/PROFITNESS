import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { Lucide } from '@react-native-vector-icons/lucide'
import { Button, Field, HeroBanner, Label, Loading, Page, colors, displayFontFamily } from '../../components/ui'
import { clearSession, logout, request, restoreSession, type UserProfile } from '../../lib/api'
import { PROFILE_TEXT } from '../../text.constants'

type Progress = {
  completed: number
  currentWeight?: number
  weightEntries?: { id: string; weight: number; recordedAt: string }[]
  workouts: { id: string; title: string; duration: number; completedAt: string | null }[]
}

const levels = [
  { value: 'beginner', label: 'Начинающий' },
  { value: 'prepared', label: 'Подготовленный' },
  { value: 'pro', label: 'Профи' },
] as const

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
    const nameParts = (user?.fullName ?? '').trim().split(/\s+/).filter(Boolean)
    setFirstName(nameParts[0] ?? '')
    setLastName(nameParts.slice(1).join(' '))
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
          height: Math.round(parsedHeight * 10) / 10,
          weight: Math.round(parsedWeight * 10) / 10,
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
  const latestWeight = progress?.weightEntries?.slice().sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()).at(-1)?.weight || progress?.currentWeight || user?.weight
  const initials = displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
    <View style={{ paddingHorizontal: 14, paddingTop: 10 }}><Text style={{ color: colors.red, fontSize: 15, fontWeight: '900', marginTop: 12, marginBottom: 8 }}>{PROFILE_TEXT.header}</Text></View>
    <HeroBanner compact eyebrow={PROFILE_TEXT.eyebrow} title={displayName.toUpperCase()} />

    {!signedIn || !user ? <View style={{ padding: 14 }}><View style={panelStyle}>
      <Text style={{ color: '#ddd', fontSize: 13, lineHeight: 20, marginBottom: 14 }}>{PROFILE_TEXT.loginMessage}</Text>
      <Button title={PROFILE_TEXT.login} onPress={() => router.push('/(tabs)/login')} />
    </View></View> : <View style={{ padding: 14 }}>
      <View style={[panelStyle, { flexDirection: 'row', alignItems: 'center', gap: 13 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={PROFILE_TEXT.avatar} onPress={() => void changeAvatar()} disabled={avatarBusy} style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 2, borderColor: colors.red, alignItems: 'center', justifyContent: 'center', backgroundColor: '#292a2e', overflow: 'hidden' }}>
          {user.avatarUrl ? <Image source={{ uri: user.avatarUrl }} style={{ width: '100%', height: '100%' }} /> : <Text style={{ color: '#fff', fontFamily: displayFontFamily, fontSize: 25, fontWeight: '900' }}>{initials}</Text>}
          <View style={{ position: 'absolute', right: 0, bottom: 0, width: 25, height: 25, borderRadius: 13, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}><Lucide name={avatarBusy ? 'loader-circle' : 'camera'} size={13} color="#fff" /></View>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Label>{PROFILE_TEXT.account}</Label>
          <Text style={{ color: '#fff', fontFamily: displayFontFamily, fontSize: 21, fontWeight: '900' }}>{displayName}</Text>
          <Text style={{ color: '#aaa', fontSize: 12, marginTop: 3 }}>{user.email}</Text>
          <Text style={{ color: '#aaa', fontSize: 11, marginTop: 6 }}>{progress?.completed ?? 0} {PROFILE_TEXT.completed}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={PROFILE_TEXT.edit} onPress={openEditor} style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#414146', borderRadius: 20 }}><Lucide name="pencil-line" size={17} color="#fff" /></Pressable>
      </View>

      {editing && <View style={panelStyle}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 13 }}>
          <Text style={{ color: '#fff', fontFamily: displayFontFamily, fontSize: 17, fontWeight: '900' }}>{PROFILE_TEXT.editTitle}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={PROFILE_TEXT.closeEditor} onPress={() => setEditing(false)}><Lucide name="x" size={20} color="#aaa" /></Pressable>
        </View>
        <Field accessibilityLabel={PROFILE_TEXT.firstName} placeholder={PROFILE_TEXT.firstNamePlaceholder} value={firstName} onChangeText={setFirstName} />
        <Field accessibilityLabel={PROFILE_TEXT.lastName} placeholder={PROFILE_TEXT.lastNamePlaceholder} value={lastName} onChangeText={setLastName} />
        <View style={{ flexDirection: 'row', gap: 9 }}>
          <View style={{ flex: 1 }}><Label>{PROFILE_TEXT.height}</Label><Field accessibilityLabel={PROFILE_TEXT.height} keyboardType="decimal-pad" value={height} onChangeText={setHeight} placeholder="—" /></View>
          <View style={{ flex: 1 }}><Label>{PROFILE_TEXT.weight}</Label><Field accessibilityLabel={PROFILE_TEXT.weight} keyboardType="decimal-pad" value={weight} onChangeText={setWeight} placeholder="—" /></View>
        </View>
        {user.role !== 'administrator' && <>
          <ToggleRow label={PROFILE_TEXT.roleTrainer} value={isTrainer} onPress={() => setIsTrainer((value) => !value)} />
          <ToggleRow label={PROFILE_TEXT.searchVisible} value={searchVisible} onPress={() => setSearchVisible((value) => !value)} />
        </>}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Pressable accessibilityRole="button" onPress={() => setEditing(false)} style={actionButton}><Text style={actionText}>{PROFILE_TEXT.cancel}</Text></Pressable>
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => void saveProfile()} style={[actionButton, { backgroundColor: colors.red, borderColor: colors.red }]}><Text style={[actionText, { color: '#fff' }]}>{busy ? PROFILE_TEXT.saving : PROFILE_TEXT.save}</Text></Pressable>
        </View>
      </View>}

      <View style={[panelStyle, { paddingBottom: 13 }]}>
        <Label>{PROFILE_TEXT.level}</Label>
        <View style={{ flexDirection: 'row', gap: 7 }}>
          {levels.map((item) => {
            const selected = user.level === item.value
            return <Pressable key={item.value} accessibilityRole="button" accessibilityState={{ selected, disabled: busy }} onPress={() => void changeLevel(item.value)} style={{ flex: 1, minHeight: 43, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5, borderRadius: 5, backgroundColor: selected ? colors.red : '#292a2e' }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800', textAlign: 'center' }}>{item.label}</Text></Pressable>
          })}
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 9, marginBottom: 12 }}>
        <StatCard icon="move-vertical" label={PROFILE_TEXT.height} value={user.height || '—'} unit={PROFILE_TEXT.heightUnit} />
        <StatCard icon="scale" label={PROFILE_TEXT.weight} value={latestWeight || '—'} unit={PROFILE_TEXT.weightUnit} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <Text style={{ color: '#111113', fontFamily: displayFontFamily, fontSize: 16, fontWeight: '900' }}>{PROFILE_TEXT.history}</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/progress')}><Text style={{ color: colors.red, fontSize: 10, fontWeight: '900' }}>{PROFILE_TEXT.seeAll}</Text></Pressable>
      </View>
      {progress?.workouts?.length ? progress.workouts.slice(0, 5).map((workout) => <View key={workout.id} style={historyCard}>
        <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: '#27282d' }}><Lucide name="dumbbell" size={17} color={colors.red} /></View>
        <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>{workout.title}</Text><Text style={{ color: '#aaa', fontSize: 10, marginTop: 4 }}>{workout.completedAt ? PROFILE_TEXT.date(workout.completedAt) : PROFILE_TEXT.completed}</Text></View>
        <Text style={{ color: '#ddd', fontSize: 11, fontWeight: '800' }}>{PROFILE_TEXT.duration(workout.duration)}</Text>
      </View>) : <View style={panelStyle}><Text style={{ color: '#aaa', fontSize: 12 }}>{PROFILE_TEXT.emptyHistory}</Text></View>}

      <Pressable accessibilityRole="button" onPress={() => void signOut()} style={{ paddingVertical: 15, alignItems: 'center' }}><Text style={{ color: colors.red, fontSize: 11, fontWeight: '900' }}>{PROFILE_TEXT.logout}</Text></Pressable>
    </View>}
  </ScrollView></Page>
}

function StatCard({ icon, label, value, unit }: { icon: 'move-vertical' | 'scale'; label: string; value: number | string; unit: string }) {
  return <View style={{ flex: 1, minHeight: 88, padding: 12, borderRadius: 8, backgroundColor: '#111113' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Lucide name={icon} size={13} color={colors.red} /><Text style={{ color: '#aaa', fontSize: 9, fontWeight: '800' }}>{label}</Text></View>
    <Text style={{ color: '#fff', fontFamily: displayFontFamily, fontSize: 26, fontWeight: '900', marginTop: 8 }}>{value}<Text style={{ color: '#aaa', fontSize: 11 }}> {unit}</Text></Text>
  </View>
}

function ToggleRow({ label, value, onPress }: { label: string; value: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: value }} onPress={onPress} style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 9 }}>
    <View style={{ width: 20, height: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: value ? colors.red : '#777', borderRadius: 4, backgroundColor: value ? colors.red : 'transparent' }}>{value && <Lucide name="check" size={14} color="#fff" />}</View>
    <Text style={{ flex: 1, color: '#ddd', fontSize: 12 }}>{label}</Text>
  </Pressable>
}

const panelStyle = { padding: 13, marginBottom: 11, borderRadius: 10, backgroundColor: '#111113' } as const
const historyCard = { minHeight: 61, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, paddingHorizontal: 11, marginBottom: 7, borderRadius: 7, backgroundColor: '#111113' }
const actionButton = { flex: 1, minHeight: 43, alignItems: 'center' as const, justifyContent: 'center' as const, paddingHorizontal: 10, borderWidth: 1, borderColor: '#55565a', borderRadius: 4 }
const actionText = { color: '#ddd', fontSize: 10, fontWeight: '900' as const }
