import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { ROUTES } from '../../src/navigation';

export default function HomeScreen() {
  return (
    <ScrollView className="flex-1 bg-white">
      <View className="px-6 py-8">
        <Text className="text-3xl font-bold text-gray-900 mb-2">
          Home
        </Text>
        <Text className="text-gray-600 mb-6">
          Welcome to your app!
        </Text>

        <TouchableOpacity
          className="bg-blue-500 rounded-lg py-4 px-6 mb-6"
          onPress={() => router.push(ROUTES.PRODUCTS)}
        >
          <Text className="text-white font-semibold text-center text-lg">
            View Products 🛍️
          </Text>
        </TouchableOpacity>

        {/* Example cards */}
        <View className="bg-blue-50 rounded-xl p-6 mb-4">
          <Text className="text-xl font-semibold text-blue-900 mb-2">
            🎯 Quick Start
          </Text>
          <Text className="text-blue-700">
            Start building your features in the modules folder
          </Text>
        </View>

        <View className="bg-green-50 rounded-xl p-6 mb-4">
          <Text className="text-xl font-semibold text-green-900 mb-2">
            📁 Modular Structure
          </Text>
          <Text className="text-green-700">
            Organized by features for easy scaling
          </Text>
        </View>

        <View className="bg-purple-50 rounded-xl p-6">
          <Text className="text-xl font-semibold text-purple-900 mb-2">
            🎨 Styled with NativeWind
          </Text>
          <Text className="text-purple-700">
            Use Tailwind classes for styling
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
