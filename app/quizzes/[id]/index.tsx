import { View, Text, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { getQuizDetailApi, startAttemptApi, getAttemptsApi } from '@/api/quiz.api'
import { useAuthStore } from '@/stores/auth.store'
import type { QuizAttempt } from '@/types'

function canEdit(role: string | undefined) {
  return ['admin', 'manager', 'editingteacher', 'teacher'].includes(role ?? '')
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const h = Math.floor(m / 60)
  if (h > 0) return `${h} giờ ${m % 60} phút`
  return `${m} phút`
}

function formatDate(ts: number): string {
  if (!ts) return '—'
  return new Date(ts * 1000).toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function AttemptRow({ attempt, maxGrade }: { attempt: QuizAttempt; maxGrade: number }) {
  const score = attempt.grade ?? attempt.sumgrades ?? 0
  const percent = maxGrade > 0 ? Math.round((score / maxGrade) * 100) : 0
  const passed = percent >= 50
  const finished = attempt.state === 'finished'

  return (
    <View className="flex-row items-center py-3 border-b border-gray-50">
      <View className="w-8 h-8 rounded-full bg-blue-100 items-center justify-center mr-3">
        <Text className="text-xs font-bold text-blue-600">{attempt.attempt_number}</Text>
      </View>
      <View className="flex-1">
        <Text className="text-xs text-gray-400">{formatDate(attempt.timefinish)}</Text>
        {!finished && (
          <Text className="text-xs text-orange-500 font-medium">Chưa nộp</Text>
        )}
      </View>
      {finished ? (
        <View className="items-end">
          <Text className={`font-bold text-base ${passed ? 'text-green-600' : 'text-red-500'}`}>
            {score} / {maxGrade}
          </Text>
          <Text className="text-xs text-gray-400">{percent}%</Text>
        </View>
      ) : (
        <Text className="text-xs text-gray-400 italic">—</Text>
      )}
    </View>
  )
}

export default function QuizIntroScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const quizId = Number(id)
  const [starting, setStarting] = useState(false)
  const user = useAuthStore((s) => s.user)
  const isEditor = canEdit(user?.role)

  const { data, isLoading } = useQuery({
    queryKey: ['quiz-detail', quizId],
    queryFn: () => getQuizDetailApi(quizId),
  })

  const { data: attemptsData, isLoading: loadingAttempts } = useQuery({
    queryKey: ['quiz-attempts', quizId],
    queryFn: () => getAttemptsApi(quizId),
    enabled: !isEditor,
  })

  const handleStart = async () => {
    setStarting(true)
    try {
      const res = await startAttemptApi(quizId)
      router.push(`/quizzes/${quizId}/attempt?attemptId=${res.attemptid}&timelimit=${res.timelimit}`)
    } catch (err: any) {
      const code = err.response?.data?.code
      if (code === 'already_started') {
        const attemptId = err.response?.data?.attemptid
        router.push(`/quizzes/${quizId}/attempt?attemptId=${attemptId}&timelimit=${data?.quiz.timelimit ?? 0}`)
      } else {
        Alert.alert('Lỗi', err.response?.data?.message ?? 'Không thể bắt đầu bài thi')
      }
    } finally {
      setStarting(false)
    }
  }

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  if (!data) return null
  const { quiz, total_questions } = data
  const attempts = attemptsData?.attempts ?? []
  const finishedAttempts = attempts.filter((a) => a.state === 'finished')

  return (
    <ScrollView className="flex-1 bg-gray-50" contentContainerStyle={{ padding: 20 }}>
      {/* Quiz info */}
      <View className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-4">
        <Text className="text-xl font-bold text-gray-800 mb-1">{quiz.name}</Text>
        {quiz.intro ? <Text className="text-gray-500 text-sm mt-1">{quiz.intro}</Text> : null}
      </View>

      <View className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-6">
        <Text className="font-semibold text-gray-700 mb-3">Thông tin bài thi</Text>

        <View className="flex-row justify-between py-2 border-b border-gray-50">
          <Text className="text-gray-500">Số câu hỏi</Text>
          <Text className="font-medium text-gray-800">{total_questions} câu</Text>
        </View>
        <View className="flex-row justify-between py-2 border-b border-gray-50">
          <Text className="text-gray-500">Điểm tối đa</Text>
          <Text className="font-medium text-gray-800">{quiz.grade} điểm</Text>
        </View>
        {quiz.timelimit > 0 && (
          <View className="flex-row justify-between py-2 border-b border-gray-50">
            <Text className="text-gray-500">Thời gian</Text>
            <Text className="font-medium text-orange-500">{formatTime(quiz.timelimit)}</Text>
          </View>
        )}
        <View className="flex-row justify-between py-2">
          <Text className="text-gray-500">Số lần làm</Text>
          <Text className="font-medium text-gray-800">
            {quiz.maxattempts === 0 ? 'Không giới hạn' : `${quiz.maxattempts} lần`}
          </Text>
        </View>
      </View>

      {/* Attempt history — student only */}
      {!isEditor && (
        <View className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-6">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="font-semibold text-gray-700">Lịch sử làm bài</Text>
            {finishedAttempts.length > 0 && (
              <Text className="text-xs text-gray-400">{finishedAttempts.length} lần</Text>
            )}
          </View>

          {loadingAttempts ? (
            <ActivityIndicator color="#2563eb" style={{ paddingVertical: 12 }} />
          ) : attempts.length === 0 ? (
            <Text className="text-gray-400 text-sm text-center py-4">Bạn chưa làm bài lần nào</Text>
          ) : (
            attempts.map((attempt) => (
              <AttemptRow key={attempt.id} attempt={attempt} maxGrade={quiz.grade} />
            ))
          )}

          {finishedAttempts.length > 0 && (
            <View className="mt-3 pt-3 border-t border-gray-100 flex-row justify-between">
              <Text className="text-sm text-gray-500">Điểm cao nhất</Text>
              <Text className="text-sm font-bold text-blue-600">
                {Math.max(...finishedAttempts.map((a) => a.grade ?? a.sumgrades ?? 0))} / {quiz.grade}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Action button */}
      {isEditor ? (
        <TouchableOpacity
          className="bg-blue-600 rounded-2xl py-4 items-center shadow"
          onPress={() => router.push(`/quizzes/${quizId}/edit`)}
        >
          <Text className="text-white font-bold text-lg">✏️  Chỉnh sửa bài kiểm tra</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          className="bg-blue-600 rounded-2xl py-4 items-center shadow"
          onPress={handleStart}
          disabled={starting}
        >
          {starting
            ? <ActivityIndicator color="white" />
            : <Text className="text-white font-bold text-lg">Bắt đầu làm bài</Text>
          }
        </TouchableOpacity>
      )}
    </ScrollView>
  )
}
