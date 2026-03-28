import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, TouchableOpacity, Modal, ActivityIndicator, ScrollView, Platform, KeyboardAvoidingView } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeOut, ScaleInCenter, Layout } from 'react-native-reanimated';
import { API_BASE_URL } from '@/services/api';
import { C, FONTS } from '@/utils/theme';
import { memorizationStore } from '@/store/memorizationStore';

interface Word {
  surah: number;
  ayah: number;
  position: number;
  text_uthmani: string;
  translation: string;
}

interface Props {
  visible: boolean;
  surah: number;
  ayah: number;
  surahName: string;
  onClose: () => void;
}

export const QuizModal = ({ visible, surah, ayah, surahName, onClose }: Props) => {
  const [loading, setLoading] = useState(true);
  const [words, setWords] = useState<Word[]>([]);
  const [hiddenIndices, setHiddenIndices] = useState<number[]>([]);
  const [options, setOptions] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0); // Index into hiddenIndices
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isFinished, setIsFinished] = useState(false);

  useEffect(() => {
    if (visible) {
      fetchVerseData();
    } else {
      resetQuiz();
    }
  }, [visible, surah, ayah]);

  const fetchVerseData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/api/v1/verse/${surah}/${ayah}`);
      const data = await response.json();
      const allWords = data.words || [];
      setWords(allWords);

      // Randomly pick words to hide (max 3 or 30% of words)
      const count = Math.min(3, Math.max(1, Math.floor(allWords.length * 0.3)));
      const indices: number[] = [];
      while (indices.length < count) {
        const r = Math.floor(Math.random() * allWords.length);
        if (!indices.includes(r)) indices.push(r);
      }
      setHiddenIndices(indices.sort((a, b) => a - b));
      generateOptions(indices[0], allWords);
      setLoading(false);
    } catch (e) {
      console.error("Quiz fetch error:", e);
      setLoading(false);
    }
  };

  const generateOptions = (wordIdx: number, allWords: Word[]) => {
    const correct = allWords[wordIdx].text_uthmani;
    const distractors = allWords
      .filter((_, i) => i !== wordIdx)
      .map(w => w.text_uthmani)
      .sort(() => 0.5 - Math.random())
      .slice(0, 3);
    
    const opts = [correct, ...distractors].sort(() => 0.5 - Math.random());
    setOptions(opts);
  };

  const handleSelect = (option: string) => {
    const wordIdx = hiddenIndices[currentIndex];
    const isCorrect = option === words[wordIdx].text_uthmani;
    
    if (isCorrect) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }

    setAnswers(prev => ({ ...prev, [wordIdx]: option }));

    if (currentIndex < hiddenIndices.length - 1) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      generateOptions(hiddenIndices[nextIdx], words);
    } else {
      finishQuiz({ ...answers, [wordIdx]: option });
    }
  };

  const finishQuiz = async (finalAnswers: Record<number, string>) => {
    let correctCount = 0;
    hiddenIndices.forEach(idx => {
      if (finalAnswers[idx] === words[idx].text_uthmani) correctCount++;
    });
    const score = correctCount / hiddenIndices.length;
    
    await memorizationStore.recordQuizAttempt(surah, ayah, score);
    setIsFinished(true);
  };

  const resetQuiz = () => {
    setLoading(true);
    setWords([]);
    setHiddenIndices([]);
    setOptions([]);
    setCurrentIndex(0);
    setAnswers({});
    setIsFinished(false);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-center items-center bg-black/80 px-6">
        <Animated.View 
          entering={ScaleInCenter} 
          className="bg-bg-card border border-green-dim w-full rounded-3xl overflow-hidden max-h-[80%]"
        >
          <LinearGradient colors={["#0F1E0F", "#071007"]} className="p-6">
            {/* Header */}
            <View className="flex-row justify-between items-center mb-6">
              <View>
                <Text className="text-gold text-[10px] font-bold tracking-widest uppercase">Hifz Challenge</Text>
                <Text className="text-text-primary font-bold text-lg">{surahName} • {surah}:{ayah}</Text>
              </View>
              <TouchableOpacity onPress={onClose} className="w-8 h-8 rounded-full bg-bg-elevated items-center justify-center border border-green-dim">
                <Text className="text-text-muted">✕</Text>
              </TouchableOpacity>
            </View>

            {loading ? (
              <View className="py-20 items-center">
                <ActivityIndicator color={C.gold} />
                <Text className="text-text-muted mt-4 font-medium">Preparing challenge...</Text>
              </View>
            ) : isFinished ? (
              <View className="items-center py-10">
                <Text className="text-5xl mb-4">🏆</Text>
                <Text className="text-2xl font-bold text-text-primary mb-2">Challenge Complete!</Text>
                <View className="bg-gold/10 px-4 py-2 rounded-full border border-gold/20 mb-8">
                  <Text className="text-gold font-bold">Score: {Math.round((Object.values(answers).filter((a, i) => a === words[hiddenIndices[i]].text_uthmani).length / hiddenIndices.length) * 100)}%</Text>
                </View>
                <TouchableOpacity 
                  onPress={onClose}
                  className="w-full py-4 bg-gold rounded-2xl items-center"
                >
                  <Text className="text-bg font-bold">Continue Journey</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                {/* Verse Display */}
                <View className="bg-bg-elevated/50 p-6 rounded-2xl border border-dashed border-green-dim mb-8">
                  <View className="flex-row flex-wrap justify-end gap-y-4">
                    {[...words].reverse().map((word, i) => {
                      const originalIdx = words.length - 1 - i;
                      const isHidden = hiddenIndices.includes(originalIdx);
                      const isCurrent = isHidden && hiddenIndices[currentIndex] === originalIdx;
                      const isAnswered = answers[originalIdx] !== undefined;

                      return (
                        <View key={i} className="mx-1">
                          {isHidden ? (
                            <View 
                              className={`px-3 py-1.5 rounded-lg border min-w-[40px] items-center justify-center ${
                                isCurrent ? "border-gold bg-gold/5" : 
                                isAnswered ? "border-green-mid/50 bg-green-mid/10" : "border-green-dim bg-black/20"
                              }`}
                            >
                              <Text 
                                style={{ 
                                  fontFamily: FONTS.arabic, 
                                  fontSize: 20, 
                                  color: isAnswered ? C.textPrimary : "transparent" 
                                }}
                              >
                                {isAnswered ? answers[originalIdx] : "???"}
                              </Text>
                            </View>
                          ) : (
                            <Text style={{ fontFamily: FONTS.arabic, fontSize: 22, color: C.textPrimary }}>
                              {word.text_uthmani}
                            </Text>
                          )}
                        </View>
                      );
                    })}
                  </View>
                </View>

                {/* Question Info */}
                <View className="items-center mb-6">
                  <Text className="text-text-muted text-xs uppercase tracking-widest">
                    Select the missing word ({currentIndex + 1} of {hiddenIndices.length})
                  </Text>
                </View>

                {/* Options */}
                <View className="flex-row flex-wrap gap-3">
                  {options.map((opt, i) => (
                    <TouchableOpacity
                      key={i}
                      onPress={() => handleSelect(opt)}
                      activeOpacity={0.7}
                      className="w-[47%] py-4 bg-bg-elevated border border-green-dim rounded-2xl items-center justify-center"
                    >
                      <Text style={{ fontFamily: FONTS.arabic, fontSize: 20, color: C.gold }}>{opt}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </LinearGradient>
        </Animated.View>
      </View>
    </Modal>
  );
};
