import { View, Text, TouchableOpacity, Alert, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { useAuthStore } from '@/stores/auth.store'
import { logoutApi } from '@/api/auth.api'
import * as SecureStore from 'expo-secure-store'

export default function ProfileScreen() {
  const router = useRouter()
  const { user, clearAuth } = useAuthStore()
  const [loading, setLoading] = useState(false)

  const handleLogout = async () => {
    Alert.alert('Đăng xuất', 'Bạn chắc chắn muốn đăng xuất?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: async () => {
          setLoading(true)
          try {
            const refreshToken = await SecureStore.getItemAsync('refreshToken')
            if (refreshToken) await logoutApi(refreshToken)
          } catch {}
          await clearAuth()
          router.replace('/(auth)/login')
        },
      },
    ])
  }

  return (
    <View className="flex-1 bg-gray-50 px-6 pt-8">
      <View className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 items-center mb-6">
        <View className="w-20 h-20 rounded-full bg-blue-100 items-center justify-center mb-3">
          <Text className="text-4xl">👤</Text>
        </View>
        {user ? (
          <>
            <Text className="text-xl font-bold text-gray-800">{user.fullname}</Text>
            <Text className="text-gray-500 text-sm mt-1">@{user.username}</Text>
            <Text className="text-gray-400 text-sm">{user.email}</Text>
            <View className="mt-2 px-3 py-1 bg-blue-100 rounded-full">
              <Text className="text-blue-700 text-xs font-medium">
                role: {user.role ?? '(không có)'}
              </Text>
            </View>
          </>
        ) : (
          <Text className="text-gray-400">Đang tải thông tin...</Text>
        )}
      </View>

      <TouchableOpacity
        className="bg-red-50 border border-red-200 rounded-2xl py-4 items-center"
        onPress={handleLogout}
        disabled={loading}
      >
        {loading
          ? <ActivityIndicator color="#ef4444" />
          : <Text className="text-red-500 font-semibold text-base">Đăng xuất</Text>
        }
      </TouchableOpacity>
    </View>
  )
}
