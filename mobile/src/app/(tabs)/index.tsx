import { router } from 'expo-router'
import { ScrollView, Text, View } from 'react-native'
import { Button, Card, Label, Page, colors, styles } from '../../components/ui'

const actions = [
  { title: 'Выбрать уровень подготовки', route: '/training' as const, eyebrow: '01 · НАСТРОЙ ПЛАН' },
  { title: 'Найти тренировку', route: '/training' as const, eyebrow: '02 · ТРЕНИРУЙСЯ' },
  { title: 'Трекер прогресса', route: '/progress' as const, eyebrow: '03 · СЛЕДИ ЗА РЕЗУЛЬТАТОМ' },
]

export default function HomeScreen() {
  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
    <View style={{ paddingTop: 12, paddingBottom: 28 }}><Label>PRO FITNESS</Label><Text style={{ color: colors.text, fontSize: 40, lineHeight: 46, fontWeight: '900', marginBottom: 9 }}>СИЛЬНЕЕ{ '\n' }КАЖДЫЙ ДЕНЬ</Text><Text style={[styles.body, { color: colors.muted, marginBottom: 22 }]}>Персональные тренировки. Реальный результат.</Text><Button title="НАЧАТЬ ТРЕНИРОВКУ" onPress={() => router.push('/training')} /></View>
    <Label>ТВОЙ ПЛАН</Label>
    {actions.map((item) => <Card key={item.eyebrow} onPress={() => router.push(item.route)}><Label>{item.eyebrow}</Label><Text style={[styles.body, { fontWeight: '800' }]}>{item.title}  →</Text></Card>)}
    <Card onPress={() => router.push('/premium')}><Text style={{ color: colors.red, fontSize: 12, fontWeight: '900', marginBottom: 6 }}>PRO FITNESS+</Text><Text style={styles.body}>Открой больше программ и возможностей</Text></Card>
  </ScrollView></Page>
}
