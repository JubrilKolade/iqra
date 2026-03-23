import AsyncStorage from '@react-native-async-storage/async-storage';

const MEM_STORE_KEY = 'iqra_memorization_v1';
const REF_STORE_KEY = 'iqra_reflections_v1';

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

  async addReflection(surah: number, ayah: number, text: string, surahName?: string): Promise<Reflection> {
    const refs = await this.getReflections();
    const newRef: Reflection = {
      id: Math.random().toString(36).substring(7),
      surah,
      ayah,
      verseKey: `${surah}:${ayah}`,
      text,
      date: new Date().toISOString(),
      surahName
    };
    refs.unshift(newRef);
    await AsyncStorage.setItem(REF_STORE_KEY, JSON.stringify(refs));
    return newRef;
  },

  async deleteReflection(id: string): Promise<void> {
    const refs = await this.getReflections();
    const filtered = refs.filter(r => r.id !== id);
    await AsyncStorage.setItem(REF_STORE_KEY, JSON.stringify(filtered));
  }
};
