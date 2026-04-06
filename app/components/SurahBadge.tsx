import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { C, FONTS, LIGHT_COLORS, DARK_COLORS } from "@/utils/theme";
import { useAppTheme } from "@/hooks/useAppTheme";

interface Props {
  surah: number; ayah: number; nameEnglish: string; nameArabic: string;
  meaning: string; confidence: number; timestamp?: number; 
  isFavorite?: boolean; onToggleFavorite?: () => void; onPress?: () => void;
}

export function SurahBadge({ 
  surah, ayah, nameEnglish, nameArabic, meaning, confidence, 
  timestamp, isFavorite, onToggleFavorite, onPress 
}: Props) {
  const { colors, isDarkMode } = useAppTheme();
  const timeStr = timestamp
    ? new Date(timestamp).toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;
  const confColor = confidence >= 80 ? colors.gold : confidence >= 60 ? colors.green : colors.error;

  return (
    <View className="mb-2.5 relative">
      <TouchableOpacity onPress={onPress} activeOpacity={0.75}>
        <LinearGradient colors={isDarkMode ? ["#0F1E0F", "#0A140A"] : ["#F4F6F4", "#E8ECE8"]}
          className="flex-row items-center gap-3.5 p-4 rounded-card border border-green-dim">
          <View className="w-11 h-11 rounded-full bg-bg-elevated border border-gold-dim/30 items-center justify-center shrink-0">
            <Text className="text-[15px] font-bold text-gold">{surah}</Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-[15px] font-bold text-text-primary">{nameEnglish}</Text>
            <Text className="text-xs text-text-secondary italic" style={{ fontFamily: FONTS.serif }}>{meaning}</Text>
            <Text className="text-[11px] text-text-muted mt-0.5">Ayah {ayah}</Text>
          </View>
          <View className="items-end gap-1">
            <Text style={{ fontFamily: FONTS.arabicBold, fontSize: 20, color: colors.gold }}>{nameArabic}</Text>
            <View className="flex-row items-center gap-1 px-2 py-[3px] rounded-full border bg-bg-card"
              style={{ borderColor: confColor + "66" }}>
              <View className="w-[5px] h-[5px] rounded-full" style={{ backgroundColor: confColor }} />
              <Text className="text-[10px] font-bold" style={{ color: confColor }}>{confidence}%</Text>
            </View>
            {timeStr && <Text className="text-[9px] text-text-ghost">{timeStr}</Text>}
          </View>
        </LinearGradient>
      </TouchableOpacity>
      {onToggleFavorite && (
        <TouchableOpacity 
          onPress={(e) => { e.stopPropagation(); onToggleFavorite(); }}
          className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-bg-card border border-green-dim items-center justify-center shadow-sm"
          activeOpacity={0.7}
        >
          <Text className={`text-[12px] ${isFavorite ? "text-gold" : "text-text-muted opacity-40"}`}>
            {isFavorite ? "♥" : "♡"}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}