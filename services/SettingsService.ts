import AsyncStorage from '@react-native-async-storage/async-storage';
import WebAsyncStorage from './AsyncStorageWeb';
import { Platform } from 'react-native';

// Use web storage on web, native AsyncStorage elsewhere
const storage = Platform.OS === 'web' ? WebAsyncStorage : AsyncStorage;

export interface AppSettings {
  mqtt: {

    broker: string;
    port: number;
    username?: string;
    password?: string;
    clientId: string;
    autoConnect: boolean;
  };
  display: {
    theme: 'light' | 'dark' | 'auto';
    language: 'en' | 'vi';
    refreshInterval: number;
    decimalPlaces: number;
  };
  notifications: {
    enabled: boolean;
    batteryLow: boolean;
    temperatureHigh: boolean;
    powerHigh: boolean;
    offlineAlert: boolean;
  };
  limits: {
    maxTemperature: number;
  };
  calibration: {
    gainRefCurrent: number;
  };
  battery: {
    vmin: number;
    vmax: number;
  };
  units: {
    temperature: 'celsius' | 'fahrenheit';
    power: 'watt' | 'kilowatt';
    voltage: 'volt';
    current: 'ampere';
  };
}

const DEFAULT_SETTINGS: AppSettings = {
  mqtt: {
    broker: 'broker.emqx.io',
    port: 1883,
    clientId: `esp32_iot_${Math.random().toString(36).substr(2, 9)}`,
    autoConnect: true,
  },
  display: {
    theme: 'auto',
    language: 'en',
    refreshInterval: 1000,
    decimalPlaces: 3,
  },
  notifications: {
    enabled: true,
    batteryLow: true,
    temperatureHigh: true,
    powerHigh: true,
    offlineAlert: true,
  },
  limits: {
    maxTemperature: 80,
  },
  calibration: {
    gainRefCurrent: 3.0,
  },
  battery: {
    vmin: 3.2,
    vmax: 4.2,
  },
  units: {
    temperature: 'celsius',
    power: 'watt',
    voltage: 'volt',
    current: 'ampere',
  },
};

class SettingsService {
  private settings: AppSettings = DEFAULT_SETTINGS;
  private settingsUpdateCallbacks: Map<string, Function[]> = new Map();
  private initialized: boolean = false;
  private readyPromise: Promise<void>;
  private resolveReady?: () => void;

  constructor() {
    this.readyPromise = new Promise<void>((resolve) => {
      this.resolveReady = resolve;
    });
    this.initialize();
  }

  private async initialize(): Promise<void> {
    try {
      await this.loadSettings();
      this.initialized = true;
      this.resolveReady && this.resolveReady();
    } catch (error) {
      console.error('Failed to initialize settings:', error);
      this.initialized = true;
      this.resolveReady && this.resolveReady();
    }
  }

  // Wait until settings are loaded from storage
  async waitUntilReady(): Promise<void> {
    return this.readyPromise;
  }

