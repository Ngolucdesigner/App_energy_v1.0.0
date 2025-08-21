import AsyncStorage from '@react-native-async-storage/async-storage';
import WebAsyncStorage from './AsyncStorageWeb';
import { Platform } from 'react-native';

// Use web storage on web, native AsyncStorage elsewhere
const storage = Platform.OS === 'web' ? WebAsyncStorage : AsyncStorage;

export interface MQTTConfig {
  broker: string;
  port: number;
  username?: string;
  password?: string;
  clientId: string;
  topics: {
    energy: string;
    temperature: string;
    battery: string;
    outputs: string;
    calibration: string;
    commands: string;
    shunt: string;
    status?: string; // Added for initial status publish
  };
}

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
  t1: number;
  t2: number;
  maxTemp?: number; // Add maxTemp field from ESP32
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
  device: string;
  status: 'online' | 'offline';
  uptime: number;
  wifi_rssi: number;
  free_heap: number;
  timestamp: number;
}

class MQTTService {
  private client: any = null;
  private config: MQTTConfig;
  private isConnected: boolean = false;
  private reconnectTimer: any = null;
  private messageHandlers: Map<string, Function[]> = new Map();
  private connectionHandlers: Function[] = [];
  
  // Try to resolve mqtt.connect across different bundlers/exports
  private async loadMqttConnect(): Promise<(url: string, options?: any) => any> {
    try {
      const mod: any = await import('mqtt');
      const fn = mod.connect || mod.default?.connect || (typeof mod.default === 'function' ? mod.default : undefined) || (typeof mod === 'function' ? mod : undefined);
      if (typeof fn === 'function') return fn;
    } catch {}
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const modAlt: any = require('mqtt/dist/mqtt');
      const fn = modAlt.connect || modAlt.default?.connect || (typeof modAlt.default === 'function' ? modAlt.default : undefined) || (typeof modAlt === 'function' ? modAlt : undefined);
      if (typeof fn === 'function') return fn;
    } catch {}
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const modAlt2: any = require('mqtt/browser');
      const fn = modAlt2.connect || modAlt2.default?.connect || (typeof modAlt2.default === 'function' ? modAlt2.default : undefined) || (typeof modAlt2 === 'function' ? modAlt2 : undefined);
      if (typeof fn === 'function') return fn;
    } catch {}
    throw new Error('Unable to load mqtt.connect');
  }

  constructor() {
    this.config = {
      broker: 'broker.emqx.io',
      port: 1883,
      clientId: `esp32_iot_${Math.random().toString(36).substr(2, 9)}`,
      topics: {
        energy: 'esp32/energy',
        temperature: 'esp32/temperature',
        battery: 'esp32/battery',
        outputs: 'esp32/outputs',
        calibration: 'esp32/calibration',
        commands: 'esp32/commands',
        shunt: 'esp32/shunt',
        status: 'esp32/status' // Added for initial status publish
      }
    };
  }

  async initialize(): Promise<void> {
    try {
      // Load saved config from AsyncStorage
      const savedConfig = await storage.getItem('mqtt_config');
      if (savedConfig) {
        this.config = { ...this.config, ...JSON.parse(savedConfig) };
      }

      // Initialize MQTT client
      await this.connect();
    } catch (error) {
      console.error('MQTT initialization failed:', error);
    }
  }

  async connect(): Promise<void> {
    try {
      // ensure clean state
      this.isConnected = false;
      if (this.client) {
        try { this.client.end(true); } catch {}
        this.client = null;
      }
      // validate configuration before connecting
      if (!this.config?.broker || !this.config?.port) {
        throw new Error('MQTT configuration is incomplete: broker/port required');
      }
      // If broker looks like HiveMQ Cloud host and secure port is used, require username/password
      const host = (this.config.broker || '').toLowerCase();
      const effPort = this.config.port;
      const isSecure = effPort === 443 || effPort === 8084 || effPort === 8884;
      if ((host.includes('hivemq') || isSecure) && (!this.config.username || !this.config.password)) {
        throw new Error('MQTT authentication required: please provide username and password');
      }
      // For web, use WebSocket-based MQTT client
      if (Platform.OS === 'web') {
        // Web implementation
        await this.connectWeb();
      } else {
        // Native implementation
        await this.connectNative();
      }
    } catch (error) {
      console.error('MQTT connection failed:', error);
      // rely on mqtt.js reconnectPeriod; avoid manual duplicate reconnect
      this.notifyConnectionStatus(false);
    }
  }

  private async connectWeb(): Promise<void> {
    const mqttConnect = await this.loadMqttConnect();
    const desiredPort = this.config.port;
    // Auto-adjust for WebSocket vs TCP ports
    // - If user entered 1883 (TCP), switch to WS: EMQX → 8083, HiveMQ → 8000
    // - If user entered 8883 (TLS TCP), switch to WSS 8884
    // - Use wss for 8084/8884/443
    const brokerHost = this.config.broker.toLowerCase();
    let effectivePort = desiredPort;
    if (desiredPort === 1883) {
      effectivePort = brokerHost.includes('hivemq') ? 8000 : 8083;
    } else if (desiredPort === 8883) {
      effectivePort = 8884;
    }
    const isSecure = effectivePort === 443 || effectivePort === 8084 || effectivePort === 8884;
    // If app is served over https, prefer wss to avoid mixed content
    const pageIsHttps = typeof window !== 'undefined' && (window as any)?.location?.protocol === 'https:';
    const scheme = (isSecure || pageIsHttps) ? 'wss' : 'ws';
    const path = '/mqtt';
    const url = `${scheme}://${this.config.broker}:${effectivePort}${path}`;

    this.isConnected = false;
    this.client = mqttConnect(url, {
      clientId: this.config.clientId,
      username: this.config.username,
      password: this.config.password,
      clean: true,
      reconnectPeriod: 5000,
      connectTimeout: 30000,
      protocolVersion: 5,
    });



    this.client.on('connect', () => {
      console.log('MQTT Connected to', this.config.broker);
      this.isConnected = true;
      this.notifyConnectionStatus(true);
      this.subscribeToTopics();
    });

    this.client.on('message', (topic: string, message: any) => {
      try {
        // mqtt v5 on web provides Uint8Array, ensure string
        const text = typeof message === 'string' ? message : new TextDecoder().decode(message);
        this.handleMessage(topic, text);
      } catch (e) {
        try {
          this.handleMessage(topic, String(message));
        } catch { }
      }
    });

    this.client.on('error', (error: any) => {
      console.error('MQTT Error:', error);
      this.isConnected = false;
      this.notifyConnectionStatus(false);
    });

    this.client.on('close', () => {
      console.log('MQTT Connection closed');
      this.isConnected = false;
      // mqtt.js will handle reconnect automatically
      this.notifyConnectionStatus(false);
    });

    this.client.on('reconnect', () => {
      console.log('MQTT reconnecting...');
      this.isConnected = false;
      this.notifyConnectionStatus(false);
    });

    this.client.on('offline', () => {
      console.log('MQTT offline');
      this.isConnected = false;
      this.notifyConnectionStatus(false);
    });

    this.client.on('end', () => {
      console.log('MQTT ended');
      this.isConnected = false;
      this.notifyConnectionStatus(false);
    });
  }

  private async connectNative(): Promise<void> {
    // React Native (Expo) cannot use raw TCP (mqtt://). Always use WebSocket.
    const mqttConnect = await this.loadMqttConnect();

    const desiredPort = this.config.port;
    const brokerHost = this.config.broker.toLowerCase();
    let effectivePort = desiredPort;
    // Auto-adjust when user enters TCP ports to WS/WSS
    if (desiredPort === 1883) {
      effectivePort = brokerHost.includes('hivemq') ? 8000 : 8083;
    } else if (desiredPort === 8883) {
      effectivePort = 8884;
    }

    const isSecurePort = effectivePort === 443 || effectivePort === 8084 || effectivePort === 8884;
    const scheme = isSecurePort ? 'wss' : 'ws';
    const path = '/mqtt';
    const url = `${scheme}://${this.config.broker}:${effectivePort}${path}`;

    this.isConnected = false;
    this.client = mqttConnect(url, {
      clientId: this.config.clientId,
      username: this.config.username,
      password: this.config.password,
      clean: true,
      reconnectPeriod: 5000,
      connectTimeout: 30000,
      protocolVersion: 5,
      // Allow self-signed when using wss on private brokers
      rejectUnauthorized: false,
    });



    this.client.on('connect', () => {
      console.log('MQTT Connected to', this.config.broker);
      this.isConnected = true;
      this.notifyConnectionStatus(true);
      this.subscribeToTopics();
    });

    this.client.on('message', (topic: string, message: any) => {
      try {
        const text = typeof message === 'string' ? message : String(message);
        this.handleMessage(topic, text);
      } catch {}
    });

    this.client.on('error', (error: any) => {
      console.error('MQTT Error:', error);
      this.isConnected = false;
      this.notifyConnectionStatus(false);
    });

    this.client.on('close', () => {
      console.log('MQTT Connection closed');
      this.isConnected = false;
      // mqtt.js will handle reconnect automatically
      this.notifyConnectionStatus(false);
    });

    this.client.on('reconnect', () => {
      console.log('MQTT reconnecting...');
      this.isConnected = false;
      this.notifyConnectionStatus(false);
    });

    this.client.on('offline', () => {
      console.log('MQTT offline');
      this.isConnected = false;
      this.notifyConnectionStatus(false);
    });

    this.client.on('end', () => {
      console.log('MQTT ended');
      this.isConnected = false;
      this.notifyConnectionStatus(false);
    });
  }

  private subscribeToTopics(): void {
    if (!this.client || !this.isConnected) return;

    Object.values(this.config.topics).forEach(topic => {
      this.client.subscribe(topic, (err: any) => {
        if (err) {
          console.error(`Failed to subscribe to ${topic}:`, err);
        } else {
          console.log(`Subscribed to ${topic}`);
        }
      });
    });
  }

  private handleMessage(topic: string, message: string): void {
    const text = (message || '').toString();
    const trimmed = text.trim();
    // Only attempt JSON parse for likely-JSON payloads
    if (!(trimmed.startsWith('{') || trimmed.startsWith('['))) {
      // Non-JSON payload; skip without error to avoid log spam
      return;
    }
    try {
      const data = JSON.parse(text);
      const timestamp = Date.now();

      // Add timestamp to data
      const enrichedData = { ...data, timestamp };

      // Notify handlers
      if (this.messageHandlers.has(topic)) {
        this.messageHandlers.get(topic)?.forEach(handler => {
          handler(enrichedData);
        });
      }

      // Store data in AsyncStorage for offline access
      this.storeData(topic, enrichedData);
    } catch (error) {
      console.warn('Failed to parse MQTT JSON payload on topic', topic);
    }
  }

  private async storeData(topic: string, data: any): Promise<void> {
    try {
      const key = `mqtt_data_${topic.replace(/\//g, '_')}`;
      await storage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error('Failed to store MQTT data:', error);
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }

    this.reconnectTimer = setTimeout(() => {
      console.log('Attempting MQTT reconnection...');
      this.connect();
    }, 5000);
  }

  // Public methods
  async updateConfig(newConfig: Partial<MQTTConfig>): Promise<void> {
    this.config = { ...this.config, ...newConfig };
    await storage.setItem('mqtt_config', JSON.stringify(this.config));

    if (this.isConnected) {
      this.disconnect();
      try { await this.connect(); } catch (e) { console.warn('Reconnect after update failed:', e); }
    }
  }

  getConfig(): MQTTConfig {
    return { ...this.config };
  }

  isMQTTConnected(): boolean {
    return this.isConnected;
  }

  // Connection status subscriptions
  onConnectionStatus(handler: (connected: boolean) => void): void {
    this.connectionHandlers.push(handler);
  }

  offConnectionStatus(handler: (connected: boolean) => void): void {
    const idx = this.connectionHandlers.indexOf(handler);
    if (idx >= 0) this.connectionHandlers.splice(idx, 1);
  }

  private notifyConnectionStatus(connected: boolean): void {
    this.connectionHandlers.forEach(h => {
      try { h(connected); } catch {}
    });
  }

  // Subscribe to specific topics
  subscribe(topic: string, handler: Function): void {
    if (!this.messageHandlers.has(topic)) {
      this.messageHandlers.set(topic, []);
    }
    this.messageHandlers.get(topic)?.push(handler);
  }

  // Unsubscribe from specific topics
  unsubscribe(topic: string, handler: Function): void {
    if (this.messageHandlers.has(topic)) {
      const handlers = this.messageHandlers.get(topic) || [];
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  // Publish messages
  publish(topic: string, message: any): void {
    if (!this.client || !this.isConnected) {
      console.warn('MQTT not connected, cannot publish to topic:', topic);
      return;
    }
    
    try {
      const payload = typeof message === 'string' ? message : JSON.stringify(message);
      console.log('Publishing to topic:', topic, 'Payload:', payload);
      
      const result = this.client.publish(topic, payload);
      if (result) {
        console.log('Message published successfully to:', topic);
      } else {
        console.error('Failed to publish message to:', topic);
      }
    } catch (error) {
      console.error('Error publishing message to topic:', topic, 'Error:', error);
    }
  }

  // Send commands to ESP32
  sendCommand(command: string, value?: any): void {
    const message = {
      command,
      value,
      timestamp: Date.now()
    };
    this.publish(this.config.topics.commands, message);
  }

  // Control outputs
  setOutput(output: number, state: boolean): void {
    if (!this.isConnected) {
      console.warn('MQTT not connected, cannot set output');
      return;
    }
    
    const message = {
      command: 'setOutput',
      value: { 
        output: output, 
        state: state 
      },
      timestamp: Date.now()
    };
    
    console.log('Setting output:', output, 'to:', state, 'Message:', message);
    this.publish(this.config.topics.commands, message);
  }

  // Calibration commands
  calibrateZero(): void {
    this.sendCommand('calibrateZero');
  }

  calibrateGain(currentRef: number): void {
    this.sendCommand('calibrateGain', { currentRef });
  }

  resetEnergy(): void {
    this.sendCommand('resetEnergy');
  }

  // Battery configuration
  setBatteryThresholds(vmin: number, vmax: number): void {
    this.sendCommand('setBatteryThresholds', { vmin, vmax });
  }

  // Temperature limit configuration
  setMaxTemperature(maxTempCelsius: number): void {
    this.sendCommand('setMaxTemperature', { max: maxTempCelsius });
  }

  // Calibrate gain using reference current
  calibrateGainWithRef(currentRef: number): void {
    this.calibrateGain(currentRef);
  }

  // Disconnect
  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.client) {
      this.client.end();
      this.client = null;
    }

    this.isConnected = false;
  }

  // Get stored data
  async getStoredData(topic: string): Promise<any> {
    try {
      const key = `mqtt_data_${topic.replace(/\//g, '_')}`;
      const data = await storage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Failed to get stored data:', error);
      return null;
    }
  }

  // Clear stored data
  async clearStoredData(): Promise<void> {
    try {
      const keys = await storage.getAllKeys();
      const mqttKeys = keys.filter(key => key.startsWith('mqtt_data_'));
      await storage.multiRemove(mqttKeys);
    } catch (error) {
      console.error('Failed to clear stored data:', error);
    }
  }
}

export default new MQTTService(); 