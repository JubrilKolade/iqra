import React, { useState } from "react";
import { View, Text, TouchableOpacity, Dimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { 
  FadeInDown, 
  FadeInRight, 
  FadeOutLeft, 
  useAnimatedStyle, 
  withSpring, 
  interpolateColor 
} from "react-native-reanimated";
import { C, FONTS, LIGHT_COLORS, DARK_COLORS } from "@/utils/theme";
import { useAppTheme } from "@/hooks/useAppTheme";

const { width } = Dimensions.get("window");

const ONBOARDING_DATA = [
  {
    title: "Welcome to Iqrā",
    subtitle: "Your digital companion for Quranic recitation, memorization, and deep reflection.",
    icon: "🕌",
  },
  {
    title: "Identify Recitation",
    subtitle: "Recite any Ayah and Iqrā will instantly identify it using advanced audio fingerprinting.",
    icon: "🎙️",
  },
  {
    title: "Master your Hifz",
    subtitle: "Track your progress with interactive quizzes, verse looping, and daily streaks.",
    icon: "🎯",
  },
  {
    title: "Deepen Reflection",
    subtitle: "Save personal Tadabbur notes and reflections for every verse you study.",
    icon: "✍️",
  }
];

export default function OnboardingScreen({ onFinish }: { onBack?: () => void; onFinish: () => void }) {
  const { colors, isDarkMode } = useAppTheme();
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleNext = () => {
    if (currentIndex < ONBOARDING_DATA.length - 1) {
      setCurrentIndex(currentIndex + 1);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else {
      onFinish();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const data = ONBOARDING_DATA[currentIndex];

  return (
    <View className="flex-1 bg-bg">
      <LinearGradient colors={[colors.bg, isDarkMode ? "#071007" : "#F0F0E0", colors.bg]} className="absolute inset-0" />
      
      <SafeAreaView className="flex-1 justify-between py-12 px-8">
        {/* Progress Dots */}
        <View className="flex-row justify-center gap-2 mb-8">
          {ONBOARDING_DATA.map((_, i) => (
            <View 
              key={i} 
              className={`h-1.5 rounded-full ${i === currentIndex ? "w-8 bg-gold" : "w-2 bg-green-dim"}`} 
            />
          ))}
        </View>

        {/* Content */}
        <Animated.View 
          key={currentIndex}
          entering={FadeInRight.duration(600).springify()}
          exiting={FadeOutLeft.duration(400)}
          className="items-center"
        >
          <View className="w-32 h-32 rounded-full bg-bg-elevated border border-green-dim items-center justify-center mb-10">
            <Text className="text-6xl">{data.icon}</Text>
          </View>
          
          <Text className="text-3xl font-extrabold text-text-primary text-center mb-4 tracking-tight">
            {data.title}
          </Text>
          
          <Text className="text-lg text-text-muted text-center leading-7 px-4">
            {data.subtitle}
          </Text>
        </Animated.View>

        {/* Action Button */}
        <View className="items-center">
          <TouchableOpacity 
            onPress={handleNext}
            activeOpacity={0.8}
            className="w-full h-16 bg-gold rounded-2xl items-center justify-center shadow-lg"
          >
            <Text className="text-bg text-xl font-bold tracking-widest uppercase">
              {currentIndex === ONBOARDING_DATA.length - 1 ? "Get Started" : "Continue"}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            onPress={onFinish}
            className="mt-6 py-2 px-6"
            activeOpacity={0.7}
          >
            <Text className="text-text-muted text-sm font-medium tracking-widest uppercase">Skip</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}