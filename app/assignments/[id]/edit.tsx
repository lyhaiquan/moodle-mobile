import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { getAssignmentDetailApi, updateAssignmentApi, deleteAssignmentApi } from '@/api/assignment.api'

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

function formatDateForInput(ts: number): string {
  if (!ts) return ''
  const d = new Date(ts * 1000)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export default function EditAssignmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const qc = useQueryClient()
  const assignmentId = Number(id)

  const { data, isLoading } = useQuery({
    queryKey: ['assignment-detail', assignmentId],
    queryFn: () => getAssignmentDetailApi(assignmentId),
  })

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    values: data ? {
      name: data.assignment.name,
      intro: data.assignment.intro ?? '',
      duedate_str: formatDateForInput(data.assignment.duedate),
      grade: data.assignment.grade,
    } : undefined,
  })

  const updateMutation = useMutation({
    mutationFn: (d: FormData) => updateAssignmentApi(assignmentId, {
      name: d.name,
      intro: d.intro,
      duedate: parseDateStr(d.duedate_str ?? ''),
      grade: d.grade,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['assignment-detail', assignmentId] })
      Alert.alert('Thành công', 'Đã cập nhật bài tập', [
        { text: 'OK', onPress: () => router.back() },
      ])
    },
    onError: (err: any) => Alert.alert('Lỗi', err.response?.data?.message ?? 'Không thể cập nhật'),
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteAssignmentApi(assignmentId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['assignments'] })
      router.dismiss(2)
    },
    onError: (err: any) => Alert.alert('Lỗi', err.response?.data?.message ?? 'Không thể xóa'),
  })

  const handleDelete = () => {
    Alert.alert('Xóa bài tập', `Bạn chắc chắn muốn xóa "${data?.assignment.name}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => deleteMutation.mutate(),
      },
    ])
  }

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
        <Field label="Tên bài tập *" error={errors.name?.message}>
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, value } }) => (
              <TextInput
                className="border border-gray-300 rounded-xl px-4 py-3 text-base"
                value={value}
                onChangeText={onChange}
                placeholder="Tên bài tập"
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
                placeholder="Nội dung yêu cầu..."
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
        className="bg-blue-600 rounded-2xl py-4 items-center shadow"
        onPress={handleSubmit((d) => updateMutation.mutate(d))}
        disabled={updateMutation.isPending || deleteMutation.isPending}
      >
        {updateMutation.isPending
          ? <ActivityIndicator color="white" />
          : <Text className="text-white font-bold text-base">Lưu thay đổi</Text>
        }
      </TouchableOpacity>

      <TouchableOpacity
        className="mt-3 bg-red-50 border border-red-200 rounded-2xl py-4 items-center"
        onPress={handleDelete}
        disabled={updateMutation.isPending || deleteMutation.isPending}
      >
        {deleteMutation.isPending
          ? <ActivityIndicator color="#ef4444" />
          : <Text className="text-red-500 font-bold text-base">Xóa bài tập</Text>
        }
      </TouchableOpacity>

      <TouchableOpacity
        className="mt-3 py-3 items-center"
        onPress={() => router.back()}
        disabled={updateMutation.isPending || deleteMutation.isPending}
      >
        <Text className="text-gray-500">Hủy</Text>
      </TouchableOpacity>
    </ScrollView>
  )
}
