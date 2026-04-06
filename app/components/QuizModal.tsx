import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { API_BASE_URL } from '@/services/api';
import { C, FONTS, LIGHT_COLORS, DARK_COLORS } from '@/utils/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { memorizationStore } from '@/store/memorizationStore';
import { LinearGradient } from 'expo-linear-gradient';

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
  const { colors, isDarkMode } = useAppTheme();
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
    let correct = 0;
    hiddenIndices.forEach(idx => {
      if (finalAnswers[idx] === words[idx].text_uthmani) correct++;
    });
    
    const score = Math.round((correct / hiddenIndices.length) * 100);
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
    <Modal visible={visible} transparent animationType="fade">
      <View className="flex-1 bg-black/90 justify-center p-6">
        <Animated.View entering={ZoomIn} className="bg-bg-card border border-green-dim rounded-3xl overflow-hidden">
          <LinearGradient colors={isDarkMode ? ["#0F1E0F", "#050C05"] : ["#F4F6F4", "#FDFCF8"]} className="p-6">
            <View className="flex-row justify-between items-center mb-6">
              <View>
                <Text className="text-gold text-[10px] font-bold tracking-widest uppercase">Ayah Quiz</Text>
                <Text className="text-text-primary font-bold text-lg">{surahName} {surah}:{ayah}</Text>
              </View>
              <TouchableOpacity onPress={onClose} className="w-8 h-8 rounded-full bg-bg-elevated items-center justify-center border border-green-dim">
                <Text className="text-text-muted">✕</Text>
              </TouchableOpacity>
            </View>

            {loading ? (
              <View className="py-12 items-center">
                <ActivityIndicator color={colors.gold} />
              </View>
            ) : isFinished ? (
              <View className="py-10 items-center">
                <Text className="text-4xl mb-4">🏆</Text>
                <Text className="text-text-primary text-2xl font-bold mb-2">Well Done!</Text>
                <Text className="text-text-muted text-center mb-8">
                  You've completed the quiz for this verse. Your progress has been updated.
                </Text>
                <TouchableOpacity 
                  onPress={onClose}
                  className="bg-gold w-full py-4 rounded-full items-center"
                >
                  <Text className="text-bg font-bold">Close Quiz</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                <View className="flex-row flex-wrap justify-end mb-10">
                  {words.map((word, i) => {
                    const isHidden = hiddenIndices.includes(i);
                    const isCurrent = isHidden && hiddenIndices[currentIndex] === i;
                    const isAnswered = isHidden && answers[i] !== undefined;
                    const isCorrect = isAnswered && answers[i] === word.text_uthmani;

                    return (
                      <View 
                        key={i} 
                        className={`mx-1 mb-2 px-2 py-1 rounded-lg border ${
                          isCurrent ? 'bg-gold/20 border-gold' : 
                          isAnswered ? (isCorrect ? 'bg-success/20 border-success' : 'bg-danger/20 border-danger') :
                          isHidden ? 'bg-bg-elevated border-green-dim border-dashed' : 'border-transparent'
                        }`}
                      >
                        <Text 
                          style={{ 
                            fontFamily: FONTS.arabicBold, 
                            fontSize: 24,
                            color: isHidden ? (isAnswered ? (isCorrect ? colors.success : colors.error) : 'transparent') : colors.textPrimary
                          }}
                        >
                          {word.text_uthmani}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                <View className="gap-3">
                  <Text className="text-text-muted text-[10px] font-bold uppercase tracking-widest text-center mb-2">
                    Pick the missing word:
                  </Text>
                  {options.map((option, i) => (
                    <TouchableOpacity 
                      key={i}
                      onPress={() => handleSelect(option)}
                      className="bg-bg-elevated border border-green-dim py-4 px-6 rounded-2xl items-center"
                    >
                      <Text style={{ fontFamily: FONTS.arabicBold, fontSize: 20, color: colors.textPrimary }}>
                        {option}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </LinearGradient>
        </Animated.View>
      </View>
    </Modal>
  )
};