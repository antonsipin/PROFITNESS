import { ImageBackground, Text, View } from 'react-native'
import { APP_CONFIG } from '../../../constants'
import { heroBannerStyles } from './hero-banner.styles'

export function HeroBanner({ eyebrow, title, compact = false }: { eyebrow?: string; title: string; compact?: boolean }) {
  return <ImageBackground source={APP_CONFIG.imageAsset} resizeMode="cover" imageStyle={heroBannerStyles.image} style={[heroBannerStyles.hero, compact && heroBannerStyles.heroCompact]}><View style={heroBannerStyles.heroShade} />{eyebrow ? <Text style={heroBannerStyles.heroEyebrow}>{eyebrow}</Text> : null}<Text style={[heroBannerStyles.heroTitle, compact && heroBannerStyles.heroTitleCompact]}>{title}</Text></ImageBackground>
}
