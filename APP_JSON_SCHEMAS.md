# React Native App - JSON Schemas & Data Formats

## MQTT Topics & Message Formats

### 1. Device Status (`esp32/status`)
**Published by**: ESP32 every 5 seconds
**Subscribed by**: React Native App
```json
{
  "device": "ESP32_Energy_Monitor",
  "status": "online",
  "uptime": 12345,
  "wifi_rssi": -45,
  "free_heap": 234567,
  "timestamp": 1703123456789
}
```

### 2. Commands (`esp32/commands`)
**Published by**: React Native App
**Subscribed by**: ESP32

#### Set Output Command
```json
{
  "command": "setOutput",
  "value": {
    "output": 1,
    "state": true
  },
  "timestamp": 1703123456789
}
```

#### Get Status Command
```json
{
  "command": "getStatus",
  "timestamp": 1703123456789
}
```

#### Restart Command
```json
{
  "command": "restart",
  "timestamp": 1703123456789
}
```

#### Set Battery Thresholds Command
```json
{
  "command": "setBatteryThresholds",
  "value": {
    "vmin": 3.2,
    "vmax": 4.2
  },
  "timestamp": 1703123456789
}
```

#### Set Max Temperature Command
```json
{
  "command": "setMaxTemperature",
  "value": {
    "max": 85.0
  },
  "timestamp": 1703123456789
}
```

### 3. Energy Data (`esp32/energy`)
**Published by**: ESP32 every 2 seconds
**Subscribed by**: React Native App
```json
{
  "voltage": 230.5,
  "current": 2.45,
  "power": 564.7,
  "energy": 12.345,
  "frequency": 50.0,
  "powerFactor": 0.95,
  "timestamp": 1703123456789
}
```

### 4. Temperature Data (`esp32/temperature`)
**Published by**: ESP32 every 2 seconds
**Subscribed by**: React Native App
```json
{
  "t1": 25.6,
  "t2": 26.1,
  "maxTemp": 80.0,
  "unit": "celsius",
  "timestamp": 1703123456789
}
```

### 5. Battery Data (`esp32/battery`)
**Published by**: ESP32 every 2 seconds
**Subscribed by**: React Native App
```json
{
  "voltage": 3.85,
  "current": 1.23,
  "vmin": 3.2,
  "vmax": 4.2,
  "status": "normal",
  "threshold": "within",
  "timestamp": 1703123456789
}
```

### 6. Output Status (`esp32/outputs`)
**Published by**: ESP32 every 2 seconds + on change
**Subscribed by**: React Native App
```json
{
  "outputs": {
    "out1": false,
    "out2": true,
    "out3": false,
    "out4": true
  },
  "timestamp": 1703123456789
}
```

### 7. Calibration Data (`esp32/calibration`)
**Published by**: ESP32 every 2 seconds
**Subscribed by**: React Native App
```json
{
  "aPerMv": 0.166667,
  "iOffsetMv": 0.0,
  "gain": 1.0,
  "rshuntMohm": 0.153846,
  "timestamp": 1703123456789
}
```

### 8. Shunt Data (`esp32/shunt`)
**Published by**: ESP32 every 2 seconds
**Subscribed by**: React Native App
```json
{
  "current": 1.23,
  "vadc": 1234.5,
  "unit": "ampere",
  "timestamp": 1703123456789
}
```

## App Settings JSON

### MQTT Configuration
```json
{
  "broker": "505edb74e5ad4690b78a0e94ab84a4d2.s1.eu.hivemq.cloud",
  "port": 8884,
  "username": "your_username",
  "password": "your_password",
  "clientId": "ReactNative_App",
  "autoConnect": true
}
```

### Display Settings
```json
{
  "theme": "auto",
  "language": "en",
  "refreshRate": 2000,
  "decimalPlaces": 3
}
```

### Notification Settings
```json
{
  "enabled": true,
  "batteryLow": true,
  "temperatureHigh": true,
  "powerHigh": true,
  "offlineAlert": true
}
```

### Limits Settings
```json
{
  "maxTemperature": 80.0
}
```

