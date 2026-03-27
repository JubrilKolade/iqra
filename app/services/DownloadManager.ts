import * as FileSystem from 'expo-file-system';
import { downloadStore, DownloadedSurah } from '../store/downloadStore';

// In Expo SDK 54, documentDirectory is available but may not be in the main type definition namespace.
// We use a safe access pattern to handle both legacy and new Paths-based APIs.
const documentDirectory = (FileSystem as any).documentDirectory ?? (FileSystem as any).Paths?.document?.uri;
const BASE_DOWNLOAD_DIR = `${documentDirectory}${documentDirectory?.endsWith('/') ? '' : '/'}surahs/`;

export const DownloadManager = {
  async ensureDir(surahId: number, reciterId: number): Promise<string> {
    const dir = `${BASE_DOWNLOAD_DIR}${reciterId}/${surahId}/`;
    const info = await FileSystem.getInfoAsync(dir);
    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
    }
    return dir;
  },

  getAyahFilename(ayah: number): string {
    return `${String(ayah).padStart(3, '0')}.mp3`;
  },

  getRemoteAyahUrl(surahId: number, ayah: number, reciterId: number): string {
    // Current default: Alafasy
    // In a multi-reciter setup, this would be dynamic based on reciterId
    return `https://everyayah.com/data/Alafasy_128kbps/${String(surahId).padStart(3, "0")}${String(ayah).padStart(3, "0")}.mp3`;
  },

  async downloadSurah(surahId: number, ayahs: number[], reciterId: number, onProgress?: (progress: number) => void): Promise<void> {
    const dir = await this.ensureDir(surahId, reciterId);
    let completed = 0;

    for (const ayah of ayahs) {
      const filename = this.getAyahFilename(ayah);
      const localUri = `${dir}${filename}`;
      const remoteUri = this.getRemoteAyahUrl(surahId, ayah, reciterId);

      const downloadResumable = FileSystem.createDownloadResumable(
        remoteUri,
        localUri,
        {}
      );

      try {
        await downloadResumable.downloadAsync();
        completed++;
        if (onProgress) onProgress(completed / ayahs.length);
      } catch (e) {
        console.error(`Error downloading ayah ${ayah}:`, e);
      }
    }

    await downloadStore.addDownload({
      surahId,
      reciterId,
      localPath: dir,
      ayahs,
      timestamp: new Date().toISOString()
    });
  },

  async deleteSurah(surahId: number, reciterId: number): Promise<void> {
    const dir = `${BASE_DOWNLOAD_DIR}${reciterId}/${surahId}/`;
    const info = await FileSystem.getInfoAsync(dir);
    if (info.exists) {
      await FileSystem.deleteAsync(dir);
    }
    await downloadStore.removeDownload(surahId, reciterId);
  },

  async getLocalAyahUri(surahId: number, ayah: number, reciterId: number): Promise<string | null> {
    const dir = `${BASE_DOWNLOAD_DIR}${reciterId}/${surahId}/`;
    const localUri = `${dir}${this.getAyahFilename(ayah)}`;
    const info = await FileSystem.getInfoAsync(localUri);
    return info.exists ? localUri : null;
  }
};
