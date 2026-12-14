import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { AppHeader } from '../../components/AppHeader/AppHeader'
import { HeroStrip } from '../../components/HeroStrip/HeroStrip'
import { UserAvatar } from '../../components/UserAvatar/UserAvatar'
import './FeedScreen.module.scss'



import { FRONT_TEXT } from '../../text.constants'
import { FRONT_ERRORS } from '../../errors'
import { useQueryClient } from '@tanstack/react-query'
import { api, getMediaUrl, API_ORIGIN } from '../../api/client'
import { useCreateFeedPost, useFeedPosts, useFeedReaction } from '../../api/hooks'
import { io } from 'socket.io-client'
import type { EmojiClickData } from 'emoji-picker-react'
import { FEED_GUEST_STORAGE_KEY } from '../../constants'

import type { FeedPost } from '../../Types'
import { Camera, MessageCircle, ImagePlus, Play, Send, X, Video } from 'lucide-react'

const EmojiPicker = lazy(() => import('emoji-picker-react'))

export function getFeedGuestId() {
  const key = FEED_GUEST_STORAGE_KEY
  let guestId = localStorage.getItem(key)
  if (!guestId) {
    guestId = globalThis.crypto?.randomUUID?.() ?? `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`
    localStorage.setItem(key, guestId)
  }
  return guestId
}

export function feedTime(value: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60_000))
  if (minutes < 1) return FRONT_TEXT.text222
  if (minutes < 60) return FRONT_TEXT.minutesAgo(minutes)
  if (minutes < 1440) return FRONT_TEXT.hoursAgo(Math.floor(minutes / 60))
  return new Date(value).toLocaleDateString('ru-RU')
}

