import { HeroBanner } from '../../../components/ui/hero-banner/hero-banner'
import { Label } from '../../../components/ui/label/label'
import { Page } from '../../../components/ui/page/page'
import { colors, APP_CONFIG } from '../../../constants'
import { getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle4, getExtractedStyle5, getExtractedStyle6, getExtractedStyle7, getExtractedStyle8, getExtractedStyle9, getExtractedStyle10, getExtractedStyle11, getExtractedStyle12 } from './index.styles'
import { router } from 'expo-router'
import { useState } from 'react'
import { ImageBackground, Pressable, ScrollView, Text, View } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'




import { GuestAccessOverlay } from '../../../components/guest-access/guest-access'
import { useAuthenticated } from '../../../lib/use-authenticated'
import { TRAINING_SCREEN_TEXT } from '../../../text.constants'

export default function TrainingScreen() {
  const [selectedLevel, setSelectedLevel] = useState(1)
  const authenticated = useAuthenticated()

  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
    <HeroBanner compact eyebrow={TRAINING_SCREEN_TEXT.heroEyebrow} title={TRAINING_SCREEN_TEXT.heroTitle} />
    <View style={getExtractedStyle0('relative', '#111113', 14, 13, 22, 'hidden')}>
      <View style={getExtractedStyle1(authenticated ? 1 : 0.68)}>
      <View accessibilityRole="radiogroup" style={getExtractedStyle2('row', 7, 18)}>
        {TRAINING_SCREEN_TEXT.levels.map((level, index) => {
          const isSelected = selectedLevel === index
          return <Pressable key={level} accessibilityRole="radio" accessibilityState={{ selected: isSelected }} onPress={() => setSelectedLevel(index)} style={getExtractedStyle3(34, 'center', 'center', 22, 13, isSelected ? colors.red : '#303033')}>
            <Text style={getExtractedStyle4('#fff', 10, '800')}>{level}</Text>
          </Pressable>
        })}
      </View>
      <Label>{TRAINING_SCREEN_TEXT.focusTitle}</Label>
      <View style={getExtractedStyle5('row', 'wrap', 'space-between')}>
        {TRAINING_SCREEN_TEXT.groups.map((group, index) => {
          const isCardio = group === TRAINING_SCREEN_TEXT.cardioGroup
          return <Pressable key={group} accessibilityRole="button" accessibilityLabel={`${group}: ${TRAINING_SCREEN_TEXT.exerciseCaption}`} onPress={() => router.push({ pathname: '/exercises', params: { group } })} style={getExtractedStyle6(isCardio ? '100%' : '48.5%', isCardio ? 136 : 162, 9, 10, 1, '#3c3c3f', 'hidden', '#d5d5d5')}>
          <View style={getExtractedStyle7(isCardio ? 88 : 105, 'hidden', '#111113')}>
            <ImageBackground source={APP_CONFIG.imageAsset} resizeMode="cover" style={getExtractedStyle8(1, 'center', 'center')} imageStyle={{ opacity: 0.92, transform: [{ scale: 1 + (index % 4) * 0.09 }] }}>
              <View pointerEvents="none" style={getExtractedStyle9(36, 36, 20, 'center', 'center', 'rgba(0,0,0,.34)')}>
                <Lucide name="dumbbell" size={22} color="#fff" />
              </View>
            </ImageBackground>
          </View>
          <View pointerEvents="none" style={getExtractedStyle10(1, 'center', 9, '#d5d5d5')}>
            <Text numberOfLines={1} style={getExtractedStyle11('#171719', 14.4, '900')}>{group}</Text>
            <Text numberOfLines={1} style={getExtractedStyle12('#6e6e70', 9.6, 3)}>{TRAINING_SCREEN_TEXT.exerciseCaption}</Text>
          </View>
        </Pressable>
        })}
      </View>
      </View>
      {!authenticated && <GuestAccessOverlay variant="training" onLogin={() => router.push('/(tabs)/login')} />}
    </View>
  </ScrollView></Page>
}
