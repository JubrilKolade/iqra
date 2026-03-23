import React, { useState, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, FlatList } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, Layout } from "react-native-reanimated";
import { useFocusEffect } from "expo-router";
import { C, FONTS } from "@/utils/theme";
import { memorizationStore, MemorizedVerse, Reflection } from "@/store/memorizationStore";
import { SURAH_LIST } from "@/utils/quranData";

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
  const [activeTab, setActiveTab] = useState<"progress" | "reflections">("progress");
  const [memorized, setMemorized] = useState<MemorizedVerse[]>([]);
  const [reflections, setReflections] = useState<Reflection[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [m, r] = await Promise.all([
      memorizationStore.getMemorized(),
      memorizationStore.getReflections()
    ]);
    setMemorized(m);
    setReflections(r);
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

  return (
    <View className="flex-1 bg-bg">
      <LinearGradient colors={[C.bg, "#071007", C.bg]} className="absolute inset-0" />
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
            color={C.gold} 
          />
          <StatCard 
            label="Reflections" 
            value={reflections.length} 
            icon="✍️" 
            color={C.greenMid} 
          />
        </View>

        {/* Tab Switcher */}
        <View className="flex-row px-6 mb-6">
          <TouchableOpacity 
            onPress={() => { setActiveTab("progress"); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            className={`flex-1 py-3 rounded-l-xl border-y border-l items-center ${activeTab === "progress" ? "bg-gold border-gold" : "bg-bg-card border-green-dim"}`}
          >
            <Text className={`text-xs font-bold ${activeTab === "progress" ? "text-bg" : "text-text-muted"}`}>PROGRESS</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => { setActiveTab("reflections"); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            className={`flex-1 py-3 rounded-r-xl border items-center ${activeTab === "reflections" ? "bg-gold border-gold" : "bg-bg-card border-green-dim"}`}
          >
            <Text className={`text-xs font-bold ${activeTab === "reflections" ? "text-bg" : "text-text-muted"}`}>REFLECTIONS</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={C.gold} />
          </View>
        ) : activeTab === "progress" ? (
          <FlatList
            data={memorized}
            keyExtractor={(item) => `${item.surah}:${item.ayah}`}
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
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
                  <Text style={{ fontFamily: FONTS.arabic, color: C.gold, fontSize: 18 }}>{surah?.name}</Text>
                </Animated.View>
              );
            }}
          />
        ) : (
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
                <View className="flex-row items-center justify-between mb-3">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-gold text-[10px] font-bold tracking-widest uppercase">
                      {item.surahName} • Ayah {item.ayah}
                    </Text>
                    <Text className="text-text-muted text-[10px]">• {new Date(item.date).toLocaleDateString()}</Text>
                  </View>
                  <TouchableOpacity onPress={() => deleteReflection(item.id)}>
                    <Text className="text-danger text-[10px] font-bold">DELETE</Text>
                  </TouchableOpacity>
                </View>
                <Text className="text-text-primary leading-6 italic text-sm">"{item.text}"</Text>
              </Animated.View>
            )}
          />
        )}
      </SafeAreaView>
    </View>
  );
}
