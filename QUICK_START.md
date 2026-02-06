# 🚀 Quick Setup Guide - Direct Gemini Connection

## What You Get
✅ **No native builds needed** - Works with Expo Go  
✅ **No backend server** - Direct to Gemini API  
✅ **Windows + iPhone = Perfect** - Scan QR and test instantly  
✅ **Super simple** - Just need a Gemini API key  

## Setup (3 Minutes!)

### 1. Get Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Click **"Get API Key"**
3. Create or select a project
4. Click **"Create API Key"**
5. Copy the key (starts with `AIza...`)

### 2. Create Environment File

Create `.env` in the project root:

```env
# Gemini API Key (Required for AI features)
EXPO_PUBLIC_GEMINI_API_KEY=your_api_key_here

# Firebase Configuration
EXPO_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=your_measurement_id
```

### 3. Install Dependencies

```bash
# Remove old packages and install new ones
npm install

# Add image picker (for photo analysis)
npx expo install expo-image-picker
```

### 4. Start the App

```bash
npm start
```

**On your iPhone:**
1. Open **Expo Go** app
2. Scan the QR code
3. Done! 🎉

## Using AI Features

### Generate Text
```typescript
import { generateText } from '@/shared/services/ai';

const story = await generateText('Write a short story about robots');
```

### Analyze Images
```typescript
import { analyzeImage } from '@/shared/services/ai';
import * as ImagePicker from 'expo-image-picker';

const result = await ImagePicker.launchImageLibraryAsync({
  base64: true, // Important!
});

const analysis = await analyzeImage(result.assets[0].base64);
```

### Generate Missions
```typescript
import { generateMission } from '@/shared/services/ai';

const mission = await generateMission('User wants to exercise', 'medium');
```

## What Changed?

### ❌ Removed (Native packages)
- `@react-native-firebase/ai`
- `@react-native-firebase/app`
- `@react-native-firebase/auth`
- `@react-native-firebase/firestore`
- `@react-native-firebase/storage`
- `@react-native-firebase/vertexai`
- `expo-build-properties`

### ✅ Kept (Web SDK + Gemini)
- `@google/generative-ai` - Direct Gemini connection
- `firebase` - Web SDK for auth/firestore
- `expo-image-picker` - For photo features

## Gemini Features

| Feature | Works? | Cost |
|---------|--------|------|
| Text generation | ✅ Yes | Free tier: 60 req/min |
| Image analysis | ✅ Yes | Free tier: 60 req/min |
| Mission generation | ✅ Yes | Free tier: 60 req/min |
| Multi-modal prompts | ✅ Yes | Same limits |

**Free tier limits:** 1,500 requests per day - Perfect for hackathons! 🎯

## Troubleshooting

### "Invalid API key"
- Check your `.env` file has the correct key
- Make sure it starts with `AIza...`
- Restart Expo: `npx expo start -c`

### "Module not found"
```bash
rm -rf node_modules package-lock.json
npm install
npx expo install expo-image-picker
```

### Images not analyzing
- Make sure `base64: true` in ImagePicker options
- Check image size (max ~4MB recommended)

## Benefits vs Backend Approach

| Aspect | Direct Gemini | Backend + Vertex AI |
|--------|---------------|---------------------|
| Setup time | 3 min | 30+ min |
| Servers to run | 0 | 2 |
| Complexity | Very simple | Complex |
| Works with Expo Go | ✅ Yes | ✅ Yes |
| API key security | Client-side | Server-side |
| Cost for hackathon | FREE | FREE (but more setup) |
| **Recommendation** | ✅ **Best for hackathons** | Better for production |

## Next Steps

1. ✅ Get Gemini API key
2. ✅ Update `.env`
3. ✅ Run `npm install`
4. ✅ Run `npm start`
5. 🎨 Build your features!

## Example Component

```typescript
import React, { useState } from 'react';
import { View, Button, Text } from 'react-native';
import { generateText } from '@/shared/services/ai';

export default function MyScreen() {
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const text = await generateText('Tell me a joke');
      setResult(text);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View>
      <Button title="Generate" onPress={handleGenerate} disabled={loading} />
      {result && <Text>{result}</Text>}
    </View>
  );
}
```

---

**Need help?** Check [Google AI Studio](https://makersuite.google.com/) for API documentation.

**Ready to build!** 🚀
