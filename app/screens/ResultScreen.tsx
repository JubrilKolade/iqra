import React, { useState, useEffect, useRef, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withSpring,
  withDelay, FadeIn, FadeInDown, SlideInUp, Easing,
} from "react-native-reanimated";
import { MatchResult, WordData } from "@/services/api";
import { useHistory } from "@/store/historyStore";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { C, FONTS, LIGHT_COLORS, DARK_COLORS } from "@/utils/theme";
import { useAppTheme } from "@/hooks/useAppTheme";

function AudioPlayerSection({ result }: { result: MatchResult }) {
  const audioUrl = `https://everyayah.com/data/Alafasy_128kbps/${String(result.surah).padStart(3, "0")}${String(result.ayah).padStart(3, "0")}.mp3`;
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
    <TouchableOpacity
      onPress={togglePlayback}
      className="flex-row items-center gap-3 px-4 py-3 rounded-full bg-gold/10 border border-gold/20 mb-4"
      activeOpacity={0.7}
    >
      <View className="w-8 h-8 rounded-full bg-gold items-center justify-center">
        <Text className="text-xs text-bg font-bold">{status.playing ? "Ⅱ" : "▶"}</Text>
      </View>
      <View className="flex-1">
        <Text className="text-[10px] text-gold font-bold tracking-[2px]" style={{ fontFamily: FONTS.mono }}>
          {status.playing ? "PLAYING RECITATION" : "LISTEN TO VERSE"}
        </Text>
        <Text className="text-[9px] text-text-muted mt-0.5">Reciter: Mishary Rashid Alafasy</Text>
      </View>
      {status.duration > 0 && (
        <Text className="text-[10px] text-text-muted" style={{ fontFamily: FONTS.mono }}>
          {Math.floor(status.currentTime)}s / {Math.floor(status.duration)}s
        </Text>
      )}
    </TouchableOpacity>
  );
}

function ConfidenceBadge({ value }: { value: number }) {
  const { colors } = useAppTheme();
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withDelay(400, withTiming(value / 100, { duration: 1200, easing: Easing.bezier(0.33, 1, 0.68, 1) }));
  }, []);
  const fillStyle = useAnimatedStyle(() => ({ width: `${w.value * 100}%` as any }));
  const color = value >= 80 ? colors.gold : value >= 60 ? colors.green : colors.error;
  return (
    <View className="gap-1.5">
      <Text className="text-[22px] font-extrabold tracking-tight" style={{ color }}>{value}%</Text>
      <View className="h-[3px] bg-bg-card rounded-full overflow-hidden">
        <Animated.View style={[fillStyle, { backgroundColor: color }]} className="h-full rounded-full" />
      </View>
      <Text className="text-[9px] text-text-muted tracking-[3px]" style={{ fontFamily: FONTS.mono }}>
        MATCH CONFIDENCE
      </Text>
    </View>
  );
}

