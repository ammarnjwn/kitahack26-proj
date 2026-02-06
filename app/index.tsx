// import { View, Text, TouchableOpacity } from 'react-native';
// import { router } from 'expo-router';
// import { ROUTES } from '../src/navigation';

// export default function WelcomeScreen() {
//   return (
//     <View className="flex-1 items-center justify-center bg-white px-6">
//       <Text className="text-4xl font-bold text-gray-900 mb-4">
//         Welcome! 👋
//       </Text>
//       <Text className="text-lg text-gray-600 text-center mb-8">
//         Get started with KitaHack26
//       </Text>

//       <TouchableOpacity
//         className="bg-blue-500 rounded-lg py-4 px-8 w-full mb-4"
//         onPress={() => router.push(ROUTES.LOGIN)}
//       >
//         <Text className="text-white text-center font-semibold text-lg">
//           Login
//         </Text>
//       </TouchableOpacity>

//       <TouchableOpacity
//         className="bg-gray-200 rounded-lg py-4 px-8 w-full"
//         onPress={() => router.push(ROUTES.HOME)}
//       >
//         <Text className="text-gray-800 text-center font-semibold text-lg">
//           Skip to App
//         </Text>
//       </TouchableOpacity>
//     </View>
//   );
// }

// index.tsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { ROUTES } from '../src/navigation';
import { testGenerateMissions } from '../src/shared/services/ai';

export default function WelcomeScreen() {
  const [loading, setLoading] = useState(false);

  const handleGenerateMissions = async () => {
    setLoading(true);
    try {
      await testGenerateMissions();
      Alert.alert("Success", "Check console for 15 generated missions!");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to generate missions");
    }
    setLoading(false);
  };

  return (
    <View className="flex-1 items-center justify-center bg-white px-6">
      <Text className="text-4xl font-bold text-gray-900 mb-4">
        Welcome! 👋
      </Text>
      <Text className="text-lg text-gray-600 text-center mb-8">
        Get started with KitaHack26
      </Text>

      <TouchableOpacity
        className="bg-blue-500 rounded-lg py-4 px-8 w-full mb-4"
        onPress={() => router.push(ROUTES.LOGIN)}
      >
        <Text className="text-white text-center font-semibold text-lg">
          Login
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        className="bg-gray-200 rounded-lg py-4 px-8 w-full mb-4"
        onPress={() => router.push(ROUTES.HOME)}
      >
        <Text className="text-gray-800 text-center font-semibold text-lg">
          Skip to App
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        className="bg-green-500 rounded-lg py-4 px-8 w-full"
        onPress={handleGenerateMissions}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text className="text-white text-center font-semibold text-lg">
            🎮 Generate 15 Missions
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