  // Load settings from storage
  private async loadSettings(): Promise<void> {
    try {
      const storedSettings = await storage.getItem('app_settings');
      if (storedSettings) {
        this.settings = { ...DEFAULT_SETTINGS, ...JSON.parse(storedSettings) };
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  // Save settings to storage
  private async saveSettings(): Promise<void> {
    try {
      await storage.setItem('app_settings', JSON.stringify(this.settings));
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  }

  // Get all settings
  getSettings(): AppSettings {
    return { ...this.settings };
  }

  // Get specific setting section
  getMQTTSettings() {
    return { ...this.settings.mqtt };
  }

  getDisplaySettings() {
    return { ...this.settings.display };
  }

  getNotificationSettings() {
    return { ...this.settings.notifications };
  }

  getLimitsSettings() {
    return { ...this.settings.limits };
  }

  getCalibrationSettings() {
    return { ...this.settings.calibration };
  }

  getBatterySettings() {
    return { ...this.settings.battery };
  }

  getUnitSettings() {
    return { ...this.settings.units };
  }

  // Update specific setting section
  async updateMQTTSettings(mqttSettings: Partial<AppSettings['mqtt']>): Promise<void> {
    this.settings.mqtt = { ...this.settings.mqtt, ...mqttSettings };
    await this.saveSettings();
    this.notifySettingsUpdate('mqtt', this.settings.mqtt);
  }

  async updateDisplaySettings(displaySettings: Partial<AppSettings['display']>): Promise<void> {
    this.settings.display = { ...this.settings.display, ...displaySettings };
    await this.saveSettings();
    this.notifySettingsUpdate('display', this.settings.display);
  }

  async updateNotificationSettings(notificationSettings: Partial<AppSettings['notifications']>): Promise<void> {
    this.settings.notifications = { ...this.settings.notifications, ...notificationSettings };
    await this.saveSettings();
    this.notifySettingsUpdate('notifications', this.settings.notifications);
  }

  async updateLimitsSettings(limits: Partial<AppSettings['limits']>): Promise<void> {
    this.settings.limits = { ...this.settings.limits, ...limits };
    await this.saveSettings();
    this.notifySettingsUpdate('limits', this.settings.limits);
  }

  async updateCalibrationSettings(calibration: Partial<AppSettings['calibration']>): Promise<void> {
    this.settings.calibration = { ...this.settings.calibration, ...calibration };
    await this.saveSettings();
    this.notifySettingsUpdate('calibration', this.settings.calibration);
  }

  async updateBatterySettings(batterySettings: Partial<AppSettings['battery']>): Promise<void> {
    this.settings.battery = { ...this.settings.battery, ...batterySettings };
    await this.saveSettings();
    this.notifySettingsUpdate('battery', this.settings.battery);
  }

  async updateUnitSettings(unitSettings: Partial<AppSettings['units']>): Promise<void> {
    this.settings.units = { ...this.settings.units, ...unitSettings };
    await this.saveSettings();
    this.notifySettingsUpdate('units', this.settings.units);
  }

  // Update multiple settings at once
  async updateSettings(updates: Partial<AppSettings>): Promise<void> {
    this.settings = { ...this.settings, ...updates };
    await this.saveSettings();
    
    // Notify for each updated section
    Object.keys(updates).forEach(section => {
      if (section in this.settings) {
        this.notifySettingsUpdate(section, (this.settings as any)[section]);
      }
    });
  }

  // Reset settings to defaults
  async resetToDefaults(): Promise<void> {
    this.settings = { ...DEFAULT_SETTINGS };
    await this.saveSettings();
    
    // Notify all sections
    Object.keys(this.settings).forEach(section => {
      this.notifySettingsUpdate(section, (this.settings as any)[section]);
    });
  }

  // Settings subscription
  subscribe(section: string, callback: Function): void {
    if (!this.settingsUpdateCallbacks.has(section)) {
      this.settingsUpdateCallbacks.set(section, []);
    }
    this.settingsUpdateCallbacks.get(section)?.push(callback);
  }

  unsubscribe(section: string, callback: Function): void {
    if (this.settingsUpdateCallbacks.has(section)) {
      const callbacks = this.settingsUpdateCallbacks.get(section) || [];
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  private notifySettingsUpdate(section: string, data: any): void {
    if (this.settingsUpdateCallbacks.has(section)) {
      this.settingsUpdateCallbacks.get(section)?.forEach(callback => {
        callback(data);
      });
    }
  }

  // Utility methods
  getTheme(): 'light' | 'dark' {
    if (this.settings.display.theme === 'auto') {
      // Auto theme detection (you can implement system theme detection here)
      return 'light';
    }
    return this.settings.display.theme;
  }

  getLanguage(): string {
    return this.settings.display.language;
  }

  getRefreshInterval(): number {
    return this.settings.display.refreshInterval;
  }

  getDecimalPlaces(): number {
    return this.settings.display.decimalPlaces;
  }

  // Export settings
  exportSettings(): string {
    return JSON.stringify(this.settings, null, 2);
  }

  // Import settings
  async importSettings(settingsJson: string): Promise<boolean> {
    try {
      const importedSettings = JSON.parse(settingsJson);
      
      // Validate imported settings
      if (this.validateSettings(importedSettings)) {
        this.settings = { ...DEFAULT_SETTINGS, ...importedSettings };
        await this.saveSettings();
        
        // Notify all sections
        Object.keys(this.settings).forEach(section => {
          this.notifySettingsUpdate(section, (this.settings as any)[section]);
        });
        
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to import settings:', error);
      return false;
    }
  }

  private validateSettings(settings: any): boolean {
    // Basic validation - you can add more sophisticated validation here
    return (
      settings &&
      typeof settings === 'object' &&
      settings.mqtt &&
      settings.display &&
      settings.notifications &&
      settings.limits &&
      settings.calibration &&
      settings.battery &&
      settings.units
    );
  }
}

export default new SettingsService(); 