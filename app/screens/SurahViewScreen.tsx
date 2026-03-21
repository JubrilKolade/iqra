/**
 * SurahViewScreen.tsx — NativeWind v4
 */
import React, { useState, useEffect } from "react";
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { API_BASE_URL } from "@/services/api";
import { SurahInfo } from "@/utils/quranData";
import { C, FONTS } from "@/utils/theme";

interface VerseItemProps {
  verse: any;
  index: number;
}

function VerseItem({ verse, index }: VerseItemProps) {
  const audioUrl = `https://everyayah.com/data/Alafasy_128kbps/${String(verse.surah).padStart(3, "0")}${String(verse.ayah).padStart(3, "0")}.mp3`;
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

  return (
    <Animated.View 
      entering={FadeInDown.delay(index % 10 * 50).duration(400)}
      className="mb-4 bg-bg-card border border-green-dim rounded-card p-5"
    >
      <View className="flex-row items-start justify-between mb-3">
        <View className="items-center gap-3">
          <View className="w-8 h-8 rounded-full bg-bg-elevated border border-gold-dim/20 items-center justify-center">
            <Text className="text-xs font-bold text-gold">{verse.ayah}</Text>
          </View>
          <TouchableOpacity 
            onPress={togglePlayback}
            className="w-10 h-10 rounded-full bg-gold/10 border border-gold/20 items-center justify-center"
            activeOpacity={0.7}
          >
            <Text className="text-xs text-gold">{status.playing ? "Ⅱ" : "▶"}</Text>
          </TouchableOpacity>
        </View>
        <Text className="text-right flex-1 ml-4" 
          style={{ fontFamily: FONTS.arabicBold, fontSize: 24, color: C.textPrimary, lineHeight: 48, writingDirection: "rtl" }}>
          {verse.text_uthmani}
        </Text>
      </View>
      <View className="h-px bg-green-dim/30 my-3" />
      <Text className="text-base text-text-primary italic leading-6 mb-2" style={{ fontFamily: FONTS.serif }}>
        {verse.text_transliteration}
      </Text>
      <Text className="text-sm text-text-secondary leading-6" style={{ fontFamily: FONTS.serif }}>
        {verse.translation_en}
      </Text>
    </Animated.View>
  );
}

export default function SurahViewScreen({ surah, onBack }: { surah: SurahInfo; onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [verses, setVerses] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSurahData = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${API_BASE_URL}/api/v1/surah/${surah.id}`);
        if (!response.ok) throw new Error("Failed to fetch surah data");
        const data = await response.json();
        setVerses(data.verses);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchSurahData();
  }, [surah.id]);

  return (
    <View className="flex-1 bg-bg">
      <LinearGradient colors={[C.bg, "#071007", C.bg]} className="absolute inset-0" />
      <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
        <View className="flex-row items-center px-6 py-4 border-b border-green-dim">
          <TouchableOpacity 
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onBack();
            }}
            className="w-10 h-10 rounded-full bg-bg-card border border-green-dim items-center justify-center mr-4"
          >
            <Text className="text-text-primary">←</Text>
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="text-lg font-bold text-text-primary">{surah.transliteration}</Text>
            <Text className="text-[10px] text-text-muted uppercase tracking-[2px]" style={{ fontFamily: FONTS.mono }}>
              {surah.translation} • {surah.total_verses} Ayahs
            </Text>
          </View>
          <Text style={{ fontFamily: FONTS.arabicBold, fontSize: 24, color: C.gold }}>{surah.name}</Text>
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={C.gold} size="large" />
            <Text className="text-text-muted mt-4 font-medium">Loading Verses...</Text>
          </View>
        ) : error ? (
          <View className="flex-1 items-center justify-center p-10">
            <Text className="text-danger text-center font-bold mb-4">Error: {error}</Text>
            <TouchableOpacity 
              onPress={() => onBack()}
              className="px-6 py-3 rounded-full bg-bg-card border border-green-dim"
            >
              <Text className="text-text-primary font-bold">Go Back</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={verses}
            keyExtractor={(item) => item.ayah.toString()}
            contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
            renderItem={({ item, index }) => <VerseItem verse={item} index={index} />}
            showsVerticalScrollIndicator={false}
          />
        )}
      </SafeAreaView>
    </View>
  );
}