export function FeedScreen({ onMenu, onBack, authenticated, onLogin }: { onMenu: () => void; onBack: () => void; authenticated: boolean; onLogin: () => void }) {
  const [guestId] = useState(getFeedGuestId)
  const [text, setText] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [hint, setHint] = useState('')
  const [viewer, setViewer] = useState<{ url: string; type: 'image' | 'video' } | null>(null)
  const [reactionPickerPostId, setReactionPickerPostId] = useState<string | null>(null)
  const [live, setLive] = useState(false)
  const imageInput = useRef<HTMLInputElement>(null)
  const videoInput = useRef<HTMLInputElement>(null)
  const galleryInput = useRef<HTMLInputElement>(null)
  const reactionPickerRef = useRef<HTMLDivElement>(null)
  const queryClient = useQueryClient()
  const feed = useFeedPosts(guestId)
  const createPost = useCreateFeedPost(guestId)
  const react = useFeedReaction(guestId)

  useEffect(() => {
    const socket = io(`${API_ORIGIN}/feed`, { transports: ['websocket', 'polling'] })
    socket.on('connect', () => setLive(true))
    socket.on('disconnect', () => setLive(false))
    socket.on('feed:updated', () => { void queryClient.invalidateQueries({ queryKey: ['feed'] }) })
    return () => { socket.disconnect(); setLive(false) }
  }, [queryClient])

  useEffect(() => {
    if (!reactionPickerPostId) return
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!reactionPickerRef.current?.contains(event.target as Node)) setReactionPickerPostId(null)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setReactionPickerPostId(null)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [reactionPickerPostId])

  const chooseFile = (file?: File) => {
    if (!file) return
    setSelectedFile(file)
    setHint('')
  }

  const publish = async (event: FormEvent) => {
    event.preventDefault()
    if (!authenticated) { setHint(FRONT_TEXT.text223); return }
    if (!text.trim() && !selectedFile) { setHint(FRONT_TEXT.text224); return }
    const form = new FormData()
    form.append('content', text.trim())
    if (selectedFile) form.append('media', selectedFile)
    setHint('')
    try {
      await createPost.mutateAsync(form)
      setText('')
      setSelectedFile(null)
      if (galleryInput.current) galleryInput.current.value = ''
    } catch (error) {
      setHint(error instanceof Error ? error.message : FRONT_ERRORS.publish)
    }
  }

  const avatarText = (name: string) => name.split(/\s+/).slice(0, 2).map((part) => part[0] ?? '').join('').toUpperCase()
  const showMedia = (post: FeedPost) => {
    if (post.mediaUrl && post.mediaType) setViewer({ url: getMediaUrl(post.mediaUrl), type: post.mediaType })
  }
  const showAuthorAvatar = (post: FeedPost) => {
    if (post.author.avatarUrl) setViewer({ url: getMediaUrl(post.author.avatarUrl), type: 'image' })
  }
  const selectReaction = async (postId: string, emoji: EmojiClickData) => {
    setHint('')
    try {
      await react.mutateAsync({ postId, reaction: emoji.emoji })
      setReactionPickerPostId(null)
    } catch (error) {
      setHint(error instanceof Error ? error.message : FRONT_ERRORS.feed)
    }
  }

  return <><AppHeader title={FRONT_TEXT.text225} onMenu={onMenu} onBack={onBack} /><HeroStrip eyebrow={FRONT_TEXT.text226} title={FRONT_TEXT.text227} /><main className="page-content feed">
    <div className={`feed-live ${live ? 'connected' : ''}`}><i />{live ? FRONT_TEXT.text228 : FRONT_TEXT.text229}</div>
    <form className="feed-composer" onSubmit={publish}>
      <label htmlFor="feed-message">{FRONT_TEXT.text112}</label>
      <textarea id="feed-message" value={text} onChange={(event) => setText(event.target.value)} placeholder={FRONT_TEXT.text230} rows={3} />
      <input ref={galleryInput} className="feed-file-input" type="file" accept="image/*,video/*" onChange={(event) => chooseFile(event.target.files?.[0])} />
      <input ref={imageInput} className="feed-file-input" type="file" accept="image/*" capture="environment" onChange={(event) => chooseFile(event.target.files?.[0])} />
      <input ref={videoInput} className="feed-file-input" type="file" accept="video/*" capture="environment" onChange={(event) => chooseFile(event.target.files?.[0])} />
      <div className="feed-composer-tools"><button type="button" aria-label={FRONT_TEXT.text231} onClick={() => galleryInput.current?.click()}><ImagePlus /> {FRONT_TEXT.text113}</button><button type="button" aria-label={FRONT_TEXT.text232} onClick={() => imageInput.current?.click()}><Camera /> {FRONT_TEXT.text114}</button><button type="button" aria-label={FRONT_TEXT.text233} onClick={() => videoInput.current?.click()}><Video /> {FRONT_TEXT.text057}</button><button className="feed-send" type="submit" disabled={createPost.isPending}><Send /> {createPost.isPending ? FRONT_TEXT.text234 : FRONT_TEXT.text235}</button></div>
      {selectedFile && <div className="feed-selected-file"><span>{selectedFile.name}</span><button type="button" aria-label={FRONT_TEXT.text236} onClick={() => setSelectedFile(null)}><X /></button></div>}
      {hint && <p className={hint.startsWith(FRONT_TEXT.text237) ? 'feed-hint' : 'api-error'}>{hint}{hint.startsWith(FRONT_TEXT.text237) && <button type="button" onClick={onLogin}>{FRONT_TEXT.text115}</button>}</p>}
    </form>
    {feed.isLoading && <p className="intro">{FRONT_TEXT.text116}</p>}
    {feed.isError && <p className="api-error">{FRONT_ERRORS.feed}</p>}
    {!feed.isLoading && !feed.isError && feed.data?.length === 0 && <section className="feed-empty"><MessageCircle /><strong>{FRONT_TEXT.text118}</strong><span>{FRONT_TEXT.text119}</span></section>}
    <div className="feed-posts">{feed.data?.map((post) => <article className="feed-post" key={post.id}>
       <div className="post-author">{post.author.avatarUrl ? <button type="button" className="post-avatar-button" aria-label={FRONT_TEXT.text238} onClick={() => showAuthorAvatar(post)}><UserAvatar user={post.author} size="small" /></button> : <div className="avatar small">{avatarText(post.author.fullName)}</div>}<div><strong>{post.author.fullName}</strong><span>{feedTime(post.createdAt)}</span></div></div>
      {post.content && <p className="feed-post-text">{post.content}</p>}
      {post.mediaUrl && post.mediaType && <button type="button" className={`feed-media-preview ${post.mediaType}`} aria-label={FRONT_TEXT.text238} onClick={() => showMedia(post)}>{post.mediaType === 'image' ? <img src={getMediaUrl(post.mediaUrl)} alt={FRONT_TEXT.text239} loading="lazy" /> : <><video src={getMediaUrl(post.mediaUrl)} muted playsInline preload="metadata" /><span><Play /></span></>}</button>}
        <div className="feed-reactions">{Array.from(new Set([...Object.entries(post.reactionCounts).filter(([, count]) => count > 0).map(([reaction]) => reaction), ...(post.myReaction ? [post.myReaction] : [])])).map((reaction) => <button key={reaction} type="button" className={post.myReaction === reaction ? 'active' : ''} disabled={react.isPending} aria-label={`${reaction}, ${post.reactionCounts[reaction] ?? 0}`} onClick={() => react.mutate({ postId: post.id, reaction })}><span>{reaction}</span><small>{post.reactionCounts[reaction] ?? 0}</small></button>)}<div className="feed-reaction-picker-wrap" ref={reactionPickerPostId === post.id ? reactionPickerRef : null}><button type="button" className="feed-add-reaction" aria-label={FRONT_TEXT.text267} aria-expanded={reactionPickerPostId === post.id} onClick={() => setReactionPickerPostId(reactionPickerPostId === post.id ? null : post.id)}><span>＋</span></button>{reactionPickerPostId === post.id && <div className="feed-reaction-picker"><Suspense fallback={null}><EmojiPicker onEmojiClick={(emoji) => void selectReaction(post.id, emoji)} height={350} width="100%" lazyLoadEmojis /></Suspense></div>}</div></div>
    </article>)}</div>
  </main>{viewer && <div className="feed-viewer" role="dialog" aria-modal="true" aria-label={FRONT_TEXT.text240} onClick={() => setViewer(null)}><button type="button" className="feed-viewer-close" aria-label={FRONT_TEXT.text241} onClick={() => setViewer(null)}><X /></button>{viewer.type === 'image' ? <img src={viewer.url} alt={FRONT_TEXT.text242} onClick={(event) => event.stopPropagation()} /> : <video src={viewer.url} controls autoPlay playsInline onClick={(event) => event.stopPropagation()} />}</div>}</>
}
