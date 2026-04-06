import React, { useState, useEffect } from "react";
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, TextInput, Modal, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_BASE_URL } from "@/services/api";
import { SurahInfo } from "@/utils/quranData";
import { FONTS, LIGHT_COLORS, DARK_COLORS } from "@/utils/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { memorizationStore } from "@/store/memorizationStore";
import { DownloadManager } from "@/services/DownloadManager";
import { downloadStore } from "@/store/downloadStore";
import { QuizModal } from "@/components/QuizModal";
import { ShareModal } from "@/components/ShareModal";

interface VerseItemProps {
  verse: any;
  index: number;
  isMemorizeMode: boolean;
  onReflect: (verse: any) => void;
  onQuiz: (verse: any) => void;
  onShare: (verse: any) => void;
  isOffline: boolean;
  reciterId: number;
}

function VerseItem({ verse, index, isMemorizeMode, onReflect, onQuiz, onShare, isOffline, reciterId }: VerseItemProps) {
  const { colors } = useAppTheme();
  const [audioUrl, setAudioUrl] = useState(`https://everyayah.com/data/Alafasy_128kbps/${String(verse.surah).padStart(3, "0")}${String(verse.ayah).padStart(3, "0")}.mp3`);

  const player = useAudioPlayer(audioUrl);
  const status = useAudioPlayerStatus(player);
  const [isMemorized, setIsMemorized] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);
  const [showArabic, setShowArabic] = useState(!isMemorizeMode);
  const [fontSize, setFontSize] = useState(24);
  const [fontFamily, setFontFamily] = useState("arabicBold");

  useEffect(() => {
    const updateAudioSource = async () => {
      if (isOffline) {
        const localUri = await DownloadManager.getLocalAyahUri(verse.surah, verse.ayah, reciterId);
        if (localUri) setAudioUrl(localUri);
      } else {
        setAudioUrl(`https://everyayah.com/data/Alafasy_128kbps/${String(verse.surah).padStart(3, "0")}${String(verse.ayah).padStart(3, "0")}.mp3`);
      }
    };
    updateAudioSource();
  }, [isOffline, verse.surah, verse.ayah, reciterId]);

  useEffect(() => {
    memorizationStore.isMemorized(verse.surah, verse.ayah).then(setIsMemorized);
    AsyncStorage.getItem("quran_listen_settings_v1").then((raw) => {
      if (raw) {
        const s = JSON.parse(raw);
        if (s.fontSize) setFontSize(s.fontSize);
        if (s.fontFamily) setFontFamily(s.fontFamily);
      }
    });
  }, [verse.surah, verse.ayah]);

  useEffect(() => {
    player.loop = isRepeat;
  }, [isRepeat, player]);

  useEffect(() => {
    setShowArabic(!isMemorizeMode);
  }, [isMemorizeMode]);

  const togglePlayback = () => {
    if (status.playing) {
      player.pause();
    } else {
      player.play();
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const toggleMemorized = async () => {
    const added = await memorizationStore.toggleMemorized(verse.surah, verse.ayah);
    setIsMemorized(added);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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
            className={`w-10 h-10 rounded-full border items-center justify-center ${status.playing ? "bg-gold border-gold" : "bg-gold/10 border-gold/20"}`}
            activeOpacity={0.7}
          >
            <Text className={`text-xs ${status.playing ? "text-bg" : "text-gold"}`}>{status.playing ? "Ⅱ" : "▶"}</Text>
          </TouchableOpacity>

          {/* Memorization Controls */}
          <TouchableOpacity
            onPress={() => setIsRepeat(!isRepeat)}
            className={`w-8 h-8 rounded-full border items-center justify-center ${isRepeat ? "bg-green-mid border-green-mid" : "bg-bg-elevated border-green-dim"}`}
          >
            <Text className={`text-[10px] ${isRepeat ? "text-bg font-bold" : "text-text-muted"}`}>🔁</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={isMemorizeMode ? 0.7 : 1}
          onPress={() => isMemorizeMode && setShowArabic(!showArabic)}
          className="flex-1 ml-4"
        >
          {showArabic ? (
            <Animated.Text
              entering={FadeIn}
              className="text-right"
              style={{ fontFamily: FONTS[fontFamily as keyof typeof FONTS] || FONTS.arabicBold, fontSize: fontSize, color: colors.textPrimary, lineHeight: fontSize * 1.8, writingDirection: "rtl" } as any}
            >
              {verse.text_uthmani}
            </Animated.Text>
          ) : (
            <View className="bg-bg-elevated/50 border border-dashed border-green-dim rounded-lg h-12 items-center justify-center">
              <Text className="text-text-muted text-xs italic">Tap to reveal Arabic</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View className="h-px bg-green-dim/30 my-3" />

      <Text className="text-base text-text-primary italic leading-6 mb-2" style={{ fontFamily: FONTS.serif }}>
        {verse.text_transliteration}
      </Text>
      <Text className="text-sm text-text-secondary leading-6" style={{ fontFamily: FONTS.serif }}>
        {verse.translation_en}
      </Text>

      {/* Action Buttons */}
      <View className="flex-row items-center justify-end mt-4 gap-3">
        <TouchableOpacity
          onPress={() => onShare(verse)}
          className="w-10 h-10 rounded-full bg-gold/10 border border-gold/20 items-center justify-center"
        >
          <Text className="text-xs">📤</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onQuiz(verse)}
          className="px-4 py-2 rounded-full bg-gold/10 border border-gold/20 flex-row items-center gap-2"
        >
          <Text className="text-[12px] text-gold font-bold">Quiz</Text>
          <Text className="text-[10px]">🎯</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onReflect(verse)}
          className="px-4 py-2 rounded-full bg-bg-elevated border border-green-dim flex-row items-center gap-2"
        >
          <Text className="text-[12px] text-text-primary">Reflection</Text>
          <Text className="text-[10px]">✍️</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={toggleMemorized}
          className={`px-4 py-2 rounded-full border flex-row items-center gap-2 ${isMemorized ? "bg-gold/20 border-gold" : "bg-bg-elevated border-green-dim"}`}
        >
          <Text className={`text-[12px] ${isMemorized ? "text-gold font-bold" : "text-text-primary"}`}>
            {isMemorized ? "Memorized" : "Mark Memorized"}
          </Text>
          <Text className="text-[10px]">{isMemorized ? "✅" : "🔖"}</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

export default function SurahViewScreen({ surah, onBack }: { surah: SurahInfo; onBack: () => void }) {
  const { colors, isDarkMode } = useAppTheme();
  const [loading, setLoading] = useState(true);
  const [verses, setVerses] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isMemorizeMode, setIsMemorizeMode] = useState(false);
  const [reflectingVerse, setReflectingVerse] = useState<any>(null);
  const [reflectionText, setReflectionText] = useState("");
  const [quizzingVerse, setQuizzingVerse] = useState<any>(null);
  const [sharingVerse, setSharingVerse] = useState<any>(null);

  const [isOffline, setIsOffline] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [reciterId, setReciterId] = useState(1);

  useEffect(() => {
    // Load reciter and check offline status
    const init = async () => {
      const settings = await AsyncStorage.getItem("quran_listen_settings_v1");
      const rId = settings ? JSON.parse(settings).reciter_id || 1 : 1;
      setReciterId(rId);

      const offline = await downloadStore.isDownloaded(surah.id, rId);
      setIsOffline(offline);
    };
    init();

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

  const handleDownload = async () => {
    if (isOffline) {
      await DownloadManager.deleteSurah(surah.id, reciterId);
      setIsOffline(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else {
      setIsDownloading(true);
      const ayahNumbers = verses.map(v => v.ayah);
      await DownloadManager.downloadSurah(surah.id, ayahNumbers, reciterId, (p) => {
        setDownloadProgress(p);
      });
      setIsDownloading(false);
      setIsOffline(true);
      setDownloadProgress(0);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const saveReflection = async () => {
    if (!reflectionText.trim() || !reflectingVerse) return;
    await memorizationStore.addReflection(
      reflectingVerse.surah,
      reflectingVerse.ayah,
      reflectionText,
      surah.transliteration,
      reflectingVerse.text_uthmani,
      reflectingVerse.translation_en
    );
    setReflectingVerse(null);
    setReflectionText("");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <View className="flex-1 bg-bg">
      <LinearGradient colors={[colors.bg, isDarkMode ? "#071007" : "#F0F0E0", colors.bg]} className="absolute inset-0" />
      <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
        {/* Header */}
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

          <TouchableOpacity
            onPress={() => {
              setIsMemorizeMode(!isMemorizeMode);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }}
            className={`px-3 py-1.5 rounded-full border mr-3 ${isMemorizeMode ? "bg-gold border-gold" : "bg-bg-card border-green-dim"}`}
          >
            <Text className={`text-[10px] font-bold ${isMemorizeMode ? "text-bg" : "text-gold"}`}>
              {isMemorizeMode ? "MEMORIZE ON" : "MEMORIZE OFF"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleDownload}
            disabled={isDownloading}
            className={`w-10 h-10 rounded-full border items-center justify-center mr-3 ${isOffline ? "bg-gold border-gold" : "bg-bg-card border-green-dim"}`}
          >
            {isDownloading ? (
              <View className="items-center justify-center">
                <ActivityIndicator size="small" color={colors.bg} />
                <Text className="text-[8px] text-bg absolute font-bold">{Math.round(downloadProgress * 100)}%</Text>
              </View>
            ) : (
              <Text className={isOffline ? "text-bg" : "text-gold"}>{isOffline ? "✓" : "↓"}</Text>
            )}
          </TouchableOpacity>

          <Text style={{ fontFamily: FONTS.arabicBold, fontSize: 24, color: colors.gold }}>{surah.name}</Text>
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={colors.gold} size="large" />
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
            renderItem={({ item, index }) => (
              <VerseItem
                verse={item}
                index={index}
                isMemorizeMode={isMemorizeMode}
                onReflect={setReflectingVerse}
                onQuiz={setQuizzingVerse}
                onShare={setSharingVerse}
                isOffline={isOffline}
                reciterId={reciterId}
              />
            )}
            showsVerticalScrollIndicator={false}
          />
        )}

        {/* Quiz Modal */}
        <QuizModal
          visible={quizzingVerse !== null}
          surah={quizzingVerse?.surah}
          ayah={quizzingVerse?.ayah}
          surahName={surah.transliteration}
          onClose={() => setQuizzingVerse(null)}
        />

        {/* Share Modal */}
        <ShareModal
          visible={sharingVerse !== null}
          onClose={() => setSharingVerse(null)}
          data={{
            arabic: sharingVerse?.text_uthmani || "",
            translation: sharingVerse?.translation_en || "",
            info: `${surah.transliteration} • ${sharingVerse?.surah}:${sharingVerse?.ayah}`
          }}
        />

        {/* Reflection Modal */}
        <Modal
          visible={reflectingVerse !== null}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setReflectingVerse(null)}
        >
          <View className="flex-1 justify-end bg-black/60">
            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              className="bg-bg rounded-t-3xl border-t border-green-dim p-6"
            >
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-lg font-bold text-text-primary">Verse Reflection</Text>
                <TouchableOpacity onPress={() => setReflectingVerse(null)}>
                  <Text className="text-text-muted">Close</Text>
                </TouchableOpacity>
              </View>

              <Text className="text-gold text-xs font-bold mb-2 uppercase tracking-widest">
                Ayah {reflectingVerse?.ayah} of {surah.transliteration}
              </Text>

              <ScrollView className="max-h-32 mb-4 bg-bg-card p-4 rounded-xl border border-green-dim">
                <Text className="text-right text-lg text-text-primary mb-2" style={{ fontFamily: FONTS.arabic }}>
                  {reflectingVerse?.text_uthmani}
                </Text>
                <Text className="text-xs text-text-muted leading-5 italic">
                  "{reflectingVerse?.translation_en}"
                </Text>
              </ScrollView>

              <TextInput
                multiline
                placeholder="Write your reflection, thoughts, or what this verse means to you..."
                placeholderTextColor={colors.textMuted}
                className="bg-bg-elevated border border-green-dim rounded-xl p-4 text-text-primary text-base min-h-[120px] mb-6"
                textAlignVertical="top"
                value={reflectionText}
                onChangeText={setReflectionText}
                autoFocus
              />

              <TouchableOpacity
                onPress={saveReflection}
                className="bg-gold py-4 rounded-xl items-center shadow-lg shadow-gold/20"
              >
                <Text className="text-bg font-bold text-lg">Save Reflection</Text>
              </TouchableOpacity>
            </KeyboardAvoidingView>
          </View>
        </Modal>
      </SafeAreaView>
    </View>
  );
}