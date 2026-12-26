import { Pressable, Text } from 'react-native'
import { buttonStyles, getDisabledButtonStyle } from './button.styles'

export function Button({ title, onPress, secondary = false, disabled = false }: { title: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return <Pressable disabled={disabled} onPress={onPress} style={[buttonStyles.button, secondary && buttonStyles.secondary, disabled && getDisabledButtonStyle()]}><Text style={buttonStyles.buttonText}>{title}</Text></Pressable>
}
