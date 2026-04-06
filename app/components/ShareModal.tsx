import React, { useRef, useState } from "react";
import { View, Text, TouchableOpacity, Modal, Dimensions, ActivityIndicator} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { C, FONTS } from "@/utils/theme";

const { width } = Dimensions.get("window");

interface ShareModalProps {
  visible: boolean;
  onClose: () => void;
  data: {
    arabic: string;
    translation: string;
    info: string; // e.g., "Surah Al-Fatiha • 1:1"
    reflection?: string;
  };
}

const CARD_THEMES = [
  { id: "dark", colors: ["#050C05", "#0A140A"], text: "#EDE8DC", accent: "#C9A84C" },
  { id: "light", colors: ["#FDFCF8", "#F4F2E8"], text: "#1A241A", accent: "#A68A34" },
  { id: "gold", colors: ["#C9A84C", "#8A6E2A"], text: "#050C05", accent: "#050C05" },
  { id: "emerald", colors: ["#1E3A1E", "#0F1E0F"], text: "#EDE8DC", accent: "#C9A84C" },
  { id: "midnight", colors: ["#0F172A", "#020617"], text: "#F8FAFC", accent: "#38BDF8" },
];

export const ShareModal = ({ visible, onClose, data }: ShareModalProps) => {
  const viewRef = useRef<View>(null);
  const [sharing, setSharing] = useState(false);
  const [themeIdx, setThemeIdx] = useState(0);
  const theme = CARD_THEMES[themeIdx];

  const handleShare = async () => {
    if (!viewRef.current) return;
    
    setSharing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const uri = await captureRef(viewRef, {
        format: "png",
        quality: 1,
        result: "tmpfile",
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: "image/png",
          dialogTitle: "Share this Ayah",
          UTI: "public.png",
        });
      }
    } catch (e) {
      console.error("Share error:", e);
    } finally {
      setSharing(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-center items-center bg-black/80 px-6">
        <Animated.View 
          entering={ZoomIn}
          className="w-full bg-bg-card border border-green-dim rounded-3xl overflow-hidden"
        >
          <View className="p-6">
            <View className="flex-row justify-between items-center mb-6">
              <Text className="text-gold text-[10px] font-bold tracking-widest uppercase">Share Verse Card</Text>
              <TouchableOpacity onPress={onClose} className="w-8 h-8 rounded-full bg-bg-elevated items-center justify-center border border-green-dim">
                <Text className="text-text-muted">✕</Text>
              </TouchableOpacity>
            </View>

            {/* Card Preview */}
            <View className="items-center mb-8">
              <View 
                ref={viewRef}
                collapsable={false}
                style={{ width: width - 80, aspectRatio: 1 }}
                className="rounded-2xl overflow-hidden shadow-2xl"
              >
                <LinearGradient colors={theme.colors as any} className="flex-1 p-8 justify-between">
                  <View className="flex-row justify-between items-start">
                    <Text style={{ color: theme.accent, fontSize: 24, fontFamily: FONTS.arabic }}>۝</Text>
                    <View className="items-end">
                      <Text style={{ color: theme.accent, fontSize: 10, fontFamily: FONTS.mono, letterSpacing: 2 }}>IQRĀ</Text>
                    </View>
                  </View>

                  <View>
                    <Text 
                      className="text-right mb-4" 
                      style={{ color: theme.text, fontFamily: FONTS.arabicBold, fontSize: 22, lineHeight: 40, writingDirection: "rtl" } as any}
                    >
                      {data.arabic}
                    </Text>
                    
                    <Text 
                      className="text-sm italic opacity-80" 
                      style={{ color: theme.text, fontFamily: FONTS.serif, lineHeight: 22 }}
                    >
                      "{data.translation}"
                    </Text>

                    {data.reflection && (
                      <View className="mt-4 pt-4 border-t border-white/10">
                        <Text style={{ color: theme.accent, fontSize: 8, fontWeight: "bold", marginBottom: 4 }}>REFLECTION</Text>
                        <Text style={{ color: theme.text, fontSize: 12, fontStyle: "italic" }}>{data.reflection}</Text>
                      </View>
                    )}
                  </View>

                  <View className="items-center">
                    <Text style={{ color: theme.accent, fontSize: 9, fontFamily: FONTS.mono, letterSpacing: 1 }}>{data.info.toUpperCase()}</Text>
                  </View>
                </LinearGradient>
              </View>
            </View>

            {/* Theme Selector */}
            <View className="flex-row justify-center gap-3 mb-8">
              {CARD_THEMES.map((t, i) => (
                <TouchableOpacity
                  key={t.id}
                  onPress={() => { setThemeIdx(i); Haptics.selectionAsync(); }}
                  className={`w-10 h-10 rounded-full border-2 ${themeIdx === i ? "border-gold" : "border-transparent"}`}
                  style={{ backgroundColor: t.colors[0] }}
                />
              ))}
            </View>

            {/* Action Button */}
            <TouchableOpacity 
              onPress={handleShare}
              disabled={sharing}
              className={`w-full h-14 rounded-2xl flex-row items-center justify-center ${sharing ? "bg-gold/50" : "bg-gold"}`}
            >
              {sharing ? (
                <ActivityIndicator color={C.bg} />
              ) : (
                <>
                  <Text className="text-bg font-bold mr-2">SHARE CARD</Text>
                  <Text>📤</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};