import { useCallback, useState } from 'react'
import { router, useCanGoBack, useFocusEffect } from 'expo-router'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'
import { Button, Field, Page, colors } from '../components/ui'
import { request } from '../lib/api'
import { CHAT_SCREEN_TEXT, GUEST_ACCESS_TEXT } from '../text.constants'
import { useAuthenticated } from '../lib/use-authenticated'

type Message = { id: string; role: 'assistant' | 'user'; content: string }
export default function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const authenticated = useAuthenticated()
  const canGoBack = useCanGoBack()
  const closeChat = () => canGoBack ? router.back() : router.replace('/(tabs)')
  useFocusEffect(useCallback(() => { let active = true; if (!authenticated) { setMessages([{ id: 'welcome', role: 'assistant', content: CHAT_SCREEN_TEXT.guestWelcome }]); return () => { active = false } } request<Message[]>('/chat/messages').then((result) => { if (active) setMessages(result) }).catch(() => undefined); return () => { active = false } }, [authenticated]))
  async function send() { const value = text.trim(); if (!value || busy) return; if (!authenticated) { router.push('/(tabs)/login'); return } setText(''); setBusy(true); setMessages((current) => [...current, { id: `local-${Date.now()}`, role: 'user', content: value }]); try { const answer = await request<Message>('/chat/messages', { method: 'POST', body: JSON.stringify({ content: value }) }); setMessages((current) => [...current, answer]) } catch (e) { setMessages((current) => [...current, { id: `error-${Date.now()}`, role: 'assistant', content: e instanceof Error ? e.message : 'Не удалось отправить сообщение' }]) } finally { setBusy(false) } }
  return <Page><View style={{ backgroundColor: '#111113', paddingHorizontal: 13, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 10 }}><Text style={{ color: '#fff', backgroundColor: colors.red, borderRadius: 30, padding: 10 }}>✦</Text><View style={{ flex: 1 }}><Text style={{ color: '#fff', fontSize: 15, fontWeight: '900' }}>{CHAT_SCREEN_TEXT.title}</Text><Text style={{ color: '#aaa', fontSize: 10 }}>● Онлайн</Text></View><Pressable accessibilityRole="button" accessibilityLabel={CHAT_SCREEN_TEXT.close} onPress={closeChat} hitSlop={8} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}><Lucide name="x" size={22} color="#fff" /></Pressable></View><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={{ padding: 14, gap: 10 }}>{messages.map((message) => <View key={message.id} style={{ alignSelf: message.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '88%', padding: 12, backgroundColor: message.role === 'user' ? colors.red : colors.soft }}><Text style={{ color: message.role === 'user' ? '#fff' : colors.ink, fontSize: 13, lineHeight: 19 }}>{message.content}</Text></View>)}{!authenticated && <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/login')}><Text style={{ color: colors.red, fontSize: 12, fontWeight: '900' }}>{GUEST_ACCESS_TEXT.chat}</Text></Pressable>}</ScrollView><View style={{ padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}><Field style={{ flex: 1, marginBottom: 0 }} value={text} onChangeText={setText} placeholder="Напишите сообщение…" /><View style={{ width: 72 }}><Button title={busy ? '…' : '➤'} disabled={busy || !text.trim()} onPress={() => void send()} /></View></View></KeyboardAvoidingView></Page>
}
