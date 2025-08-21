import AsyncStorage from '@react-native-async-storage/async-storage';
import WebAsyncStorage from './AsyncStorageWeb';

// Use web-compatible storage when AsyncStorage is not available
const storage = typeof window !== 'undefined' ? WebAsyncStorage : AsyncStorage;
import MQTTService, { 
  EnergyData, 
  TemperatureData, 
  BatteryData, 
  OutputStatus, 
  CalibrationData,
  ShuntData 
} from './MQTTService';
import SettingsService from './SettingsService';
import NotificationService from './NotificationService';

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

class IoTDataService {
  private energyHistory: EnergyHistory = {
    daily: [],
    monthly: [],
    today: 0,
    thisMonth: 0
  };

  private deviceStatus: DeviceStatus = {
    online: false,
    lastSeen: 0
  };

  private dataUpdateCallbacks: Map<string, Function[]> = new Map();

  constructor() {
    this.initialize();
  }

  private async initialize(): Promise<void> {
    // Load stored data
    await this.loadStoredData();
    
    // Subscribe to MQTT topics
    this.setupMQTTSubscriptions();
  }

  private setupMQTTSubscriptions(): void {
    // Subscribe to energy data
    MQTTService.subscribe(MQTTService.getConfig().topics.energy, (data: EnergyData) => {
      this.updateEnergyData(data);
    });

    // Subscribe to temperature data
    MQTTService.subscribe(MQTTService.getConfig().topics.temperature, (data: TemperatureData) => {
      this.updateTemperatureData(data);
    });

    // Subscribe to battery data
    MQTTService.subscribe(MQTTService.getConfig().topics.battery, (data: BatteryData) => {
      this.updateBatteryData(data);
    });

    // Subscribe to output status
    MQTTService.subscribe(MQTTService.getConfig().topics.outputs, (data: OutputStatus) => {
      this.updateOutputStatus(data);
    });

    // Subscribe to calibration data
    MQTTService.subscribe(MQTTService.getConfig().topics.calibration, (data: CalibrationData) => {
      this.updateCalibrationData(data);
    });

    // Subscribe to shunt data (current measurement)
    const shuntTopic = MQTTService.getConfig().topics.shunt || 'esp32/shunt';
    MQTTService.subscribe(shuntTopic, (data: ShuntData) => {
      this.updateShuntData(data);
    });

    // Subscribe to device status
    const statusTopic = MQTTService.getConfig().topics.status || 'esp32/status';
    MQTTService.subscribe(statusTopic, (data: DeviceStatus) => {
      this.updateDeviceStatus(data);
    });
  }

  // Energy data management
  private updateEnergyData(data: EnergyData): void {
    // Update today's consumption
    if (this.energyHistory.today === 0) {
      this.energyHistory.today = data.energy;
    } else {
      const delta = data.energy - this.energyHistory.today;
      if (delta > 0 && delta < 1000) { // Sanity check
        this.energyHistory.today += delta;
        this.energyHistory.thisMonth += delta;
      }
    }

    // Check if day changed
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const lastDay = this.energyHistory.daily[this.energyHistory.daily.length - 1]?.date;

    if (lastDay !== today) {
      if (lastDay) {
        // Save previous day
        this.energyHistory.daily.push({
          date: lastDay,
          kwh: this.energyHistory.today
        });

        // Keep only last 30 days
        if (this.energyHistory.daily.length > 30) {
          this.energyHistory.daily.shift();
        }
      }

      // Reset today
      this.energyHistory.today = data.energy;
    }

    // Check if month changed
    const currentMonth = now.toISOString().slice(0, 7);
    const lastMonth = this.energyHistory.monthly[this.energyHistory.monthly.length - 1]?.month;

    if (lastMonth !== currentMonth) {
      if (lastMonth) {
        // Save previous month
        this.energyHistory.monthly.push({
          month: lastMonth,
          kwh: this.energyHistory.thisMonth
        });

        // Keep only last 12 months
        if (this.energyHistory.monthly.length > 12) {
          this.energyHistory.monthly.shift();
        }
      }

      // Reset this month
      this.energyHistory.thisMonth = data.energy;
    }

    this.notifyDataUpdate('energy', data);
    this.storeData();
  }

  // Temperature data management
  private updateTemperatureData(data: TemperatureData): void {
    this.notifyDataUpdate('temperature', data);
    // Alert if temperature exceeds configured limit
    const max = SettingsService.getLimitsSettings().maxTemperature;
    const t1 = data?.t1 ?? -Infinity;
    const t2 = data?.t2 ?? -Infinity;
    if (t1 > max || t2 > max) {
      NotificationService.send('Temperature Alert', `Sensor high: ${Math.max(t1, t2).toFixed(1)}°C > ${max}°C`);
    }
    this.storeData();
  }

  // Battery data management
  private updateBatteryData(data: BatteryData): void {
    // Optionally annotate status based on thresholds
    const { vmin, vmax } = SettingsService.getBatterySettings();
    const annotated = { ...data } as BatteryData & { threshold?: 'below' | 'within' | 'above' };
    if (typeof data.voltage === 'number') {
      annotated.threshold = data.voltage < vmin ? 'below' : data.voltage > vmax ? 'above' : 'within';
    }
    this.notifyDataUpdate('battery', annotated);
    if (annotated.threshold === 'below') {
      NotificationService.send('Battery Low', `Voltage ${data.voltage?.toFixed?.(2)}V below Vmin ${vmin}V`);
    }
    this.storeData();
  }

