import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native'
// (password visibility toggle below in password field)
import { useRouter, Link } from 'expo-router'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { registerApi } from '@/api/auth.api'

const schema = z.object({
  firstname: z.string().min(1, 'Bắt buộc'),
  lastname: z.string().min(1, 'Bắt buộc'),
  email: z.string().email('Email không hợp lệ'),
  username: z.string().min(3, 'Tối thiểu 3 ký tự'),
  password: z.string().min(6, 'Tối thiểu 6 ký tự'),
})
type FormData = z.infer<typeof schema>

function Field({ label, children, error }: { label: string; children: React.ReactNode; error?: string }) {
  return (
    <View className="mb-3">
      <Text className="text-sm font-medium text-gray-700 mb-1">{label}</Text>
      {children}
      {error && <Text className="text-red-500 text-xs mt-1">{error}</Text>}
    </View>
  )
}

export default function RegisterScreen() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    try {
      await registerApi(data.username, data.password, data.email, data.firstname, data.lastname)
      Alert.alert('Thành công', 'Tài khoản đã được tạo. Vui lòng đăng nhập.', [
        { text: 'OK', onPress: () => router.replace('/(auth)/login') },
      ])
    } catch (err: any) {
      const msg = err.response?.data?.message ?? 'Đăng ký thất bại'
      Alert.alert('Lỗi', msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScrollView className="flex-1 bg-white" contentContainerStyle={{ padding: 24 }}>
      <Text className="text-3xl font-bold text-center text-blue-600 mb-2 mt-8">Đăng ký</Text>
      <Text className="text-gray-500 text-center mb-8">Tạo tài khoản mới</Text>

      <Field label="Họ" error={errors.firstname?.message}>
        <Controller control={control} name="firstname" render={({ field: { onChange, value } }) => (
          <TextInput className="border border-gray-300 rounded-xl px-4 py-3 text-base" placeholder="Nguyễn" value={value} onChangeText={onChange} />
        )} />
      </Field>

      <Field label="Tên" error={errors.lastname?.message}>
        <Controller control={control} name="lastname" render={({ field: { onChange, value } }) => (
          <TextInput className="border border-gray-300 rounded-xl px-4 py-3 text-base" placeholder="Văn A" value={value} onChangeText={onChange} />
        )} />
      </Field>

      <Field label="Email" error={errors.email?.message}>
        <Controller control={control} name="email" render={({ field: { onChange, value } }) => (
          <TextInput className="border border-gray-300 rounded-xl px-4 py-3 text-base" placeholder="email@example.com" keyboardType="email-address" autoCapitalize="none" value={value} onChangeText={onChange} />
        )} />
      </Field>

      <Field label="Tên đăng nhập" error={errors.username?.message}>
        <Controller control={control} name="username" render={({ field: { onChange, value } }) => (
          <TextInput className="border border-gray-300 rounded-xl px-4 py-3 text-base" placeholder="username" autoCapitalize="none" value={value} onChangeText={onChange} />
        )} />
      </Field>

      <Field label="Mật khẩu" error={errors.password?.message}>
        <View className="relative">
          <Controller control={control} name="password" render={({ field: { onChange, value } }) => (
            <TextInput className="border border-gray-300 rounded-xl px-4 py-3 pr-12 text-base" placeholder="••••••••" secureTextEntry={!showPassword} value={value} onChangeText={onChange} />
          )} />
          <TouchableOpacity
            className="absolute right-3 top-3 p-1"
            onPress={() => setShowPassword((v) => !v)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text className="text-xl">{showPassword ? '🙈' : '👁️'}</Text>
          </TouchableOpacity>
        </View>
      </Field>

      <TouchableOpacity
        className="bg-blue-600 rounded-xl py-4 mt-4 items-center"
        onPress={handleSubmit(onSubmit)}
        disabled={loading}
      >
        {loading
          ? <ActivityIndicator color="white" />
          : <Text className="text-white font-semibold text-base">Tạo tài khoản</Text>
        }
      </TouchableOpacity>

      <Link href="/(auth)/login" asChild>
        <TouchableOpacity className="mt-4 items-center">
          <Text className="text-gray-500">Đã có tài khoản? <Text className="text-blue-600 font-medium">Đăng nhập</Text></Text>
        </TouchableOpacity>
      </Link>
    </ScrollView>
  )
}
