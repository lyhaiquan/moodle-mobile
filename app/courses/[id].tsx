import {
  View, Text, TouchableOpacity, ActivityIndicator, ScrollView, Alert,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { getCourseDetailApi } from '@/api/courses.api'
import { getQuizzesApi, deleteQuizApi } from '@/api/quiz.api'
import { getAssignmentsApi, deleteAssignmentApi } from '@/api/assignment.api'
import { useAuthStore } from '@/stores/auth.store'

function canEdit(role: string | undefined) {
  return ['admin', 'manager', 'editingteacher', 'teacher'].includes(role ?? '')
}

type Tab = 'quiz' | 'assignment'

export default function CourseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const qc = useQueryClient()
  const courseId = Number(id)
  const user = useAuthStore((s) => s.user)
  const isEditor = canEdit(user?.role)
  const [tab, setTab] = useState<Tab>('quiz')

  const { data: detail, isLoading: loadingDetail } = useQuery({
    queryKey: ['course-detail', courseId],
    queryFn: () => getCourseDetailApi(courseId),
  })

  const { data: quizData, isLoading: loadingQuizzes } = useQuery({
    queryKey: ['quizzes', courseId],
    queryFn: () => getQuizzesApi(courseId),
    enabled: tab === 'quiz',
  })

  const { data: assignmentData, isLoading: loadingAssignments } = useQuery({
    queryKey: ['assignments', courseId],
    queryFn: () => getAssignmentsApi(courseId),
    enabled: tab === 'assignment',
  })

  const deleteQuizMutation = useMutation({
    mutationFn: deleteQuizApi,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['quizzes', courseId] }),
    onError: (err: any) => Alert.alert('Lỗi', err.response?.data?.message ?? 'Không thể xóa'),
  })

  const deleteAssignmentMutation = useMutation({
    mutationFn: deleteAssignmentApi,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assignments', courseId] }),
    onError: (err: any) => Alert.alert('Lỗi', err.response?.data?.message ?? 'Không thể xóa'),
  })

  const handleDeleteQuiz = (quizId: number, name: string) => {
    Alert.alert('Xóa bài kiểm tra', `Bạn chắc chắn muốn xóa "${name}"?`, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => deleteQuizMutation.mutate(quizId) },
    ])
  }

  const handleDeleteAssignment = (assignmentId: number, name: string) => {
    Alert.alert('Xóa bài tập', `Bạn chắc chắn muốn xóa "${name}"?`, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => deleteAssignmentMutation.mutate(assignmentId) },
    ])
  }

  if (loadingDetail) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  const quizzes = quizData?.quizzes ?? []
  const assignments = assignmentData?.assignments ?? []

  return (
    <ScrollView className="flex-1 bg-gray-50">
      {/* Course header */}
      <View className="bg-blue-600 px-6 py-8">
        <Text className="text-white text-xl font-bold">{detail?.fullname ?? 'Khóa học'}</Text>
        {detail?.summary ? (
          <Text className="text-blue-100 text-sm mt-2" numberOfLines={3}>{detail.summary}</Text>
        ) : null}
      </View>

      {/* Tabs */}
      <View className="flex-row bg-white border-b border-gray-200 px-4">
        <TouchableOpacity
          onPress={() => setTab('quiz')}
          className={`flex-1 py-3 items-center border-b-2 ${tab === 'quiz' ? 'border-blue-600' : 'border-transparent'}`}
        >
          <Text className={`font-semibold text-sm ${tab === 'quiz' ? 'text-blue-600' : 'text-gray-500'}`}>
            Kiểm tra {quizData ? `(${quizzes.length})` : ''}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setTab('assignment')}
          className={`flex-1 py-3 items-center border-b-2 ${tab === 'assignment' ? 'border-green-600' : 'border-transparent'}`}
        >
          <Text className={`font-semibold text-sm ${tab === 'assignment' ? 'text-green-600' : 'text-gray-500'}`}>
            Bài tập {assignmentData ? `(${assignments.length})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      <View className="px-4 pt-4">
        {/* Add button for admin/teacher */}
        {isEditor && (
          <TouchableOpacity
            className={`rounded-2xl py-3 items-center shadow mb-4 flex-row justify-center gap-2 ${tab === 'quiz' ? 'bg-blue-600' : 'bg-green-600'}`}
            onPress={() =>
              tab === 'quiz'
                ? router.push(`/quizzes/create?courseId=${courseId}`)
                : router.push(`/assignments/create?courseId=${courseId}`)
            }
          >
            <Text className="text-white text-lg font-bold">+</Text>
            <Text className="text-white font-bold text-base">
              {tab === 'quiz' ? 'Thêm bài kiểm tra' : 'Thêm bài tập'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Quiz tab */}
        {tab === 'quiz' && (
          loadingQuizzes ? (
            <ActivityIndicator color="#2563eb" />
          ) : quizzes.length === 0 ? (
            <View className="bg-white rounded-2xl p-6 items-center border border-gray-100">
              <Text className="text-gray-400">Không có bài kiểm tra nào</Text>
            </View>
          ) : (
            quizzes.map((quiz) => (
              <View
                key={quiz.id}
                className="bg-white rounded-2xl p-4 mb-3 border border-gray-100 shadow-sm"
              >
                <TouchableOpacity
                  onPress={() => router.push(`/quizzes/${quiz.id}`)}
                  activeOpacity={0.85}
                >
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1 mr-3">
                      <Text className="font-semibold text-gray-800" numberOfLines={2}>{quiz.name}</Text>
                      {quiz.intro ? (
                        <Text className="text-sm text-gray-500 mt-1" numberOfLines={1}>{quiz.intro}</Text>
                      ) : null}
                      <View className="flex-row mt-2 gap-3">
                        <Text className="text-xs text-blue-600">📊 {quiz.grade} điểm</Text>
                        {quiz.timelimit > 0 && (
                          <Text className="text-xs text-orange-500">⏱ {Math.floor(quiz.timelimit / 60)} phút</Text>
                        )}
                        {quiz.maxattempts > 0 && (
                          <Text className="text-xs text-gray-400">🔁 {quiz.maxattempts} lần</Text>
                        )}
                      </View>
                    </View>
                    <Text className="text-2xl">📝</Text>
                  </View>
                </TouchableOpacity>

                {isEditor && (
                  <View className="flex-row gap-2 mt-3 pt-3 border-t border-gray-100">
                    <TouchableOpacity
                      className="flex-1 flex-row items-center justify-center bg-blue-50 border border-blue-200 rounded-xl py-2 gap-1"
                      onPress={() => router.push(`/quizzes/${quiz.id}/edit`)}
                    >
                      <Text className="text-blue-600 text-sm font-medium">✏️  Chỉnh sửa</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      className="flex-1 flex-row items-center justify-center bg-red-50 border border-red-200 rounded-xl py-2 gap-1"
                      onPress={() => handleDeleteQuiz(quiz.id, quiz.name)}
                      disabled={deleteQuizMutation.isPending}
                    >
                      <Text className="text-red-500 text-sm font-medium">🗑️  Xóa</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))
          )
        )}

        {/* Assignment tab */}
        {tab === 'assignment' && (
          loadingAssignments ? (
            <ActivityIndicator color="#16a34a" />
          ) : assignments.length === 0 ? (
            <View className="bg-white rounded-2xl p-6 items-center border border-gray-100">
              <Text className="text-gray-400">Không có bài tập nào</Text>
            </View>
          ) : (
            assignments.map((assignment) => {
              const isOverdue = assignment.duedate > 0 && assignment.duedate < Date.now() / 1000
              return (
                <View
                  key={assignment.id}
                  className="bg-white rounded-2xl p-4 mb-3 border border-gray-100 shadow-sm"
                >
                  <TouchableOpacity
                    onPress={() => router.push(`/assignments/${assignment.id}`)}
                    activeOpacity={0.85}
                  >
                    <View className="flex-row items-start justify-between">
                      <View className="flex-1 mr-3">
                        <Text className="font-semibold text-gray-800" numberOfLines={2}>{assignment.name}</Text>
                        {assignment.intro ? (
                          <Text className="text-sm text-gray-500 mt-1" numberOfLines={2}>{assignment.intro}</Text>
                        ) : null}
                        <View className="flex-row mt-2 gap-3 flex-wrap">
                          <Text className="text-xs text-green-600">📊 {assignment.grade} điểm</Text>
                          {assignment.duedate > 0 && (
                            <Text className={`text-xs ${isOverdue ? 'text-red-500' : 'text-orange-500'}`}>
                              ⏰ {isOverdue ? 'Hết hạn' : 'Hạn: '}{new Date(assignment.duedate * 1000).toLocaleDateString('vi-VN')}
                            </Text>
                          )}
                        </View>
                      </View>
                      <Text className="text-2xl">📋</Text>
                    </View>
                  </TouchableOpacity>

                  {isEditor && (
                    <View className="flex-row gap-2 mt-3 pt-3 border-t border-gray-100">
                      <TouchableOpacity
                        className="flex-1 flex-row items-center justify-center bg-green-50 border border-green-200 rounded-xl py-2 gap-1"
                        onPress={() => router.push(`/assignments/${assignment.id}/edit`)}
                      >
                        <Text className="text-green-600 text-sm font-medium">✏️  Chỉnh sửa</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        className="flex-1 flex-row items-center justify-center bg-red-50 border border-red-200 rounded-xl py-2 gap-1"
                        onPress={() => handleDeleteAssignment(assignment.id, assignment.name)}
                        disabled={deleteAssignmentMutation.isPending}
                      >
                        <Text className="text-red-500 text-sm font-medium">🗑️  Xóa</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )
            })
          )
        )}
      </View>

      <View className="h-8" />
    </ScrollView>
  )
}