function WordChip({ word, highlighted, onPress }: {
  word: WordData; highlighted: boolean; onPress?: () => void;
}) {
  const { colors } = useAppTheme();
  const scale = useSharedValue(1);
  const bgOpacity = useSharedValue(0);
  useEffect(() => {
    if (highlighted) {
      scale.value = withSpring(1.06, { damping: 10 });
      bgOpacity.value = withTiming(1, { duration: 200 });
    } else {
      scale.value = withSpring(1, { damping: 12 });
      bgOpacity.value = withTiming(0, { duration: 400 });
    }
  }, [highlighted]);
  const chipStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const bgStyle = useAnimatedStyle(() => ({
    opacity: bgOpacity.value,
    backgroundColor: colors.gold + "1E",
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: 10,
  }));
  return (
    <Pressable onPress={onPress} className="m-1">
      <Animated.View style={chipStyle}
        className="items-center px-2.5 py-2 rounded-[10px] border border-green-dim bg-bg-elevated min-w-[52px] overflow-hidden">
        <Animated.View style={bgStyle} />
        <Text className="text-[22px] text-center"
          style={{ fontFamily: FONTS.arabicBold, color: highlighted ? colors.gold : colors.textPrimary }}>
          {word.text_uthmani}
        </Text>
        {word.transliteration ? (
          <Text className="text-[10px] text-center mt-0.5 italic"
            style={{ color: highlighted ? colors.textSecondary : colors.textMuted }}>
            {word.transliteration}
          </Text>
        ) : null}
        {word.translation ? (
          <Text className="text-[9px] text-text-ghost text-center mt-px">{word.translation}</Text>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

function WordByWordSection({ words, autoStart }: { words: WordData[]; autoStart: boolean }) {
  const [activeIdx, setActiveIdx] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const start = useCallback(() => {
    setPlaying(true); let i = 0; setActiveIdx(0);
    intervalRef.current = setInterval(() => {
      i++;
      if (i >= words.length) { clearInterval(intervalRef.current!); setPlaying(false); setActiveIdx(-1); }
      else setActiveIdx(i);
    }, 600);
  }, [words.length]);
  const stop = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setPlaying(false); setActiveIdx(-1);
  }, []);
  useEffect(() => {
    if (autoStart) { const t = setTimeout(start, 500); return () => clearTimeout(t); }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [autoStart]);
  return (
    <View>
      <View className="flex-row justify-between items-center mb-3">
        <Text className="text-[9px] text-text-muted tracking-[3px]" style={{ fontFamily: FONTS.mono }}>WORD BY WORD</Text>
        <TouchableOpacity onPress={() => { playing ? stop() : start(); Haptics.selectionAsync(); }}
          className="px-3 py-1.5 rounded-full border border-gold-dim" activeOpacity={0.7}>
          <Text className="text-[9px] text-gold font-bold tracking-[2px]" style={{ fontFamily: FONTS.mono }}>
            {playing ? "■ STOP" : "▶ PLAY"}
          </Text>
        </TouchableOpacity>
      </View>
      <View className="flex-row flex-wrap -m-1">
        {words.map((w, i) => (
          <WordChip key={i} word={w} highlighted={activeIdx === i}
            onPress={() => { stop(); setActiveIdx(i); }} />
        ))}
      </View>
    </View>
  );
}

function AyahDisplay({ result }: { result: MatchResult }) {
  const { colors } = useAppTheme();
  const [tab, setTab] = useState<"trans" | "meaning" | "words">("trans");
  const TABS = [
    { key: "trans", label: "Transliteration" },
    { key: "meaning", label: "Translation" },
    { key: "words", label: "Word by Word" },
  ] as const;
  return (
    <Animated.View entering={FadeInDown.delay(200).duration(600).springify()}
      className="bg-bg-card border border-green-dim rounded-card-lg overflow-hidden mb-4">
      <View className="flex-row items-center gap-3 p-4 pb-0">
        <View className="w-10 h-10 rounded-full bg-bg-elevated border border-gold/30 items-center justify-center">
          <Text className="text-base font-bold text-gold">{result.ayah}</Text>
        </View>
        <View>
          <Text className="text-[9px] text-text-muted tracking-[2px]" style={{ fontFamily: FONTS.mono }}>AYAH {result.ayah}</Text>
          <Text className="text-xs text-text-secondary mt-0.5">Verse {result.ayah} of Surah {result.surah}</Text>
        </View>
      </View>
      <View className="p-4 pt-3">
        <LinearGradient colors={[colors.bgElevated, colors.bgCard]} className="rounded-card p-5 border border-green-dim items-end gap-2">
          <Text className="text-right w-full"
            style={{ fontFamily: FONTS.arabicBold, fontSize: 28, color: colors.textPrimary, lineHeight: 52, writingDirection: "rtl" } as any}>
            {result.text_uthmani}
          </Text>
          <Text style={{ fontFamily: FONTS.arabic, fontSize: 20, color: colors.gold, opacity: 0.6 }}>۝{result.ayah}</Text>
        </LinearGradient>
      </View>
      <View className="flex-row border-t border-green-dim px-1 pt-1">
        {TABS.map((t) => (
          <TouchableOpacity key={t.key}
            onPress={() => { setTab(t.key); Haptics.selectionAsync(); }}
            className={`flex-1 py-2.5 items-center rounded-[10px] ${tab === t.key ? "bg-bg-elevated" : ""}`}
            activeOpacity={0.7}>
            <Text className={`text-[11px] font-medium ${tab === t.key ? "text-gold font-bold" : "text-text-muted"}`}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <View className="p-5 min-h-[100px]">
        {tab === "trans" && (
          <Animated.View entering={FadeIn.duration(300)}>
            <Text className="text-[17px] leading-7 italic text-text-secondary" style={{ fontFamily: FONTS.serif }}>
              {result.text_transliteration}
            </Text>
          </Animated.View>
        )}
        {tab === "meaning" && (
          <Animated.View entering={FadeIn.duration(300)}>
            <Text className="text-base leading-7 text-text-primary" style={{ fontFamily: FONTS.serif }}>
              {result.translation_en}
            </Text>
          </Animated.View>
        )}
        {tab === "words" && (
          <Animated.View entering={FadeIn.duration(300)}>
            <WordByWordSection words={result.words} autoStart />
          </Animated.View>
        )}
      </View>
    </Animated.View>
  );
}

interface Props {
  result: MatchResult;
  onReset: () => void;
  backLabel?: string;
  saveToHistory?: boolean;
}

export default function ResultScreen({ result, onReset, backLabel = "← Listen Again", saveToHistory = true }: Props) {
  const { colors, isDarkMode } = useAppTheme();
  const { add } = useHistory();
  useEffect(() => { if (saveToHistory) add(result); }, [result.verse_key]);
  const handleReset = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); onReset(); };

  return (
    <View className="flex-1 bg-bg">
      <LinearGradient colors={[colors.bg, isDarkMode ? "#071007" : "#F0F0E0", colors.bg]} className="absolute inset-0" />
      <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
        <View className="flex-row items-center justify-between px-5 py-3 border-b border-green-dim">
          <TouchableOpacity onPress={handleReset}
            className="px-3 py-2 rounded-full bg-bg-card border border-green-dim" activeOpacity={0.7}>
            <Text className="text-[13px] text-text-secondary font-medium">{backLabel}</Text>
          </TouchableOpacity>
          <Text className="text-[15px] font-semibold text-text-primary">Result</Text>
          <View className="w-20" />
        </View>
        <ScrollView showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20 }} bounces>
          <Animated.View entering={SlideInUp.delay(100).duration(500).springify()}
            className="rounded-card-lg overflow-hidden mb-4"
            style={{ shadowColor: "#000", shadowOffset: { width: 0, height: 8 }, shadowRadius: 20, shadowOpacity: 0.5, elevation: 10 }}>
            <LinearGradient colors={isDarkMode ? ["#132518", "#0A1A0A"] : ["#F4F6F4", "#E8ECE8"]}
              className="border border-gold-dim/30 rounded-card-lg p-5">
              <Text className="absolute right-2.5 top-2.5 opacity-60" pointerEvents="none"
                style={{ fontFamily: FONTS.arabicBold, fontSize: 96, color: colors.goldFaint }}>
                {result.surah_name_arabic}
              </Text>
              <View className="flex-row justify-between items-start">
                <View className="flex-1 pr-3">
                  <Text className="text-[9px] text-gold-dim tracking-[3px] mb-2" style={{ fontFamily: FONTS.mono }}>
                    SURAH {result.surah} · JUZ {result.juz}
                  </Text>
                  <Text className="text-[28px] font-extrabold text-text-primary leading-8 tracking-tight">
                    {result.surah_name_english}
                  </Text>
                  <Text className="text-[13px] text-text-secondary italic mt-1" style={{ fontFamily: FONTS.serif }}>
                    {result.surah_name_meaning}
                  </Text>
                </View>
                <Text style={{ fontFamily: FONTS.arabicBold, fontSize: 38, color: colors.gold, lineHeight: 52 }}>
                  {result.surah_name_arabic}
                </Text>
              </View>
              <View className="h-px bg-green-dim my-4" />
              <AudioPlayerSection result={result} />
              <ConfidenceBadge value={result.confidence} />
            </LinearGradient>
          </Animated.View>

          <AyahDisplay result={result} />

          <Animated.View entering={FadeInDown.delay(400).duration(500)} className="flex-row gap-2 mb-4">
            {[
              { label: "HASHES\nMATCHED", value: String(result.matched_hashes) },
              { label: "QUERY\nHASHES", value: String(result.query_hashes) },
              { label: "TIME\nOFFSET", value: `${result.time_offset.toFixed(1)}s` },
            ].map((m) => (
              <View key={m.label} className="flex-1 bg-bg-card border border-green-dim rounded-card p-3 items-center gap-1">
                <Text className="text-base font-extrabold text-text-primary">{m.value}</Text>
                <Text className="text-[8px] text-text-muted text-center leading-3 tracking-[1.5px]"
                  style={{ fontFamily: FONTS.mono }}>{m.label}</Text>
              </View>
            ))}
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(500).duration(500)}>
            <TouchableOpacity onPress={handleReset}
              className="rounded-card-lg overflow-hidden border border-gold-dim/30" activeOpacity={0.8}>
              <LinearGradient colors={[colors.goldDim + "44", colors.goldGhost]}
                className="flex-row items-center justify-center gap-2.5 py-[18px]">
                <Text className="text-xl" style={{ color: colors.gold }}>◎</Text>
                <Text className="text-base font-semibold text-gold">Listen Again</Text>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
          <View className="h-12" />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}