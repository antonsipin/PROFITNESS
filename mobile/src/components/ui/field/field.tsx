import { colors } from '../../../constants'
import { TextInput, type TextInputProps } from 'react-native'

import { fieldStyles } from './field.styles'

export function Field(props: TextInputProps) {
  return <TextInput placeholderTextColor={colors.muted} style={fieldStyles.field} {...props} />
}
