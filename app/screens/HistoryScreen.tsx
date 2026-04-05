import React, { useState } from "react";
import { View, Text, FlatList, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, Layout } from "react-native-reanimated";
import { useHistory, HistoryEntry } from "@/store/historyStore";
import { SurahBadge } from "@/components/SurahBadge";
import { EmptyState } from "@/components/EmptyState";
import { C, LIGHT_COLORS, DARK_COLORS } from "@/utils/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import ResultScreen from "./ResultScreen";

export default function HistoryScreen() {
  const { colors, isDarkMode } = useAppTheme();
  const { entries, toggle, clear } = useHistory();
  const [viewing, setViewing] = useState<HistoryEntry | null>(null);

  if (viewing) {
    return (
      <ResultScreen
        result={viewing.result}
        onReset={() => setViewing(null)}
        backLabel="← History"
        saveToHistory={false}
      />
    );
  }

  const handleClear = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert("Clear History", "Remove all identified recitations?", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear All", style: "destructive", onPress: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        clear();
      }},
    ]);
  };

  const handleToggleFavorite = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggle(id);
  };

  return (
    <View className="flex-1 bg-bg">
      <LinearGradient colors={[colors.bg, isDarkMode ? "#071007" : "#F0F0E0", colors.bg]} className="absolute inset-0" />
      <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
        <View className="flex-row justify-between items-center px-6 pt-4 pb-3.5">
          <View>
            <Text className="text-[26px] font-extrabold text-text-primary tracking-tight">History</Text>
            <Text className="text-xs text-text-muted mt-0.5">
              {entries.length > 0 ? `${entries.length} identification${entries.length !== 1 ? "s" : ""}` : "No identifications yet"}
            </Text>
          </View>
          {entries.length > 0 && (
            <TouchableOpacity onPress={handleClear}
              className="px-3.5 py-1.5 rounded-full border border-danger/30 bg-danger/10" activeOpacity={0.7}>
              <Text className="text-xs font-semibold text-danger">Clear</Text>
            </TouchableOpacity>
          )}
        </View>
        <View className="h-px bg-green-dim mx-6" />
        {entries.length === 0 ? (
          <EmptyState arabic="◌" title="No History Yet"
            subtitle={"Tap the mic on the Home tab\nto identify your first recitation"} />
        ) : (
          <FlatList
            data={entries}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ padding: 20, paddingTop: 16 }}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => (
              <Animated.View entering={FadeInDown.delay(index * 40).duration(400)} layout={Layout.springify()}>
                <SurahBadge
                  surah={item.result.surah}
                  ayah={item.result.ayah}
                  nameEnglish={item.result.surah_name_english}
                  nameArabic={item.result.surah_name_arabic}
                  meaning={item.result.surah_name_meaning}
                  confidence={item.result.confidence}
                  timestamp={item.timestamp}
                  isFavorite={item.isFavorite}
                  onToggleFavorite={() => handleToggleFavorite(item.id)}
                  onPress={() => { Haptics.selectionAsync(); setViewing(item); }}
                />
              </Animated.View>
            )}
          />
        )}
      </SafeAreaView>
    </View>
  );
}