import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, ScrollView, StyleSheet } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { getQuizDetailApi, updateQuizApi } from '@/api/quiz.api'

const schema = z.object({
  name: z.string().min(1, 'Bắt buộc'),
  intro: z.string().optional(),
  timelimit_minutes: z.number({ invalid_type_error: 'Nhập số' }).min(0, 'Không âm'),
  maxattempts: z.number({ invalid_type_error: 'Nhập số' }).min(0, 'Không âm'),
  grade: z.number({ invalid_type_error: 'Nhập số' }).min(0, 'Không âm'),
})
type FormData = z.infer<typeof schema>

function Field({ label, hint, error, children }: {
  label: string; hint?: string; error?: string; children: React.ReactNode
}) {
  return (
    <View className="mb-5">
      <Text className="text-sm font-medium text-gray-700 mb-1">{label}</Text>
      {hint && <Text className="text-xs text-gray-400 mb-1">{hint}</Text>}
      {children}
      {error && <Text className="text-red-500 text-xs mt-1">{error}</Text>}
    </View>
  )
}

export default function EditQuizScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const qc = useQueryClient()
  const quizId = Number(id)

  const { data, isLoading } = useQuery({
    queryKey: ['quiz-detail', quizId],
    queryFn: () => getQuizDetailApi(quizId),
  })

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    values: data ? {
      name: data.quiz.name,
      intro: data.quiz.intro ?? '',
      timelimit_minutes: Math.floor(data.quiz.timelimit / 60),
      maxattempts: data.quiz.maxattempts,
      grade: data.quiz.grade,
    } : undefined,
  })

  const mutation = useMutation({
    mutationFn: (d: FormData) => updateQuizApi(quizId, {
      name: d.name,
      intro: d.intro,
      timelimit: d.timelimit_minutes * 60,
      maxattempts: d.maxattempts,
      grade: d.grade,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quiz-detail', quizId] })
      Alert.alert('Thành công', 'Đã cập nhật bài kiểm tra', [
        { text: 'OK', onPress: () => router.back() },
      ])
    },
    onError: (err: any) => {
      Alert.alert('Lỗi', err.response?.data?.message ?? 'Không thể cập nhật bài kiểm tra')
    },
  })

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  return (
    <ScrollView className="flex-1 bg-gray-50" contentContainerStyle={{ padding: 20 }}>
      <View className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm mb-4">

        <Field label="Tên bài kiểm tra" error={errors.name?.message}>
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, value } }) => (
              <TextInput
                className="border border-gray-300 rounded-xl px-4 py-3 text-base"
                value={value}
                onChangeText={onChange}
                placeholder="Tên bài kiểm tra"
              />
            )}
          />
        </Field>

        <Field label="Mô tả" error={errors.intro?.message}>
          <Controller
            control={control}
            name="intro"
            render={({ field: { onChange, value } }) => (
              <TextInput
                className="border border-gray-300 rounded-xl px-4 py-3 text-base"
                value={value}
                onChangeText={onChange}
                placeholder="Mô tả (không bắt buộc)"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            )}
          />
        </Field>

        <Field
          label="Thời gian làm bài (phút)"
          hint="Nhập 0 để không giới hạn thời gian"
          error={errors.timelimit_minutes?.message}
        >
          <Controller
            control={control}
            name="timelimit_minutes"
            render={({ field: { onChange, value } }) => (
              <TextInput
                className="border border-gray-300 rounded-xl px-4 py-3 text-base"
                value={value !== undefined ? String(value) : ''}
                onChangeText={(t) => onChange(t === '' ? 0 : Number(t))}
                keyboardType="numeric"
                placeholder="0"
              />
            )}
          />
        </Field>

        <Field
          label="Số lần làm tối đa"
          hint="Nhập 0 để không giới hạn số lần"
          error={errors.maxattempts?.message}
        >
          <Controller
            control={control}
            name="maxattempts"
            render={({ field: { onChange, value } }) => (
              <TextInput
                className="border border-gray-300 rounded-xl px-4 py-3 text-base"
                value={value !== undefined ? String(value) : ''}
                onChangeText={(t) => onChange(t === '' ? 0 : Number(t))}
                keyboardType="numeric"
                placeholder="0"
              />
            )}
          />
        </Field>

        <Field label="Điểm tối đa" error={errors.grade?.message}>
          <Controller
            control={control}
            name="grade"
            render={({ field: { onChange, value } }) => (
              <TextInput
                className="border border-gray-300 rounded-xl px-4 py-3 text-base"
                value={value !== undefined ? String(value) : ''}
                onChangeText={(t) => onChange(t === '' ? 0 : Number(t))}
                keyboardType="numeric"
                placeholder="10"
              />
            )}
          />
        </Field>
      </View>

      <TouchableOpacity
        className="bg-blue-600 rounded-2xl py-4 items-center shadow"
        onPress={handleSubmit((d) => mutation.mutate(d))}
        disabled={mutation.isPending}
      >
        {mutation.isPending
          ? <ActivityIndicator color="white" />
          : <Text className="text-white font-bold text-base">Lưu thay đổi</Text>
        }
      </TouchableOpacity>

      <TouchableOpacity
        className="bg-indigo-600 rounded-2xl py-4 items-center shadow mt-2"
        onPress={() => router.push(`/quizzes/${quizId}/questions`)}
      >
        <Text className="text-white font-bold text-base">Quản lý câu hỏi</Text>
      </TouchableOpacity>

      <TouchableOpacity
        className="mt-3 py-3 items-center"
        onPress={() => router.back()}
        disabled={mutation.isPending}
      >
        <Text className="text-gray-500">Hủy</Text>
      </TouchableOpacity>
    </ScrollView>
  )
}
