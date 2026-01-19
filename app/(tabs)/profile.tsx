import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { ROUTES } from '../../src/navigation';

export default function ProfileScreen() {
  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => router.push(ROUTES.WELCOME),
        },
      ]
    );
  };

  return (
    <View className="flex-1 bg-white px-6 py-8">
      <Text className="text-3xl font-bold text-gray-900 mb-6">
        Profile
      </Text>

      <View className="items-center mb-8">
        <View className="w-24 h-24 rounded-full bg-blue-500 items-center justify-center mb-4">
          <Text className="text-4xl">👤</Text>
        </View>
        <Text className="text-xl font-semibold text-gray-900">
          John Doe
        </Text>
        <Text className="text-gray-600">
          john.doe@example.com
        </Text>
      </View>

      <View className="gap-4">
        <TouchableOpacity className="bg-gray-100 rounded-lg p-4">
          <Text className="text-gray-900 font-medium">
            Edit Profile
          </Text>
        </TouchableOpacity>

        <TouchableOpacity className="bg-gray-100 rounded-lg p-4">
          <Text className="text-gray-900 font-medium">
            Settings
          </Text>
        </TouchableOpacity>

        <TouchableOpacity className="bg-gray-100 rounded-lg p-4">
          <Text className="text-gray-900 font-medium">
            Help & Support
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="bg-red-500 rounded-lg p-4 mt-4"
          onPress={handleLogout}
        >
          <Text className="text-white font-semibold text-center">
            Logout
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
