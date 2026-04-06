import { Tabs } from "expo-router";
import { View, Text, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C, FONTS, LIGHT_COLORS, DARK_COLORS } from "@/utils/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import React from "react";

const TABS = [
  { name: "index",    label: "Home",     arabic: "البيت"   },
  { name: "browse",   label: "Browse",   arabic: "تصفح"    },
  { name: "memorize", label: "Memorize", arabic: "الحفظ"   },
  { name: "history",  label: "History",  arabic: "السجل"   },
  { name: "settings", label: "Settings", arabic: "الإعداد" },
] as const;

function CustomTabBar({ state, navigation }: any) {
  const { colors, isDarkMode } = useAppTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: isDarkMode ? "#070F07" : "#F4F6F4", paddingBottom: Math.max(insets.bottom, 12) }}>
      <View className="h-px bg-green-dim mx-6" />
      <View className="flex-row px-4 pt-2.5">
        {state.routes.map((route: any, index: number) => {
          const isFocused = state.index === index;
          const tab = TABS[index];
          if (!tab) return null;
          return (
            <TouchableOpacity
              key={route.key}
              onPress={() => { if (!isFocused) navigation.navigate(route.name); }}
              className="flex-1 items-center justify-center py-1.5 gap-0.5 relative"
              activeOpacity={0.7}
            >
              {isFocused && (
                <View className="absolute top-[-2px] w-7 h-[3px] rounded-sm bg-gold" />
              )}
              <Text
                className="text-base leading-5"
                style={{ fontFamily: FONTS.arabic, color: isFocused ? colors.gold : (isDarkMode ? "#2A4A2A" : "#A0B0A0") }}
              >
                {tab.arabic}
              </Text>
              <Text
                className="text-[10px] font-medium tracking-[0.5px]"
                style={{ color: isFocused ? colors.textSecondary : (isDarkMode ? "#2A4A2A" : "#A0B0A0") }}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <CustomTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="browse" />
      <Tabs.Screen name="memorize" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}