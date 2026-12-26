import { Field } from '../../../components/ui/field/field'
import { HeroBanner } from '../../../components/ui/hero-banner/hero-banner'
import { Loading } from '../../../components/ui/loading/loading'
import { Page } from '../../../components/ui/page/page'
import { colors, APP_CONFIG } from '../../../constants'
import { displayFontFamily } from '../../../components/ui/ui.constants'
import { getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle4, getExtractedStyle5, getExtractedStyle6, getExtractedStyle7, getExtractedStyle8, getExtractedStyle9, getExtractedStyle10, getExtractedStyle11, getExtractedStyle12, getExtractedStyle13, getExtractedStyle14, getExtractedStyle15, getExtractedStyle16, getExtractedStyle17, getExtractedStyle18, getExtractedStyle19, getExtractedStyle20, getExtractedStyle21, getExtractedStyle22, getExtractedStyle23, getExtractedStyle24, getExtractedStyle25, getExtractedStyle26, getExtractedStyle27, getExtractedStyle28, getExtractedStyle29, getExtractedStyle30, getExtractedStyle31, getExtractedStyle32, getExtractedStyle33, getExtractedStyle34, getExtractedStyle35, getExtractedStyle36, getExtractedStyle37, getExtractedStyle38, getExtractedStyle39 } from './index.styles'
import { useCallback, useState } from 'react'
import { router, useFocusEffect } from 'expo-router'
import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { VideoView, useVideoPlayer } from 'expo-video'
import { Lucide } from '@react-native-vector-icons/lucide'






import { API_URL, request, type FeedPost } from '../../../lib/api'
import { GUEST_ACCESS_TEXT, FEED_TEXT } from '../../../text.constants'
import { useAuthenticated } from '../../../lib/use-authenticated'
import { decrementReactionCount, getInitialsFromName, getLastPathSegment, makeGuestId } from '../../../lib/workout-utils'

