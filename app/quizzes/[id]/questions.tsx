import {
  View, Text, TouchableOpacity, ActivityIndicator, Alert,
  ScrollView, TextInput, Modal,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { getQuizDetailApi, addQuestionApi, updateQuestionApi, deleteQuestionApi } from '@/api/quiz.api'
import type { QuizQuestion } from '@/types'

type AnswerDraft = { text: string; fraction: number }

type QuestionForm = {
  name: string
  text: string
  maxmark: string
  answers: AnswerDraft[]
}

const BLANK_FORM: QuestionForm = {
  name: '',
  text: '',
  maxmark: '1',
  answers: [
    { text: '', fraction: 1 },
    { text: '', fraction: 0 },
    { text: '', fraction: 0 },
    { text: '', fraction: 0 },
  ],
}

function AnswerEditor({
  answers,
  onChange,
}: {
  answers: AnswerDraft[]
  onChange: (a: AnswerDraft[]) => void
}) {
  const setCorrect = (idx: number) => {
    onChange(answers.map((a, i) => ({ ...a, fraction: i === idx ? 1 : 0 })))
  }
  const setText = (idx: number, text: string) => {
    onChange(answers.map((a, i) => (i === idx ? { ...a, text } : a)))
  }
  const addAnswer = () => onChange([...answers, { text: '', fraction: 0 }])
  const removeAnswer = (idx: number) => {
    if (answers.length <= 2) return
    const next = answers.filter((_, i) => i !== idx)
    if (!next.some((a) => a.fraction === 1)) next[0].fraction = 1
    onChange(next)
  }

  return (
    <View className="mb-4">
      <Text className="text-sm font-medium text-gray-700 mb-2">Đáp án (chọn đáp án đúng)</Text>
      {answers.map((a, idx) => (
        <View key={idx} className="flex-row items-center mb-2 gap-2">
          <TouchableOpacity
            onPress={() => setCorrect(idx)}
            className={`w-6 h-6 rounded-full border-2 items-center justify-center ${a.fraction === 1 ? 'bg-green-500 border-green-500' : 'border-gray-300'}`}
          >
            {a.fraction === 1 && <View className="w-3 h-3 rounded-full bg-white" />}
          </TouchableOpacity>
          <TextInput
            className="flex-1 border border-gray-300 rounded-xl px-3 py-2 text-sm"
            value={a.text}
            onChangeText={(t) => setText(idx, t)}
            placeholder={`Đáp án ${idx + 1}`}
          />
          {answers.length > 2 && (
            <TouchableOpacity onPress={() => removeAnswer(idx)} className="px-2">
              <Text className="text-red-400 text-lg font-bold">×</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}
      {answers.length < 6 && (
        <TouchableOpacity
          onPress={addAnswer}
          className="flex-row items-center gap-1 mt-1"
        >
          <Text className="text-blue-500 text-sm">+ Thêm đáp án</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

function QuestionModal({
  visible,
  initial,
  title,
  onSave,
  onClose,
  loading,
}: {
  visible: boolean
  initial: QuestionForm
  title: string
  onSave: (f: QuestionForm) => void
  onClose: () => void
  loading: boolean
}) {
  const [form, setForm] = useState<QuestionForm>(initial)

  const set = (key: keyof QuestionForm, val: any) => setForm((prev) => ({ ...prev, [key]: val }))

  const handleSave = () => {
    if (!form.name.trim()) { Alert.alert('Lỗi', 'Nhập tên câu hỏi'); return }
    if (!form.text.trim()) { Alert.alert('Lỗi', 'Nhập nội dung câu hỏi'); return }
    if (form.answers.some((a) => !a.text.trim())) { Alert.alert('Lỗi', 'Điền đầy đủ các đáp án'); return }
    if (!form.answers.some((a) => a.fraction === 1)) { Alert.alert('Lỗi', 'Chọn đáp án đúng'); return }
    onSave(form)
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <ScrollView className="flex-1 bg-gray-50" contentContainerStyle={{ padding: 20 }}>
        <View className="flex-row items-center justify-between mb-5">
          <Text className="text-lg font-bold text-gray-800">{title}</Text>
          <TouchableOpacity onPress={onClose}>
            <Text className="text-gray-500 text-base">Hủy</Text>
          </TouchableOpacity>
        </View>

        <View className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm mb-4">
          <View className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-1">Tên câu hỏi *</Text>
            <TextInput
              className="border border-gray-300 rounded-xl px-4 py-3 text-base"
              value={form.name}
              onChangeText={(v) => set('name', v)}
              placeholder="VD: Câu 1"
            />
          </View>

          <View className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-1">Nội dung câu hỏi *</Text>
            <TextInput
              className="border border-gray-300 rounded-xl px-4 py-3 text-base"
              value={form.text}
              onChangeText={(v) => set('text', v)}
              placeholder="Nhập câu hỏi"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          <View className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-1">Điểm câu hỏi</Text>
            <TextInput
              className="border border-gray-300 rounded-xl px-4 py-3 text-base w-32"
              value={form.maxmark}
              onChangeText={(v) => set('maxmark', v)}
              keyboardType="numeric"
              placeholder="1"
            />
          </View>

          <AnswerEditor answers={form.answers} onChange={(a) => set('answers', a)} />
        </View>

        <TouchableOpacity
          className="bg-blue-600 rounded-2xl py-4 items-center shadow"
          onPress={handleSave}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="white" />
            : <Text className="text-white font-bold text-base">Lưu câu hỏi</Text>
          }
        </TouchableOpacity>
      </ScrollView>
    </Modal>
  )
}

function questionToForm(q: QuizQuestion): QuestionForm {
  return {
    name: q.question.name,
    text: q.question.text,
    maxmark: String(q.maxmark),
    answers: q.question.answers.length > 0
      ? q.question.answers.map((a) => ({
          text: a.text,
          fraction: (a as any).fraction ?? 0,
        }))
      : BLANK_FORM.answers,
  }
}

export default function QuestionsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const qc = useQueryClient()
  const quizId = Number(id)

  const [addVisible, setAddVisible] = useState(false)
  const [editTarget, setEditTarget] = useState<QuizQuestion | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['quiz-detail', quizId],
    queryFn: () => getQuizDetailApi(quizId),
  })

  const addMutation = useMutation({
    mutationFn: (f: QuestionForm) =>
      addQuestionApi(quizId, {
        name: f.name,
        text: f.text,
        type: 'multichoice',
        maxmark: Number(f.maxmark) || 1,
        answers: f.answers,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quiz-detail', quizId] })
      setAddVisible(false)
    },
    onError: (err: any) => Alert.alert('Lỗi', err.response?.data?.message ?? 'Không thể thêm câu hỏi'),
  })

  const editMutation = useMutation({
    mutationFn: ({ questionId, f }: { questionId: number; f: QuestionForm }) =>
      updateQuestionApi(quizId, questionId, {
        name: f.name,
        text: f.text,
        maxmark: Number(f.maxmark) || 1,
        answers: f.answers,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quiz-detail', quizId] })
      setEditTarget(null)
    },
    onError: (err: any) => Alert.alert('Lỗi', err.response?.data?.message ?? 'Không thể cập nhật câu hỏi'),
  })

  const deleteMutation = useMutation({
    mutationFn: (questionId: number) => deleteQuestionApi(quizId, questionId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['quiz-detail', quizId] }),
    onError: (err: any) => Alert.alert('Lỗi', err.response?.data?.message ?? 'Không thể xóa câu hỏi'),
  })

  const handleDelete = (q: QuizQuestion) => {
    Alert.alert('Xóa câu hỏi', `Xóa "${q.question.name}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => deleteMutation.mutate(q.question.id),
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

  const questions = data?.questions ?? []

  return (
    <View className="flex-1 bg-gray-50">
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-lg font-bold text-gray-800">
            Câu hỏi ({questions.length})
          </Text>
          <Text className="text-sm text-blue-600">{data?.quiz.name}</Text>
        </View>

        {questions.length === 0 ? (
          <View className="bg-white rounded-2xl p-8 items-center border border-gray-100">
            <Text className="text-gray-400 text-center">Chưa có câu hỏi nào{'\n'}Nhấn "Thêm câu hỏi" để bắt đầu</Text>
          </View>
        ) : (
          questions.map((q, idx) => (
            <View key={q.question.id} className="bg-white rounded-2xl p-4 mb-3 border border-gray-100 shadow-sm">
              <View className="flex-row items-start justify-between mb-2">
                <View className="w-7 h-7 rounded-full bg-blue-100 items-center justify-center mr-2 mt-0.5">
                  <Text className="text-xs font-bold text-blue-600">{idx + 1}</Text>
                </View>
                <View className="flex-1">
                  <Text className="font-semibold text-gray-800 text-sm">{q.question.name}</Text>
                  <Text className="text-gray-600 text-sm mt-1" numberOfLines={2}>{q.question.text}</Text>
                </View>
                <View className="ml-2 items-end">
                  <Text className="text-xs text-blue-500 font-medium">{q.maxmark} điểm</Text>
                </View>
              </View>

              <View className="mt-2 mb-3">
                {q.question.answers.map((a, ai) => {
                  const isCorrect = (a as any).fraction === 1
                  return (
                    <View key={a.id} className={`flex-row items-center py-1 px-2 rounded-lg mb-1 ${isCorrect ? 'bg-green-50' : 'bg-gray-50'}`}>
                      <View className={`w-3 h-3 rounded-full mr-2 ${isCorrect ? 'bg-green-500' : 'bg-gray-300'}`} />
                      <Text className={`text-xs flex-1 ${isCorrect ? 'text-green-700 font-medium' : 'text-gray-500'}`}>{a.text}</Text>
                    </View>
                  )
                })}
              </View>

              <View className="flex-row gap-2 pt-2 border-t border-gray-100">
                <TouchableOpacity
                  className="flex-1 flex-row items-center justify-center bg-blue-50 border border-blue-200 rounded-xl py-2 gap-1"
                  onPress={() => setEditTarget(q)}
                >
                  <Text className="text-blue-600 text-sm font-medium">✏️  Sửa</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 flex-row items-center justify-center bg-red-50 border border-red-200 rounded-xl py-2 gap-1"
                  onPress={() => handleDelete(q)}
                  disabled={deleteMutation.isPending}
                >
                  <Text className="text-red-500 text-sm font-medium">🗑️  Xóa</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <View className="absolute bottom-6 left-4 right-4">
        <TouchableOpacity
          className="bg-blue-600 rounded-2xl py-4 items-center shadow-lg flex-row justify-center gap-2"
          onPress={() => setAddVisible(true)}
        >
          <Text className="text-white text-lg font-bold">+</Text>
          <Text className="text-white font-bold text-base">Thêm câu hỏi</Text>
        </TouchableOpacity>
      </View>

      <QuestionModal
        visible={addVisible}
        initial={BLANK_FORM}
        title="Thêm câu hỏi mới"
        onSave={(f) => addMutation.mutate(f)}
        onClose={() => setAddVisible(false)}
        loading={addMutation.isPending}
      />

      {editTarget && (
        <QuestionModal
          visible={!!editTarget}
          initial={questionToForm(editTarget)}
          title="Chỉnh sửa câu hỏi"
          onSave={(f) => editMutation.mutate({ questionId: editTarget.question.id, f })}
          onClose={() => setEditTarget(null)}
          loading={editMutation.isPending}
        />
      )}
    </View>
  )
}
