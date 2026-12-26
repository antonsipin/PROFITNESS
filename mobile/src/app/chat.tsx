import { Button } from '../components/ui/button/button'
import { Field } from '../components/ui/field/field'
import { Page } from '../components/ui/page/page'
import { colors } from '../constants'
import { getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle4, getExtractedStyle5, getExtractedStyle6, getExtractedStyle7, getExtractedStyle8, getExtractedStyle9, getExtractedStyle10, getExtractedStyle11, getExtractedStyle12 } from './chat.styles'
import { useCallback, useState } from 'react'
import { router, useCanGoBack, useFocusEffect } from 'expo-router'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'




import { request } from '../lib/api'
import { CHAT_SCREEN_TEXT, GUEST_ACCESS_TEXT } from '../text.constants'
import { useAuthenticated } from '../lib/use-authenticated'
import { FRONT_ERRORS } from '../errors'

type Message = { id: string; role: 'assistant' | 'user'; content: string }
export default function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const authenticated = useAuthenticated()
  const canGoBack = useCanGoBack()
  const closeChat = () => canGoBack ? router.back() : router.replace('/(tabs)')
  useFocusEffect(useCallback(() => { let active = true; if (!authenticated) { setMessages([{ id: 'welcome', role: 'assistant', content: CHAT_SCREEN_TEXT.guestWelcome }]); return () => { active = false } } request<Message[]>('/chat/messages').then((result) => { if (active) setMessages(result) }).catch(() => undefined); return () => { active = false } }, [authenticated]))
  async function send() { const value = text.trim(); if (!value || busy) return; if (!authenticated) { router.push('/(tabs)/login'); return } setText(''); setBusy(true); setMessages((current) => [...current, { id: `local-${Date.now()}`, role: 'user', content: value }]); try { const answer = await request<Message>('/chat/messages', { method: 'POST', body: JSON.stringify({ content: value }) }); setMessages((current) => [...current, answer]) } catch (error) { setMessages((current) => [...current, { id: `error-${Date.now()}`, role: 'assistant', content: error instanceof Error ? error.message : FRONT_ERRORS.chatSendFallback }]) } finally { setBusy(false) } }
  return <Page><View style={getExtractedStyle0('#111113', 13, 11, 'row', 'center', 10)}><Text style={getExtractedStyle1('#fff', colors.red, 30, 10)}>{CHAT_SCREEN_TEXT.badge}</Text><View style={getExtractedStyle2(1)}><Text style={getExtractedStyle3('#fff', 15, '900')}>{CHAT_SCREEN_TEXT.title}</Text><Text style={getExtractedStyle4('#aaa', 10)}>{CHAT_SCREEN_TEXT.online}</Text></View><Pressable accessibilityRole="button" accessibilityLabel={CHAT_SCREEN_TEXT.close} onPress={closeChat} hitSlop={8} style={getExtractedStyle5(42, 42, 'center', 'center')}><Lucide name="x" size={22} color="#fff" /></Pressable></View><KeyboardAvoidingView style={getExtractedStyle6(1)} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={{ padding: 14, gap: 10 }}>{messages.map((message) => <View key={message.id} style={getExtractedStyle7(message.role === 'user' ? 'flex-end' : 'flex-start', '88%', 12, message.role === 'user' ? colors.red : colors.soft)}><Text style={getExtractedStyle8(message.role === 'user' ? '#fff' : colors.ink, 13, 19)}>{message.content}</Text></View>)}{!authenticated && <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/login')}><Text style={getExtractedStyle9(colors.red, 12, '900')}>{GUEST_ACCESS_TEXT.chat}</Text></Pressable>}</ScrollView><View style={getExtractedStyle10(10, 'row', 'center', 8)}><Field style={getExtractedStyle11(1, 0)} value={text} onChangeText={setText} placeholder={CHAT_SCREEN_TEXT.messagePlaceholder} /><View style={getExtractedStyle12(72)}><Button title={busy ? CHAT_SCREEN_TEXT.sending : CHAT_SCREEN_TEXT.send} disabled={busy || !text.trim()} onPress={() => void send()} /></View></View></KeyboardAvoidingView></Page>
}
