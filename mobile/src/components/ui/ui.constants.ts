import { Platform } from 'react-native'

export const displayFontFamily = Platform.select({
  ios: 'AvenirNextCondensed-DemiBold',
  android: 'sans-serif-condensed',
  default: 'Impact',
})
