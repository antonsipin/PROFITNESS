import { BrandLogo } from '../../components/ui/brand-logo/brand-logo'
import { Card } from '../../components/ui/card/card'
import { Label } from '../../components/ui/label/label'
import { Page } from '../../components/ui/page/page'
import { colors, APP_CONFIG } from '../../constants'
import { displayFontFamily } from '../../components/ui/ui.constants'
import { getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle4, getExtractedStyle5, getExtractedStyle6, getExtractedStyle7, getExtractedStyle8, getExtractedStyle9, getExtractedStyle10, getExtractedStyle11, getExtractedStyle12, getExtractedStyle13 } from './index.styles'
import { router } from 'expo-router'
import { ImageBackground, Pressable, ScrollView, Text, View } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'






import { HOME_DRAWER_TEXT, HOME_TEXT } from '../../text.constants'
import { useAppDrawer } from '../../components/app-drawer/app-drawer'

export default function HomeScreen() {
  const { openDrawer } = useAppDrawer()
  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
    <ImageBackground source={APP_CONFIG.imageAsset} resizeMode="cover" style={getExtractedStyle0(405, 'flex-end', 14, 18, 'hidden')}>
      <View style={getExtractedStyle1('absolute', 0, 0, 0, 0, 'rgba(0,0,0,.22)')} />
      <View style={getExtractedStyle2('absolute', 12, 14, 14, 'row', 'center', 'space-between')}>
        <Pressable accessibilityRole="button" accessibilityLabel={HOME_DRAWER_TEXT.open} onPress={openDrawer} hitSlop={10} style={getExtractedStyle3(34, 34, 'center')}><Lucide name="menu" size={19} color="#fff" /></Pressable>
        <BrandLogo color="#fff" />
        <Pressable accessibilityRole="button" accessibilityLabel={HOME_TEXT.profile} onPress={() => router.push('/profile')} style={getExtractedStyle4(28, 28, 20, colors.red, 1, '#fff', 'center', 'center')}><Text style={getExtractedStyle5('#fff', 9, '900')}>PF</Text></Pressable>
      </View>
      <Text style={getExtractedStyle6(colors.red, '900', 1.5, 10)}>{HOME_TEXT.eyebrow}</Text>
      <Text style={getExtractedStyle7(displayFontFamily, '#fff', 44, 40, '900', 8, -0.4)}>{HOME_TEXT.title}</Text>
      <Text style={getExtractedStyle8('#fff', 12, 16, 5)}>{HOME_TEXT.description}</Text>
    </ImageBackground>
    <View style={getExtractedStyle9(13, 14)}>
      <Label>{HOME_TEXT.start}</Label>
      {HOME_TEXT.actions.map((item) => <Card key={item.title} highlighted={item.highlighted} onPress={() => router.push(item.route)}><View style={getExtractedStyle10('row', 'center', 12)}><View style={getExtractedStyle11(1)}><Text style={getExtractedStyle12(displayFontFamily, '#fff', 16, '900')}>{item.title}</Text><Text style={getExtractedStyle13(item.highlighted ? '#fff' : '#999', 12, 3)}>{item.caption}</Text></View><Lucide name="chevron-right" size={17} color={item.highlighted ? '#fff' : '#888'} /></View></Card>)}
    </View>
  </ScrollView></Page>
}
