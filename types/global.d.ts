// Global type definitions for ESP32 IoT Energy Monitor App

declare module 'react-native-mqtt' {
  export interface MQTTClient {
    on(event: string, callback: Function): void;
    subscribe(topic: string, callback: Function): void;
    publish(topic: string, message: string): void;
    end(): void;
  }

  export interface MQTTConfig {
    host: string;
    port: number;
    clientId: string;
    username?: string;
    password?: string;
  }

  export function connect(config: MQTTConfig): MQTTClient;
}

declare module 'mqtt' {
  export interface MQTTClient {
    on(event: string, callback: Function): void;
    subscribe(topic: string, callback: Function): void;
    publish(topic: string, message: string): void;
    end(): void;
  }

  export interface MQTTConfig {
    clientId: string;
    username?: string;
    password?: string;
    clean?: boolean;
    reconnectPeriod?: number;
    connectTimeout?: number;
  }

  export function connect(url: string, config?: MQTTConfig): MQTTClient;
}

// Global interfaces
export interface EnergyData {
  voltage: number;
  current: number;
  power: number;
  energy: number;
  frequency: number;
  powerFactor: number;
  timestamp: number;
}

export interface TemperatureData {
  tmax: number;
  t1: number;
  t2: number;
  timestamp: number;
}

export interface BatteryData {
  voltage: number;
  vmin: number;
  vmax: number;
  status: 'charging' | 'discharging' | 'full' | 'low';
  timestamp: number;
}

export interface OutputStatus {
  out1: boolean;
  out2: boolean;
  out3: boolean;
  out4: boolean;
  timestamp: number;
}

export interface CalibrationData {
  aPerMv: number;
  iOffsetMv: number;
  gain: number;
  rshuntMohm: number;
  timestamp: number;
}

export interface ShuntData {
  current: number;
  vadc: number;
  timestamp: number;
}

export interface DeviceStatus {
  online: boolean;
  lastSeen: number;
  ipAddress?: string;
  wifiStrength?: number;
}

export interface EnergyHistory {
  daily: Array<{ date: string; kwh: number }>;
  monthly: Array<{ month: string; kwh: number }>;
  today: number;
  thisMonth: number;
}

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
  units: {
    temperature: 'celsius' | 'fahrenheit';
    power: 'watt' | 'kilowatt';
    voltage: 'volt';
    current: 'ampere';
  };
}

// Navigation types
export type RootStackParamList = {
  '(tabs)': undefined;
  'modal': undefined;
  'mqtt-config': undefined;
  'energy-history': undefined;
  'settings': undefined;
};

export type TabParamList = {
  index: undefined;
  two: undefined;
};

// Component props
export interface DashboardProps {
  navigation: any;
}

export interface MQTTConfigProps {
  navigation: any;
}

export interface EnergyHistoryProps {
  navigation: any;
}

export interface SettingsProps {
  navigation: any;
} 