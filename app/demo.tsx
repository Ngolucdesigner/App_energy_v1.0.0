import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Card, Title, Paragraph, Button } from 'react-native-paper';
import MQTTService from '../services/MQTTService';
import IoTDataService from '../services/IoTDataService';
import SettingsService from '../services/SettingsService';

export default function DemoScreen() {
  const [isConnected, setIsConnected] = useState(false);
  const [demoData, setDemoData] = useState<any>(null);

  useEffect(() => {
    checkConnection();
    loadDemoData();
  }, []);

  const checkConnection = () => {
    setIsConnected(MQTTService.isMQTTConnected());
  };

  const loadDemoData = () => {
    const energyHistory = IoTDataService.getEnergyHistory();
    const deviceStatus = IoTDataService.getDeviceStatus();
    const settings = SettingsService.getSettings();
    
    setDemoData({
      energyHistory,
      deviceStatus,
      settings,
    });
  };

  const testMQTTConnection = async () => {
    try {
      await MQTTService.connect();
      setTimeout(() => {
        checkConnection();
        Alert.alert('Test Result', MQTTService.isMQTTConnected() ? 'Connected!' : 'Connection failed');
      }, 2000);
    } catch (error) {
      Alert.alert('Error', 'Failed to connect');
    }
  };

  const sendTestCommand = () => {
    MQTTService.sendCommand('test', { message: 'Hello from app!' });
    Alert.alert('Command Sent', 'Test command sent to ESP32');
  };

  const toggleOutput = (output: number) => {
    MQTTService.setOutput(output, true);
    setTimeout(() => {
      MQTTService.setOutput(output, false);
    }, 1000);
    Alert.alert('Output Test', `OUT${output} toggled for 1 second`);
  };

  const resetEnergy = () => {
    MQTTService.resetEnergy();
    Alert.alert('Reset', 'Energy counter reset command sent');
  };

  const calibrateZero = () => {
    MQTTService.calibrateZero();
    Alert.alert('Calibration', 'Zero calibration started');
  };

  const calibrateGain = () => {
    MQTTService.calibrateGain(3.0);
    Alert.alert('Calibration', 'Gain calibration with 3A reference started');
  };

  const setBatteryThresholds = () => {
    MQTTService.setBatteryThresholds(3.2, 4.1);
    Alert.alert('Battery', 'Battery thresholds updated: Vmin=3.2V, Vmax=4.1V');
  };

  const clearData = async () => {
    try {
      await IoTDataService.clearAllData();
      loadDemoData();
      Alert.alert('Success', 'All data cleared');
    } catch (error) {
      Alert.alert('Error', 'Failed to clear data');
    }
  };

  const exportData = () => {
    const csv = IoTDataService.exportEnergyDataCSV();
    Alert.alert('CSV Data', 'Data exported. Check console for CSV content.');
    console.log('CSV Data:', csv);
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title>ESP32 IoT Energy Monitor </Title>
          <Paragraph>
            Test các tính năng của ứng dụng IoT với ESP32
          </Paragraph>
        </Card.Content>
      </Card>

      {/* Connection Status */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>MQTT Connection</Title>
          <View style={styles.statusRow}>
            <View style={[
              styles.statusDot,
              { backgroundColor: isConnected ? '#4CAF50' : '#F44336' }
            ]} />
            <Text style={styles.statusText}>
              {isConnected ? 'Connected' : 'Disconnected'}
            </Text>
          </View>
          
          <Button
            mode="contained"
            onPress={testMQTTConnection}
            style={styles.button}
          >
            Test Connection
          </Button>
        </Card.Content>
      </Card>

      {/* MQTT Commands */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>MQTT Commands</Title>
          
          <Button
            mode="outlined"
            onPress={sendTestCommand}
            style={styles.button}
          >
            Send Test Command
          </Button>
          
          <Button
            mode="outlined"
            onPress={resetEnergy}
            style={styles.button}
          >
            Reset Energy Counter
          </Button>
        </Card.Content>
      </Card>

      {/* Output Control */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Output Control</Title>
          <View style={styles.outputGrid}>
            {[1, 2, 3, 4].map((output) => (
              <TouchableOpacity
                key={output}
                style={styles.outputButton}
                onPress={() => toggleOutput(output)}
              >
                <Text style={styles.outputText}>OUT{output}</Text>
                <Text style={styles.outputSubtext}>Toggle 1s</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card.Content>
      </Card>

      {/* Calibration */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Calibration</Title>
          
          <Button
            mode="outlined"
            onPress={calibrateZero}
            style={styles.button}
          >
            Calibrate Zero
          </Button>
          
          <Button
            mode="outlined"
            onPress={calibrateGain}
            style={styles.button}
          >
            Calibrate Gain (3A)
          </Button>
          
          <Button
            mode="outlined"
            onPress={setBatteryThresholds}
            style={styles.button}
          >
            Set Battery Thresholds
          </Button>
        </Card.Content>
      </Card>

      {/* Data Management */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Data Management</Title>
          
          <Button
            mode="outlined"
            onPress={exportData}
            style={styles.button}
          >
            Export CSV
          </Button>
          
          <Button
            mode="outlined"
            onPress={clearData}
            style={styles.button}
          >
            Clear All Data
          </Button>
        </Card.Content>
      </Card>

      {/* Current Data */}
      {demoData && (
        <Card style={styles.card}>
          <Card.Content>
            <Title>Current Data</Title>
            
            <View style={styles.dataRow}>
              <Text style={styles.dataLabel}>Today Energy:</Text>
              <Text style={styles.dataValue}>
                {demoData.energyHistory?.today?.toFixed(3) || '0.000'} kWh
              </Text>
            </View>
            
            <View style={styles.dataRow}>
              <Text style={styles.dataLabel}>This Month:</Text>
              <Text style={styles.dataValue}>
                {demoData.energyHistory?.thisMonth?.toFixed(3) || '0.000'} kWh
              </Text>
            </View>
            
            <View style={styles.dataRow}>
              <Text style={styles.dataLabel}>Device Online:</Text>
              <Text style={styles.dataValue}>
                {demoData.deviceStatus?.online ? 'Yes' : 'No'}
              </Text>
            </View>
            
            <View style={styles.dataRow}>
              <Text style={styles.dataLabel}>MQTT Broker:</Text>
              <Text style={styles.dataValue}>
                {demoData.settings?.mqtt?.broker || 'Not set'}
              </Text>
            </View>
          </Card.Content>
        </Card>
      )}

      {/* Instructions */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Instructions</Title>
          <Paragraph>
            1. Cấu hình MQTT broker trong Settings{'\n'}
            2. Kết nối ESP32 với cùng broker{'\n'}
            3. ESP32 sẽ gửi dữ liệu qua MQTT topics{'\n'}
            4. Sử dụng các nút trên để test điều khiển{'\n'}
            5. Xem dữ liệu real-time trong Dashboard
          </Paragraph>
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  card: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  button: {
    marginTop: 8,
  },
  outputGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  outputButton: {
    width: '48%',
    height: 60,
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  outputText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1976D2',
  },
  outputSubtext: {
    fontSize: 10,
    color: '#666',
    marginTop: 2,
  },
  dataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingVertical: 4,
  },
  dataLabel: {
    fontSize: 14,
    color: '#666',
  },
  dataValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
}); 