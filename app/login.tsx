import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { ROUTES } from '../src/navigation';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    
    // TODO: Implement actual login logic
    Alert.alert('Success', 'Login successful!', [
      { text: 'OK', onPress: () => router.push(ROUTES.HOME) }
    ]);
  };

  return (
    <View className="flex-1 bg-white px-6 justify-center">
      <Text className="text-3xl font-bold text-gray-900 mb-8">
        Welcome Back
      </Text>

      <View className="gap-4">
        <View>
          <Text className="text-sm font-medium text-gray-700 mb-2">
            Email
          </Text>
          <TextInput
            className="border border-gray-300 rounded-lg px-4 py-3 text-base"
            placeholder="Enter your email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        <View>
          <Text className="text-sm font-medium text-gray-700 mb-2">
            Password
          </Text>
          <TextInput
            className="border border-gray-300 rounded-lg px-4 py-3 text-base"
            placeholder="Enter your password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
        </View>

        <TouchableOpacity
          className="bg-blue-500 rounded-lg py-4 mt-4"
          onPress={handleLogin}
        >
          <Text className="text-white text-center font-semibold text-base">
            Login
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          className="mt-4"
          onPress={() => router.back()}
        >
          <Text className="text-gray-600 text-center">
            ← Back
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
