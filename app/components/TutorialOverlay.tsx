import React from "react";
import { View, Text, TouchableOpacity, ScrollView, Modal } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { SlideInUp } from "react-native-reanimated";
import { useAppTheme } from "@/hooks/useAppTheme";

interface StepProps {
  number: number;
  title: string;
  body: string;
}

function Step({ number, title, body }: StepProps) {
  return (
    <View className="flex-row gap-4 mb-6">
      <View className="w-8 h-8 rounded-full bg-gold items-center justify-center">
        <Text className="text-bg font-bold">{number}</Text>
      </View>
      <View className="flex-1">
        <Text className="text-text-primary font-bold text-base mb-1">{title}</Text>
        <Text className="text-text-muted text-sm leading-5">{body}</Text>
      </View>
    </View>
  );
}

export function TutorialOverlay({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors, isDarkMode } = useAppTheme();
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View className="flex-1 bg-black/80 items-center justify-center p-6">
        <Animated.View 
          entering={SlideInUp.springify()}
          className="bg-bg-card border border-green-dim rounded-card-lg w-full max-h-[80%] overflow-hidden"
        >
          <LinearGradient colors={isDarkMode ? ["#0F1E0F", "#050C05"] : ["#F4F6F4", "#FDFCF8"]} className="p-6">
            <View className="flex-row justify-between items-center mb-6">
              <Text className="text-xl font-bold text-gold">How to use Iqrā</Text>
              <TouchableOpacity onPress={onClose} className="w-8 h-8 items-center justify-center">
                <Text className="text-text-muted text-lg">✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Step 
                number={1} 
                title="Find a Recitation" 
                body="Play any Quran recitation from a speaker, another phone, or even recites it yourself." 
              />
              <Step 
                number={2} 
                title="Tap the Microphone" 
                body="Tap the large gold microphone button on the Home screen to start listening." 
              />
              <Step 
                number={3} 
                title="Hold Steady" 
                body="Iqrā will listen for 8 seconds. Hold your phone close to the source for best results." 
              />
              <Step 
                number={4} 
                title="View Results" 
                body="Once identified, you'll see the Surah, Ayah, and a word-by-word breakdown of the verse." 
              />
              
              <View className="bg-gold/10 border border-gold/30 p-4 rounded-card mb-4">
                <Text className="text-gold font-bold text-xs mb-1 uppercase tracking-widest">💡 Pro Tip</Text>
                <Text className="text-text-secondary text-[13px] leading-5">
                  The identification works by matching audio fingerprints, so it's very robust even in noisy environments!
                </Text>
              </View>
            </ScrollView>

            <TouchableOpacity 
              onPress={onClose}
              className="bg-gold py-3.5 rounded-full items-center justify-center mt-4"
              activeOpacity={0.8}
            >
              <Text className="text-bg font-bold">Got it!</Text>
            </TouchableOpacity>
          </LinearGradient>
        </Animated.View>
      </View>
    </Modal>
  );
}