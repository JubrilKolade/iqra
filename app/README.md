# Iqrā Mobile App (Expo) 📱

This is the frontend for the **Iqrā** Quran recitation identifier, built with [Expo](https://expo.dev) and React Native

## ✨ Key Features
- **Real-time Audio Recording**: High-quality 16kHz mono PCM recording using `expo-audio`.
- **Client-side Fingerprinting**: Fast FFT and peak extraction implemented in pure JavaScript.
- **History**: Keep track of your identified verses with offline persistence.
- **Daily Reminders**: Set custom reminders to stay consistent with your Quranic goals.
- **Memorization Mode**: Toggle Arabic text visibility and loop verses to aid in Hifz.
- **Verse Reflections**: Save personal notes and deep thoughts (Tadabbur) for any ayah.
- **Advanced Progress Tracking**: Monitor your memorization streak, total Quran progress, and Surah-specific completion bars.
- **Offline Mode**: Download Surahs for offline listening and reading, perfect for travel or areas with limited connectivity.
- **Onboarding Experience**: A beautiful, guided walkthrough for new users to explore key features.
- **Technical Support**: Integrated FAQ and contact support system within the settings.
- **Progress Dashboard**: Track your memorized verses and view all reflections in one place.
- **Modern UI**: Dark-themed, minimalist interface with smooth animations.
- **Interactive Result Screen**: Word-by-word breakdown with synchronized translations.
- **Audio Playback**: Stream professional recitations from EveryAyah.com.

## ⚙️ Setup & Installation

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (LTS)
- [Expo Go](https://expo.dev/go) (for initial playground testing)
- [EAS CLI](https://docs.expo.dev/build/setup/) (for development builds)

### 2. Development Builds (Recommended)
Starting with SDK 53, certain features like **Android Push Notifications (remote)** require a development build rather than Expo Go.

1. Install `expo-dev-client`:
   ```bash
   npx expo install expo-dev-client
   ```
2. Create a development build:
   ```bash
   npx eas build --profile development --platform android
   # or for iOS
   npx eas build --profile development --platform ios
   ```
3. Run the development server:
   ```bash
   npx expo start --dev-client
   ```

### 3. Quick Start (Expo Go)
For basic UI/UX testing without push notifications:
```bash
npm install
npx expo start
```

## 🛠️ Technology Stack
- **Framework**: Expo SDK 54 (React Native 0.81)
- **Styling**: NativeWind v4 (Tailwind CSS)
- **Animation**: React Native Reanimated 4
- **Navigation**: Expo Router (File-based)
- **Audio**: `expo-audio`, `expo-file-system`
- **Storage**: `@react-native-async-storage/async-storage`

## 📂 Folder Structure
- `app/`: Expo Router navigation and layouts.
- `screens/`: Main UI screens (Home, Listening, Result, etc.).
- `components/`: Reusable UI components.
- `hooks/`: Custom hooks for audio and state management.
- `services/`: API client and networking.
- `utils/`: Audio processing and theme constants.
- `store/`: Local state persistence (History).

## 📱 Development Notes
- This app is optimized for iOS and Android.
- Microphone permissions are required for the identification feature.
- Ensure the backend is running for the identification feature to work.