### Battery Settings
```json
{
  "vmin": 3.2,
  "vmax": 4.2
}
```

### Calibration Settings
```json
{
  "gainRefCurrent": 3.0
}
```

## App State JSON

### Connection State
```json
{
  "isConnected": true,
  "lastConnected": 1703123456789,
  "connectionAttempts": 0,
  "error": null
}
```

### Data State
```json
{
  "energyData": {
    "voltage": 230.5,
    "current": 2.45,
    "power": 564.7,
    "energy": 12.345,
    "frequency": 50.0,
    "powerFactor": 0.95,
    "timestamp": 1703123456789
  },
  "temperatureData": {
    "t1": 25.6,
    "t2": 26.1,
    "maxTemp": 80.0,
    "timestamp": 1703123456789
  },
  "batteryData": {
    "voltage": 3.85,
    "current": 1.23,
    "vmin": 3.2,
    "vmax": 4.2,
    "status": "normal",
    "timestamp": 1703123456789
  },
  "outputStatus": {
    "out1": false,
    "out2": true,
    "out3": false,
    "out4": true,
    "timestamp": 1703123456789
  },
  "calibrationData": {
    "aPerMv": 0.166667,
    "iOffsetMv": 0.0,
    "gain": 1.0,
    "rshuntMohm": 0.153846,
    "timestamp": 1703123456789
  },
  "deviceStatus": {
    "status": "online",
    "uptime": 12345,
    "wifi_rssi": -45,
    "free_heap": 234567,
    "timestamp": 1703123456789
  }
}
```

## Notification JSON

### Battery Low Alert
```json
{
  "id": "battery_low_001",
  "title": "Battery Low",
  "body": "Voltage 3.15V below Vmin 3.2V",
  "type": "battery",
  "severity": "warning",
  "timestamp": 1703123456789,
  "read": false
}
```

### Temperature High Alert
```json
{
  "id": "temp_high_001",
  "title": "Temperature Alert",
  "body": "Sensor high: 82.5°C > 80°C",
  "type": "temperature",
  "severity": "warning",
  "timestamp": 1703123456789,
  "read": false
}
```

### MQTT Connection Lost
```json
{
  "id": "mqtt_offline_001",
  "title": "MQTT Disconnected",
  "body": "Connection to broker lost",
  "type": "connection",
  "severity": "error",
  "timestamp": 1703123456789,
  "read": false
}
```

## Storage Keys

### AsyncStorage Keys
```json
{
  "app_settings": "Main app settings",
  "mqtt_data_esp32_status": "Device status data",
  "mqtt_data_esp32_energy": "Energy data",
  "mqtt_data_esp32_temperature": "Temperature data",
  "mqtt_data_esp32_battery": "Battery data",
  "mqtt_data_esp32_outputs": "Output status data",
  "mqtt_data_esp32_calibration": "Calibration data",
  "mqtt_data_esp32_shunt": "Shunt data",
  "iot_energy_history": "Energy consumption history",
  "iot_device_status": "Device status history",
  "notifications": "App notifications"
}
```

## API Response Formats

### Success Response
```json
{
  "success": true,
  "data": {},
  "message": "Operation completed successfully",
  "timestamp": 1703123456789
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error description",
  "code": "ERROR_CODE",
  "timestamp": 1703123456789
}
```

### Validation Error
```json
{
  "success": false,
  "errors": [
    {
      "field": "broker",
      "message": "Broker URL is required"
    },
    {
      "field": "port",
      "message": "Port must be between 1 and 65535"
    }
  ],
  "timestamp": 1703123456789
}
```

## Data Validation Rules

### MQTT Broker
- **broker**: Required, valid URL format
- **port**: Required, 1-65535
- **username**: Optional for local brokers, required for HiveMQ
- **password**: Optional for local brokers, required for HiveMQ

### Temperature Limits
- **maxTemperature**: 0-200°C

### Battery Thresholds
- **vmin**: 2.0-5.0V
- **vmax**: Must be > vmin + 0.1V

### Calibration Values
- **gainRefCurrent**: > 0A
- **aPerMv**: > 0
- **iOffsetMv**: -5000 to +5000 mV
