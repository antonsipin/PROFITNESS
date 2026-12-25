import { router } from 'expo-router'
import { ImageBackground, Pressable, ScrollView, Text, View } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'
import { BrandLogo, Card, Label, Page, colors, displayFontFamily } from '../../components/ui'
import { HOME_DRAWER_TEXT } from '../../text.constants'
import { useAppDrawer } from '../../components/app-drawer'

const homeActions = [
  { title: 'ВЫБРАТЬ УРОВЕНЬ', caption: 'Определи свою подготовку', route: '/level' as const, highlighted: true },
  { title: 'ВЫБРАТЬ ТРЕНИРОВКУ', caption: 'Найди идеальный комплекс', route: '/training' as const },
  { title: 'МОИ ТРЕНИРОВКИ', caption: 'Сохранённые планы', route: '/my-trainings' as const },
  { title: 'СОЗДАТЬ ТРЕНИРОВКУ', caption: 'Создай персональный план', route: '/create-training' as const },
]

export default function HomeScreen() {
  const { openDrawer } = useAppDrawer()
  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
    <ImageBackground source={require('../../../assets/gym-hero.png')} resizeMode="cover" style={{ height: 405, justifyContent: 'flex-end', paddingHorizontal: 14, paddingBottom: 18, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,.22)' }} />
      <View style={{ position: 'absolute', top: 12, left: 14, right: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={HOME_DRAWER_TEXT.open} onPress={openDrawer} hitSlop={10} style={{ width: 34, height: 34, justifyContent: 'center' }}><Lucide name="menu" size={19} color="#fff" /></Pressable>
        <BrandLogo color="#fff" />
        <Pressable accessibilityRole="button" accessibilityLabel="Профиль" onPress={() => router.push('/profile')} style={{ width: 28, height: 28, borderRadius: 20, backgroundColor: colors.red, borderWidth: 1, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 9, fontWeight: '900' }}>PF</Text></Pressable>
      </View>
      <Text style={{ color: colors.red, fontWeight: '900', letterSpacing: 1.5, fontSize: 10 }}>ТВОЯ ЛУЧШАЯ ФОРМА</Text>
      <Text style={{ fontFamily: displayFontFamily, color: '#fff', fontSize: 44, lineHeight: 40, fontWeight: '900', marginTop: 8, letterSpacing: -0.4 }}>СИЛЬНЕЕ{ '\n' }КАЖДЫЙ ДЕНЬ</Text>
      <Text style={{ color: '#fff', fontSize: 12, lineHeight: 16, marginTop: 5 }}>Персональные тренировки.{ '\n' }Реальный результат.</Text>
    </ImageBackground>
    <View style={{ paddingHorizontal: 13, paddingTop: 14 }}>
      <Label>НАЧНИ ПРЯМО СЕЙЧАС</Label>
      {homeActions.map((item) => <Card key={item.title} highlighted={item.highlighted} onPress={() => router.push(item.route)}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}><Text style={{ fontFamily: displayFontFamily, color: '#fff', fontSize: 16, fontWeight: '900' }}>{item.title}</Text><Text style={{ color: item.highlighted ? '#fff' : '#999', fontSize: 12, marginTop: 3 }}>{item.caption}</Text></View><Lucide name="chevron-right" size={17} color={item.highlighted ? '#fff' : '#888'} /></View></Card>)}
    </View>
  </ScrollView></Page>
}
