# kitahack26-kn

A React Native mobile application built with Expo Router and NativeWind.

## 📋 Prerequisites

Before you begin, ensure you have the following installed on your machine:

- **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
- **npm** or **yarn** - Comes with Node.js
- **Git** - [Download here](https://git-scm.com/)
- **Expo Go** app on your mobile device:
  - [iOS App Store](https://apps.apple.com/app/expo-go/id982107779)
  - [Google Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent)

### Optional (for native builds):
- **Android Studio** (for Android development)
- **Xcode** (for iOS development - macOS only)

## 🚀 Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/ammarnjwn/kitahack26-proj.git
cd kitahack26-proj/kitahack26-kn
```

### 2. Install Dependencies

Using npm:
```bash
npm install
```

Or using yarn:
```bash
yarn install
```

### 3. Firebase Configuration (if applicable)

If the app uses Firebase, you'll need to:
1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Create a `.env` file in the root directory (if not already present)
3. Add your Firebase configuration keys:

```env
# Add your Firebase configuration here
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
```

> ⚠️ **Note:** Never commit `.env` files to version control

## 🏃‍♂️ Running the App

### Start the Development Server

```bash
npm start
```

Or:
```bash
npx expo start
```

This will start the Metro bundler and show you a QR code.

### Run on Different Platforms

**iOS (requires macOS):**
```bash
npm run ios
```

**Android:**
```bash
npm run android
```

**Web:**
```bash
npm run web
```

### Using Expo Go

1. Start the development server with `npm start`
2. Open the **Expo Go** app on your mobile device
3. Scan the QR code shown in your terminal
4. The app will load on your device

## 📱 Development

### Project Structure

```
kitahack26-kn/
├── app/                    # App routing (Expo Router)
│   ├── _layout.tsx        # Root layout
│   ├── index.tsx          # Home screen
│   ├── login.tsx          # Login screen
│   └── (tabs)/            # Tab navigation
├── src/
│   ├── assets/            # Images, fonts, icons
│   ├── modules/           # Feature modules
│   │   ├── auth/         # Authentication module
│   │   └── home/         # Home module
│   ├── navigation/        # Navigation configuration
│   └── shared/            # Shared utilities
│       ├── components/   # Reusable components
│       ├── hooks/        # Custom hooks
│       ├── services/     # API services
│       ├── store/        # State management (Zustand)
│       └── utils/        # Utility functions
├── package.json
└── README.md
```

For detailed architecture information, see [ARCHITECTURE.md](ARCHITECTURE.md).

## 🛠️ Tech Stack

- **React Native** - Mobile framework
- **Expo** - Development platform
- **Expo Router** - File-based routing
- **TypeScript** - Type safety
- **NativeWind** (Tailwind CSS) - Styling
- **Firebase** - Backend services
- **Zustand** - State management

## 🐛 Troubleshooting

### Common Issues

**1. Metro Bundler issues:**
```bash
npm start -- --clear
```

**2. iOS build issues:**
```bash
cd ios
pod install
cd ..
npm run ios
```

**3. Android build issues:**
- Ensure Android Studio and JDK are properly installed
- Check that `ANDROID_HOME` environment variable is set

**4. Dependencies issues:**
```bash
rm -rf node_modules
npm install
```

## 📝 Available Scripts

- `npm start` - Start the Expo development server
- `npm run android` - Run on Android emulator/device
- `npm run ios` - Run on iOS simulator/device
- `npm run web` - Run in web browser

## 🤝 Contributing

1. Create a new branch for your feature:
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. Make your changes and commit:
   ```bash
   git add .
   git commit -m "Add your descriptive commit message"
   ```

3. Push to your branch:
   ```bash
   git push origin feature/your-feature-name
   ```

4. Create a Pull Request on GitHub

## 👥 Team

- Team Members: [Add your team members here]

## 📄 License

This project is private and confidential.

## 📞 Support

If you encounter any issues or have questions, please:
1. Check existing GitHub issues
2. Create a new issue with detailed information
3. Contact the team lead

---

Made with ❤️ by the kitahack26 team
