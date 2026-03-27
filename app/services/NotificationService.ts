import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import { ReminderSettings } from '../store/reminderStore';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const NotificationService = {
  async registerForPushNotificationsAsync() {
    let token;

    if (Platform.OS === 'android' && isExpoGo) {
      console.warn('Android Push Notifications (remote) are not supported in Expo Go. Use a development build.');
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') {
        alert('Failed to get push token for push notification!');
        return;
      }
      try {
        const projectId = ''; // Optional if you have a projectId
        token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
      } catch (e) {
        console.warn('Could not get push token:', e);
      }
    } else {
      console.log('Must use physical device for Push Notifications');
    }

    return token;
  },

  async scheduleReminder(settings: ReminderSettings) {
    // First, cancel all existing notifications
    await Notifications.cancelAllScheduledNotificationsAsync();

    if (!settings.enabled) return;

    const reminderTime = new Date(settings.time);
    const hour = reminderTime.getHours();
    const minute = reminderTime.getMinutes();

    // Schedule for each selected day
    for (const weekday of settings.days) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Iqrā Reminder 🕌",
          body: "It's time for your daily Quran reading and listening. Open the app to continue your journey.",
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
          hour,
          minute,
          weekday: weekday + 1, // Expo uses 1-7 for Sunday-Saturday
          repeats: true,
        },
      });
    }

    console.log(`Scheduled reminders for ${settings.days.length} days at ${hour}:${minute}`);
  },

  async cancelReminders() {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }
};
