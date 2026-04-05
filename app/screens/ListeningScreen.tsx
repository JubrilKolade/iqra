import React, { useEffect } from "react";
import { View, Text, TouchableOpacity, Dimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Svg, { Path } from "react-native-svg";
import Animated, {
  useSharedValue, useAnimatedStyle,
  withRepeat, withTiming, withDelay, withSpring,
  Easing, interpolate, FadeIn, useAnimatedProps,
} from "react-native-reanimated";
import { RecordingState } from "@/hooks/useAudioRecorder";
import { C, FONTS, LIGHT_COLORS, DARK_COLORS } from "@/utils/theme";
import { useAppTheme } from "@/hooks/useAppTheme";

const { width } = Dimensions.get("window");
const BAR_COUNT = 40;
const ORB_SIZE = 140;

const AnimatedPath = Animated.createAnimatedComponent(Path);

// ── Premium Multi-layered Wave Visualizer ──────────────────────────────────────
function SineWaveVisualizer({ active, metering }: { active: boolean; metering: number }) {
  const { colors } = useAppTheme();
  const phase = useSharedValue(0);
  const amplitude = useSharedValue(0);

  useEffect(() => {
    if (active) {
      phase.value = withRepeat(withTiming(Math.PI * 4, { duration: 2500, easing: Easing.linear }), -1, false);
    } else {
      amplitude.value = withTiming(0, { duration: 500 });
    }
  }, [active]);

  // Update amplitude immediately when metering changes
  useEffect(() => {
    if (active) {
      amplitude.value = withSpring(Math.max(0.1, metering), { 
        damping: 12, 
        stiffness: 100,
        mass: 0.5
      });
    }
  }, [metering, active]);

  const generatePath = (points: number, ampMult: number, phaseShift: number, freqMult: number) => {
    "worklet";
    const step = width / points;
    const amp = amplitude.value * ampMult;
    let d = `M 0 40`;

    for (let i = 0; i <= points; i++) {
      const x = i * step;
      const y = 40 + 
        Math.sin(i * 0.15 * freqMult + phase.value + phaseShift) * amp + 
        Math.sin(i * 0.08 * freqMult - phase.value * 0.4) * (amp * 0.6);
      d += ` L ${x} ${y}`;
    }
    return d;
  };

  const path1 = useAnimatedProps(() => ({ d: generatePath(60, 45, 0, 1) }));
  const path2 = useAnimatedProps(() => ({ d: generatePath(60, 35, Math.PI / 2, 0.8) }));
  const path3 = useAnimatedProps(() => ({ d: generatePath(60, 25, Math.PI, 1.2) }));

  return (
    <View className="h-32 w-full justify-center overflow-hidden">
      <Svg height="80" width={width}>
        {/* Deep background wave */}
        <AnimatedPath
          animatedProps={path3}
          fill="none"
          stroke={colors.gold}
          strokeWidth="1.5"
          strokeOpacity="0.15"
        />
        {/* Mid-layer wave */}
        <AnimatedPath
          animatedProps={path2}
          fill="none"
          stroke={colors.goldBright}
          strokeWidth="2"
          strokeOpacity="0.3"
        />
        {/* Primary foreground wave with glow */}
        <AnimatedPath
          animatedProps={path1}
          fill="none"
          stroke={colors.gold}
          strokeWidth="3"
          strokeOpacity="0.8"
        />
      </Svg>
    </View>
  );
}

// ── Waveform bar ──────────────────────────────────────────────────────────────
function WaveBar({ index, active, processing }: { index: number; active: boolean; processing: boolean }) {
  const { colors } = useAppTheme();
  const h = useSharedValue(3);
  const opacity = useSharedValue(0.15);
  const peakH = 12 + Math.abs(Math.sin(index * 0.6) * 32) + Math.abs(Math.cos(index * 0.4) * 18);
  const dur = 350 + (index % 7) * 60;

  useEffect(() => {
    if (active) {
      h.value = withDelay((index % BAR_COUNT) * 18, withRepeat(withTiming(peakH, { duration: dur, easing: Easing.bezier(0.37, 0, 0.63, 1) }), -1, true));
      opacity.value = withDelay((index % BAR_COUNT) * 18, withRepeat(withTiming(0.9, { duration: dur, easing: Easing.bezier(0.37, 0, 0.63, 1) }), -1, true));
    } else if (processing) {
      h.value = withTiming(3, { duration: 600, easing: Easing.bezier(0.5, 1, 0.89, 1) });
      opacity.value = withTiming(0.08, { duration: 600 });
    } else {
      h.value = withTiming(3, { duration: 300 });
      opacity.value = withTiming(0.12, { duration: 300 });
    }
  }, [active, processing]);

  const style = useAnimatedStyle(() => ({ height: h.value, opacity: opacity.value }));
  const barW = Math.floor((width - 64) / BAR_COUNT) - 2;

  return (
    <Animated.View
      style={[style, { width: barW, backgroundColor: colors.gold }]}
      className="rounded-sm self-end"
    />
  );
}

// ── Single ripple ring ────────────────────────────────────────────────────────
function RippleRing({ delay, active }: { delay: number; active: boolean }) {
  const { colors } = useAppTheme();
  const progress = useSharedValue(0);
  useEffect(() => {
    if (active) {
      progress.value = withDelay(delay, withRepeat(
        withTiming(1, { duration: 2400, easing: Easing.bezier(0.33, 1, 0.68, 1) }), -1, false
      ));
    } else {
      progress.value = withTiming(0, { duration: 300 });
    }
  }, [active]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(progress.value, [0, 1], [1, 2.2]) }],
    opacity: interpolate(progress.value, [0, 0.3, 1], [0, 0.25, 0]),
  }));
  return (
    <Animated.View
      style={style}
      className="absolute border border-gold rounded-full"
      // exact pixel dimensions needed for the circle
      // eslint-disable-next-line react-native/no-inline-styles
      pointerEvents="none"
      // NativeWind arbitrary: w-[140px] h-[140px]
    >
      <View style={{ width: ORB_SIZE, height: ORB_SIZE, borderRadius: ORB_SIZE / 2, borderWidth: 1, borderColor: colors.gold }} />
    </Animated.View>
  );
}

