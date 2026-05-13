import { View, Text, TouchableOpacity } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'

export default function ResultScreen() {
  const { id, grade, maxGrade, sumgrades } = useLocalSearchParams<{
    id: string; grade: string; maxGrade: string; sumgrades: string
  }>()
  const router = useRouter()

  const g = Number(grade)
  const max = Number(maxGrade)
  const percent = max > 0 ? Math.round((g / max) * 100) : 0
  const passed = percent >= 50

  return (
    <View className="flex-1 bg-gray-50 items-center justify-center px-6">
      <View className="bg-white rounded-3xl p-8 w-full shadow-sm border border-gray-100 items-center">
        <Text className="text-6xl mb-4">{passed ? '🎉' : '📝'}</Text>
        <Text className="text-2xl font-bold text-gray-800 mb-1">
          {passed ? 'Xuất sắc!' : 'Chưa đạt'}
        </Text>
        <Text className="text-gray-500 mb-6">Kết quả bài thi của bạn</Text>

        <View className="bg-blue-50 rounded-2xl px-8 py-5 items-center mb-4 w-full">
          <Text className="text-5xl font-bold text-blue-600">{g}</Text>
          <Text className="text-gray-500 mt-1">/ {max} điểm</Text>
        </View>

        <View className="w-full h-3 bg-gray-100 rounded-full overflow-hidden mb-2">
          <View
            className={`h-full rounded-full ${passed ? 'bg-green-500' : 'bg-orange-400'}`}
            style={{ width: `${percent}%` }}
          />
        </View>
        <Text className="text-gray-500 text-sm">{percent}% hoàn thành</Text>
      </View>

      <TouchableOpacity
        className="bg-blue-600 rounded-2xl py-4 px-8 mt-6 w-full items-center"
        onPress={() => router.back()}
      >
        <Text className="text-white font-bold text-base">Quay lại</Text>
      </TouchableOpacity>

      <TouchableOpacity
        className="mt-3 py-3 w-full items-center"
        onPress={() => router.replace('/(tabs)')}
      >
        <Text className="text-gray-500">Về trang chủ</Text>
      </TouchableOpacity>
    </View>
  )
}
