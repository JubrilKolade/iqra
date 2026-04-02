import AsyncStorage from '@react-native-async-storage/async-storage';

const MEM_STORE_KEY = 'iqra_memorization_v1';
const REF_STORE_KEY = 'iqra_reflections_v1';
const ACTIVITY_KEY = 'iqra_activity_v1';
const QUIZ_KEY = 'iqra_quiz_v1';

export interface QuizAttempt {
  id: string;
  surah: number;
  ayah: number;
  score: number; // 0-1
  date: string;
}

export interface Activity {
  date: string; // YYYY-MM-DD
}

export interface MemorizedVerse {
  surah: number;
  ayah: number;
  dateAdded: string;
}

export interface Reflection {
  id: string;
  surah: number;
  ayah: number;
  verseKey: string;
  text: string;
  date: string;
  surahName?: string;
  arabic?: string;
  translation?: string;
}

export const memorizationStore = {
  // Memorization Methods
  async getMemorized(): Promise<MemorizedVerse[]> {
    const raw = await AsyncStorage.getItem(MEM_STORE_KEY);
    return raw ? JSON.parse(raw) : [];
  },

  async toggleMemorized(surah: number, ayah: number): Promise<boolean> {
    const mems = await this.getMemorized();
    const idx = mems.findIndex(m => m.surah === surah && m.ayah === ayah);
    let isAdded = false;

    if (idx >= 0) {
      mems.splice(idx, 1);
    } else {
      mems.push({ surah, ayah, dateAdded: new Date().toISOString() });
      isAdded = true;
    }

    await AsyncStorage.setItem(MEM_STORE_KEY, JSON.stringify(mems));
    return isAdded;
  },

  async isMemorized(surah: number, ayah: number): Promise<boolean> {
    const mems = await this.getMemorized();
    return mems.some(m => m.surah === surah && m.ayah === ayah);
  },

  // Reflection Methods
  async getReflections(): Promise<Reflection[]> {
    const raw = await AsyncStorage.getItem(REF_STORE_KEY);
    return raw ? JSON.parse(raw) : [];
  },

  async addReflection(surah: number, ayah: number, text: string, surahName?: string, arabic?: string, translation?: string): Promise<Reflection> {
    const refs = await this.getReflections();
    const newRef: Reflection = {
      id: Math.random().toString(36).substring(7),
      surah,
      ayah,
      verseKey: `${surah}:${ayah}`,
      text,
      date: new Date().toISOString(),
      surahName,
      arabic,
      translation
    };
    refs.unshift(newRef);
    await AsyncStorage.setItem(REF_STORE_KEY, JSON.stringify(refs));
    return newRef;
  },

  async deleteReflection(id: string): Promise<void> {
    const refs = await this.getReflections();
    const filtered = refs.filter(r => r.id !== id);
    await AsyncStorage.setItem(REF_STORE_KEY, JSON.stringify(filtered));
  },

  // Activity & Streak Methods
  async recordActivity(): Promise<void> {
    const raw = await AsyncStorage.getItem(ACTIVITY_KEY);
    const activities: Activity[] = raw ? JSON.parse(raw) : [];
    const today = new Date().toISOString().split('T')[0];

    if (!activities.some(a => a.date === today)) {
      activities.push({ date: today });
      await AsyncStorage.setItem(ACTIVITY_KEY, JSON.stringify(activities));
    }
  },

  async getStreak(): Promise<number> {
    const raw = await AsyncStorage.getItem(ACTIVITY_KEY);
    if (!raw) return 0;
    
    const activities: Activity[] = JSON.parse(raw);
    if (activities.length === 0) return 0;

    const dates = activities
      .map(a => a.date)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let currentDate = new Date(dates[0]);
    currentDate.setHours(0, 0, 0, 0);

    // If the last activity wasn't today or yesterday, streak is 0
    const diffDays = (today.getTime() - currentDate.getTime()) / (1000 * 3600 * 24);
    if (diffDays > 1) return 0;

    streak = 1;
    for (let i = 1; i < dates.length; i++) {
      const prevDate = new Date(dates[i]);
      prevDate.setHours(0, 0, 0, 0);
      const diff = (currentDate.getTime() - prevDate.getTime()) / (1000 * 3600 * 24);
      
      if (diff === 1) {
        streak++;
        currentDate = prevDate;
      } else if (diff === 0) {
        continue;
      } else {
        break;
      }
    }
    return streak;
  },

  async getActivityHistory(): Promise<{ date: string; count: number }[]> {
    const raw = await AsyncStorage.getItem(ACTIVITY_KEY);
    if (!raw) return [];
    
    const activities: Activity[] = JSON.parse(raw);
    const history: Record<string, number> = {};
    
    activities.forEach(a => {
      history[a.date] = (history[a.date] || 0) + 1;
    });

    return Object.entries(history).map(([date, count]) => ({ date, count }));
  },

  // Quiz Methods
  async getQuizHistory(): Promise<QuizAttempt[]> {
    const raw = await AsyncStorage.getItem(QUIZ_KEY);
    return raw ? JSON.parse(raw) : [];
  },

  async recordQuizAttempt(surah: number, ayah: number, score: number): Promise<void> {
    const history = await this.getQuizHistory();
    const attempt: QuizAttempt = {
      id: Math.random().toString(36).substring(7),
      surah,
      ayah,
      score,
      date: new Date().toISOString()
    };
    history.unshift(attempt);
    await AsyncStorage.setItem(QUIZ_KEY, JSON.stringify(history.slice(0, 100))); // Keep last 100
    await this.recordActivity();
  }
};
