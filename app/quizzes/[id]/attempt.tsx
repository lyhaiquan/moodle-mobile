import { useEffect, useRef, useState } from 'react'
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { getAttemptApi, submitAttemptApi } from '@/api/quiz.api'
import type { QuizQuestion } from '@/types'

function Timer({ seconds }: { seconds: number }) {
  const [remaining, setRemaining] = useState(seconds)

  useEffect(() => {
    if (seconds <= 0) return
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) { clearInterval(interval); return 0 }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [seconds])

  if (seconds <= 0) return null

  const m = Math.floor(remaining / 60)
  const s = remaining % 60
  const isUrgent = remaining < 60

  return (
    <View className={`px-3 py-1 rounded-full ${isUrgent ? 'bg-red-100' : 'bg-blue-100'}`}>
      <Text className={`font-mono font-bold text-sm ${isUrgent ? 'text-red-600' : 'text-blue-600'}`}>
        {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
      </Text>
    </View>
  )
}

export default function AttemptScreen() {
  const { id, attemptId, timelimit } = useLocalSearchParams<{ id: string; attemptId: string; timelimit: string }>()
  const router = useRouter()
  const quizId = Number(id)
  const aId = Number(attemptId)
  const timeLimitSec = Number(timelimit ?? 0)

  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [currentPage, setCurrentPage] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['attempt', quizId, aId],
    queryFn: () => getAttemptApi(quizId, aId),
  })

  const questions: QuizQuestion[] = data?.questions ?? []
  const pages = [...new Set(questions.map((q) => q.page))].sort((a, b) => a - b)
  const currentPageNum = pages[currentPage] ?? 0
  const pageQuestions = questions.filter((q) => q.page === currentPageNum)
  const isLastPage = currentPage === pages.length - 1

  const handleSelect = (slot: number, answerId: number) => {
    setAnswers((prev) => ({ ...prev, [String(slot)]: answerId }))
  }

  const handleSubmit = () => {
    const unanswered = questions.filter((q) => answers[String(q.slot)] === undefined)
    if (unanswered.length > 0) {
      Alert.alert(
        'Còn câu chưa trả lời',
        `Bạn còn ${unanswered.length} câu chưa trả lời. Vẫn nộp bài?`,
        [
          { text: 'Quay lại', style: 'cancel' },
          { text: 'Nộp bài', style: 'destructive', onPress: doSubmit },
        ],
      )
    } else {
      Alert.alert('Xác nhận', 'Bạn chắc chắn muốn nộp bài?', [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Nộp bài', onPress: doSubmit },
      ])
    }
  }

  const doSubmit = async () => {
    setSubmitting(true)
    try {
      const result = await submitAttemptApi(quizId, aId, answers)
      router.replace(`/quizzes/${quizId}/result?grade=${result.grade}&maxGrade=${result.max_grade}&sumgrades=${result.sumgrades}`)
    } catch (err: any) {
      Alert.alert('Lỗi', err.response?.data?.message ?? 'Không thể nộp bài')
    } finally {
      setSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
        <Text className="text-gray-500 mt-3">Đang tải bài thi...</Text>
      </View>
    )
  }

  return (
    <View className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="bg-white px-4 py-3 flex-row items-center justify-between border-b border-gray-100">
        <Text className="text-sm text-gray-500">
          Trang {currentPage + 1}/{pages.length} · {Object.keys(answers).length}/{questions.length} câu
        </Text>
        <Timer seconds={timeLimitSec} />
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ padding: 16 }}>
        {pageQuestions.map((q, idx) => (
          <View key={q.slot} className="bg-white rounded-2xl p-5 mb-4 border border-gray-100 shadow-sm">
            <Text className="text-xs text-gray-400 mb-1">Câu {q.slot}</Text>
            <Text className="text-base font-medium text-gray-800 mb-4">{q.question.text}</Text>

            {q.question.answers.map((a) => {
              const selected = answers[String(q.slot)] === a.id
              return (
                <TouchableOpacity
                  key={a.id}
                  className={`flex-row items-center p-3 rounded-xl mb-2 border ${
                    selected ? 'bg-blue-50 border-blue-400' : 'bg-gray-50 border-gray-200'
                  }`}
                  onPress={() => handleSelect(q.slot, a.id)}
                  activeOpacity={0.7}
                >
                  <View className={`w-5 h-5 rounded-full border-2 mr-3 items-center justify-center ${
                    selected ? 'border-blue-600 bg-blue-600' : 'border-gray-300'
                  }`}>
                    {selected && <View className="w-2 h-2 rounded-full bg-white" />}
                  </View>
                  <Text className={`flex-1 text-sm ${selected ? 'text-blue-700 font-medium' : 'text-gray-700'}`}>
                    {a.text}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
        ))}
      </ScrollView>

      {/* Navigation */}
      <View className="bg-white px-4 py-3 flex-row gap-3 border-t border-gray-100">
        {currentPage > 0 && (
          <TouchableOpacity
            className="flex-1 border border-gray-300 rounded-xl py-3 items-center"
            onPress={() => setCurrentPage((p) => p - 1)}
          >
            <Text className="text-gray-600 font-medium">← Trước</Text>
          </TouchableOpacity>
        )}

        {!isLastPage ? (
          <TouchableOpacity
            className="flex-1 bg-blue-600 rounded-xl py-3 items-center"
            onPress={() => setCurrentPage((p) => p + 1)}
          >
            <Text className="text-white font-medium">Tiếp →</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            className="flex-1 bg-green-600 rounded-xl py-3 items-center"
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting
              ? <ActivityIndicator color="white" />
              : <Text className="text-white font-bold">Nộp bài</Text>
            }
          </TouchableOpacity>
        )}
      </View>
    </View>
  )
}
