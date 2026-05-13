import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { createAssignmentApi } from '@/api/assignment.api'

const schema = z.object({
  name: z.string().min(1, 'Bắt buộc'),
  intro: z.string().optional(),
  duedate_str: z.string().optional(),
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

function parseDateStr(str: string): number {
  if (!str.trim()) return 0
  const d = new Date(str)
  return isNaN(d.getTime()) ? 0 : Math.floor(d.getTime() / 1000)
}

export default function CreateAssignmentScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>()
  const router = useRouter()
  const qc = useQueryClient()
  const cId = Number(courseId)

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', intro: '', duedate_str: '', grade: 10 },
  })

  const mutation = useMutation({
    mutationFn: (d: FormData) => createAssignmentApi(cId, {
      name: d.name,
      intro: d.intro,
      duedate: parseDateStr(d.duedate_str ?? ''),
      grade: d.grade,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['assignments', cId] })
      Alert.alert('Thành công', 'Đã tạo bài tập', [
        { text: 'OK', onPress: () => router.back() },
      ])
    },
    onError: (err: any) => {
      Alert.alert('Lỗi', err.response?.data?.message ?? 'Không thể tạo bài tập')
    },
  })

  return (
    <ScrollView className="flex-1 bg-gray-50" contentContainerStyle={{ padding: 20 }}>
      <View className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm mb-4">
        <Text className="text-lg font-bold text-gray-800 mb-4">Tạo bài tập mới</Text>

        <Field label="Tên bài tập *" error={errors.name?.message}>
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, value } }) => (
              <TextInput
                className="border border-gray-300 rounded-xl px-4 py-3 text-base"
                value={value}
                onChangeText={onChange}
                placeholder="Nhập tên bài tập"
              />
            )}
          />
        </Field>

        <Field label="Mô tả / Đề bài" error={errors.intro?.message}>
          <Controller
            control={control}
            name="intro"
            render={({ field: { onChange, value } }) => (
              <TextInput
                className="border border-gray-300 rounded-xl px-4 py-3 text-base"
                value={value}
                onChangeText={onChange}
                placeholder="Nội dung yêu cầu bài tập..."
                multiline
                numberOfLines={5}
                textAlignVertical="top"
              />
            )}
          />
        </Field>

        <Field
          label="Hạn nộp bài"
          hint="Định dạng: YYYY-MM-DD (để trống = không giới hạn)"
          error={errors.duedate_str?.message}
        >
          <Controller
            control={control}
            name="duedate_str"
            render={({ field: { onChange, value } }) => (
              <TextInput
                className="border border-gray-300 rounded-xl px-4 py-3 text-base"
                value={value}
                onChangeText={onChange}
                placeholder="2024-12-31"
                keyboardType="numbers-and-punctuation"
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
                className="border border-gray-300 rounded-xl px-4 py-3 text-base w-32"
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
        className="bg-green-600 rounded-2xl py-4 items-center shadow"
        onPress={handleSubmit((d) => mutation.mutate(d))}
        disabled={mutation.isPending}
      >
        {mutation.isPending
          ? <ActivityIndicator color="white" />
          : <Text className="text-white font-bold text-base">Tạo bài tập</Text>
        }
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
