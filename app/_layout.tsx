import '../global.css'
import { useEffect } from 'react'
import { Stack, useRouter, useSegments } from 'expo-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth.store'

const queryClient = new QueryClient()

function AuthRedirect() {
  const { token, isLoading } = useAuthStore()
  const segments = useSegments()
  const router = useRouter()

  useEffect(() => {
    if (isLoading) return
    const inAuthGroup = segments[0] === '(auth)'
    if (!token && !inAuthGroup) {
      router.replace('/(auth)/login')
    } else if (token && inAuthGroup) {
      router.replace('/(tabs)')
    }
  }, [token, isLoading, segments])

  return null
}

export default function RootLayout() {
  const loadFromStorage = useAuthStore((s) => s.loadFromStorage)

  useEffect(() => {
    loadFromStorage()
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <AuthRedirect />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#2563eb' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: 'bold' },
          headerBackTitle: '',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="courses/[id]" options={{ title: 'Chi tiết khóa học' }} />
        <Stack.Screen name="quizzes/[id]/index" options={{ title: 'Bài kiểm tra' }} />
        <Stack.Screen name="quizzes/[id]/edit" options={{ title: 'Chỉnh sửa bài kiểm tra' }} />
        <Stack.Screen
          name="quizzes/[id]/attempt"
          options={{ title: 'Làm bài', headerBackVisible: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="quizzes/[id]/result"
          options={{ title: 'Kết quả', headerBackVisible: false, gestureEnabled: false }}
        />
      </Stack>
    </QueryClientProvider>
  )
}
