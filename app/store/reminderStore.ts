import AsyncStorage from '@react-native-async-storage/async-storage';

const REMINDER_SETTINGS_KEY = 'iqra_reminder_settings';

export interface ReminderSettings {
  enabled: boolean;
  time: string; // ISO string for the time (e.g., '2024-03-23T08:00:00.000Z')
  days: number[]; // 0-6 (Sunday-Saturday)
}

const defaultSettings: ReminderSettings = {
  enabled: false,
  time: new Date(new Date().setHours(8, 0, 0, 0)).toISOString(),
  days: [0, 1, 2, 3, 4, 5, 6], // Every day by default
};

export const reminderStore = {
  async getSettings(): Promise<ReminderSettings> {
    try {
      const jsonValue = await AsyncStorage.getItem(REMINDER_SETTINGS_KEY);
      return jsonValue != null ? JSON.parse(jsonValue) : defaultSettings;
    } catch (e) {
      console.error('Error reading reminder settings', e);
      return defaultSettings;
    }
  },

  async saveSettings(settings: ReminderSettings): Promise<void> {
    try {
      const jsonValue = JSON.stringify(settings);
      await AsyncStorage.setItem(REMINDER_SETTINGS_KEY, jsonValue);
    } catch (e) {
      console.error('Error saving reminder settings', e);
    }
  },
};
