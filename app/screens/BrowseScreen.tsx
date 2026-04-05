import React, { useState, useMemo, useEffect, useCallback } from "react";
import { View, Text, FlatList, TouchableOpacity, TextInput, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, Layout } from "react-native-reanimated";
import { SURAH_LIST, SurahInfo } from "@/utils/quranData";
import { C, FONTS, LIGHT_COLORS, DARK_COLORS } from "@/utils/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { searchVerses } from "@/services/api";
import { downloadStore } from "@/store/downloadStore";
import { useFocusEffect } from "expo-router";

interface SurahItemProps {
  surah: SurahInfo;
  onPress: (surah: SurahInfo) => void;
  isDownloaded?: boolean;
}

function SurahItem({ surah, onPress, isDownloaded }: SurahItemProps) {
  const { isDarkMode, colors } = useAppTheme();
  return (
    <TouchableOpacity 
      onPress={() => onPress(surah)}
      activeOpacity={0.7}
      className="mb-3"
    >
      <LinearGradient 
        colors={isDarkMode ? ["#0F1E0F", "#0A140A"] : ["#F4F6F4", "#E8ECE8"]}
        className="flex-row items-center p-4 rounded-card border border-green-dim"
      >
        <View className="w-10 h-10 rounded-full bg-bg-elevated border border-gold-dim/30 items-center justify-center mr-4">
          <Text className="text-sm font-bold text-gold">{surah.id}</Text>
        </View>
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <Text className="text-[15px] font-bold text-text-primary">{surah.transliteration}</Text>
            {isDownloaded && (
              <View className="bg-gold/10 px-1.5 py-0.5 rounded-full border border-gold/20">
                <Text className="text-[8px] text-gold font-bold">OFFLINE</Text>
              </View>
            )}
          </View>
          <Text className="text-xs text-text-muted mt-0.5">{surah.translation} • {surah.total_verses} Verses</Text>
        </View>
        <View className="items-end">
          <Text style={{ fontFamily: FONTS.arabicBold, fontSize: 20, color: colors.gold }}>{surah.name}</Text>
          <Text className="text-[9px] text-text-ghost uppercase tracking-widest mt-1">{surah.type}</Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

function VerseResultItem({ verse, onPress }: { verse: any; onPress: (verse: any) => void }) {
  return (
    <TouchableOpacity 
      onPress={() => onPress(verse)}
      activeOpacity={0.7}
      className="mb-3 bg-bg-card border border-green-dim rounded-2xl p-4"
    >
      <View className="flex-row justify-between items-center mb-2">
        <Text className="text-gold text-[10px] font-bold tracking-widest uppercase">
          {verse.surah_name} • {verse.verse_key}
        </Text>
        <Text className="text-text-ghost text-[18px]" style={{ fontFamily: FONTS.arabic }}>۝</Text>
      </View>
      <Text className="text-right text-lg text-text-primary mb-2" style={{ fontFamily: FONTS.arabic, lineHeight: 32 }}>
        {verse.text_uthmani}
      </Text>
      <Text className="text-xs text-text-muted italic leading-5" numberOfLines={2}>
        "{verse.translation_en}"
      </Text>
    </TouchableOpacity>
  );
}

export default function BrowseScreen({ onSelectSurah }: { onSelectSurah: (surah: SurahInfo) => void }) {
  const { isDarkMode, colors } = useAppTheme();
  const [search, setSearch] = useState("");
  const [deepSearchResults, setDeepSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchMode, setSearchMode] = useState<"surah" | "verse" | "offline">("surah");
  const [downloadedSurahs, setDownloadedSurahs] = useState<number[]>([]);

  useFocusEffect(
    useCallback(() => {
      downloadStore.getDownloads().then(ds => {
        setDownloadedSurahs(ds.map(d => d.surahId));
      });
    }, [])
  );

  const filteredSurahs = useMemo(() => {
    let list = SURAH_LIST;
    if (searchMode === "offline") {
      list = SURAH_LIST.filter(s => downloadedSurahs.includes(s.id));
    }
    
    if (!search || searchMode === "verse") return list;
    const s = search.toLowerCase();
    return list.filter(item => 
      item.transliteration.toLowerCase().includes(s) || 
      item.translation.toLowerCase().includes(s) ||
      item.id.toString() === s
    );
  }, [search, searchMode, downloadedSurahs]);

  const performDeepSearch = useCallback(async (query: string) => {
    if (query.length < 3) {
      setDeepSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const resp = await searchVerses(query);
      setDeepSearchResults(resp.results);
    } catch (e) {
      console.error("Deep search error:", e);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    if (searchMode === "verse") {
      const timer = setTimeout(() => performDeepSearch(search), 500);
      return () => clearTimeout(timer);
    }
  }, [search, searchMode, performDeepSearch]);

  return (
    <View className="flex-1 bg-bg">
      <LinearGradient colors={[colors.bg, isDarkMode ? "#071007" : "#F0F0E0", colors.bg]} className="absolute inset-0" />
      
      <SafeAreaView className="flex-1" edges={["top"]}>
        <View className="px-6 pt-4 pb-2">
          <Text className="text-[26px] font-extrabold text-text-primary tracking-tight mb-4">Quran Library</Text>
          
          <View className="flex-row mb-4 bg-bg-card rounded-xl p-1 border border-green-dim">
            <TouchableOpacity 
              onPress={() => { setSearchMode("surah"); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              className={`flex-1 py-2 rounded-lg items-center ${searchMode === "surah" ? "bg-gold" : ""}`}
            >
              <Text className={`text-[10px] font-bold tracking-widest ${searchMode === "surah" ? "text-bg" : "text-text-muted"}`}>SURAHS</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => { setSearchMode("offline"); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              className={`flex-1 py-2 rounded-lg items-center ${searchMode === "offline" ? "bg-gold" : ""}`}
            >
              <Text className={`text-[10px] font-bold tracking-widest ${searchMode === "offline" ? "text-bg" : "text-text-muted"}`}>OFFLINE</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => { setSearchMode("verse"); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              className={`flex-1 py-2 rounded-lg items-center ${searchMode === "verse" ? "bg-gold" : ""}`}
            >
              <Text className={`text-[10px] font-bold tracking-widest ${searchMode === "verse" ? "text-bg" : "text-text-muted"}`}>DEEP SEARCH</Text>
            </TouchableOpacity>
          </View>

          <View className="flex-row items-center px-4 py-2.5 rounded-full bg-bg-card border border-green-dim">
            <Text className="mr-2 opacity-40">🔍</Text>
            <TextInput
              placeholder={searchMode === "surah" ? "Search surah name or number..." : "Search Arabic or English keywords..."}
              placeholderTextColor="#4A6A4A"
              className="flex-1 text-text-primary text-sm"
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
              autoCapitalize="none"
            />
            {(search.length > 0 || isSearching) && (
              <View className="flex-row items-center">
                {isSearching && <ActivityIndicator size="small" color={C.gold} className="mr-2" />}
                <TouchableOpacity onPress={() => setSearch("")}>
                  <Text className="text-text-muted text-xs px-2">✕</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {searchMode !== "verse" ? (
          <FlatList
            data={filteredSurahs}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
            renderItem={({ item, index }) => (
              <Animated.View entering={FadeInDown.delay(index % 10 * 50).duration(400)}>
                <SurahItem 
                  surah={item} 
                  isDownloaded={downloadedSurahs.includes(item.id)}
                  onPress={(s) => {
                    Haptics.selectionAsync();
                    onSelectSurah(s);
                  }} 
                />
              </Animated.View>
            )}
            showsVerticalScrollIndicator={false}
          />
        ) : (
          <FlatList
            data={deepSearchResults}
            keyExtractor={(item) => item.verse_key}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
            ListEmptyComponent={
              !isSearching && search.length >= 3 ? (
                <View className="items-center justify-center py-20">
                  <Text className="text-text-muted text-sm">No ayahs matched your search.</Text>
                </View>
              ) : search.length < 3 ? (
                <View className="items-center justify-center py-20">
                  <Text className="text-text-ghost text-xs tracking-widest uppercase">Enter at least 3 characters</Text>
                </View>
              ) : null
            }
            renderItem={({ item, index }) => (
              <Animated.View 
                entering={FadeInDown.delay(index % 10 * 50).duration(400)}
                layout={Layout.springify()}
              >
                <VerseResultItem 
                  verse={item} 
                  onPress={(v) => {
                    Haptics.selectionAsync();
                    const s = SURAH_LIST.find(sl => sl.id === v.surah);
                    if (s) onSelectSurah(s);
                  }}
                />
              </Animated.View>
            )}
            showsVerticalScrollIndicator={false}
          />
        )}
      </SafeAreaView>
    </View>
  );
}