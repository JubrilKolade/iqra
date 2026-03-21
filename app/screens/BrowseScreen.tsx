/**
 * BrowseScreen.tsx — NativeWind v4
 */
import React, { useState, useMemo } from "react";
import { View, Text, FlatList, TouchableOpacity, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SURAH_LIST, SurahInfo } from "@/utils/quranData";
import { C, FONTS } from "@/utils/theme";

interface SurahItemProps {
  surah: SurahInfo;
  onPress: (surah: SurahInfo) => void;
}

function SurahItem({ surah, onPress }: SurahItemProps) {
  return (
    <TouchableOpacity 
      onPress={() => onPress(surah)}
      activeOpacity={0.7}
      className="mb-3"
    >
      <LinearGradient 
        colors={["#0F1E0F", "#0A140A"]}
        className="flex-row items-center p-4 rounded-card border border-green-dim"
      >
        <View className="w-10 h-10 rounded-full bg-bg-elevated border border-gold-dim/30 items-center justify-center mr-4">
          <Text className="text-sm font-bold text-gold">{surah.id}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-[15px] font-bold text-text-primary">{surah.transliteration}</Text>
          <Text className="text-xs text-text-muted mt-0.5">{surah.translation} • {surah.total_verses} Verses</Text>
        </View>
        <View className="items-end">
          <Text style={{ fontFamily: FONTS.arabicBold, fontSize: 20, color: C.gold }}>{surah.name}</Text>
          <Text className="text-[9px] text-text-ghost uppercase tracking-widest mt-1">{surah.type}</Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

export default function BrowseScreen({ onSelectSurah }: { onSelectSurah: (surah: SurahInfo) => void }) {
  const [search, setSearch] = useState("");

  const filteredSurahs = useMemo(() => {
    if (!search) return SURAH_LIST;
    const s = search.toLowerCase();
    return SURAH_LIST.filter(item => 
      item.transliteration.toLowerCase().includes(s) || 
      item.translation.toLowerCase().includes(s) ||
      item.id.toString() === s
    );
  }, [search]);

  return (
    <View className="flex-1 bg-bg">
      <LinearGradient colors={[C.bg, "#071007", C.bg]} className="absolute inset-0" />
      <SafeAreaView className="flex-1" edges={["top"]}>
        <View className="px-6 pt-4 pb-4">
          <Text className="text-[26px] font-extrabold text-text-primary tracking-tight mb-4">Browse Quran</Text>
          
          <View className="flex-row items-center px-4 py-2.5 rounded-full bg-bg-card border border-green-dim">
            <Text className="mr-2 opacity-40">🔍</Text>
            <TextInput
              placeholder="Search by name, meaning or number..."
              placeholderTextColor="#4A6A4A"
              className="flex-1 text-text-primary text-sm"
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch("")}>
                <Text className="text-text-muted text-xs px-2">✕</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <FlatList
          data={filteredSurahs}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index % 10 * 50).duration(400)}>
              <SurahItem 
                surah={item} 
                onPress={(s) => {
                  Haptics.selectionAsync();
                  onSelectSurah(s);
                }} 
              />
            </Animated.View>
          )}
          showsVerticalScrollIndicator={false}
        />
      </SafeAreaView>
    </View>
  );
}
