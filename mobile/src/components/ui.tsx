import type { PropsWithChildren, ReactNode } from 'react'
import { ActivityIndicator, ImageBackground, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'

export const colors = { bg: '#fff', panel: '#111113', text: '#fff', ink: '#111113', muted: '#77797d', red: '#e51b23', line: '#dedee2', soft: '#f4f5f9' }
export const displayFontFamily = Platform.select({ ios: 'AvenirNextCondensed-DemiBold', android: 'sans-serif-condensed', default: 'Impact' })
export function Page({ children }: PropsWithChildren) { return <View style={styles.page}>{children}</View> }
export function Title({ children }: PropsWithChildren) { return <Text style={styles.title}>{children}</Text> }
export function Label({ children }: PropsWithChildren) { return <Text style={styles.label}>{children}</Text> }
export function BrandLogo({ color = colors.text }: { color?: string }) {
  return <View accessibilityRole="image" accessibilityLabel="PRO FITNESS" style={styles.brandLogo}><Lucide name="dumbbell" size={16} color={color} /><Text style={[styles.brandLogoText, { color }]}>PRO FITNESS</Text></View>
}
export function HeroBanner({ eyebrow, title, compact = false }: { eyebrow?: string; title: string; compact?: boolean }) {
  return <ImageBackground source={require('../../assets/gym-hero.png')} resizeMode="cover" imageStyle={{ opacity: .72 }} style={[styles.hero, compact && styles.heroCompact]}><View style={styles.heroShade} />{eyebrow ? <Text style={styles.heroEyebrow}>{eyebrow}</Text> : null}<Text style={[styles.heroTitle, compact && styles.heroTitleCompact]}>{title}</Text></ImageBackground>
}
export function Button({ title, onPress, secondary = false, disabled = false }: { title: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return <Pressable disabled={disabled} onPress={onPress} style={[styles.button, secondary && styles.secondary, disabled && { opacity: .55 }]}><Text style={styles.buttonText}>{title}</Text></Pressable>
}
export function Card({ children, onPress, highlighted = false }: PropsWithChildren<{ onPress?: () => void; highlighted?: boolean }>) {
  return <Pressable onPress={onPress} style={[styles.card, highlighted && { backgroundColor: colors.red, borderColor: colors.red }]}>{children}</Pressable>
}
export function Field(props: React.ComponentProps<typeof TextInput>) { return <TextInput placeholderTextColor={colors.muted} style={styles.field} {...props} /> }
export function Loading({ message = 'Загрузка…' }: { message?: string }) { return <View style={styles.loading}><ActivityIndicator color={colors.red} /><Text style={styles.body}>{message}</Text></View> }
export function Row({ children }: { children: ReactNode }) { return <View style={styles.row}>{children}</View> }
export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  title: { fontFamily: displayFontFamily, fontSize: 24, lineHeight: 29, fontWeight: '900', color: colors.red, marginBottom: 12, textTransform: 'uppercase' },
  label: { fontFamily: displayFontFamily, color: colors.muted, fontSize: 11, fontWeight: '800', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 },
  body: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  button: { minHeight: 52, borderRadius: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, backgroundColor: colors.red, elevation: 6 },
  secondary: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line },
  buttonText: { fontFamily: displayFontFamily, color: colors.text, fontWeight: '800', fontSize: 15 },
  card: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, padding: 16, borderRadius: 0, marginBottom: 10 },
  field: { minHeight: 48, borderRadius: 0, borderWidth: 1, borderColor: colors.line, color: colors.ink, paddingHorizontal: 14, backgroundColor: colors.bg, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  hero: { minHeight: 286, justifyContent: 'flex-end', padding: 16, overflow: 'hidden', backgroundColor: '#111' },
  heroCompact: { minHeight: 132, padding: 16 },
  heroShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,.34)' },
  heroEyebrow: { fontFamily: displayFontFamily, color: colors.red, fontSize: 10, fontWeight: '900', letterSpacing: 1.5, marginBottom: 8 },
  heroTitle: { fontFamily: displayFontFamily, color: '#fff', fontSize: 36, lineHeight: 37, fontWeight: '900', textTransform: 'uppercase', maxWidth: 320 },
  heroTitleCompact: { fontSize: 24, lineHeight: 25 },
  brandLogo: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7 },
  brandLogoText: { fontFamily: displayFontFamily, fontSize: 15, fontWeight: '900', letterSpacing: 1.3 },
})
