import { useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, authApi, profileApi } from './api/client'
import { useProfile } from './api/hooks'
import { WORKOUT_STORAGE_KEY } from './constants'
import { FRONT_ERRORS } from './errors'
import { FRONT_TEXT } from './text.constants'
import type { Group, Screen, CustomTraining, Exercise, TrainingLevel, UserProfile } from './Types'
import { BottomTabs, SidePanel, ChatWidget } from './features/layout/AppLayout'
import { HomeScreen } from './features/home/HomeScreen'
import { LevelScreen } from './features/training/level/LevelScreen'
import { TrainingScreen } from './features/training/training/TrainingScreen'
import { ExercisesScreen } from './features/training/exercises/ExercisesScreen'
import { WorkoutScreen } from './features/training/workout/WorkoutScreen'
import { ProfileScreen } from './features/profile/ProfileScreen'
import { CreateScreen } from './features/training/TrainingBuilderScreen'
import { PremiumScreen } from './features/premium/PremiumScreen'
import { ProgressScreen } from './features/progress/ProgressScreen'
import { FeedScreen } from './features/feed/FeedScreen'
import { LoginScreen } from './features/auth/LoginScreen'

export default function App() {
  const queryClient = useQueryClient()
  const [screen, setScreen] = useState<Screen>(() => {
    const query = new URLSearchParams(window.location.search)
    return query.has('authError') || query.has('resetToken') || new URLSearchParams(window.location.hash.slice(1)).has('accessToken') ? 'login' : 'home'
  })
  const [authNotice, setAuthNotice] = useState(() => new URLSearchParams(window.location.search).get('authError') ?? '')
  const [drawer, setDrawer] = useState(false)
  const [group, setGroup] = useState<Group>(FRONT_TEXT.text165)
  const [exercise, setExercise] = useState<Exercise>({ id: 'demo-1', name: FRONT_TEXT.text266, muscleGroup: FRONT_TEXT.text165, duration: 5, calories: 35 })
  const [showMyTrainings, setShowMyTrainings] = useState(false)
  const [editingTraining, setEditingTraining] = useState<CustomTraining | null>(null)
  const [workoutReturnScreen, setWorkoutReturnScreen] = useState<Screen>('exercises')
  const [authenticated, setAuthenticated] = useState(() => Boolean(localStorage.getItem('accessToken')))
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null)
  const [trainingLevel, setTrainingLevel] = useState<TrainingLevel>(() => {
    const saved = localStorage.getItem(WORKOUT_STORAGE_KEY)
    return saved === 'beginner' || saved === 'prepared' || saved === 'pro' ? saved : 'beginner'
  })
  const profile = useProfile(authenticated)
  const [startX, setStartX] = useState<number | null>(null)
  useEffect(() => {
    if (profile.data?.level && !localStorage.getItem(WORKOUT_STORAGE_KEY)) {
      setTrainingLevel(profile.data.level)
      localStorage.setItem(WORKOUT_STORAGE_KEY, profile.data.level)
    }
  }, [profile.data?.level])
  const updateTrainingLevel = (level: TrainingLevel) => {
    setTrainingLevel(level)
    localStorage.setItem(WORKOUT_STORAGE_KEY, level)
  }
  const navigate = (s: Screen) => { setScreen(s); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const onAuthenticated = (response: Awaited<ReturnType<typeof authApi.login>>) => {
    setCurrentUser(response.user)
    updateTrainingLevel(response.user.level)
    queryClient.setQueryData(['profile'], response.user)
    setAuthenticated(true)
    navigate('home')
  }
  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1))
    const accessToken = fragment.get('accessToken')
    const refreshToken = fragment.get('refreshToken')
    if (accessToken && refreshToken) {
      api.setTokens({ accessToken, refreshToken })
      window.history.replaceState(null, '', window.location.pathname)
      void profileApi.get().then((user) => onAuthenticated({ accessToken, refreshToken, user })).catch((error) => {
        api.clearTokens()
        setAuthNotice(error instanceof Error ? error.message : FRONT_ERRORS.unauthorized)
        setAuthenticated(false)
        setScreen('login')
      })
      return
    }
    const providerError = new URLSearchParams(window.location.search).get('authError')
    if (providerError) {
      setAuthNotice(providerError)
      setScreen('login')
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [])
  useEffect(() => {
    const onExpired = () => {
      setAuthenticated(false)
      setCurrentUser(null)
      setAuthNotice(FRONT_ERRORS.unauthorized)
      setScreen('login')
      queryClient.removeQueries({ queryKey: ['profile'] })
      queryClient.removeQueries({ queryKey: ['progress'] })
      queryClient.removeQueries({ queryKey: ['chat'] })
      queryClient.removeQueries({ queryKey: ['custom-trainings'] })
    }
    window.addEventListener('auth:expired', onExpired)
    return () => window.removeEventListener('auth:expired', onExpired)
  }, [queryClient])
  const logout = () => {
    void authApi.logout().catch(() => undefined)
    api.clearTokens()
    setCurrentUser(null)
    queryClient.removeQueries({ queryKey: ['profile'] })
    queryClient.removeQueries({ queryKey: ['progress'] })
    queryClient.removeQueries({ queryKey: ['chat'] })
    setAuthenticated(false)
    setDrawer(false)
    navigate('login')
  }
  const content = useMemo(() => {
    switch (screen) {
      case 'home': return <HomeScreen navigate={navigate} onMenu={() => setDrawer(true)} onMyTrainings={() => { setShowMyTrainings(true); navigate('training') }} user={authenticated ? profile.data ?? currentUser ?? null : null} />
      case 'level': return <LevelScreen onMenu={() => setDrawer(true)} goHome={() => navigate('home')} authenticated={authenticated} onLogin={() => navigate('login')} selectedLevel={trainingLevel} onLevelChange={updateTrainingLevel} />
      case 'training': return <TrainingScreen onMenu={() => setDrawer(true)} onBack={() => navigate('home')} select={(g) => { setGroup(g); setWorkoutReturnScreen('exercises'); navigate('exercises') }} level={trainingLevel} onLevelChange={updateTrainingLevel} authenticated={authenticated} onLogin={() => navigate('login')} onCreate={() => { setEditingTraining(null); navigate('create') }} showMyTrainings={showMyTrainings} setShowMyTrainings={setShowMyTrainings} onEdit={(training) => { setEditingTraining(training); navigate('create') }} onStartExercise={(item) => { setExercise(item); setWorkoutReturnScreen('training'); navigate('workout') }} />
      case 'exercises': return <ExercisesScreen group={group} level={trainingLevel} authenticated={authenticated} userId={currentUser?.id ?? profile.data?.id} onMenu={() => setDrawer(true)} back={() => navigate('training')} start={(item) => { setExercise(item); setWorkoutReturnScreen('exercises'); navigate('workout') }} />
      case 'workout': return <WorkoutScreen exercise={exercise} level={trainingLevel} back={() => navigate(workoutReturnScreen)} authenticated={authenticated} onLogin={() => navigate('login')} />
      case 'profile': return authenticated ? <ProfileScreen onMenu={() => setDrawer(true)} navigate={navigate} /> : <LoginScreen onAuthenticated={onAuthenticated} onBack={() => navigate('home')} initialError={authNotice} />
      case 'create': return <CreateScreen onMenu={() => setDrawer(true)} onBack={() => { setEditingTraining(null); navigate('home') }} onSaved={() => { setEditingTraining(null); setShowMyTrainings(true); navigate('training') }} initialTraining={editingTraining} authenticated={authenticated} onLogin={() => navigate('login')} />
      case 'premium': return <PremiumScreen onMenu={() => setDrawer(true)} onBack={() => navigate('home')} authenticated={authenticated} onLogin={() => navigate('login')} />
      case 'progress': return <ProgressScreen onMenu={() => setDrawer(true)} onBack={() => navigate('home')} authenticated={authenticated} onLogin={() => navigate('login')} />
      case 'feed': return <FeedScreen onMenu={() => setDrawer(true)} onBack={() => navigate('home')} authenticated={authenticated} onLogin={() => navigate('login')} />
      case 'login': return <LoginScreen onAuthenticated={onAuthenticated} onBack={() => navigate('home')} initialError={authNotice} />
    }
  }, [screen, group, exercise, authenticated, trainingLevel, updateTrainingLevel, showMyTrainings, editingTraining, workoutReturnScreen, authNotice, currentUser, profile.data])
  const openTraining = () => { setShowMyTrainings(false); navigate('training') }
  const openMyTrainings = () => { setShowMyTrainings(true); navigate('training') }
  if (screen === 'login') return <div className="app-shell auth-shell">{content}<SidePanel open={drawer} close={() => setDrawer(false)} navigate={navigate} logout={logout} authenticated={authenticated} user={currentUser} onMyTrainings={openMyTrainings} /><BottomTabs active="login" navigate={navigate} authenticated={authenticated} isMyTrainings={showMyTrainings} onTraining={openTraining} onMyTrainings={openMyTrainings} /></div>
  return <div className="app-shell" onTouchStart={(e) => setStartX(e.touches[0].clientX)} onTouchEnd={(e) => { if (startX !== null && startX < 30 && e.changedTouches[0].clientX - startX > 80) setDrawer(true); setStartX(null) }}>
    {content}
    <SidePanel open={drawer} close={() => setDrawer(false)} navigate={navigate} logout={logout} authenticated={authenticated} user={currentUser} onMyTrainings={openMyTrainings} />
    <ChatWidget onLogin={() => navigate('login')} />
    {screen !== 'workout' && <BottomTabs active={screen} navigate={navigate} authenticated={authenticated} isMyTrainings={showMyTrainings} onTraining={openTraining} onMyTrainings={openMyTrainings} />}
  </div>
}
