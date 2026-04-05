import React, { useEffect } from "react";
import { View, Text, TouchableOpacity, ScrollView, Dimensions, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import Animated, {
  useSharedValue, useAnimatedStyle,
  withSpring, withRepeat, withTiming, withDelay,
  Easing, FadeIn, FadeInDown,
} from "react-native-reanimated";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { API_BASE_URL, fetchDailyAyah } from "@/services/api";
import { TutorialOverlay } from "@/components/TutorialOverlay";
import { memorizationStore } from "@/store/memorizationStore";
import { useAppTheme } from "@/hooks/useAppTheme";
import { C, FONTS, DARK_COLORS, LIGHT_COLORS } from "@/utils/theme";
import { ShareModal } from "@/components/ShareModal";

const { height } = Dimensions.get("window");

function ConnectionStatus() {
  const { isDarkMode } = useAppTheme();
  const [status, setStatus] = React.useState<"checking" | "online" | "offline">("checking");

  React.useEffect(() => {
    fetch(`${API_BASE_URL}/health`)
      .then((r) => r.ok ? setStatus("online") : setStatus("offline"))
      .catch(() => setStatus("offline"));
  }, []);

  if (status === "online") return null;

  return (
    <Animated.View entering={FadeIn} className="absolute top-1 left-0 right-0 items-center">
      <View className={`px-2 py-0.5 rounded-full ${status === "checking" ? (isDarkMode ? "bg-bg-card" : "bg-green-dim") : "bg-danger/20"}`}>
        <Text className={`text-[8px] font-bold tracking-[1px] ${status === "checking" ? "text-text-muted" : "text-danger"}`}>
          {status === "checking" ? "CONNECTING..." : "BACKEND OFFLINE"}
        </Text>
      </View>
    </Animated.View>
  );
}

function HaloRing({ delay }: { delay: number }) {
  const { colors } = useAppTheme();
  const scale = useSharedValue(0.6);
  useEffect(() => {
    scale.value = withDelay(delay, withRepeat(
      withTiming(1.6, { duration: 2800, easing: Easing.bezier(0.5, 1, 0.89, 1) }), -1, false
    ));
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: Math.max(0, (1.6 - scale.value) * 0.2),
  }));
  return (
    <Animated.View
      style={[style, { borderColor: colors.gold }]}
      className="absolute w-[180px] h-[180px] rounded-full border"
      pointerEvents="none"
    />
  );
}

function MicButton({ onPress }: { onPress: () => void }) {
  const { colors, isDarkMode } = useAppTheme();
  const scale = useSharedValue(1);
  const glowOpacity = useSharedValue(0.3);
  const glowRadius = useSharedValue(28);
  useEffect(() => {
    glowOpacity.value = withRepeat(withTiming(0.72, { duration: 2200, easing: Easing.bezier(0.37, 0, 0.63, 1) }), -1, true);
    glowRadius.value = withRepeat(withTiming(44, { duration: 2200, easing: Easing.bezier(0.37, 0, 0.63, 1) }), -1, true);
  }, []);
  const outerStyle = useAnimatedStyle(() => ({
    shadowOpacity: glowOpacity.value,
    shadowRadius: glowRadius.value,
    transform: [{ scale: scale.value }],
  }));
  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    scale.value = withSpring(0.88, { damping: 12 }, () => { scale.value = withSpring(1, { damping: 10 }); });
    onPress();
  };
  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={1}>
      <Animated.View style={[outerStyle, { shadowColor: colors.gold, shadowOffset: { width: 0, height: 0 }, elevation: 16 }]}
        className="w-[120px] h-[120px] rounded-full">
        <LinearGradient colors={isDarkMode ? ["#1A2E1A", "#0F1E0F"] : ["#E8EDE8", "#DDE2DD"]} className="flex-1 rounded-full items-center justify-center border border-green-dim">
          <View className="w-[84px] h-[84px] rounded-full border border-gold-dim/50 items-center justify-center">
            <LinearGradient colors={[colors.goldBright, colors.gold, colors.goldDim]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              className="w-[76px] h-[76px] rounded-full items-center justify-center">
              <Text className="text-[34px]">🎙</Text>
            </LinearGradient>
          </View>
        </LinearGradient>
      </Animated.View>
    </TouchableOpacity>
  );
}