// ── Processing spinner ─────────────────────────────────────────────────────────
function ProcessingSpinner() {
  const { colors } = useAppTheme();
  const rotate = useSharedValue(0);
  useEffect(() => {
    rotate.value = withRepeat(withTiming(360, { duration: 1600, easing: Easing.linear }), -1, false);
  }, []);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotate.value}deg` }] }));
  return <Animated.View style={style}><Text className="text-[32px]" style={{ color: colors.gold }}>◌</Text></Animated.View>;
}

// ── Core orb ──────────────────────────────────────────────────────────────────
function ListeningOrb({ state }: { state: RecordingState }) {
  const { colors } = useAppTheme();
  const active = state === "recording";
  const processing = state === "processing";
  const orbScale = useSharedValue(1);
  const orbGlow = useSharedValue(0.2);

  useEffect(() => {
    if (active) {
      orbScale.value = withRepeat(withTiming(1.04, { duration: 1200, easing: Easing.bezier(0.37, 0, 0.63, 1) }), -1, true);
      orbGlow.value = withRepeat(withTiming(0.85, { duration: 1200, easing: Easing.bezier(0.37, 0, 0.63, 1) }), -1, true);
    } else if (processing) {
      orbScale.value = withSpring(1);
      orbGlow.value = withTiming(0.5, { duration: 400 });
    } else {
      orbScale.value = withSpring(1);
      orbGlow.value = withTiming(0.15);
    }
  }, [active, processing]);

  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: orbScale.value }],
    shadowOpacity: orbGlow.value,
    shadowRadius: 16 + orbGlow.value * 24,
  }));

  return (
    <View style={{ width: ORB_SIZE * 2.5, height: ORB_SIZE * 2.5 }} className="items-center justify-center">
      <RippleRing delay={0}    active={active} />
      <RippleRing delay={800}  active={active} />
      <RippleRing delay={1600} active={active} />
      <Animated.View
        style={[orbStyle, { width: ORB_SIZE, height: ORB_SIZE, borderRadius: ORB_SIZE / 2, shadowColor: colors.gold, shadowOffset: { width: 0, height: 0 }, elevation: 20 }]}
      >
        <LinearGradient
          colors={active ? [colors.goldBright, colors.gold, "#8A5E1A"] : processing ? ["#1A2E1A", "#132013", "#0A140A"] : ["#1A2E1A", "#0F1E0F"]}
          style={{ flex: 1, borderRadius: ORB_SIZE / 2, alignItems: "center", justifyContent: "center", borderWidth: active ? 0 : 1, borderColor: colors.greenDim }}
        >
          {active ? (
            <Text className="text-[38px]" style={{ fontFamily: FONTS.arabicBold, color: colors.bg }}>◉</Text>
          ) : processing ? <ProcessingSpinner /> : (
            <Text className="text-[32px]" style={{ fontFamily: FONTS.arabic, color: colors.gold }}>◎</Text>
          )}
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

// ── Dot for processing state ───────────────────────────────────────────────────
function ProcessingDot({ index }: { index: number }) {
  const scale = useSharedValue(0.4);
  useEffect(() => {
    scale.value = withDelay(index * 120, withRepeat(
      withTiming(1, { duration: 500, easing: Easing.inOut(Easing.ease) }), -1, true
    ));
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: interpolate(scale.value, [0.4, 1], [0.3, 1]),
  }));
  return <Animated.View style={style} className="w-2 h-2 rounded-full bg-gold" />;
}

// ── Progress bar ───────────────────────────────────────────────────────────────
function ProgressBar({ progress }: { progress: number }) {
  const pct = useSharedValue(0);
  useEffect(() => { pct.value = withTiming(progress, { duration: 150 }); }, [progress]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${pct.value * 100}%` as any }));
  return (
    <View className="px-8 mt-1 mb-2">
      <View className="h-0.5 bg-green-dim rounded-full overflow-hidden">
        <Animated.View style={fillStyle} className="h-full bg-gold rounded-full" />
      </View>
      <Text className="text-[10px] text-text-muted text-right mt-1.5 tracking-[1px]"
        style={{ fontFamily: FONTS.mono }}>
        {Math.round(progress * 8)}s / 8s
      </Text>
    </View>
  );
}

