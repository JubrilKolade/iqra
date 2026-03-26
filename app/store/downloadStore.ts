import AsyncStorage from '@react-native-async-storage/async-storage';

const DOWNLOAD_STORE_KEY = 'iqra_downloads_v1';

export interface DownloadedSurah {
  surahId: number;
  reciterId: number;
  localPath: string; // Base directory for this surah's ayahs
  ayahs: number[]; // List of ayahs downloaded
  timestamp: string;
}

export const downloadStore = {
  async getDownloads(): Promise<DownloadedSurah[]> {
    const raw = await AsyncStorage.getItem(DOWNLOAD_STORE_KEY);
    return raw ? JSON.parse(raw) : [];
  },

  async addDownload(download: DownloadedSurah): Promise<void> {
    const downloads = await this.getDownloads();
    const existingIdx = downloads.findIndex(d => d.surahId === download.surahId && d.reciterId === download.reciterId);
    
    if (existingIdx >= 0) {
      downloads[existingIdx] = download;
    } else {
      downloads.push(download);
    }
    
    await AsyncStorage.setItem(DOWNLOAD_STORE_KEY, JSON.stringify(downloads));
  },

  async removeDownload(surahId: number, reciterId: number): Promise<void> {
    const downloads = await this.getDownloads();
    const filtered = downloads.filter(d => !(d.surahId === surahId && d.reciterId === reciterId));
    await AsyncStorage.setItem(DOWNLOAD_STORE_KEY, JSON.stringify(filtered));
  },

  async isDownloaded(surahId: number, reciterId: number): Promise<boolean> {
    const downloads = await this.getDownloads();
    return downloads.some(d => d.surahId === surahId && d.reciterId === reciterId);
  }
};
