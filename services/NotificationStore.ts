import AsyncStorage from '@react-native-async-storage/async-storage';
import WebAsyncStorage from './AsyncStorageWeb';
import { Platform } from 'react-native';

const storage = Platform.OS === 'web' ? WebAsyncStorage : AsyncStorage;
const STORAGE_KEY = 'app_notifications';

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  type?: 'system' | 'app' | 'alert' | 'info';
  timestamp: number;
}

class NotificationStore {
  private items: AppNotification[] = [];
  private listeners: Set<Function> = new Set();
  private loaded = false;

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const raw = await storage.getItem(STORAGE_KEY);
      if (raw) this.items = JSON.parse(raw);
    } catch {}
  }

  private async persist(): Promise<void> {
    try { await storage.setItem(STORAGE_KEY, JSON.stringify(this.items)); } catch {}
  }

  async add(title: string, body: string, type: AppNotification['type'] = 'info'): Promise<void> {
    await this.ensureLoaded();
    const n: AppNotification = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      title,
      body,
      type,
      timestamp: Date.now(),
    };
    this.items.unshift(n);
    await this.persist();
    this.emit();
  }

  async clear(): Promise<void> {
    await this.ensureLoaded();
    this.items = [];
    await this.persist();
    this.emit();
  }

  async getAll(): Promise<AppNotification[]> {
    await this.ensureLoaded();
    return [...this.items];
  }

  subscribe(fn: Function): void {
    this.listeners.add(fn);
  }

  unsubscribe(fn: Function): void {
    this.listeners.delete(fn);
  }

  private emit(): void {
    const snapshot = [...this.items];
    this.listeners.forEach((fn) => {
      try { fn(snapshot); } catch {}
    });
  }
}

export default new NotificationStore();