const PHASES: Record<RecordingState, { line1: string; line2: string; sub: string }> = {
  idle:       { line1: "",          line2: "",                   sub: "" },
  recording:  { line1: "Listening", line2: "for recitation",     sub: "HOLD NEAR AUDIO SOURCE" },
  processing: { line1: "Analyzing", line2: "audio fingerprint",  sub: "MATCHING AGAINST DATABASE" },
  done:       { line1: "Match",     line2: "found!",             sub: "" },
  error:      { line1: "No match",  line2: "found",              sub: "TRY HOLDING CLOSER" },
};

// ── Main screen ────────────────────────────────────────────────────────────────
interface Props {
  state: RecordingState;
  progress: number;
  metering: number;
  onCancel: () => void;
}

export default function ListeningScreen({ state, progress, metering, onCancel }: Props) {
  const { colors, isDarkMode } = useAppTheme();
  const isRecording = state === "recording";
  const isProcessing = state === "processing";
  const phase = PHASES[state];

  return (
    <View className="flex-1 bg-bg">
      <LinearGradient colors={[colors.bg, isDarkMode ? "#071007" : "#F0F0E0", colors.bg]} className="absolute inset-0" />
      <SafeAreaView className="flex-1" edges={["top", "bottom"]}>

        {/* Top bar */}
        <View className="flex-row justify-between items-center px-6 py-3.5 border-b border-green-dim">
          <Text className="text-lg font-bold text-text-primary">
            <Text className="text-gold">Iqrā</Text>
          </Text>
          <View className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-full bg-bg-card border border-green-dim">
            <View className={`w-1.5 h-1.5 rounded-full ${isRecording ? "bg-gold" : isProcessing ? "bg-success" : "bg-text-ghost"}`} />
            <Text className="text-[9px] text-text-muted tracking-[2px]" style={{ fontFamily: FONTS.mono }}>
              {isRecording ? "RECORDING" : isProcessing ? "PROCESSING" : "IDLE"}
            </Text>
          </View>
        </View>

        {/* Phase text */}
        <Animated.View entering={FadeIn.duration(400)} className="items-center pt-8 px-6 pb-2">
          <Text className="text-[38px] text-text-primary" style={{ fontFamily: FONTS.arabic }}>
            {phase.line1}
          </Text>
          <Text className="text-[28px] text-gold -mt-1.5" style={{ fontFamily: FONTS.arabic }}>
            {phase.line2}
          </Text>
          {phase.sub ? (
            <Text className="text-[9px] text-text-muted tracking-[3px] mt-2.5" style={{ fontFamily: FONTS.mono }}>
              {phase.sub}
            </Text>
          ) : null}
        </Animated.View>

        {/* Orb */}
        <View className="flex-1 items-center justify-center min-h-[200px]">
          <ListeningOrb state={state} />
        </View>

        {/* Waveform / Sine Wave */}
        <View className="pb-2 h-[72px] justify-end">
          {isRecording ? (
            <SineWaveVisualizer active={isRecording} metering={metering} />
          ) : (
            <View className="px-8 flex-row items-end gap-0.5 h-16">
              {Array.from({ length: BAR_COUNT }).map((_, i) => (
                <WaveBar key={i} index={i} active={isRecording} processing={isProcessing} />
              ))}
            </View>
          )}
        </View>

        {/* Progress */}
        {isRecording && <ProgressBar progress={progress} />}

        {/* Processing dots */}
        {isProcessing && (
          <Animated.View entering={FadeIn.duration(300)} className="flex-row justify-center gap-2 my-3">
            {[0, 1, 2, 3, 4].map((i) => <ProcessingDot key={i} index={i} />)}
          </Animated.View>
        )}

        {/* Arabic inscription */}
        <View className="items-center py-4">
          <Text className="text-[28px] opacity-50"
            style={{ fontFamily: FONTS.arabic, color: colors.goldDim }}>
            {isRecording ? "يَسْمَعُ" : isProcessing ? "يَبْحَثُ" : "بِسْمِ ٱللَّهِ"}
          </Text>
        </View>

        {/* Cancel */}
        <View className="items-center pb-4 pt-2">
          <TouchableOpacity
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onCancel(); }}
            className="px-9 py-3.5 rounded-full border border-green-dim"
            activeOpacity={0.7}
          >
            <Text className="text-[11px] text-text-muted tracking-[3px]" style={{ fontFamily: FONTS.mono }}>CANCEL</Text>
          </TouchableOpacity>
        </View>

      </SafeAreaView>
    </View>
  );
}