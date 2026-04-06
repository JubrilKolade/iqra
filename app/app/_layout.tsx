import "react-native-gesture-handler";
import "@/global.css";
import { useEffect, useRef } from "react";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts, Amiri_400Regular, Amiri_700Bold } from "@expo-google-fonts/amiri";
import { ScheherazadeNew_400Regular, ScheherazadeNew_700Bold } from "@expo-google-fonts/scheherazade-new";
import { NotoSansArabic_400Regular, NotoSansArabic_700Bold } from "@expo-google-fonts/noto-sans-arabic";
import { View, ActivityIndicator, Image, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as SplashScreen from "expo-splash-screen";
import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "nativewind";
import { C, FONTS, LIGHT_COLORS, DARK_COLORS } from "@/utils/theme";
import { NotificationService } from "@/services/NotificationService";
import OnboardingScreen from "@/screens/OnboardingScreen";
import React, { useState } from "react";

const ONBOARDING_KEY = "iqra_onboarding_completed_v1";

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const router = useRouter();
  const [showOnboarding, setShowOnboarding] = useState<boolean | null>(null);
  const notificationListener = useRef<Notifications.Subscription>(null!);
  const responseListener = useRef<Notifications.Subscription>(null!);

  const [fontsLoaded] = useFonts({
    Amiri_400Regular,
    Amiri_700Bold,
    ScheherazadeNew_400Regular,
    ScheherazadeNew_700Bold,
    NotoSansArabic_400Regular,
    NotoSansArabic_700Bold,
  });

  const { colorScheme, setColorScheme } = useColorScheme();
  const isDarkMode = colorScheme === "dark";

  useEffect(() => {
    // Check if onboarding is completed
    AsyncStorage.getItem(ONBOARDING_KEY).then((val) => {
      setShowOnboarding(val !== "true");
    });

    // Handle theme persistence
    AsyncStorage.getItem("quran_listen_settings_v1").then((raw) => {
      if (raw) {
        try {
          const s = JSON.parse(raw);
          if (s.theme) {
            setColorScheme(s.theme);
          }
        } catch {}
      }
    });

    // Setup Notifications
    NotificationService.registerForPushNotificationsAsync();

    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      // Handle foreground notification
      console.log("Notification received in foreground:", notification);
    });

    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      // Handle user tapping the notification
      console.log("User tapped notification:", response);
      router.push("/"); // Navigate to home or specific screen
    });

    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, []);

  useEffect(() => {
    if (fontsLoaded) {
      // Small delay to show the logo before hiding splash
      const timer = setTimeout(() => {
        SplashScreen.hideAsync();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [fontsLoaded]);

  const currentColors = isDarkMode ? DARK_COLORS : LIGHT_COLORS;

  if (!fontsLoaded || showOnboarding === null) {
    return (
      <View style={{ flex: 1, backgroundColor: currentColors.bg, alignItems: "center", justifyContent: "center" }}>
        <View className="items-center gap-4">
          <Image 
            source={require("../assets/images/splash-icon.png")} 
            style={{ width: 180, height: 180, resizeMode: "contain" }}
          />
          <View className="items-center">
            <Text className="text-3xl font-bold text-text-primary tracking-tight">
              <Text className="text-gold">Iqrā</Text>
            </Text>
            <Text className="text-[10px] text-text-muted tracking-[4px] mt-1" style={{ fontFamily: FONTS.mono }}>
              RECITATION IDENTIFIER
            </Text>
          </View>
        </View>
        <ActivityIndicator color={currentColors.gold} size="small" style={{ position: "absolute", bottom: 60 }} />
      </View>
    );
  }

  if (showOnboarding) {
    return (
      <SafeAreaProvider>
        <StatusBar style={isDarkMode ? "light" : "dark"} backgroundColor={currentColors.bg} />
        <OnboardingScreen 
          onFinish={() => {
            AsyncStorage.setItem(ONBOARDING_KEY, "true");
            setShowOnboarding(false);
          }} 
        />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style={isDarkMode ? "light" : "dark"} backgroundColor={currentColors.bg} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: currentColors.bg },
          animation: "fade_from_bottom",
          animationDuration: 350,
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="listen"
          options={{ animation: "fade", animationDuration: 400 }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}