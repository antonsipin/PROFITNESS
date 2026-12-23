import { router } from 'expo-router'
import { ScrollView, Text } from 'react-native'
import { Card, Label, Page, Title, styles } from '../../components/ui'

const groups = ['Все тело', 'Грудь', 'Спина', 'Ноги', 'Руки', 'Пресс', 'Плечи', 'Предплечья', 'Икры', 'Шея', 'Кардио']
export default function TrainingScreen() {
  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}><Title>Выбери тренировку</Title><Label>ОБЛАСТЬ ВНИМАНИЯ</Label>{groups.map((group) => <Card key={group} onPress={() => router.push({ pathname: '/exercises', params: { group } })}><Text style={[styles.body, { fontWeight: '800' }]}>{group}<Text style={{ color: '#ef343c' }}>  →</Text></Text></Card>)}<Card onPress={() => router.push('/progress')}><Text style={styles.body}>Мои тренировки и прогресс →</Text></Card></ScrollView></Page>
}
