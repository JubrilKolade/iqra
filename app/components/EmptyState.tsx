import React from "react";
import { View, Text } from "react-native";
import { FONTS } from "@/utils/theme";

interface Props { arabic?: string; title: string; subtitle: string; }

export function EmptyState({ arabic = "◌", title, subtitle }: Props) {
  return (
    <View className="flex-1 items-center justify-center p-10">
      <Text className="text-[56px] text-gold-dim opacity-40 mb-4" style={{ fontFamily: FONTS.arabicBold }}>
        {arabic}
      </Text>
      <Text className="text-lg font-bold text-text-primary text-center mb-2">{title}</Text>
      <Text className="text-[14px] text-text-muted text-center leading-[22px] italic" style={{ fontFamily: FONTS.serif }}>
        {subtitle}
      </Text>
    </View>
  );
}
