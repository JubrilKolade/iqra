import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Switch } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { C, FONTS } from "@/utils/theme";

const RECITERS = [
  { id: 1, name: "Mishary Al-Afasy",   arabic: "مشاري العفاسي",    flag: "🇰🇼" },
  { id: 2, name: "Abdul Basit",        arabic: "عبد الباسط",        flag: "🇪🇬" },
  { id: 3, name: "Saad Al-Ghamdi",     arabic: "سعد الغامدي",       flag: "🇸🇦" },
  { id: 4, name: "Mahmoud Khalil",     arabic: "محمود خليل الحصري", flag: "🇪🇬" },
];
const SETTINGS_KEY = "quran_listen_settings_v1";

function SectionHeader({ title }: { title: string }) {
  return (
    <Text className="text-[10px] text-text-muted tracking-[3px] mb-2.5 pl-1" style={{ fontFamily: FONTS.mono }}>
      {title}
    </Text>
  );
}

function SettingRow({ label, sub, right, onPress, border = true }: {
  label: string; sub?: string; right?: React.ReactNode; onPress?: () => void; border?: boolean;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={onPress ? 0.7 : 1}
      className={`flex-row items-center justify-between px-4 py-3.5 min-h-[56px] ${border ? "border-b border-green-dim" : ""}`}>
      <View className="flex-1 pr-3">
        <Text className="text-[14px] text-text-primary font-medium">{label}</Text>
        {sub && <Text className="text-[11px] text-text-muted mt-0.5 leading-4">{sub}</Text>}
      </View>
      {right && <View>{right}</View>}
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const [selectedReciter, setSelectedReciter] = useState(1);
  const [autoPlay, setAutoPlay] = useState(true);
  const [hapticsOn, setHapticsOn] = useState(true);

  React.useEffect(() => {
    AsyncStorage.getItem(SETTINGS_KEY).then((raw) => {
      if (!raw) return;
      try {
        const s = JSON.parse(raw);
        if (s.reciter_id) setSelectedReciter(s.reciter_id);
        if (typeof s.autoPlay === "boolean") setAutoPlay(s.autoPlay);
        if (typeof s.haptics === "boolean") setHapticsOn(s.haptics);
      } catch {}
    });
  }, []);

  const save = async (key: string, value: unknown) => {
    try {
      const raw = await AsyncStorage.getItem(SETTINGS_KEY);
      const s = raw ? JSON.parse(raw) : {};
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...s, [key]: value }));
    } catch {}
  };

  return (
    <View className="flex-1 bg-bg">
      <LinearGradient colors={[C.bg, "#071007", C.bg]} className="absolute inset-0" />
      <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
        <View className="px-6 pt-4 pb-3.5">
          <Text className="text-[26px] font-extrabold text-text-primary tracking-tight">Settings</Text>
        </View>
        <View className="h-px bg-green-dim mx-6" />

        <ScrollView contentContainerStyle={{ padding: 20 }} showsVerticalScrollIndicator={false}>

          {/* Reciter */}
          <Animated.View entering={FadeInDown.delay(50).duration(400)} className="mb-6">
            <SectionHeader title="RECITER" />
            <View className="bg-bg-card border border-green-dim rounded-card overflow-hidden">
              <Text className="text-xs text-text-muted leading-[18px] p-3.5 pb-2 italic border-b border-green-dim"
                style={{ fontFamily: FONTS.serif }}>
                Must match the reciter ingested in your backend database.
              </Text>
              {RECITERS.map((r, i) => {
                const isSelected = r.id === selectedReciter;
                return (
                  <TouchableOpacity key={r.id}
                    onPress={() => { Haptics.selectionAsync(); setSelectedReciter(r.id); save("reciter_id", r.id); }}
                    className={`flex-row items-center justify-between px-4 py-3.5 ${i < RECITERS.length - 1 ? "border-b border-green-dim" : ""}`}
                    activeOpacity={0.7}>
                    <View className="flex-row items-center gap-3">
                      <Text className="text-[22px]">{r.flag}</Text>
                      <View>
                        <Text className={`text-[14px] font-medium ${isSelected ? "text-gold" : "text-text-primary"}`}>
                          {r.name}
                        </Text>
                        <Text className="text-[14px] text-text-muted mt-0.5" style={{ fontFamily: FONTS.arabic }}>
                          {r.arabic}
                        </Text>
                      </View>
                    </View>
                    <View className={`w-5 h-5 rounded-full border-2 items-center justify-center ${isSelected ? "border-gold" : "border-green-mid"}`}>
                      {isSelected && <View className="w-2.5 h-2.5 rounded-full bg-gold" />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>

          {/* Preferences */}
          <Animated.View entering={FadeInDown.delay(100).duration(400)} className="mb-6">
            <SectionHeader title="PREFERENCES" />
            <View className="bg-bg-card border border-green-dim rounded-card overflow-hidden">
              <SettingRow
                label="Auto-play word highlight"
                sub="Animate word-by-word on result screen"
                border={false}
                right={
                  <Switch value={autoPlay}
                    onValueChange={(v) => { setAutoPlay(v); save("autoPlay", v); Haptics.selectionAsync(); }}
                    trackColor={{ true: C.gold, false: C.greenDim }} thumbColor={C.textPrimary} />
                }
              />
            </View>
          </Animated.View>

          {/* Accessibility */}
          <Animated.View entering={FadeInDown.delay(150).duration(400)} className="mb-6">
            <SectionHeader title="ACCESSIBILITY" />
            <View className="bg-bg-card border border-green-dim rounded-card overflow-hidden">
              <SettingRow
                label="Haptic feedback"
                sub="Vibration on button taps"
                border={false}
                right={
                  <Switch value={hapticsOn}
                    onValueChange={(v) => { setHapticsOn(v); save("haptics", v); if (v) Haptics.selectionAsync(); }}
                    trackColor={{ true: C.gold, false: C.greenDim }} thumbColor={C.textPrimary} />
                }
              />
            </View>
          </Animated.View>

          {/* About */}
          <Animated.View entering={FadeInDown.delay(200).duration(400)} className="mb-6">
            <SectionHeader title="ABOUT" />
            <View className="bg-bg-card border border-green-dim rounded-card overflow-hidden">
              {[
                { label: "Algorithm",     sub: "Wang 2003 audio fingerprinting" },
                { label: "Quran data",    sub: "quran.com API — verses, words, translations" },
                { label: "Audio source",  sub: "cdn.islamic.network per-ayah MP3s" },
                { label: "Version",       sub: "1.0.0 — Expo SDK 54 + NativeWind v4", last: true },
              ].map((item) => (
                <SettingRow key={item.label} label={item.label} sub={item.sub} border={!item.last} />
              ))}
            </View>
          </Animated.View>

          <View className="h-10" />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