function DailyAyahCard() {
  const { colors, isDarkMode } = useAppTheme();
  const [ayah, setAyah] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [sharing, setSharing] = React.useState(false);

  React.useEffect(() => {
    fetchDailyAyah()
      .then(setAyah)
      .catch(e => console.error("Daily ayah error:", e))
      .finally(() => setLoading(false));
  }, []);

  const audioUrl = ayah 
    ? `https://everyayah.com/data/Alafasy_128kbps/${String(ayah.surah).padStart(3, "0")}${String(ayah.ayah).padStart(3, "0")}.mp3`
    : "";
  
  const player = useAudioPlayer(audioUrl);
  const status = useAudioPlayerStatus(player);

  const togglePlayback = () => {
    if (status.playing) {
      player.pause();
    } else {
      player.play();
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  if (loading) {
    return (
      <View className="bg-bg-card border border-gold-dim/20 rounded-card p-6 mb-6 h-40 items-center justify-center">
        <ActivityIndicator color={colors.gold} />
      </View>
    );
  }

  if (!ayah) return null;

  return (
    <Animated.View entering={FadeInDown.delay(300).duration(600).springify()}
      className="bg-bg-card border border-gold-dim/20 rounded-card p-6 mb-6 overflow-hidden">
      <LinearGradient colors={["rgba(198, 165, 92, 0.08)", "transparent"]} className="absolute inset-0" />
      <View className="flex-row justify-between items-center mb-4">
        <View className="px-2.5 py-1 rounded-full bg-gold/10 border border-gold/20">
          <Text className="text-[10px] text-gold font-bold tracking-[2px]" style={{ fontFamily: FONTS.mono }}>DAILY AYAH</Text>
        </View>
        <Text className="text-[20px] opacity-40" style={{ fontFamily: FONTS.arabic, color: colors.gold }}>۝</Text>
      </View>
      <Text className="text-right mb-4" 
        style={{ fontFamily: FONTS.arabicBold, fontSize: 24, color: colors.textPrimary, lineHeight: 44, writingDirection: "rtl" } as any}>
        {ayah.text_uthmani}
      </Text>
      <Text className="text-sm text-text-secondary italic mb-2" style={{ fontFamily: FONTS.serif }}>
        "{ayah.translation_en}"
      </Text>
      <View className="flex-row justify-between items-center mt-2">
        <Text className="text-[10px] text-text-muted tracking-[1px]" style={{ fontFamily: FONTS.mono }}>
          SURAH {ayah.surah_name?.toUpperCase()} · {ayah.verse_key}
        </Text>
        <View className="flex-row items-center gap-3">
          <TouchableOpacity 
            onPress={() => setSharing(true)}
            className="w-8 h-8 rounded-full bg-gold/10 border border-gold/20 items-center justify-center" activeOpacity={0.7}>
            <Text className="text-xs">📤</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={togglePlayback}
            className="w-8 h-8 rounded-full bg-gold items-center justify-center" activeOpacity={0.7}>
            <Text className="text-xs text-bg font-bold">{status.playing ? "Ⅱ" : "▶"}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ShareModal 
        visible={sharing}
        onClose={() => setSharing(false)}
        data={{
          arabic: ayah.text_uthmani,
          translation: ayah.translation_en,
          info: `Surah ${ayah.surah_name} • ${ayah.verse_key}`
        }}
      />
    </Animated.View>
  );
}

export default function HomeScreen() {
  const { colors, isDarkMode } = useAppTheme();
  const router = useRouter();
  const [showTutorial, setShowTutorial] = React.useState(false);

  useEffect(() => {
    memorizationStore.recordActivity();
  }, []);

  return (
    <View className="flex-1 bg-bg">
      <LinearGradient colors={[colors.bg, isDarkMode ? "#071007" : "#F0F0E0", colors.bg]} locations={[0, 0.5, 1]} className="absolute inset-0" />
      <ConnectionStatus />
      <View className={`absolute self-center w-80 h-80 rounded-full ${isDarkMode ? "bg-[#0E2010]" : "bg-[#E0E5E0]"} opacity-40`}
        style={{ top: height * 0.35 }} pointerEvents="none" />
      <SafeAreaView className="flex-1" edges={["top"]}>
        <View className="px-6 py-4 mb-2">
          <Animated.View entering={FadeIn.delay(100).duration(600)}
            className="flex-row justify-between items-center">
            <View>
              <Text className="text-2xl font-bold text-text-primary tracking-tight">
                <Text className="text-gold">Iqrā</Text>
              </Text>
              <Text className="text-[9px] text-text-muted tracking-[3px] mt-0.5" style={{ fontFamily: FONTS.mono }}>
                RECITATION IDENTIFIER
              </Text>
            </View>
            <TouchableOpacity 
              onPress={() => setShowTutorial(true)}
              className="w-10 h-10 rounded-full bg-bg-card border border-green-dim items-center justify-center"
            >
              <Text className="text-gold font-bold">?</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>

        <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false} bounces={false}>

          <DailyAyahCard />

          {/* Mic zone */}
          <View className="flex-1 items-center justify-center my-8">
            <Animated.View entering={FadeIn.delay(400).duration(700)} className="items-center justify-center h-[240px]">
              <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
                <HaloRing delay={0} />
                <HaloRing delay={900} />
                <HaloRing delay={1800} />
              </View>
              <MicButton onPress={() => router.push("/listen")} />
            </Animated.View>
            
            {/* Tap label */}
            <Animated.View entering={FadeIn.delay(600).duration(600)} className="items-center mt-6">
              <Text className="text-[10px] text-gold font-bold tracking-[4px]" style={{ fontFamily: FONTS.mono }}>TAP TO IDENTIFY</Text>
              <Text className="text-[9px] text-text-muted mt-2">Listen to any recitation around you</Text>
            </Animated.View>
          </View>

          <View className="h-8" />
        </ScrollView>
      </SafeAreaView>

      <TutorialOverlay 
        visible={showTutorial} 
        onClose={() => setShowTutorial(false)} 
      />
    </View>
  );
}