  // Output status management
  private updateOutputStatus(data: OutputStatus): void {
    this.notifyDataUpdate('outputs', data);
    this.storeData();
  }

  // Calibration data management
  private updateCalibrationData(data: CalibrationData): void {
    this.notifyDataUpdate('calibration', data);
    this.storeData();
  }

  // Shunt data management
  private updateShuntData(data: ShuntData): void {
    this.notifyDataUpdate('shunt', data);
    this.storeData();
  }

  // Device status management
  updateDeviceStatus(status: Partial<DeviceStatus>): void {
    this.deviceStatus = { ...this.deviceStatus, ...status };
    this.notifyDataUpdate('deviceStatus', this.deviceStatus);
  }

  // Data subscription
  subscribe(dataType: string, callback: Function): void {
    if (!this.dataUpdateCallbacks.has(dataType)) {
      this.dataUpdateCallbacks.set(dataType, []);
    }
    this.dataUpdateCallbacks.get(dataType)?.push(callback);
  }

  unsubscribe(dataType: string, callback: Function): void {
    if (this.dataUpdateCallbacks.has(dataType)) {
      const callbacks = this.dataUpdateCallbacks.get(dataType) || [];
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  private notifyDataUpdate(dataType: string, data: any): void {
    if (this.dataUpdateCallbacks.has(dataType)) {
      this.dataUpdateCallbacks.get(dataType)?.forEach(callback => {
        callback(data);
      });
    }
  }

  // Data retrieval
  getEnergyHistory(): EnergyHistory {
    return { ...this.energyHistory };
  }

  getDeviceStatus(): DeviceStatus {
    return { ...this.deviceStatus };
  }

  // Data filtering
  filterEnergyData(minKwh?: number, maxKwh?: number): EnergyHistory {
    const filtered = { ...this.energyHistory };

    if (minKwh !== undefined || maxKwh !== undefined) {
      filtered.daily = filtered.daily.filter(day => {
        if (minKwh !== undefined && day.kwh < minKwh) return false;
        if (maxKwh !== undefined && day.kwh > maxKwh) return false;
        return true;
      });

      filtered.monthly = filtered.monthly.filter(month => {
        if (minKwh !== undefined && month.kwh < minKwh) return false;
        if (maxKwh !== undefined && month.kwh > maxKwh) return false;
        return true;
      });
    }

    return filtered;
  }

  // Data export
  exportEnergyDataCSV(): string {
    let csv = 'type,date,kwh\n';
    
    // Daily data
    this.energyHistory.daily.forEach(day => {
      csv += `day,${day.date},${day.kwh.toFixed(3)}\n`;
    });
    
    // Monthly data
    this.energyHistory.monthly.forEach(month => {
      csv += `month,${month.month},${month.kwh.toFixed(3)}\n`;
    });
    
    // Today (if > 0)
    if (this.energyHistory.today > 0) {
      const today = new Date().toISOString().split('T')[0];
      csv += `day,${today} (today),${this.energyHistory.today.toFixed(3)}\n`;
    }
    
    // This month (if > 0)
    if (this.energyHistory.thisMonth > 0) {
      const thisMonth = new Date().toISOString().slice(0, 7);
      csv += `month,${thisMonth} (this),${this.energyHistory.thisMonth.toFixed(3)}\n`;
    }
    
    return csv;
  }

  // Data storage
  private async storeData(): Promise<void> {
    try {
      await storage.setItem('iot_energy_history', JSON.stringify(this.energyHistory));
      await storage.setItem('iot_device_status', JSON.stringify(this.deviceStatus));
    } catch (error) {
      console.error('Failed to store IoT data:', error);
    }
  }

  private async loadStoredData(): Promise<void> {
    try {
      const energyData = await storage.getItem('iot_energy_history');
      if (energyData) {
        this.energyHistory = JSON.parse(energyData);
      }

      const statusData = await storage.getItem('iot_device_status');
      if (statusData) {
        this.deviceStatus = JSON.parse(statusData);
      }
    } catch (error) {
      console.error('Failed to load stored IoT data:', error);
    }
  }

  // Clear all data
  async clearAllData(): Promise<void> {
    try {
      this.energyHistory = {
        daily: [],
        monthly: [],
        today: 0,
        thisMonth: 0
      };
      
      this.deviceStatus = {
        online: false,
        lastSeen: 0
      };

      await storage.multiRemove([
        'iot_energy_history',
        'iot_device_status'
      ]);

      this.notifyDataUpdate('energy', this.energyHistory);
      this.notifyDataUpdate('deviceStatus', this.deviceStatus);
    } catch (error) {
      console.error('Failed to clear IoT data:', error);
    }
  }

  // Reset energy counters
  resetEnergyCounters(): void {
    this.energyHistory.today = 0;
    this.energyHistory.thisMonth = 0;
    this.storeData();
    this.notifyDataUpdate('energy', this.energyHistory);
  }
}

export default new IoTDataService(); 