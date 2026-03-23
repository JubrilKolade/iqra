# Iqrā Mobile App (Expo) 📱

This is the frontend for the **Iqrā** Quran recitation identifier, built with [Expo](https://expo.dev) and React Native.

## ✨ Key Features
- **Real-time Audio Recording**: High-quality 16kHz mono PCM recording using `expo-audio`.
- **Client-side Fingerprinting**: Fast FFT and peak extraction implemented in pure JavaScript.
- **History**: Keep track of your identified verses with offline persistence.
- **Daily Reminders**: Set custom reminders to stay consistent with your Quranic goals.
- **Memorization Mode**: Toggle Arabic text visibility and loop verses to aid in Hifz.
- **Verse Reflections**: Save personal notes and deep thoughts (Tadabbur) for any ayah.
- **Progress Dashboard**: Track your memorized verses and view all reflections in one place.
- **Modern UI**: Dark-themed, minimalist interface with smooth animations.
- **Interactive Result Screen**: Word-by-word breakdown with synchronized translations.
- **Audio Playback**: Stream professional recitations from EveryAyah.com.

## 🚀 Get Started

### 1. Install dependencies
```bash
npm install
```

### 2. Configure Environment
Create a `.env` file in this directory:
```bash
EXPO_PUBLIC_API_URL=http://localhost:8000
```
*Note: If using an Android emulator, use `http://10.0.2.2:8000`.*

### 3. Start the app
```bash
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
