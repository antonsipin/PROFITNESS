import { useCallback, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { router, useCanGoBack, useFocusEffect } from 'expo-router'
import { Lucide } from '@react-native-vector-icons/lucide'
import { Button } from '../components/ui/button/button'
import { Field } from '../components/ui/field/field'
import { Page } from '../components/ui/page/page'
import { request } from '../lib/api'
import { CHAT_SCREEN_TEXT, GUEST_ACCESS_TEXT } from '../text.constants'
import { useAuthenticated } from '../lib/use-authenticated'
import { FRONT_ERRORS } from '../errors'
import { chatStyles } from './chat.styles'
import { CHAT_MODE_OPTIONS } from '../constants'

type Message = { id: string; role: 'assistant' | 'user'; content: string }
type ChatMode = 'exercise' | 'planner' | 'progress' | 'guide'
type Suggestion = { mode: ChatMode; label: string; prompt: string }

export default function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<ChatMode>('exercise')
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const authenticated = useAuthenticated()
  const canGoBack = useCanGoBack()
  const closeChat = () => canGoBack ? router.back() : router.replace('/(tabs)')

  useFocusEffect(useCallback(() => {
    let active = true
    if (!authenticated) {
      setMessages([{ id: 'welcome', role: 'assistant', content: CHAT_SCREEN_TEXT.welcome }])
      return () => { active = false }
    }
    request<Message[]>('/chat/messages').then((result) => {
      if (active) setMessages(result.length ? result : [{ id: 'welcome', role: 'assistant', content: CHAT_SCREEN_TEXT.welcome }])
    }).catch(() => undefined)
    request<Suggestion[]>('/chat/suggestions').then((result) => { if (active) setSuggestions(result) }).catch(() => undefined)
    return () => { active = false }
  }, [authenticated]))

  async function send(override?: { prompt: string; mode: ChatMode }) {
    const value = override?.prompt ?? text.trim()
    const selectedMode = override?.mode ?? mode
    if (!value || busy) return
    if (!authenticated) { router.push('/(tabs)/login'); return }
    setText('')
    setBusy(true)
    setMessages((current) => [...current, { id: `local-${Date.now()}`, role: 'user', content: value }])
    try {
      const answer = await request<Message>('/chat/messages', { method: 'POST', body: JSON.stringify({ content: value, mode: selectedMode }) })
      setMessages((current) => [...current, answer])
    } catch (error) {
      setMessages((current) => [...current, { id: `error-${Date.now()}`, role: 'assistant', content: error instanceof Error ? error.message : FRONT_ERRORS.chatSendFallback }])
    } finally {
      setBusy(false)
    }
  }

  return <Page>
    <View style={chatStyles.header}>
      <Text style={chatStyles.badge}>{CHAT_SCREEN_TEXT.badge}</Text>
      <View style={chatStyles.flex}>
        <Text style={chatStyles.title}>{CHAT_SCREEN_TEXT.title}</Text>
        <Text style={chatStyles.online}>{CHAT_SCREEN_TEXT.online}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={CHAT_SCREEN_TEXT.close} onPress={closeChat} hitSlop={8} style={chatStyles.close}>
        <Lucide name="x" size={22} color="#fff" />
      </Pressable>
    </View>
    <View style={chatStyles.modePanel}>
      <View style={chatStyles.modeGrid}>
        {CHAT_MODE_OPTIONS.map((option) => <Pressable key={option.id} accessibilityRole="button" accessibilityState={{ selected: mode === option.id }} onPress={() => setMode(option.id)} style={[chatStyles.modeButton, mode === option.id && chatStyles.modeButtonActive]}>
          <Text style={[chatStyles.modeLabel, mode === option.id && chatStyles.modeLabelActive]}>{option.title}</Text>
          <Text style={chatStyles.modeDescription}>{option.description}</Text>
        </Pressable>)}
      </View>
    </View>
    <KeyboardAvoidingView style={chatStyles.keyboard} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={chatStyles.messageList}>
        {messages.map((message) => <View key={message.id} style={[chatStyles.bubble, message.role === 'user' ? chatStyles.userBubble : chatStyles.assistantBubble]}>
          <Text style={[chatStyles.messageText, message.role === 'user' ? chatStyles.userMessageText : chatStyles.assistantMessageText]}>{message.content}</Text>
        </View>)}
        {!!suggestions.length && authenticated && <View style={chatStyles.suggestions}>
          <Text style={chatStyles.suggestionsTitle}>{CHAT_SCREEN_TEXT.suggestionsTitle}</Text>
          <View style={chatStyles.suggestionList}>{suggestions.map((suggestion) => <Pressable key={`${suggestion.mode}-${suggestion.label}`} accessibilityRole="button" disabled={busy} onPress={() => {
            setMode(suggestion.mode)
            void send({ prompt: suggestion.prompt, mode: suggestion.mode })
          }} style={chatStyles.suggestionButton}>
            <Text style={chatStyles.suggestionText}>{suggestion.label}</Text>
          </Pressable>)}</View>
        </View>}
        {!authenticated && <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/login')}><Text style={chatStyles.guest}>{GUEST_ACCESS_TEXT.chat}</Text></Pressable>}
      </ScrollView>
      <View style={chatStyles.inputRow}>
        <Field style={chatStyles.field} value={text} onChangeText={setText} placeholder={CHAT_SCREEN_TEXT.messagePlaceholder} />
        <View style={chatStyles.sendButton}><Button title={busy ? CHAT_SCREEN_TEXT.sending : CHAT_SCREEN_TEXT.send} disabled={busy || !text.trim()} onPress={() => void send()} /></View>
      </View>
    </KeyboardAvoidingView>
  </Page>
}
