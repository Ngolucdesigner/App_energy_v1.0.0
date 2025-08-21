# ESP32 MQTT Control System

## Cài đặt thư viện cần thiết

Trong Arduino IDE, cài đặt các thư viện sau:
1. **PubSubClient** by Nick O'Leary
2. **ArduinoJson** by Benoit Blanchon

## Cấu hình

### 1. WiFi Configuration
```cpp
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";
```

### 2. MQTT Configuration
```cpp
const char* mqtt_server = "YOUR_MQTT_BROKER";  // Ví dụ: "broker.hivemq.com"
const int mqtt_port = 1883;                    // 1883 cho MQTT, 8883 cho MQTT over SSL
const char* mqtt_username = "YOUR_MQTT_USERNAME";
const char* mqtt_password = "YOUR_MQTT_PASSWORD";
```

### 3. Pin Configuration
```cpp
const int OUTPUT_PINS[] = {2, 4, 5, 18}; // OUT1, OUT2, OUT3, OUT4
const int TEMP_SENSOR_PIN = 36;          // ADC pin for temperature sensor
const int BATTERY_PIN = 39;              // ADC pin for battery voltage
const int ENERGY_PIN = 34;               // ADC pin for energy measurement
```

## Kết nối phần cứng

### Output Pins (Digital Output)
- GPIO 2 → OUT1
- GPIO 4 → OUT2  
- GPIO 5 → OUT3
- GPIO 18 → OUT4

### Sensor Pins (Analog Input)
- GPIO 36 (VP) → Temperature Sensor (LM35 hoặc tương tự)
- GPIO 39 (VN) → Battery Voltage (qua voltage divider)
- GPIO 34 (VN) → Energy/Current Sensor

## MQTT Topics

### Subscribe (ESP32 nhận lệnh)
- `esp32/commands` - Lệnh điều khiển output
- `esp32/calibration` - Lệnh calibration

### Publish (ESP32 gửi dữ liệu)
- `esp32/status` - Trạng thái hệ thống
- `esp32/outputs` - Trạng thái các output
- `esp32/temperature` - Dữ liệu nhiệt độ
- `esp32/battery` - Dữ liệu pin
- `esp32/energy` - Dữ liệu năng lượng

## Format JSON Commands

### Set Output
```json
{
  "command": "setOutput",
  "value": {
    "output": 1,
    "state": true
  }
}
```

### Calibration
```json
{
  "command": "calibrateGain",
  "value": 1.5
}
```

```json
{
  "command": "calibrateOffset", 
  "value": -2.0
}
```

```json
{
  "command": "resetCalibration"
}
```

### Restart
```json
{
  "command": "restart"
}
```

## Format JSON Responses

### Status
```json
{
  "device": "ESP32_Control",
  "status": "online",
  "uptime": 3600,
  "wifi_rssi": -45,
  "free_heap": 150000
}
```

### Outputs Status
```json
{
  "outputs": {
    "out1": true,
    "out2": false,
    "out3": true,
    "out4": false
  },
  "timestamp": 1234567890
}
```

### Sensor Data
```json
{
  "temperature": 25.5,
  "unit": "celsius",
  "timestamp": 1234567890
}
```

## Troubleshooting

### 1. Không kết nối được WiFi
- Kiểm tra SSID và password
- Đảm bảo ESP32 trong tầm phủ sóng WiFi

### 2. Không kết nối được MQTT
- Kiểm tra broker address và port
- Kiểm tra username/password
- Đảm bảo broker cho phép kết nối từ ESP32

### 3. Output không hoạt động
- Kiểm tra kết nối dây
- Kiểm tra pin number trong code
- Đảm bảo tải không quá lớn cho GPIO

### 4. Sensor đọc sai
- Kiểm tra kết nối sensor
- Calibrate lại gain và offset
- Kiểm tra điện áp tham chiếu ADC

## Tính năng

1. **Output Control**: Điều khiển 4 output digital
2. **Sensor Reading**: Đọc nhiệt độ, pin, năng lượng
3. **Calibration**: Calibrate gain và offset cho sensor
4. **Auto Reconnect**: Tự động kết nối lại khi mất kết nối
5. **Status Monitoring**: Theo dõi trạng thái hệ thống
6. **JSON Communication**: Giao tiếp qua JSON format

## Lưu ý

- ESP32 có thể xử lý tối đa 4096 bytes cho JSON document
- Sử dụng DynamicJsonDocument để tiết kiệm bộ nhớ
- Có thể thêm EEPROM để lưu calibration values
- Có thể thêm OTA update để cập nhật firmware qua WiFi

