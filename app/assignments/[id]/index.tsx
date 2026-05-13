import {
  View, Text, TouchableOpacity, ActivityIndicator, Alert, ScrollView, TextInput, Modal, Linking, Image,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import * as DocumentPicker from 'expo-document-picker'
import * as FileSystem from 'expo-file-system/legacy'
import {
  getAssignmentDetailApi,
  submitAssignmentApi,
  submitAssignmentFileApi,
  getMySubmissionApi,
  getAllSubmissionsApi,
  gradeSubmissionApi,
} from '@/api/assignment.api'
import { absoluteApiUrl } from '@/api/client'
import { useAuthStore } from '@/stores/auth.store'
import type { AssignmentFile, AssignmentSubmission } from '@/types'

const MAX_FILE_SIZE = 20 * 1024 * 1024

type PickedSubmissionFile = {
  name: string
  mimeType?: string
  size?: number
  base64: string
}

function canEdit(role: string | undefined) {
  return ['admin', 'manager', 'editingteacher', 'teacher'].includes(role ?? '')
}

function formatDate(ts: number): string {
  if (!ts) return 'Không giới hạn'
  return new Date(ts * 1000).toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function statusLabel(status: string) {
  switch (status) {
    case 'submitted': return { label: 'Đã nộp', color: 'text-green-600', bg: 'bg-green-50' }
    case 'draft': return { label: 'Nháp', color: 'text-yellow-600', bg: 'bg-yellow-50' }
    default: return { label: 'Chưa nộp', color: 'text-gray-500', bg: 'bg-gray-50' }
  }
}

function formatSize(size?: number): string {
  if (!size) return ''
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`
  return `${Math.round((size / 1024 / 1024) * 10) / 10} MB`
}

function SubmissionFiles({ files }: { files?: AssignmentFile[] }) {
  if (!files?.length) return null

  return (
    <View className="mt-3">
      <Text className="text-xs text-gray-400 mb-2">File da nop:</Text>
      {files.map((file) => {
        const url = absoluteApiUrl(file.url)
        const isImage = file.mimetype?.startsWith('image/')
        return (
          <TouchableOpacity
            key={file.id}
            className="border border-gray-200 rounded-xl p-3 mb-2 bg-gray-50"
            onPress={() => Linking.openURL(url)}
          >
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1">
                <Text className="text-sm font-medium text-gray-800" numberOfLines={1}>{file.name}</Text>
                <Text className="text-xs text-gray-400 mt-0.5">{file.mimetype} {formatSize(file.size)}</Text>
              </View>
              <Text className="text-blue-600 text-xs font-semibold">Mo file</Text>
            </View>
            {isImage ? (
              <Image
                source={{ uri: url }}
                className="w-full h-44 rounded-xl mt-3 bg-white"
                resizeMode="contain"
              />
            ) : null}
          </TouchableOpacity>
        )
      })}
    </View>
  )
}

function GradeModal({
  visible,
  submission,
  maxGrade,
  onSave,
  onClose,
  loading,
}: {
  visible: boolean
  submission: AssignmentSubmission
  maxGrade: number
  onSave: (grade: number, feedback: string) => void
  onClose: () => void
  loading: boolean
}) {
  const [grade, setGrade] = useState(String(submission.grade ?? ''))
  const [feedback, setFeedback] = useState(submission.feedback ?? '')

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <ScrollView className="flex-1 bg-gray-50" contentContainerStyle={{ padding: 20 }}>
        <View className="flex-row items-center justify-between mb-5">
          <Text className="text-lg font-bold text-gray-800">Chấm điểm</Text>
          <TouchableOpacity onPress={onClose}>
            <Text className="text-gray-500">Đóng</Text>
          </TouchableOpacity>
        </View>

        <View className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm mb-4">
          <Text className="text-sm text-gray-500 mb-1">Học sinh: <Text className="font-semibold text-gray-800">{submission.fullname ?? submission.username}</Text></Text>
          {submission.text ? (
            <View className="mt-3 bg-gray-50 rounded-xl p-3">
              <Text className="text-xs text-gray-400 mb-1">Bài nộp:</Text>
              <Text className="text-sm text-gray-700">{submission.text}</Text>
            </View>
          ) : null}
          <SubmissionFiles files={submission.files} />
        </View>

        <View className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm mb-4">
          <View className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-1">Điểm (tối đa {maxGrade})</Text>
            <TextInput
              className="border border-gray-300 rounded-xl px-4 py-3 text-base w-32"
              value={grade}
              onChangeText={setGrade}
              keyboardType="numeric"
              placeholder={`0 - ${maxGrade}`}
            />
          </View>
          <View>
            <Text className="text-sm font-medium text-gray-700 mb-1">Nhận xét (không bắt buộc)</Text>
            <TextInput
              className="border border-gray-300 rounded-xl px-4 py-3 text-base"
              value={feedback}
              onChangeText={setFeedback}
              placeholder="Nhập nhận xét..."
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>
        </View>

        <TouchableOpacity
          className="bg-blue-600 rounded-2xl py-4 items-center shadow"
          onPress={() => onSave(Number(grade), feedback)}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="white" /> : <Text className="text-white font-bold text-base">Lưu điểm</Text>}
        </TouchableOpacity>
      </ScrollView>
    </Modal>
  )
}

export default function AssignmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const qc = useQueryClient()
  const assignmentId = Number(id)
  const user = useAuthStore((s) => s.user)
  const isEditor = canEdit(user?.role)

  const [submitText, setSubmitText] = useState('')
  const [selectedFile, setSelectedFile] = useState<PickedSubmissionFile | null>(null)
  const [gradeTarget, setGradeTarget] = useState<AssignmentSubmission | null>(null)

  const { data: detailData, isLoading } = useQuery({
    queryKey: ['assignment-detail', assignmentId],
    queryFn: () => getAssignmentDetailApi(assignmentId),
  })

  const { data: mySubmissionData, isLoading: loadingMy } = useQuery({
    queryKey: ['my-submission', assignmentId],
    queryFn: () => getMySubmissionApi(assignmentId),
    enabled: !isEditor,
  })

  const { data: allSubmissionsData, isLoading: loadingAll } = useQuery({
    queryKey: ['all-submissions', assignmentId],
    queryFn: () => getAllSubmissionsApi(assignmentId),
    enabled: isEditor,
  })

  const pickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
        multiple: false,
      })
      if (result.canceled || !result.assets?.[0]) return

      const asset = result.assets[0]
      if (asset.size && asset.size > MAX_FILE_SIZE) {
        Alert.alert('Loi', 'File toi da 20MB')
        return
      }

      const base64 = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.Base64,
      })

      setSelectedFile({
        name: asset.name,
        mimeType: asset.mimeType,
        size: asset.size,
        base64,
      })
    } catch {
      Alert.alert('Loi', 'Khong the chon file')
    }
  }

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (submitText.trim()) {
        await submitAssignmentApi(assignmentId, { text: submitText })
      }
      if (selectedFile) {
        await submitAssignmentFileApi(assignmentId, {
          name: selectedFile.name,
          mimetype: selectedFile.mimeType,
          data: selectedFile.base64,
        })
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-submission', assignmentId] })
      setSubmitText('')
      setSelectedFile(null)
      Alert.alert('Thành công', 'Đã nộp bài tập')
    },
    onError: (err: any) => Alert.alert('Lỗi', err.response?.data?.message ?? 'Không thể nộp bài'),
  })

  const gradeMutation = useMutation({
    mutationFn: ({ submissionId, grade, feedback }: { submissionId: number; grade: number; feedback: string }) =>
      gradeSubmissionApi(assignmentId, submissionId, { grade, feedback }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['all-submissions', assignmentId] })
      setGradeTarget(null)
      Alert.alert('Thành công', 'Đã lưu điểm')
    },
    onError: (err: any) => Alert.alert('Lỗi', err.response?.data?.message ?? 'Không thể lưu điểm'),
  })

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  if (!detailData) return null
  const assignment = detailData.assignment
  const mySubmission = mySubmissionData?.submission
  const allSubmissions = allSubmissionsData?.submissions ?? []

  return (
    <ScrollView className="flex-1 bg-gray-50" contentContainerStyle={{ padding: 20 }}>
      {/* Header */}
      <View className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm mb-4">
        <View className="flex-row items-center gap-2 mb-2">
          <Text className="text-2xl">📋</Text>
          <Text className="text-xl font-bold text-gray-800 flex-1">{assignment.name}</Text>
        </View>
        {assignment.intro ? (
          <Text className="text-gray-600 text-sm mt-2 leading-5">{assignment.intro}</Text>
        ) : null}
      </View>

      {/* Meta */}
      <View className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm mb-4">
        <Text className="font-semibold text-gray-700 mb-3">Thông tin</Text>
        <View className="flex-row justify-between py-2 border-b border-gray-50">
          <Text className="text-gray-500">Điểm tối đa</Text>
          <Text className="font-medium text-gray-800">{assignment.grade} điểm</Text>
        </View>
        <View className="flex-row justify-between py-2">
          <Text className="text-gray-500">Hạn nộp</Text>
          <Text className={`font-medium ${assignment.duedate ? 'text-orange-500' : 'text-gray-800'}`}>
            {formatDate(assignment.duedate)}
          </Text>
        </View>
      </View>

      {/* Admin: edit button + submissions */}
      {isEditor ? (
        <>
          <TouchableOpacity
            className="bg-blue-600 rounded-2xl py-3 items-center shadow mb-4 flex-row justify-center gap-2"
            onPress={() => router.push(`/assignments/${assignmentId}/edit`)}
          >
            <Text className="text-white font-bold text-base">✏️  Chỉnh sửa bài tập</Text>
          </TouchableOpacity>

          <View className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <Text className="font-semibold text-gray-700 mb-3">
              Bài nộp ({allSubmissions.length})
            </Text>
            {loadingAll ? (
              <ActivityIndicator color="#2563eb" />
            ) : allSubmissions.length === 0 ? (
              <Text className="text-gray-400 text-center py-4">Chưa có học sinh nào nộp bài</Text>
            ) : (
              allSubmissions.map((sub) => {
                const st = statusLabel(sub.status)
                return (
                  <View key={sub.id} className="py-3 border-b border-gray-50">
                    <View className="flex-row items-center justify-between mb-1">
                      <Text className="font-medium text-gray-800">{sub.fullname ?? sub.username}</Text>
                      <View className={`px-2 py-0.5 rounded-full ${st.bg}`}>
                        <Text className={`text-xs font-medium ${st.color}`}>{st.label}</Text>
                      </View>
                    </View>
                    <View className="flex-row items-center justify-between">
                      <Text className="text-xs text-gray-400">{formatDate(sub.timemodified)}</Text>
                      <View className="flex-row items-center gap-3">
                        {sub.grade !== undefined && (
                          <Text className="text-sm font-bold text-blue-600">{sub.grade}/{assignment.grade}</Text>
                        )}
                        <TouchableOpacity
                          onPress={() => setGradeTarget(sub)}
                          className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-1"
                        >
                          <Text className="text-blue-600 text-xs font-medium">Chấm điểm</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                    {sub.text ? (
                      <Text className="text-xs text-gray-500 mt-1" numberOfLines={2}>{sub.text}</Text>
                    ) : null}
                    {sub.files?.length ? (
                      <Text className="text-xs text-blue-500 mt-1">{sub.files.length} file</Text>
                    ) : null}
                  </View>
                )
              })
            )}
          </View>
        </>
      ) : (
        /* Student: submit form */
        <View className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          {mySubmission && mySubmission.status === 'submitted' ? (
            <View>
              <Text className="font-semibold text-gray-700 mb-3">Bài nộp của bạn</Text>
              <View className="bg-green-50 rounded-xl p-3 mb-3">
                <View className="flex-row items-center gap-2 mb-2">
                  <View className="w-2 h-2 rounded-full bg-green-500" />
                  <Text className="text-green-700 font-medium text-sm">Đã nộp thành công</Text>
                </View>
                <Text className="text-xs text-gray-400">{formatDate(mySubmission.timemodified)}</Text>
                {mySubmission.text ? (
                  <Text className="text-sm text-gray-700 mt-2">{mySubmission.text}</Text>
                ) : null}
                <SubmissionFiles files={mySubmission.files} />
              </View>
              {mySubmission.grade !== undefined ? (
                <View className="bg-blue-50 rounded-xl p-3">
                  <Text className="text-blue-600 font-bold text-base text-center">
                    Điểm: {mySubmission.grade} / {assignment.grade}
                  </Text>
                  {mySubmission.feedback ? (
                    <Text className="text-sm text-gray-600 text-center mt-1">{mySubmission.feedback}</Text>
                  ) : null}
                </View>
              ) : (
                <Text className="text-xs text-gray-400 text-center">Chưa được chấm điểm</Text>
              )}
            </View>
          ) : (
            <View>
              <Text className="font-semibold text-gray-700 mb-3">Nộp bài</Text>
              <TextInput
                className="border border-gray-300 rounded-xl px-4 py-3 text-base mb-4"
                value={submitText}
                onChangeText={setSubmitText}
                placeholder="Nhập bài làm của bạn hoặc chọn file..."
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />
              <TouchableOpacity
                className="border border-dashed border-green-300 bg-green-50 rounded-xl p-4 mb-4"
                onPress={pickFile}
                disabled={submitMutation.isPending}
              >
                <Text className="text-green-700 font-semibold text-center">
                  {selectedFile ? 'Chọn file khác' : 'Chọn file nộp bài'}
                </Text>
                <Text className="text-xs text-green-600 text-center mt-1">
                  Hỗ trợ ảnh, PDF, Word, Excel, PowerPoint, TXT, ZIP tối đa 20MB
                </Text>
              </TouchableOpacity>
              {selectedFile ? (
                <View className="bg-gray-50 rounded-xl p-3 mb-4 border border-gray-100">
                  <View className="flex-row items-center justify-between gap-3">
                    <View className="flex-1">
                      <Text className="text-sm font-medium text-gray-800" numberOfLines={1}>{selectedFile.name}</Text>
                      <Text className="text-xs text-gray-400 mt-0.5">{selectedFile.mimeType ?? 'file'} {formatSize(selectedFile.size)}</Text>
                    </View>
                    <TouchableOpacity onPress={() => setSelectedFile(null)}>
                      <Text className="text-red-500 text-xs font-semibold">Xóa</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : null}
              <TouchableOpacity
                className="bg-green-600 rounded-2xl py-4 items-center shadow"
                onPress={() => {
                  if (!submitText.trim() && !selectedFile) { Alert.alert('Lỗi', 'Nhập nội dung hoặc chọn file nộp bài'); return }
                  submitMutation.mutate()
                }}
                disabled={submitMutation.isPending}
              >
                {submitMutation.isPending
                  ? <ActivityIndicator color="white" />
                  : <Text className="text-white font-bold text-base">Nộp bài</Text>
                }
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      <View className="h-8" />

      {gradeTarget && (
        <GradeModal
          visible={!!gradeTarget}
          submission={gradeTarget}
          maxGrade={assignment.grade}
          onSave={(grade, feedback) =>
            gradeMutation.mutate({ submissionId: gradeTarget.id, grade, feedback })
          }
          onClose={() => setGradeTarget(null)}
          loading={gradeMutation.isPending}
        />
      )}
    </ScrollView>
  )
}
