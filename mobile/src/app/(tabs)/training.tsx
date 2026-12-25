import { router } from 'expo-router'
import { useState } from 'react'
import { ImageBackground, Pressable, ScrollView, Text, View } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'
import { HeroBanner, Label, Page, colors } from '../../components/ui'
import { GuestAccessOverlay } from '../../components/guest-access'
import { useAuthenticated } from '../../lib/use-authenticated'
import { TRAINING_SCREEN_TEXT } from '../../text.constants'

export default function TrainingScreen() {
  const [selectedLevel, setSelectedLevel] = useState(1)
  const authenticated = useAuthenticated()

  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
    <HeroBanner compact eyebrow={TRAINING_SCREEN_TEXT.heroEyebrow} title={TRAINING_SCREEN_TEXT.heroTitle} />
    <View style={{ position: 'relative', backgroundColor: '#111113', margin: 14, padding: 13, borderRadius: 22, overflow: 'hidden' }}>
      <View style={{ opacity: authenticated ? 1 : 0.68 }}>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 7, marginBottom: 18 }}>
        {TRAINING_SCREEN_TEXT.levels.map((level, index) => {
          const isSelected = selectedLevel === index
          return <Pressable key={level} accessibilityRole="radio" accessibilityState={{ selected: isSelected }} onPress={() => setSelectedLevel(index)} style={{ minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 22, paddingHorizontal: 13, backgroundColor: isSelected ? colors.red : '#303033' }}>
            <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{level}</Text>
          </Pressable>
        })}
      </View>
      <Label>{TRAINING_SCREEN_TEXT.focusTitle}</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {TRAINING_SCREEN_TEXT.groups.map((group, index) => {
          const isCardio = group === TRAINING_SCREEN_TEXT.cardioGroup
          return <Pressable key={group} accessibilityRole="button" accessibilityLabel={`${group}: ${TRAINING_SCREEN_TEXT.exerciseCaption}`} onPress={() => router.push({ pathname: '/exercises', params: { group } })} style={{ width: isCardio ? '100%' : '48.5%', height: isCardio ? 136 : 162, marginBottom: 9, borderRadius: 10, borderWidth: 1, borderColor: '#3c3c3f', overflow: 'hidden', backgroundColor: '#d5d5d5' }}>
          <View style={{ height: isCardio ? 88 : 105, overflow: 'hidden', backgroundColor: '#111113' }}>
            <ImageBackground source={require('../../../assets/gym-hero.png')} resizeMode="cover" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} imageStyle={{ opacity: 0.92, transform: [{ scale: 1 + (index % 4) * 0.09 }] }}>
              <View pointerEvents="none" style={{ width: 36, height: 36, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,.34)' }}>
                <Lucide name="dumbbell" size={22} color="#fff" />
              </View>
            </ImageBackground>
          </View>
          <View pointerEvents="none" style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 9, backgroundColor: '#d5d5d5' }}>
            <Text numberOfLines={1} style={{ color: '#171719', fontSize: 14.4, fontWeight: '900' }}>{group}</Text>
            <Text numberOfLines={1} style={{ color: '#6e6e70', fontSize: 9.6, marginTop: 3 }}>{TRAINING_SCREEN_TEXT.exerciseCaption}</Text>
          </View>
        </Pressable>
        })}
      </View>
      </View>
      {!authenticated && <GuestAccessOverlay variant="training" onLogin={() => router.push('/(tabs)/login')} />}
    </View>
  </ScrollView></Page>
}
