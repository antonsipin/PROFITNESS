import type { PropsWithChildren, ReactNode } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'

export const colors = { bg: '#101113', panel: '#1b1c1f', text: '#f5f5f5', muted: '#a4a5a8', red: '#ef343c', line: '#303135' }
export function Page({ children }: PropsWithChildren) { return <View style={styles.page}>{children}</View> }
export function Title({ children }: PropsWithChildren) { return <Text style={styles.title}>{children}</Text> }
export function Label({ children }: PropsWithChildren) { return <Text style={styles.label}>{children}</Text> }
export function Button({ title, onPress, secondary = false, disabled = false }: { title: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return <Pressable disabled={disabled} onPress={onPress} style={[styles.button, secondary && styles.secondary, disabled && { opacity: .55 }]}><Text style={styles.buttonText}>{title}</Text></Pressable>
}
export function Card({ children, onPress }: PropsWithChildren<{ onPress?: () => void }>) {
  return <Pressable onPress={onPress} style={styles.card}>{children}</Pressable>
}
export function Field(props: React.ComponentProps<typeof TextInput>) { return <TextInput placeholderTextColor={colors.muted} style={styles.field} {...props} /> }
export function Loading({ message = 'Загрузка…' }: { message?: string }) { return <View style={styles.loading}><ActivityIndicator color={colors.red} /><Text style={styles.body}>{message}</Text></View> }
export function Row({ children }: { children: ReactNode }) { return <View style={styles.row}>{children}</View> }
export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 22, paddingTop: 22 },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '900', color: colors.text, marginBottom: 18 },
  label: { color: colors.muted, fontSize: 13, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 },
  body: { color: colors.text, fontSize: 16, lineHeight: 23 },
  button: { minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, backgroundColor: colors.red },
  secondary: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line },
  buttonText: { color: colors.text, fontWeight: '800', fontSize: 15 },
  card: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, padding: 17, borderRadius: 16, marginBottom: 12 },
  field: { minHeight: 52, borderRadius: 12, borderWidth: 1, borderColor: colors.line, color: colors.text, paddingHorizontal: 14, backgroundColor: colors.panel, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
})
