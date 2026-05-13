import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native'
import { useRouter, Link } from 'expo-router'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useAuthStore } from '@/stores/auth.store'
import { loginApi } from '@/api/auth.api'

const schema = z.object({
  username: z.string().min(1, 'Bắt buộc'),
  password: z.string().min(1, 'Bắt buộc'),
})
type FormData = z.infer<typeof schema>

export default function LoginScreen() {
  const router = useRouter()
  const setAuth = useAuthStore((s) => s.setAuth)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    try {
      const res = await loginApi(data.username, data.password)
      await setAuth(res.user, res.access_token, res.refresh_token)
      router.replace('/(tabs)')
    } catch (err: any) {
      let msg = 'Đăng nhập thất bại'
      if (err.code === 'ERR_NETWORK' || err.message?.includes('Network')) {
        msg = `Không kết nối được server.\n\nURL: ${err.config?.baseURL ?? '?'}\n\nHãy chắc chắn:\n• Backend Fastify đang chạy\n• Điện thoại cùng WiFi với máy tính`
      } else if (err.response) {
        const code = err.response.data?.code
        if (code === 'invalid_credentials') msg = 'Tên đăng nhập hoặc mật khẩu không đúng'
        else if (code === 'guest_not_allowed') msg = 'Tài khoản guest không thể đăng nhập'
        else if (code === 'email_not_confirmed') msg = 'Email chưa được xác nhận'
        else msg = err.response.data?.message ?? msg
      } else {
        msg = err.message ?? msg
      }
      Alert.alert('Lỗi', msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className="flex-1 bg-white justify-center px-6">
      <Text className="text-3xl font-bold text-center text-blue-600 mb-2">Moodle</Text>
      <Text className="text-gray-500 text-center mb-8">Đăng nhập để tiếp tục</Text>

      <Text className="text-sm font-medium text-gray-700 mb-1">Tên đăng nhập</Text>
      <Controller
        control={control}
        name="username"
        render={({ field: { onChange, value } }) => (
          <TextInput
            className="border border-gray-300 rounded-xl px-4 py-3 mb-1 text-base"
            placeholder="username"
            autoCapitalize="none"
            value={value}
            onChangeText={onChange}
          />
        )}
      />
      {errors.username && <Text className="text-red-500 text-xs mb-2">{errors.username.message}</Text>}

      <Text className="text-sm font-medium text-gray-700 mb-1 mt-3">Mật khẩu</Text>
      <View className="relative">
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, value } }) => (
            <TextInput
              className="border border-gray-300 rounded-xl px-4 py-3 pr-12 mb-1 text-base"
              placeholder="••••••••"
              secureTextEntry={!showPassword}
              value={value}
              onChangeText={onChange}
            />
          )}
        />
        <TouchableOpacity
          className="absolute right-3 top-3 p-1"
          onPress={() => setShowPassword((v) => !v)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text className="text-xl">{showPassword ? '🙈' : '👁️'}</Text>
        </TouchableOpacity>
      </View>
      {errors.password && <Text className="text-red-500 text-xs mb-2">{errors.password.message}</Text>}

      <TouchableOpacity
        className="bg-blue-600 rounded-xl py-4 mt-6 items-center"
        onPress={handleSubmit(onSubmit)}
        disabled={loading}
      >
        {loading
          ? <ActivityIndicator color="white" />
          : <Text className="text-white font-semibold text-base">Đăng nhập</Text>
        }
      </TouchableOpacity>

      <Link href="/(auth)/register" asChild>
        <TouchableOpacity className="mt-4 items-center">
          <Text className="text-gray-500">Chưa có tài khoản? <Text className="text-blue-600 font-medium">Đăng ký</Text></Text>
        </TouchableOpacity>
      </Link>
    </View>
  )
}
