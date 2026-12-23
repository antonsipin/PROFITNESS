import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { authApi, chatApi, feedApi, profileApi, progressApi, subscriptionApi, systemApi, trainingApi } from './client'
import type { FeedReaction } from '../Types'
import { API_POLL_INTERVALS } from '../constants'

export const queryKeys = {
  health: ['health'] as const,
  profile: ['profile'] as const,
  // Version the client cache with the Russian-only catalog contract so older
  // translations (including Ukrainian API results) cannot be reused in-session.
  exercises: (group?: string) => ['exercises', group, 'ru-v4'] as const,
  trainingDay: (userId?: string) => ['training-day', userId] as const,
  customTrainings: ['custom-trainings'] as const,
  exerciseVideos: (name: string, offset = 0) => ['exercise-videos', name, offset] as const,
  progress: ['progress'] as const,
  chat: ['chat'] as const,
  feed: (guestId: string) => ['feed', guestId] as const,
}

export function useFeedPosts(guestId: string) {
  return useQuery({ queryKey: queryKeys.feed(guestId), queryFn: () => feedApi.list(guestId), refetchInterval: API_POLL_INTERVALS.feed })
}

export function useCreateFeedPost(guestId: string) {
  const client = useQueryClient()
  return useMutation({ mutationFn: feedApi.create, onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.feed(guestId) }) })
}

export function useFeedReaction(guestId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ postId, reaction }: { postId: string; reaction: FeedReaction }) => feedApi.react(postId, reaction, guestId),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.feed(guestId) }),
  })
}

export function useCustomTrainings(enabled = true) {
  return useQuery({ queryKey: queryKeys.customTrainings, queryFn: trainingApi.listCustom, enabled })
}

export function useSaveCustomTraining() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ title, content }: { title: string; content: string }) => trainingApi.saveCustom(title, content),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.customTrainings }),
  })
}

export function useUpdateCustomTraining() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, title, content }: { id: string; title: string; content: string }) => trainingApi.updateCustom(id, title, content),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.customTrainings }),
  })
}

export function useApiHealth() {
  return useQuery({ queryKey: queryKeys.health, queryFn: systemApi.health, retry: false, refetchInterval: API_POLL_INTERVALS.health })
}

export function useProfile(enabled = true) {
  return useQuery({ queryKey: queryKeys.profile, queryFn: profileApi.get, enabled })
}

export function useExercises(group?: string) {
  return useQuery({ queryKey: queryKeys.exercises(group), queryFn: () => trainingApi.listExercises(group), refetchOnMount: 'always' })
}

export function useTrainingDay(enabled = true, userId?: string) {
  return useQuery({ queryKey: queryKeys.trainingDay(userId), queryFn: trainingApi.getTrainingDay, enabled, refetchOnWindowFocus: true })
}

export function useExerciseVideos(name: string, offset = 0) {
  return useQuery({
    queryKey: queryKeys.exerciseVideos(name, offset),
    queryFn: () => trainingApi.listVideos(name, offset),
    enabled: Boolean(name),
    retry: false,
  })
}

export function useProgress(enabled = true) {
  return useQuery({ queryKey: queryKeys.progress, queryFn: progressApi.get, enabled })
}

export function useChatHistory(enabled = true) {
  return useQuery({ queryKey: queryKeys.chat, queryFn: chatApi.history, enabled })
}

export function useLogin() {
  return useMutation({ mutationFn: ({ identifier, password }: { identifier: string; password: string }) => authApi.login(identifier, password) })
}

export function useSetLevel() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: trainingApi.setLevel,
    onSuccess: (profile) => client.setQueryData(queryKeys.profile, profile),
  })
}

export function useUpdateProfile() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: profileApi.update,
    onSuccess: (profile) => client.setQueryData(queryKeys.profile, profile),
  })
}

export function useUploadAvatar() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: profileApi.uploadAvatar,
    onSuccess: (profile) => client.setQueryData(queryKeys.profile, profile),
  })
}

export function useCompleteCustomTraining() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, duration }: { id: string; duration: number }) => trainingApi.completeCustom(id, duration),
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.customTrainings }),
      client.invalidateQueries({ queryKey: queryKeys.progress }),
    ]),
  })
}

export function useSendMessage() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: chatApi.send,
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.chat }),
  })
}

export function useCheckout() {
  return useMutation({ mutationFn: subscriptionApi.checkout })
}
