import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import NotificationStore from './NotificationStore';

class NotificationService {
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    // iOS foreground handling
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });

    await this.requestPermissions();
  }

  async requestPermissions(): Promise<void> {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      await Notifications.requestPermissionsAsync();
    }
  }

  async send(title: string, body: string): Promise<void> {
    try {
      await this.initialize();
      await Notifications.scheduleNotificationAsync({
        content: { title, body },
        trigger: null,
      });
      // store for in-app list
      await NotificationStore.add(title, body, 'alert');
    } catch (e) {
      console.warn('Notification send failed:', e);
    }
  }
}

export default new NotificationService();


