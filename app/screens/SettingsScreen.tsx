import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, TouchableOpacity, Switch, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useColorScheme } from "nativewind";
import { C, FONTS, LIGHT_COLORS, DARK_COLORS } from "@/utils/theme";
import { reminderStore, ReminderSettings } from "@/store/reminderStore";
import { NotificationService } from "@/services/NotificationService";
import { downloadStore } from "@/store/downloadStore";
import { DownloadManager } from "@/services/DownloadManager";
import SupportScreen from "@/screens/SupportScreen";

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
  const [fontSize, setFontSize] = useState(24);
  const [fontFamily, setFontFamily] = useState("arabicBold");
  const [reminders, setReminders] = useState<ReminderSettings | null>(null);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showSupport, setShowSupport] = useState(false);

  const { colorScheme, toggleColorScheme } = useColorScheme();
  const isDarkMode = colorScheme === "dark";

  useEffect(() => {
    // Load existing app settings
    AsyncStorage.getItem(SETTINGS_KEY).then((raw) => {
      if (!raw) return;
      try {
        const s = JSON.parse(raw);
        if (s.reciter_id) setSelectedReciter(s.reciter_id);
        if (typeof s.autoPlay === "boolean") setAutoPlay(s.autoPlay);
        if (typeof s.haptics === "boolean") setHapticsOn(s.haptics);
        if (s.fontSize) setFontSize(s.fontSize);
        if (s.fontFamily) setFontFamily(s.fontFamily);
        
        // Handle theme persistence
        if (s.theme && s.theme !== colorScheme) {
          if (s.theme === "dark" || s.theme === "light") {
            // NativeWind's setColorScheme can be used here if needed
          }
        }
      } catch {}
    });

    // Load reminder settings
    reminderStore.getSettings().then(setReminders);
  }, []);

  const saveReminders = async (newSettings: ReminderSettings) => {
    setReminders(newSettings);
    await reminderStore.saveSettings(newSettings);
    await NotificationService.scheduleReminder(newSettings);
  };

  const toggleReminders = async (enabled: boolean) => {
    if (enabled) {
      const token = await NotificationService.registerForPushNotificationsAsync();
      if (!token && Platform.OS !== 'web') {
        // Handle error if permission not granted
      }
    }
    if (reminders) {
      saveReminders({ ...reminders, enabled });
    }
  };

  const handleThemeToggle = () => {
    Haptics.selectionAsync();
    toggleColorScheme();
    const newTheme = colorScheme === "dark" ? "light" : "dark";
    save("theme", newTheme);
  };

  const clearDownloads = async () => {
    const ds = await downloadStore.getDownloads();
    for (const d of ds) {
      await DownloadManager.deleteSurah(d.surahId, d.reciterId);
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const resetOnboarding = async () => {
    await AsyncStorage.removeItem("iqra_onboarding_completed_v1");
    alert("Onboarding will show next time you restart the app.");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const onTimeChange = (event: any, selectedDate?: Date) => {
    setShowTimePicker(Platform.OS === 'ios');
    if (selectedDate && reminders) {
      saveReminders({ ...reminders, time: selectedDate.toISOString() });
    }
  };

  const save = async (key: string, value: unknown) => {
    try {
      const raw = await AsyncStorage.getItem(SETTINGS_KEY);
      const s = raw ? JSON.parse(raw) : {};
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...s, [key]: value }));
    } catch {}
  };

  const currentColors = isDarkMode ? DARK_COLORS : LIGHT_COLORS;

  return (
    <View className="flex-1 bg-bg">
      <LinearGradient colors={[currentColors.bg, isDarkMode ? "#071007" : "#F0F0E0", currentColors.bg]} className="absolute inset-0" />
      
      {showSupport ? (
        <SupportScreen onBack={() => setShowSupport(false)} />
      ) : (
        <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
          <View className="px-6 pt-4 pb-3.5">
            <Text className="text-[26px] font-extrabold text-text-primary tracking-tight">Settings</Text>
          </View>
          <View className="h-px bg-green-dim mx-6" />

          <ScrollView contentContainerStyle={{ padding: 20 }} showsVerticalScrollIndicator={false}>

          {/* Appearance */}
          <Animated.View entering={FadeInDown.delay(50).duration(400)} className="mb-6">
            <SectionHeader title="APPEARANCE" />
            <View className="bg-bg-card border border-green-dim rounded-card overflow-hidden">
              <SettingRow 
                label="Dark Mode" 
                sub="Switch between light and dark manuscript themes."
                right={
                  <Switch 
                    value={isDarkMode} 
                    onValueChange={handleThemeToggle}
                    trackColor={{ false: "#D1D1D1", true: currentColors.gold }}
                    thumbColor={Platform.OS === "ios" ? undefined : "#fff"}
                  />
                }
                border={false}
              />
            </View>
          </Animated.View>

          {/* Reciter */}
          <Animated.View entering={FadeInDown.delay(100).duration(400)} className="mb-6">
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
                    {isSelected && (
                      <View className="w-5 h-5 rounded-full bg-gold items-center justify-center">
                        <Text className="text-[10px] text-bg font-bold">✓</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>

          {/* Reminders */}
          <Animated.View entering={FadeInDown.delay(150).duration(400)} className="mb-6">
            <SectionHeader title="NOTIFICATIONS" />
            <View className="bg-bg-card border border-green-dim rounded-card overflow-hidden">
              <SettingRow 
                label="Daily Reminders" 
                sub="Get a nudge to read or listen to Quran every day."
                right={
                  <Switch 
                    value={reminders?.enabled ?? false} 
                    onValueChange={toggleReminders}
                    trackColor={{ false: "#1a1a1a", true: currentColors.gold }}
                    thumbColor={Platform.OS === "ios" ? undefined : "#fff"}
                  />
                }
              />
              {reminders?.enabled && (
                <>
                  <SettingRow 
                    label="Reminder Time" 
                    sub={new Date(reminders.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    onPress={() => setShowTimePicker(true)}
                  />
                  {showTimePicker && (
                    <DateTimePicker
                      value={new Date(reminders.time)}
                      mode="time"
                      is24Hour={false}
                      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                      onChange={onTimeChange}
                      textColor={currentColors.gold}
                    />
                  )}
                </>
              )}
            </View>
          </Animated.View>

          {/* Reading Preferences */}
          <Animated.View entering={FadeInDown.delay(200).duration(400)} className="mb-6">
            <SectionHeader title="READING EXPERIENCE" />
            <View className="bg-bg-card border border-green-dim rounded-card overflow-hidden">
              <View className="px-4 py-4 border-b border-green-dim">
                <View className="flex-row justify-between items-center mb-4">
                  <Text className="text-[14px] text-text-primary font-medium">Arabic Font Size</Text>
                  <Text className="text-gold font-bold">{fontSize}px</Text>
                </View>
                <View className="flex-row items-center gap-4">
                  <TouchableOpacity 
                    onPress={() => { const n = Math.max(16, fontSize - 2); setFontSize(n); save("fontSize", n); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                    className="w-10 h-10 rounded-xl bg-bg-elevated border border-green-dim items-center justify-center"
                  >
                    <Text className="text-text-primary text-xl">-</Text>
                  </TouchableOpacity>
                  <View className="flex-1 h-1 bg-green-dim rounded-full">
                    <View style={{ width: `${((fontSize - 16) / 24) * 100}%` }} className="h-full bg-gold rounded-full" />
                  </View>
                  <TouchableOpacity 
                    onPress={() => { const n = Math.min(40, fontSize + 2); setFontSize(n); save("fontSize", n); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                    className="w-10 h-10 rounded-xl bg-bg-elevated border border-green-dim items-center justify-center"
                  >
                    <Text className="text-text-primary text-xl">+</Text>
                  </TouchableOpacity>
                </View>
                <View className="mt-4 p-4 bg-bg rounded-xl border border-dashed border-green-dim items-center">
                  <Text style={{ fontFamily: FONTS[fontFamily as keyof typeof FONTS], fontSize: fontSize, color: currentColors.textPrimary }}>
                    بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                  </Text>
                </View>

                <View className="mt-6">
                  <Text className="text-[14px] text-text-primary font-medium mb-3">Arabic Font Style</Text>
                  <View className="flex-row gap-2">
                    {[
                      { id: "arabicBold", name: "Amiri" },
                      { id: "scheherazadeBold", name: "Scheherazade" },
                      { id: "notoSansBold", name: "Noto Sans" }
                    ].map((f) => (
                      <TouchableOpacity
                        key={f.id}
                        onPress={() => { setFontFamily(f.id); save("fontFamily", f.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                        className={`flex-1 py-3 rounded-xl border items-center ${fontFamily === f.id ? "bg-gold border-gold" : "bg-bg-elevated border-green-dim"}`}
                      >
                        <Text className={`text-[10px] font-bold ${fontFamily === f.id ? "text-bg" : "text-text-muted"}`}>{f.name.toUpperCase()}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>
            </View>
          </Animated.View>

          {/* Preferences */}
          <Animated.View entering={FadeInDown.delay(100).duration(400)} className="mb-6">
            <SectionHeader title="PREFERENCES" />
            <View className="bg-bg-card border border-green-dim rounded-card overflow-hidden">
              <SettingRow
                label="Auto-play word highlight"
                sub="Animate word-by-word on result screen"
                right={
                  <Switch 
                    value={autoPlay} 
                    onValueChange={(v) => { setAutoPlay(v); save("autoPlay", v); Haptics.selectionAsync(); }} 
                    trackColor={{ false: "#1a1a1a", true: currentColors.gold }}
                    thumbColor={Platform.OS === "ios" ? undefined : "#fff"}
                  />
                }
              />
              <SettingRow
                label="Haptic Feedback"
                sub="Subtle vibrations for interactions"
                right={
                  <Switch 
                    value={hapticsOn} 
                    onValueChange={(v) => { setHapticsOn(v); save("haptics", v); if (v) Haptics.selectionAsync(); }} 
                    trackColor={{ false: "#1a1a1a", true: currentColors.gold }}
                    thumbColor={Platform.OS === "ios" ? undefined : "#fff"}
                  />
                }
              />
              <SettingRow
                label="Clear Offline Data"
                sub="Remove all downloaded Surahs from your device"
                onPress={clearDownloads}
              />
              <SettingRow
                label="Reset App Tour"
                sub="Show the introductory walkthrough again"
                onPress={resetOnboarding}
                border={false}
              />
            </View>
          </Animated.View>

          {/* Support */}
          <Animated.View entering={FadeInDown.delay(150).duration(400)} className="mb-6">
            <SectionHeader title="SUPPORT" />
            <View className="bg-bg-card border border-green-dim rounded-card overflow-hidden">
              <SettingRow
                label="Technical Support"
                sub="FAQs and contact information"
                onPress={() => { setShowSupport(true); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); }}
                border={false}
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
      )}
    </View>
  );
}