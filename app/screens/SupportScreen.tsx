import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Linking, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import * as MailComposer from "expo-mail-composer";
import Animated, { FadeInDown } from "react-native-reanimated";
import { C, LIGHT_COLORS, DARK_COLORS } from "@/utils/theme";
import { useAppTheme } from "@/hooks/useAppTheme";

const FAQS = [
  {
    question: "How does the 'Identify' feature work?",
    answer: "Iqrā uses advanced audio fingerprinting to match your recitation against a database of thousands of verses. For best results, hold your phone close to the audio source and minimize background noise."
  },
  {
    question: "Can I use the app offline?",
    answer: "Yes! You can download entire Surahs for offline listening and reading from the Browse screen. Once downloaded, the app will automatically use local files."
  },
  {
    question: "How do I start a Hifz Challenge?",
    answer: "Go to any Surah, tap on a verse, and select the 'Quiz' option. The app will hide certain words, and you'll need to select the correct ones from the options provided."
  },
  {
    question: "Is my data private?",
    answer: "Your recordings and reflections are stored locally on your device. We do not store any personal audio recordings on our servers."
  }
];

function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <TouchableOpacity 
      onPress={() => { setExpanded(!expanded); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
      className="bg-bg-card border border-green-dim rounded-2xl p-5 mb-4"
      activeOpacity={0.7}
    >
      <View className="flex-row justify-between items-center">
        <Text className="flex-1 text-text-primary font-bold text-sm pr-4">{question}</Text>
        <Text className="text-gold text-lg">{expanded ? "−" : "+"}</Text>
      </View>
      {expanded && (
        <Animated.View entering={FadeInDown.duration(300)} className="mt-4 pt-4 border-t border-green-dim/30">
          <Text className="text-text-muted text-xs leading-5">{answer}</Text>
        </Animated.View>
      )}
    </TouchableOpacity>
  );
}

export default function SupportScreen({ onBack }: { onBack: () => void }) {
  const { colors, isDarkMode } = useAppTheme();
  const handleContactSupport = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const isAvailable = await MailComposer.isAvailableAsync();
    
    if (isAvailable) {
      await MailComposer.composeAsync({
        recipients: ["support@iqra-app.com"],
        subject: "Iqrā App Support Request",
        body: "\n\n---\nApp Version: 1.0.0\nPlatform: " + Platform.OS + " " + Platform.Version,
      });
    } else {
      Linking.openURL("mailto:support@iqra-app.com?subject=Iqrā App Support Request");
    }
  };

  return (
    <View className="flex-1 bg-bg">
      <LinearGradient colors={[colors.bg, isDarkMode ? "#071007" : "#F0F0E0", colors.bg]} className="absolute inset-0" />
      
      <SafeAreaView className="flex-1">
        {/* Header */}
        <View className="flex-row items-center px-6 py-4 border-b border-green-dim">
          <TouchableOpacity onPress={onBack} className="w-10 h-10 items-center justify-center">
            <Text className="text-gold text-2xl">←</Text>
          </TouchableOpacity>
          <Text className="text-xl font-bold text-text-primary ml-2">Technical Support</Text>
        </View>

        <ScrollView className="flex-1 px-6 pt-6" showsVerticalScrollIndicator={false}>
          {/* Support Hero */}
          <View className="items-center mb-10 py-6 bg-bg-card border border-green-dim rounded-3xl">
            <View className="w-20 h-20 rounded-full bg-gold/10 items-center justify-center border border-gold/20 mb-4">
              <Text className="text-4xl">🛠️</Text>
            </View>
            <Text className="text-text-primary font-bold text-lg mb-2">How can we help?</Text>
            <Text className="text-text-muted text-xs text-center px-10 leading-5">
              Check our frequently asked questions below or contact our support team directly.
            </Text>
          </View>

          {/* FAQ Section */}
          <Text className="text-text-muted text-[10px] uppercase tracking-widest mb-4 font-bold">Frequently Asked Questions</Text>
          {FAQS.map((faq, index) => (
            <FAQItem key={index} {...faq} />
          ))}

          {/* Contact Section */}
          <View className="mt-6 mb-12">
            <Text className="text-text-muted text-[10px] uppercase tracking-widest mb-4 font-bold">Still need help?</Text>
            <TouchableOpacity 
              onPress={handleContactSupport}
              className="bg-gold h-16 rounded-2xl items-center justify-center flex-row shadow-lg"
            >
              <Text className="text-bg font-bold text-base mr-2">CONTACT SUPPORT</Text>
              <Text className="text-lg">📧</Text>
            </TouchableOpacity>
            
            <View className="mt-6 items-center">
              <Text className="text-text-ghost text-[10px] tracking-widest uppercase">Version 1.0.0 (Stable)</Text>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}