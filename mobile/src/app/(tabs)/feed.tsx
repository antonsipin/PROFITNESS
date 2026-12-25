import { useCallback, useState } from 'react'
import { router, useFocusEffect } from 'expo-router'
import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { VideoView, useVideoPlayer } from 'expo-video'
import { Lucide } from '@react-native-vector-icons/lucide'
import { Field, HeroBanner, Loading, Page, colors, displayFontFamily } from '../../components/ui'
import { API_URL, request, type FeedPost } from '../../lib/api'
import { GUEST_ACCESS_TEXT, FEED_TEXT } from '../../text.constants'
import { useAuthenticated } from '../../lib/use-authenticated'

const guestId = `profitness-mobile-${Math.random().toString(36).slice(2)}`

export default function FeedScreen() {
  const authenticated = useAuthenticated()
  const [posts, setPosts] = useState<FeedPost[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState('')
  const [selectedAsset, setSelectedAsset] = useState<ImagePicker.ImagePickerAsset | null>(null)
  const [publishing, setPublishing] = useState(false)
  const [authRequired, setAuthRequired] = useState(false)
  const [viewer, setViewer] = useState<{ uri: string; video: boolean } | null>(null)

  useFocusEffect(useCallback(() => {
    let active = true
    setLoading(true)
    setError('')
    request<FeedPost[]>(`/feed/posts?guestId=${encodeURIComponent(guestId)}`).then((data) => {
      if (active) setPosts(data)
    }).catch((requestError: unknown) => {
      if (active) setError(requestError instanceof Error ? requestError.message : FEED_TEXT.loadError)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, []))

  async function chooseMedia(source: 'file' | 'photo' | 'video') {
    try {
      const result = source === 'photo'
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: source === 'video' ? ['videos'] : ['images', 'videos'], quality: 0.9 })
      if (!result.canceled) setSelectedAsset(result.assets[0])
    } catch (pickError) {
      setError(pickError instanceof Error ? pickError.message : FEED_TEXT.selectFileError)
    }
  }

  async function publish() {
    if (!authenticated) {
      setAuthRequired(true)
      return
    }
    if (!draft.trim() && !selectedAsset) return
    setPublishing(true)
    setError('')
    try {
      const form = new FormData()
      form.append('content', draft.trim())
      if (selectedAsset) {
        form.append('media', {
          uri: selectedAsset.uri,
          name: selectedAsset.fileName ?? `feed-${Date.now()}.${selectedAsset.type === 'video' ? 'mp4' : 'jpg'}`,
          type: selectedAsset.mimeType ?? (selectedAsset.type === 'video' ? 'video/mp4' : 'image/jpeg'),
        } as unknown as Blob)
      }
      const post = await request<FeedPost>('/feed/posts', { method: 'POST', body: form })
      setPosts((current) => [post, ...current])
      setDraft('')
      setSelectedAsset(null)
      setAuthRequired(false)
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : FEED_TEXT.publishError)
    } finally {
      setPublishing(false)
    }
  }

  async function toggleReaction(post: FeedPost, reaction: string) {
    const nextReaction = post.myReaction === reaction ? null : reaction
    try {
      const result = await request<{ postId: string; reaction: string | null }>(`/feed/posts/${encodeURIComponent(post.id)}/reactions`, {
        method: 'POST',
        body: JSON.stringify({ reaction: nextReaction, guestId }),
      })
      setPosts((current) => current.map((item) => {
        if (item.id !== post.id) return item
        const counts = { ...item.reactionCounts }
        if (item.myReaction) counts[item.myReaction] = Math.max(0, (counts[item.myReaction] ?? 0) - 1)
        if (result.reaction) counts[result.reaction] = (counts[result.reaction] ?? 0) + 1
        return { ...item, myReaction: result.reaction, reactionCounts: counts }
      }))
    } catch (reactionError) {
      setError(reactionError instanceof Error ? reactionError.message : FEED_TEXT.reactionError)
    }
  }

  if (loading) return <Page><Loading message={FEED_TEXT.loading} /></Page>

  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
    <View style={{ paddingHorizontal: 14, paddingTop: 10 }}><Text style={{ color: colors.red, fontSize: 15, fontWeight: '900', marginTop: 12, marginBottom: 8 }}>{FEED_TEXT.title}</Text></View>
    <HeroBanner compact eyebrow={FEED_TEXT.eyebrow} title={FEED_TEXT.heroTitle} />
    <View style={{ gap: 10, padding: 12, margin: 14, borderRadius: 22, backgroundColor: '#66676a' }}>
      <View style={{ padding: 10, borderRadius: 11, backgroundColor: '#fff' }}>
        <Text style={{ color: '#111113', fontSize: 11, fontWeight: '800', marginBottom: 7 }}>{FEED_TEXT.composerTitle}</Text>
        <Field accessibilityLabel={FEED_TEXT.messagePlaceholder} placeholder={FEED_TEXT.messagePlaceholder} value={draft} onChangeText={setDraft} multiline textAlignVertical="top" style={{ minHeight: 72, padding: 9, marginBottom: 7, borderRadius: 0, fontSize: 11 }} />
        {selectedAsset && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, padding: 7, backgroundColor: '#f3f3f4' }}>
          <Text numberOfLines={1} style={{ flex: 1, color: '#555', fontSize: 10 }}>{selectedAsset.fileName ?? selectedAsset.uri.split('/').pop()}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={FEED_TEXT.closeMedia} onPress={() => setSelectedAsset(null)}><Lucide name="x" size={17} color="#777" /></Pressable>
        </View>}
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 5 }}>
          <ComposerTool icon="images" title={FEED_TEXT.file} onPress={() => void chooseMedia('file')} />
          <ComposerTool icon="camera" title={FEED_TEXT.photo} onPress={() => void chooseMedia('photo')} />
          <ComposerTool icon="video" title={FEED_TEXT.video} onPress={() => void chooseMedia('video')} />
          <Pressable accessibilityRole="button" disabled={publishing || (!draft.trim() && !selectedAsset)} onPress={() => void publish()} style={{ minHeight: 35, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 10, marginLeft: 'auto', borderRadius: 6, backgroundColor: colors.red, opacity: publishing || (!draft.trim() && !selectedAsset) ? 0.6 : 1 }}>
            <Lucide name="send" size={12} color="#fff" /><Text style={{ color: '#fff', fontSize: 9, fontWeight: '900' }}>{publishing ? FEED_TEXT.publishing : FEED_TEXT.publish}</Text>
          </Pressable>
        </View>
        {authRequired && <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/login')} style={{ paddingTop: 9 }}><Text style={{ color: colors.red, fontSize: 11, fontWeight: '800' }}>{GUEST_ACCESS_TEXT.feedComposer}</Text></Pressable>}
        {error ? <Text style={{ color: colors.red, fontSize: 11, marginTop: 8 }}>{error}</Text> : null}
      </View>

      {posts.map((post) => <View key={post.id} style={{ padding: 11, borderWidth: 1, borderColor: '#dedee2', borderRadius: 11, backgroundColor: '#fff' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 9 }}>
          <View style={{ width: 31, height: 31, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: 18, backgroundColor: '#25262a' }}>
            {post.author.avatarUrl ? <Image source={{ uri: mediaUri(post.author.avatarUrl) }} style={{ width: '100%', height: '100%' }} /> : <Text style={{ color: '#fff', fontSize: 10, fontWeight: '900' }}>{initials(post.author.fullName)}</Text>}
          </View>
          <View style={{ flex: 1 }}><Text style={{ color: '#111113', fontSize: 11, fontWeight: '800' }}>{post.author.fullName}</Text><Text style={{ color: '#999', fontSize: 8, marginTop: 2 }}>{FEED_TEXT.date(post.createdAt)}</Text></View>
        </View>
        {!!post.content && <Text style={{ color: '#343438', fontSize: 11, lineHeight: 17, marginBottom: 8 }}>{post.content}</Text>}
        {post.mediaUrl && <Pressable accessibilityRole="button" accessibilityLabel={isVideo(post) ? FEED_TEXT.openVideo : FEED_TEXT.openPhoto} onPress={() => setViewer({ uri: mediaUri(post.mediaUrl!), video: isVideo(post) })} style={{ height: isVideo(post) ? 190 : 230, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginBottom: 9, borderRadius: 7, backgroundColor: '#171719' }}>
          {isVideo(post) ? <Image source={require('../../../assets/gym-hero.png')} style={{ width: '100%', height: '100%', opacity: 0.72 }} resizeMode="cover" /> : <Image source={{ uri: mediaUri(post.mediaUrl) }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />}
          {isVideo(post) && <View style={{ position: 'absolute', width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#fff', borderRadius: 24, backgroundColor: 'rgba(0,0,0,.5)' }}><Lucide name="play" size={22} color="#fff" /></View>}
        </Pressable>}
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 5, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f0f0f0' }}>
          {FEED_TEXT.reactions.map((reaction) => <Pressable key={reaction} accessibilityRole="button" accessibilityState={{ selected: post.myReaction === reaction }} accessibilityLabel={`${reaction} ${post.reactionCounts?.[reaction] ?? 0}`} onPress={() => void toggleReaction(post, reaction)} style={{ minWidth: 38, height: 29, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 6, borderWidth: 1, borderColor: post.myReaction === reaction ? '#e51b2340' : '#eee', borderRadius: 16, backgroundColor: post.myReaction === reaction ? '#fff3f3' : '#fff' }}><Text style={{ fontSize: 12 }}>{reaction}</Text><Text style={{ color: '#777', fontSize: 8 }}>{post.reactionCounts?.[reaction] ?? 0}</Text></Pressable>)}
        </View>
      </View>)}
      {!posts.length && !error && <View style={{ minHeight: 145, alignItems: 'center', justifyContent: 'center', gap: 7, padding: 14, borderRadius: 11, backgroundColor: '#fff' }}><Lucide name="messages-square" size={25} color={colors.red} /><Text style={{ color: '#111113', fontFamily: displayFontFamily, fontSize: 15, fontWeight: '800' }}>{FEED_TEXT.emptyTitle}</Text><Text style={{ color: '#777', fontSize: 11, textAlign: 'center' }}>{FEED_TEXT.emptyDescription}</Text></View>}
    </View>
    {viewer && <MediaViewer uri={viewer.uri} video={viewer.video} onClose={() => setViewer(null)} />}
  </ScrollView></Page>
}

function ComposerTool({ icon, title, onPress }: { icon: 'images' | 'camera' | 'video'; title: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 7, borderWidth: 1, borderColor: '#e1e1e4', borderRadius: 6 }}><Lucide name={icon} size={13} color="#555" /><Text style={{ color: '#555', fontSize: 9, fontWeight: '700' }}>{title}</Text></Pressable>
}

function MediaViewer({ uri, video, onClose }: { uri: string; video: boolean; onClose: () => void }) {
  const player = useVideoPlayer(video ? uri : null, (instance) => {
    instance.loop = false
    if (video) instance.play()
  })
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 12, backgroundColor: 'rgba(0,0,0,.94)' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={FEED_TEXT.closeMedia} onPress={onClose} style={{ position: 'absolute', zIndex: 1, top: 18, right: 17, width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: '#222' }}><Lucide name="x" size={22} color="#fff" /></Pressable>
      {video ? <VideoView player={player} style={{ width: '100%', height: '72%' }} contentFit="contain" nativeControls fullscreenOptions={{ enable: true }} /> : <Image source={{ uri }} style={{ width: '100%', height: '82%' }} resizeMode="contain" />}
    </View>
  </Modal>
}

function mediaUri(value: string) {
  if (/^https?:\/\//i.test(value)) return value
  return `${API_URL}${value.startsWith('/') ? '' : '/'}${value}`
}

function isVideo(post: FeedPost) {
  return post.mediaType === 'video' || (!post.mediaType && /\.(?:mp4|mov|webm|m4v)(?:[?#].*)?$/i.test(post.mediaUrl ?? ''))
}

function initials(name: string) {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase()
}
