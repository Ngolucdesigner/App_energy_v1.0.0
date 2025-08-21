# ESP32 IoT Energy Monitor App

Ứng dụng React Native để giám sát và điều khiển thiết bị ESP32 IoT thông qua MQTT.

## Tính năng chính

###  Dashboard
- Hiển thị dữ liệu năng lượng từ PZEM-004T (điện áp, dòng điện, công suất, năng lượng)
- Giám sát nhiệt độ từ cảm biến NTC
- Theo dõi trạng thái pin và ngưỡng cảnh báo
- Điều khiển các đầu ra (OUT1-OUT4)
- Hiển thị dữ liệu hiệu chuẩn shunt

###  MQTT Configuration
- Cấu hình kết nối MQTT broker
- Hỗ trợ xác thực username/password
- Tự động kết nối khi khởi động
- Kiểm tra kết nối trước khi lưu

###  Energy History
- Biểu đồ tiêu thụ năng lượng theo ngày/tháng
- Lọc dữ liệu theo khoảng giá trị
- Xuất dữ liệu CSV
- Quản lý bộ đếm năng lượng

###  Settings
- Cài đặt giao diện (theme, ngôn ngữ)
- Cấu hình thông báo
- Tùy chọn đơn vị đo
- Import/Export cài đặt



## Cấu trúc dự án

app_v2/
├── app/                    # Expo Router screens
│   ├── (tabs)/            # Tab navigation
│   ├── mqtt-config.tsx    # MQTT configuration screen
│   ├── energy-history.tsx # Energy history screen
│   └── settings.tsx       # Settings screen
├── components/             # React components
│   ├── Dashboard.tsx      # Main dashboard
│   ├── MQTTConfig.tsx     # MQTT settings
│   ├── EnergyHistory.tsx  # Energy charts
│   └── Settings.tsx       # App settings
├── services/               # Business logic services
│   ├── MQTTService.ts     # MQTT communication
│   ├── IoTDataService.ts  # IoT data management
│   └── SettingsService.ts # App configuration
└── constants/              # App constants
```

## Cấu hình MQTT

### Broker mặc định
- **Broker**: broker.emqx.io
- **Port**: 1883
- **Topics**:
  - `esp32/energy` - Dữ liệu năng lượng PZEM
  - `esp32/temperature` - Dữ liệu nhiệt độ NTC
  - `esp32/battery` - Trạng thái pin
  - `esp32/outputs` - Trạng thái đầu ra
  - `esp32/calibration` - Dữ liệu hiệu chuẩn
  - `esp32/commands` - Lệnh điều khiển

### Định dạng dữ liệu

#### Energy Data
```json
{
  "voltage": 220.5,
  "current": 3.25,
  "power": 716.6,
  "energy": 15.432,
  "frequency": 50.0,
  "powerFactor": 0.95,
  "timestamp": 1640995200000
}
```

#### Temperature Data
```json
{
  "t1": 25.6,
  "t2": 28.3,
  "timestamp": 1640995200000
}
```

#### Battery Data
```json
{
  "voltage": 3.85,
  "vmin": 3.30,
  "vmax": 4.20,
  "status": "charging",
  "timestamp": 1640995200000
}
```

## ESP32 Firmware

### Yêu cầu thư viện
```cpp
#include <WiFi.h>
#include <PubSubClient.h>
#include <PZEM004Tv30.h>
#include <Preferences.h>
#include <ArduinoOTA.h>
```

### Cấu hình MQTT
```cpp
const char* mqtt_server = "broker.emqx.io";
const int mqtt_port = 1883;
const char* mqtt_client_id = "esp32_iot";
const char* mqtt_username = "";
const char* mqtt_password = "";
```

### Gửi dữ liệu
```cpp
void publishEnergyData() {
  StaticJsonDocument<200> doc;
  doc["voltage"] = pzem.voltage();
  doc["current"] = pzem.current();
  doc["power"] = pzem.power();
  doc["energy"] = pzem.energy();
  doc["frequency"] = pzem.frequency();
  doc["powerFactor"] = pzem.pf();
  
  String jsonString;
  serializeJson(doc, jsonString);
  
  client.publish("esp32/energy", jsonString.c_str());
}
```

## Tính năng nâng cao

### Hiệu chuẩn shunt
- Calib Zero: Đặt offset dòng điện
- Calib Gain: Hiệu chuẩn hệ số khuếch đại
- Lưu trữ cài đặt trong NVS

### Bảo vệ pin
- Ngưỡng Vmin/Vmax có thể cấu hình
- Tự động tắt relay khi pin yếu
- Cảnh báo trạng thái pin

### Lịch sử năng lượng
- Lưu trữ 30 ngày gần nhất
- Lưu trữ 12 tháng gần nhất
- Dữ liệu được lưu trong RAM (không persist)

## Troubleshooting

### MQTT Connection Issues
1. Kiểm tra địa chỉ broker và port
2. Xác minh username/password nếu cần
3. Kiểm tra kết nối internet
4. Thử broker khác (test.mosquitto.org, iot.eclipse.org)

### Data Not Updating
1. Kiểm tra kết nối MQTT
2. Xác minh topics đang subscribe
3. Kiểm tra định dạng JSON
4. Xem log ESP32 Serial Monitor

### App Performance
1. Giảm refresh interval
2. Tắt các tính năng không cần thiết
3. Kiểm tra memory usage
4. Restart app nếu cần


## Changelog

- Thêm hỗ trợ MQTT
-  Dashboard với biểu đồ thời gian thực
-  Cấu hình MQTT broker
-  Lịch sử năng lượng
-  Cài đặt ứng dụng nâng cao
-  Hỗ trợ đa ngôn ngữ (EN/VI)
-  Theme sáng/tối/tự động


-  Phiên bản đầu tiên
-  Giao diện cơ bản
-  Hiển thị dữ liệu PZEM
-  Giám sát pin
-  Cảm biến nhiệt độ 