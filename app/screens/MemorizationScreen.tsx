import React, { useState, useCallback, useMemo } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, FlatList } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, Layout } from "react-native-reanimated";
import { useFocusEffect } from "expo-router";
import { C, FONTS, LIGHT_COLORS, DARK_COLORS } from "@/utils/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { memorizationStore, MemorizedVerse, Reflection, QuizAttempt } from "@/store/memorizationStore";
import { SURAH_LIST } from "@/utils/quranData";
import { ActivityChart } from "@/components/ActivityChart";
import { ShareModal } from "@/components/ShareModal";

function StatCard({ label, value, icon, color }: { label: string; value: string | number; icon: string; color: string }) {
  return (
    <View className="flex-1 bg-bg-card border border-green-dim rounded-2xl p-4 items-center justify-center">
      <Text className="text-2xl mb-1">{icon}</Text>
      <Text className="text-xl font-bold text-text-primary" style={{ color }}>{value}</Text>
      <Text className="text-[10px] text-text-muted uppercase tracking-widest mt-1">{label}</Text>
    </View>
  );
}

export default function MemorizationScreen() {
  const { colors, isDarkMode } = useAppTheme();
  const [activeTab, setActiveTab] = useState<"progress" | "reflections" | "quizzes">("progress");
  const [memorized, setMemorized] = useState<MemorizedVerse[]>([]);
  const [reflections, setReflections] = useState<Reflection[]>([]);
  const [streak, setStreak] = useState(0);
  const [activityHistory, setActivityHistory] = useState<{ date: string; count: number }[]>([]);
  const [quizzes, setQuizzes] = useState<QuizAttempt[]>([]);
  const [sharingData, setSharingData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [m, r, s, h, q] = await Promise.all([
      memorizationStore.getMemorized(),
      memorizationStore.getReflections(),
      memorizationStore.getStreak(),
      memorizationStore.getActivityHistory(),
      memorizationStore.getQuizHistory()
    ]);
    setMemorized(m);
    setReflections(r);
    setStreak(s);
    setActivityHistory(h);
    setQuizzes(q);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const deleteReflection = async (id: string) => {
    await memorizationStore.deleteReflection(id);
    setReflections(prev => prev.filter(r => r.id !== id));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const surahProgress = useMemo(() => {
    const counts: Record<number, number> = {};
    memorized.forEach(m => {
      counts[m.surah] = (counts[m.surah] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([id, count]) => {
        const surah = SURAH_LIST.find(s => s.id === Number(id));
        return {
          id: Number(id),
          count,
          total: surah?.total_verses || 1,
          name: surah?.transliteration || "Unknown",
          arabic: surah?.name || ""
        };
      })
      .sort((a, b) => b.count / b.total - a.count / a.total);
  }, [memorized]);

  return (
    <View className="flex-1 bg-bg">
      <LinearGradient colors={[colors.bg, isDarkMode ? "#071007" : "#F0F0E0", colors.bg]} className="absolute inset-0" />
      <SafeAreaView className="flex-1" edges={["top"]}>
        <View className="px-6 pt-4 pb-2">
          <Text className="text-[28px] font-extrabold text-text-primary tracking-tight">Hifz & Tadabbur</Text>
          <Text className="text-text-muted text-xs font-medium tracking-widest uppercase mt-1">Memorization & Reflection</Text>
        </View>

        <View className="flex-row gap-4 px-6 py-6">
          <StatCard 
            label="Memorized" 
            value={memorized.length} 
            icon="📖" 
            color={colors.gold} 
          />
          <StatCard 
            label="Streak" 
            value={`${streak} days`} 
            icon="🔥" 
            color={isDarkMode ? "#FF9500" : "#E67E22"} 
          />
          <StatCard 
            label="Reflections" 
            value={reflections.length} 
            icon="✍️" 
            color={isDarkMode ? "#34C759" : "#2E7D32"} 
          />
          <StatCard 
            label="Quizzes" 
            value={quizzes.length} 
            icon="🎯" 
            color={isDarkMode ? "#5AC8FA" : "#0277BD"} 
          />
        </View>

        {/* Total Quran Progress */}
        <View className="px-6 mb-6">
          <ActivityChart activities={activityHistory} />
          
          <View className="bg-bg-card border border-green-dim rounded-2xl p-5">
            <View className="flex-row justify-between items-end mb-3">
              <View>
                <Text className="text-text-muted text-[10px] uppercase tracking-widest mb-1">Total Progress</Text>
                <Text className="text-text-primary font-bold text-lg">
                  {((memorized.length / 6236) * 100).toFixed(2)}%
                </Text>
              </View>
              <Text className="text-text-muted text-[10px] font-medium">
                {memorized.length} / 6236 Ayahs
              </Text>
            </View>
            <View className="h-2 bg-bg-elevated rounded-full overflow-hidden">
              <View 
                style={{ width: `${Math.max(1, (memorized.length / 6236) * 100)}%` }} 
                className="h-full bg-gold rounded-full" 
              />
            </View>
          </View>
        </View>

        {/* Tab Switcher */}
        <View className="flex-row px-6 mb-6">
          <TouchableOpacity 
            onPress={() => { setActiveTab("progress"); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            className={`flex-1 py-3 rounded-l-xl border-y border-l items-center ${activeTab === "progress" ? "bg-gold border-gold" : "bg-bg-card border-green-dim"}`}
          >
            <Text className={`text-[10px] font-bold ${activeTab === "progress" ? "text-bg" : "text-text-muted"}`}>PROGRESS</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => { setActiveTab("reflections"); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            className={`flex-1 py-3 border items-center ${activeTab === "reflections" ? "bg-gold border-gold" : "bg-bg-card border-green-dim"}`}
          >
            <Text className={`text-[10px] font-bold ${activeTab === "reflections" ? "text-bg" : "text-text-muted"}`}>REFLECTIONS</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => { setActiveTab("quizzes"); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            className={`flex-1 py-3 rounded-r-xl border items-center ${activeTab === "quizzes" ? "bg-gold border-gold" : "bg-bg-card border-green-dim"}`}
          >
            <Text className={`text-[10px] font-bold ${activeTab === "quizzes" ? "text-bg" : "text-text-muted"}`}>QUIZZES</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={colors.gold} />
          </View>
        ) : activeTab === "progress" ? (
          <FlatList
            data={memorized}
            keyExtractor={(item) => `${item.surah}:${item.ayah}`}
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
            ListHeaderComponent={
              surahProgress.length > 0 ? (
                <View className="mb-8">
                  <Text className="text-text-muted text-[10px] uppercase tracking-widest mb-4">Surah Progress</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-6 px-6">
                    {surahProgress.map((p) => (
                      <View key={p.id} className="bg-bg-card border border-green-dim rounded-2xl p-4 mr-3 w-40">
                        <View className="flex-row justify-between items-center mb-2">
                          <Text className="text-text-primary font-bold text-xs" numberOfLines={1}>{p.name}</Text>
                          <Text style={{ fontFamily: FONTS.arabic, color: colors.gold, fontSize: 14 }}>{p.arabic}</Text>
                        </View>
                        <View className="flex-row justify-between items-end mb-1">
                          <Text className="text-[10px] text-text-muted">{p.count} / {p.total}</Text>
                          <Text className="text-[10px] text-gold font-bold">{Math.round((p.count / p.total) * 100)}%</Text>
                        </View>
                        <View className="h-1 bg-bg-elevated rounded-full overflow-hidden">
                          <View 
                            style={{ width: `${(p.count / p.total) * 100}%` }} 
                            className="h-full bg-gold rounded-full" 
                          />
                        </View>
                      </View>
                    ))}
                  </ScrollView>
                  <View className="mt-8 border-b border-green-dim/30" />
                  <Text className="text-text-muted text-[10px] uppercase tracking-widest mt-6 mb-4">Recent Verses</Text>
                </View>
              ) : null
            }
            ListEmptyComponent={
              <View className="items-center justify-center py-20 bg-bg-card/50 border border-dashed border-green-dim rounded-3xl">
                <Text className="text-3xl mb-4">📖</Text>
                <Text className="text-text-primary font-bold text-lg mb-1">Start your journey</Text>
                <Text className="text-text-muted text-center px-10 text-xs leading-5">
                  Mark verses as memorized while reading to track your progress here.
                </Text>
              </View>
            }
            renderItem={({ item, index }) => {
              const surah = SURAH_LIST.find(s => s.id === item.surah);
              return (
                <Animated.View 
                  entering={FadeInDown.delay(index * 50)}
                  layout={Layout.springify()}
                  className="bg-bg-card border border-green-dim rounded-2xl p-4 mb-3 flex-row items-center justify-between"
                >
                  <View className="flex-row items-center gap-4">
                    <View className="w-10 h-10 rounded-full bg-gold/10 border border-gold/20 items-center justify-center">
                      <Text className="text-gold font-bold text-xs">{item.ayah}</Text>
                    </View>
                    <View>
                      <Text className="text-text-primary font-bold">{surah?.transliteration}</Text>
                      <Text className="text-[10px] text-text-muted">Ayah {item.ayah} • {new Date(item.dateAdded).toLocaleDateString()}</Text>
                    </View>
                  </View>
                  <Text style={{ fontFamily: FONTS.arabic, color: colors.gold, fontSize: 18 }}>{surah?.name}</Text>
                </Animated.View>
              );
            }}
          />
        ) : activeTab === "reflections" ? (
          <FlatList
            data={reflections}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
            ListEmptyComponent={
              <View className="items-center justify-center py-20 bg-bg-card/50 border border-dashed border-green-dim rounded-3xl">
                <Text className="text-3xl mb-4">✍️</Text>
                <Text className="text-text-primary font-bold text-lg mb-1">No reflections yet</Text>
                <Text className="text-text-muted text-center px-10 text-xs leading-5">
                  Save your thoughts and deep dives into verses to see them listed here.
                </Text>
              </View>
            }
            renderItem={({ item, index }) => (
              <Animated.View 
                entering={FadeInDown.delay(index * 50)}
                layout={Layout.springify()}
                className="bg-bg-card border border-green-dim rounded-2xl p-5 mb-4"
              >
                <View className="flex-row justify-between items-center mb-3">
                  <Text className="text-gold text-[10px] font-bold uppercase tracking-widest">{item.surahName} • {item.surah}:{item.ayah}</Text>
                  <View className="flex-row gap-4">
                    <TouchableOpacity onPress={() => {
                      setSharingData({
                        arabic: item.arabic || "...",
                        translation: item.translation || "...",
                        info: `${item.surahName} • ${item.surah}:${item.ayah}`,
                        reflection: item.text
                      });
                    }}>
                      <Text className="text-gold text-xs">Share</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => deleteReflection(item.id)}>
                      <Text className="text-text-muted text-xs">Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <Text className="text-text-primary text-sm leading-6 italic">"{item.text}"</Text>
                <Text className="text-text-ghost text-[9px] mt-3 uppercase tracking-widest">{new Date(item.date).toLocaleDateString()}</Text>
              </Animated.View>
            )}
          />
        ) : (
          <FlatList
            data={quizzes}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
            ListEmptyComponent={
              <View className="items-center justify-center py-20 bg-bg-card/50 border border-dashed border-green-dim rounded-3xl">
                <Text className="text-3xl mb-4">🎯</Text>
                <Text className="text-text-primary font-bold text-lg mb-1">No quizzes taken</Text>
                <Text className="text-text-muted text-center px-10 text-xs leading-5">
                  Take a Hifz Challenge on any verse to test your memorization.
                </Text>
              </View>
            }
            renderItem={({ item, index }) => {
              const s = SURAH_LIST.find(sl => sl.id === item.surah);
              return (
                <Animated.View 
                  entering={FadeInDown.delay(index * 50)}
                  layout={Layout.springify()}
                  className="bg-bg-card border border-green-dim rounded-2xl p-5 mb-4 flex-row items-center"
                >
                  <View className="flex-1">
                    <Text className="text-gold text-[10px] font-bold uppercase tracking-widest">{s?.transliteration} • {item.surah}:{item.ayah}</Text>
                    <Text className="text-text-primary font-bold mt-1">Challenge Attempt</Text>
                    <Text className="text-text-ghost text-[9px] mt-1 uppercase tracking-widest">{new Date(item.date).toLocaleDateString()}</Text>
                  </View>
                  <View className={`w-12 h-12 rounded-full items-center justify-center border ${item.score === 1 ? "border-green-mid bg-green-mid/10" : "border-gold bg-gold/10"}`}>
                    <Text className={`text-xs font-bold ${item.score === 1 ? "text-green-mid" : "text-gold"}`}>{Math.round(item.score * 100)}%</Text>
                  </View>
                </Animated.View>
              );
            }}
          />
        )}
        <ShareModal 
          visible={!!sharingData} 
          onClose={() => setSharingData(null)} 
          data={sharingData} 
        />
      </SafeAreaView>
    </View>
  );
}