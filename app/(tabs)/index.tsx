import { View, Text, FlatList, TouchableOpacity, Image, ActivityIndicator, RefreshControl } from 'react-native'
import { useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { getCoursesApi } from '@/api/courses.api'
import type { Course } from '@/types'

function CourseCard({ course, onPress }: { course: Course; onPress: () => void }) {
  return (
    <TouchableOpacity
      className="bg-white rounded-2xl mb-4 overflow-hidden shadow-sm border border-gray-100"
      onPress={onPress}
      activeOpacity={0.85}
    >
      {course.image_url ? (
        <Image source={{ uri: course.image_url }} className="w-full h-40" resizeMode="cover" />
      ) : (
        <View className="w-full h-40 bg-blue-100 items-center justify-center">
          <Text className="text-4xl">📖</Text>
        </View>
      )}
      <View className="p-4">
        <Text className="text-xs text-blue-600 font-medium mb-1">{course.category_name}</Text>
        <Text className="text-base font-bold text-gray-800" numberOfLines={2}>{course.fullname}</Text>
        {course.summary ? (
          <Text className="text-sm text-gray-500 mt-1" numberOfLines={2}>{course.summary}</Text>
        ) : null}
      </View>
    </TouchableOpacity>
  )
}

export default function CoursesScreen() {
  const router = useRouter()
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['courses'],
    queryFn: getCoursesApi,
  })

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
        <Text className="text-gray-500 mt-3">Đang tải khóa học...</Text>
      </View>
    )
  }

  if (isError) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 px-6">
        <Text className="text-4xl mb-4">⚠️</Text>
        <Text className="text-gray-700 text-center mb-4">Không thể tải dữ liệu</Text>
        <TouchableOpacity className="bg-blue-600 px-6 py-3 rounded-xl" onPress={() => refetch()}>
          <Text className="text-white font-medium">Thử lại</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const courses = data?.courses ?? []

  return (
    <View className="flex-1 bg-gray-50">
      <FlatList
        data={courses}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <CourseCard
            course={item}
            onPress={() => router.push(`/courses/${item.id}`)}
          />
        )}
        ListEmptyComponent={
          <View className="items-center justify-center py-16">
            <Text className="text-4xl mb-4">🎓</Text>
            <Text className="text-gray-500">Bạn chưa đăng ký khóa học nào</Text>
          </View>
        }
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={['#2563eb']} />
        }
      />
    </View>
  )
}