const guestId = makeGuestId(APP_CONFIG.feedGuestPrefix)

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
        if (item.myReaction) counts[item.myReaction] = decrementReactionCount(counts[item.myReaction] ?? 0)
        if (result.reaction) counts[result.reaction] = (counts[result.reaction] ?? 0) + 1
        return { ...item, myReaction: result.reaction, reactionCounts: counts }
      }))
    } catch (reactionError) {
      setError(reactionError instanceof Error ? reactionError.message : FEED_TEXT.reactionError)
    }
  }

  if (loading) return <Page><Loading message={FEED_TEXT.loading} /></Page>

  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
    <View style={getExtractedStyle0(14, 10)}><Text style={getExtractedStyle1(colors.red, 15, '900', 12, 8)}>{FEED_TEXT.title}</Text></View>
    <HeroBanner compact eyebrow={FEED_TEXT.eyebrow} title={FEED_TEXT.heroTitle} />
    <View style={getExtractedStyle2(10, 12, 14, 22, '#66676a')}>
      <View style={getExtractedStyle3(10, 11, '#fff')}>
        <Text style={getExtractedStyle4('#111113', 11, '800', 7)}>{FEED_TEXT.composerTitle}</Text>
        <Field accessibilityLabel={FEED_TEXT.messagePlaceholder} placeholder={FEED_TEXT.messagePlaceholder} value={draft} onChangeText={setDraft} multiline textAlignVertical="top" style={getExtractedStyle5(72, 9, 7, 0, 11)} />
        {selectedAsset && <View style={getExtractedStyle6('row', 'center', 'space-between', 8, 7, '#f3f3f4')}>
          <Text numberOfLines={1} style={getExtractedStyle7(1, '#555', 10)}>{selectedAsset.fileName ?? getLastPathSegment(selectedAsset.uri)}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={FEED_TEXT.closeMedia} onPress={() => setSelectedAsset(null)}><Lucide name="x" size={17} color="#777" /></Pressable>
        </View>}
        <View style={getExtractedStyle8('row', 'center', 'wrap', 5)}>
          <ComposerTool icon="images" title={FEED_TEXT.file} onPress={() => void chooseMedia('file')} />
          <ComposerTool icon="camera" title={FEED_TEXT.photo} onPress={() => void chooseMedia('photo')} />
          <ComposerTool icon="video" title={FEED_TEXT.video} onPress={() => void chooseMedia('video')} />
          <Pressable accessibilityRole="button" disabled={publishing || (!draft.trim() && !selectedAsset)} onPress={() => void publish()} style={getExtractedStyle9(35, 'row', 'center', 'center', 5, 10, 'auto', 6, colors.red, publishing || (!draft.trim() && !selectedAsset) ? 0.6 : 1)}>
            <Lucide name="send" size={12} color="#fff" /><Text style={getExtractedStyle10('#fff', 9, '900')}>{publishing ? FEED_TEXT.publishing : FEED_TEXT.publish}</Text>
          </Pressable>
        </View>
        {authRequired && <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/login')} style={getExtractedStyle11(9)}><Text style={getExtractedStyle12(colors.red, 11, '800')}>{GUEST_ACCESS_TEXT.feedComposer}</Text></Pressable>}
        {error ? <Text style={getExtractedStyle13(colors.red, 11, 8)}>{error}</Text> : null}
      </View>

      {posts.map((post) => <View key={post.id} style={getExtractedStyle14(11, 1, '#dedee2', 11, '#fff')}>
        <View style={getExtractedStyle15('row', 'center', 8, 9)}>
          <View style={getExtractedStyle16(31, 31, 'center', 'center', 'hidden', 18, '#25262a')}>
            {post.author.avatarUrl ? <Image source={{ uri: mediaUri(post.author.avatarUrl) }} style={getExtractedStyle17('100%', '100%')} /> : <Text style={getExtractedStyle18('#fff', 10, '900')}>{initials(post.author.fullName)}</Text>}
          </View>
          <View style={getExtractedStyle19(1)}><Text style={getExtractedStyle20('#111113', 11, '800')}>{post.author.fullName}</Text><Text style={getExtractedStyle21('#999', 8, 2)}>{FEED_TEXT.date(post.createdAt)}</Text></View>
        </View>
        {!!post.content && <Text style={getExtractedStyle22('#343438', 11, 17, 8)}>{post.content}</Text>}
        {post.mediaUrl && <Pressable accessibilityRole="button" accessibilityLabel={isVideo(post) ? FEED_TEXT.openVideo : FEED_TEXT.openPhoto} onPress={() => setViewer({ uri: mediaUri(post.mediaUrl!), video: isVideo(post) })} style={getExtractedStyle23(isVideo(post) ? 190 : 230, 'center', 'center', 'hidden', 9, 7, '#171719')}>
          {isVideo(post) ? <Image source={APP_CONFIG.imageAsset} style={getExtractedStyle24('100%', '100%', 0.72)} resizeMode="cover" /> : <Image source={{ uri: mediaUri(post.mediaUrl) }} style={getExtractedStyle25('100%', '100%')} resizeMode="contain" />}
          {isVideo(post) && <View style={getExtractedStyle26('absolute', 48, 48, 'center', 'center', 1, '#fff', 24, 'rgba(0,0,0,.5)')}><Lucide name="play" size={22} color="#fff" /></View>}
        </Pressable>}
        <View style={getExtractedStyle27('row', 'center', 'wrap', 5, 8, 1, '#f0f0f0')}>
          {FEED_TEXT.reactions.map((reaction) => <Pressable key={reaction} accessibilityRole="button" accessibilityState={{ selected: post.myReaction === reaction }} accessibilityLabel={`${reaction} ${post.reactionCounts?.[reaction] ?? 0}`} onPress={() => void toggleReaction(post, reaction)} style={getExtractedStyle28(38, 29, 'row', 'center', 'center', 3, 6, 1, post.myReaction === reaction ? '#e51b2340' : '#eee', 16, post.myReaction === reaction ? '#fff3f3' : '#fff')}><Text style={getExtractedStyle29(12)}>{reaction}</Text><Text style={getExtractedStyle30('#777', 8)}>{post.reactionCounts?.[reaction] ?? 0}</Text></Pressable>)}
        </View>
      </View>)}
      {!posts.length && !error && <View style={getExtractedStyle31(145, 'center', 'center', 7, 14, 11, '#fff')}><Lucide name="messages-square" size={25} color={colors.red} /><Text style={getExtractedStyle32('#111113', displayFontFamily, 15, '800')}>{FEED_TEXT.emptyTitle}</Text><Text style={getExtractedStyle33('#777', 11, 'center')}>{FEED_TEXT.emptyDescription}</Text></View>}
    </View>
    {viewer && <MediaViewer uri={viewer.uri} video={viewer.video} onClose={() => setViewer(null)} />}
  </ScrollView></Page>
}

function ComposerTool({ icon, title, onPress }: { icon: 'images' | 'camera' | 'video'; title: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={getExtractedStyle34(34, 'row', 'center', 'center', 4, 7, 1, '#e1e1e4', 6)}><Lucide name={icon} size={13} color="#555" /><Text style={getExtractedStyle35('#555', 9, '700')}>{title}</Text></Pressable>
}

function MediaViewer({ uri, video, onClose }: { uri: string; video: boolean; onClose: () => void }) {
  const player = useVideoPlayer(video ? uri : null, (instance) => {
    instance.loop = false
    if (video) instance.play()
  })
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <View style={getExtractedStyle36(1, 'center', 'center', 12, 'rgba(0,0,0,.94)')}>
      <Pressable accessibilityRole="button" accessibilityLabel={FEED_TEXT.closeMedia} onPress={onClose} style={getExtractedStyle37('absolute', 1, 18, 17, 42, 42, 'center', 'center', 22, '#222')}><Lucide name="x" size={22} color="#fff" /></Pressable>
      {video ? <VideoView player={player} style={getExtractedStyle38('100%', '72%')} contentFit="contain" nativeControls fullscreenOptions={{ enable: true }} /> : <Image source={{ uri }} style={getExtractedStyle39('100%', '82%')} resizeMode="contain" />}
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
  return getInitialsFromName(name)
}
