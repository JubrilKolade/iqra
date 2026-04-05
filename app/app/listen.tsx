import React, { useEffect } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import Animated, { FadeIn } from "react-native-reanimated";
import { useAudioRecorder } from "@/hooks/useAudioRecorder";
import ListeningScreen from "@/screens/ListeningScreen";
import ResultScreen from "@/screens/ResultScreen";
import { C, LIGHT_COLORS, DARK_COLORS } from "@/utils/theme";
import { useAppTheme } from "@/hooks/useAppTheme";

export default function ListenRoute() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { state, result, error, startListening, cancel, reset, progress, metering } = useAudioRecorder();

  useEffect(() => {
    startListening();
    return () => cancel();
  }, [startListening, cancel]);

  const handleCancel = () => { cancel(); router.back(); };
  const handleReset  = () => { reset();  startListening(); };

  if (state === "done" && result) {
    return <ResultScreen result={result} onReset={handleReset} />;
  }

  return (
    <View className="flex-1 bg-bg">
      <ListeningScreen state={state} progress={progress} metering={metering} onCancel={handleCancel} />
      {state === "error" && (
        <Animated.View entering={FadeIn.delay(400)}
          className="absolute bottom-[72px] left-0 right-0 items-center">
          {error && (
            <Text className="text-xs text-danger text-center mb-3 px-8">{error}</Text>
          )}
          <TouchableOpacity onPress={handleReset}
            className="px-10 py-3.5 rounded-full bg-gold" activeOpacity={0.85}>
            <Text className="text-xs font-bold tracking-[3px]" style={{ color: colors.bg }}>TRY AGAIN</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
}