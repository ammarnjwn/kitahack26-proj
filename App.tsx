import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';
import "./global.css";

export default function App() {
  return (
    <View className="flex-1 items-center justify-center bg-white">
      <Text className="text-xl font-semibold text-gray-800">
        Hello NativeWind! 🎨
      </Text>
      <Text className="mt-4 text-gray-500">
        Edit App.tsx and save to reload.
      </Text>
      <StatusBar style="auto" />
    </View>
  );
}
