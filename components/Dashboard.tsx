import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Platform } from 'react-native';
import { Card, Title, Paragraph, Button } from 'react-native-paper';
import MQTTService from '../services/MQTTService';
import IoTDataService from '../services/IoTDataService';
import SettingsService from '../services/SettingsService';

interface DashboardProps {
  navigation: any;
}

const Dashboard: React.FC<DashboardProps> = ({ navigation }) => {
  const [energyData, setEnergyData] = useState<any>(null);
  const [temperatureData, setTemperatureData] = useState<any>(null);
  const [batteryData, setBatteryData] = useState<any>(null);
  const [shuntData, setShuntData] = useState<any>(null);
  const [outputStatus, setOutputStatus] = useState<any>(null);
  const [calibrationData, setCalibrationData] = useState<any>(null);
  const [deviceStatus, setDeviceStatus] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    // Subscribe to data updates
    IoTDataService.subscribe('energy', setEnergyData);
    IoTDataService.subscribe('temperature', setTemperatureData);
    IoTDataService.subscribe('battery', setBatteryData);
    IoTDataService.subscribe('outputs', setOutputStatus);
    IoTDataService.subscribe('deviceStatus', setDeviceStatus);
    IoTDataService.subscribe('shunt', setShuntData);
    IoTDataService.subscribe('calibration', setCalibrationData);

    // Direct subscribe to outputs topic to ensure real-time status
    const outputsTopic = MQTTService.getConfig().topics.outputs;
    const directOutputsHandler = (data: any) => setOutputStatus(data);
    if (outputsTopic) {
      MQTTService.subscribe(outputsTopic, directOutputsHandler);
    }

    // Subscribe to settings updates
    SettingsService.subscribe('mqtt', (mqttSettings: any) => {
      setSettings((prev: any) => ({ ...prev, mqtt: mqttSettings }));
    });

    // Subscribe to MQTT connection status
    const connHandler = (connected: boolean) => setIsConnected(connected);
    MQTTService.onConnectionStatus(connHandler);
    setIsConnected(MQTTService.isMQTTConnected());

    return () => {
      IoTDataService.unsubscribe('energy', setEnergyData);
      IoTDataService.unsubscribe('temperature', setTemperatureData);
      IoTDataService.unsubscribe('battery', setBatteryData);
      IoTDataService.unsubscribe('outputs', setOutputStatus);
      IoTDataService.unsubscribe('deviceStatus', setDeviceStatus);
      IoTDataService.unsubscribe('shunt', setShuntData);
      IoTDataService.unsubscribe('calibration', setCalibrationData);
      if (outputsTopic) {
        MQTTService.unsubscribe(outputsTopic, directOutputsHandler);
      }
      MQTTService.offConnectionStatus(connHandler);
    };
  }, []);

  const toggleOutput = (output: number) => {
    if (!MQTTService.isMQTTConnected()) {
      Alert.alert('MQTT Error', 'Not connected to MQTT broker');
      return;
    }
    
    const currentState = Boolean((outputStatus as any)?.[`out${output}`]);
    const newState = !currentState;
    
    console.log(`Toggling output ${output} from ${currentState} to ${newState}`);
    
    try {
      MQTTService.setOutput(output, newState);
      
      // Optimistic UI update; real status will sync from device
      setOutputStatus((prev: any) => ({ 
        ...(prev || {}), 
        [`out${output}`]: newState 
      }));
      
    } catch (error) {
      console.error('Error setting output:', error);
      Alert.alert('Error', `Failed to set output ${output}: ${error}`);
    }
  };

  const handleCalibration = (type: 'zero' | 'gain') => {
    if (type === 'zero') {
      MQTTService.calibrateZero();
      Alert.alert('Calibration', 'Zero calibration started');
    } else {
      // Platform-specific input handling
      if (Platform.OS === 'ios') {
        // iOS supports Alert.prompt
        Alert.prompt(
          'Gain Calibration',
          'Enter reference current (A):',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'OK',
              onPress: (current) => {
                const currentRef = parseFloat((current as any) || '0');
                if (currentRef > 0) {
                  sendCalibrateGain(currentRef);
                }
              },
            },
          ],
          'plain-text'
        );
      } else if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.prompt === 'function') {
        const answer = window.prompt('Enter reference current (A):', '3.0');
        const currentRef = parseFloat(answer || '0');
        if (currentRef > 0) {
          sendCalibrateGain(currentRef);
        }
      } else {
        // Android and other platforms: use default
        sendCalibrateGain(3.0);
      }
    }
  };

  const sendCalibrateGain = (currentRef: number) => {
    if (!MQTTService.isMQTTConnected()) {
      Alert.alert('MQTT', 'Not connected');
      return;
    }
    try {
      MQTTService.calibrateGain(currentRef);
    } catch {}
    Alert.alert('Calibration', `Gain calibration started${currentRef ? ` (${currentRef}A)` : ''}`);
  };

  const resetEnergy = () => {
    Alert.alert(
      'Reset Energy',
      'Are you sure you want to reset the energy counter?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            MQTTService.resetEnergy();
            Alert.alert('Reset', 'Energy counter reset');
          },
        },
      ]
    );
  };

  const formatValue = (value: number, unit: string, decimals: number = 2) => {
    if (value === null || value === undefined || isNaN(value)) return '--';
    return `${value.toFixed(decimals)} ${unit}`;
  };

  const getConnectionStatusColor = () => {
    return isConnected ? '#4CAF50' : '#F44336';
  };

  return (
    <ScrollView style={styles.container}>
      {/* Connection Status */}
      <Card style={styles.statusCard}>
        <Card.Content>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: getConnectionStatusColor() }]} />
            <Title style={styles.statusTitle}>
              {isConnected ? 'Connected' : 'Disconnected'}
            </Title>
          </View>
          <Paragraph>
            {isConnected ? 'MQTT connection active' : 'No MQTT connection'}
          </Paragraph>
        </Card.Content>
      </Card>

      {/* Device Status */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Device Status</Title>
          <View style={styles.dataGrid}>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Status</Text>
              <Text style={styles.dataValue}>
                {deviceStatus?.status || '--'}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Uptime</Text>
              <Text style={styles.dataValue}>
                {deviceStatus?.uptime ? `${Math.floor(deviceStatus.uptime / 60)}m ${deviceStatus.uptime % 60}s` : '--'}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>WiFi RSSI</Text>
              <Text style={styles.dataValue}>
                {deviceStatus?.wifi_rssi ? `${deviceStatus.wifi_rssi} dBm` : '--'}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Free Heap</Text>
              <Text style={styles.dataValue}>
                {deviceStatus?.free_heap ? `${Math.round(deviceStatus.free_heap / 1024)} KB` : '--'}
              </Text>
            </View>
          </View>
          {/* Debug info */}
          {/* <Text style={styles.debugText}>
            Debug: {deviceStatus ? JSON.stringify(deviceStatus) : 'No data'}
          </Text> */}
        </Card.Content>
      </Card>

      {/* Energy Data */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Energy Monitor (PZEM)</Title>
          <View style={styles.dataGrid}>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Voltage</Text>
              <Text style={styles.dataValue}>
                {formatValue(energyData?.voltage, 'V', 1)}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Current</Text>
              <Text style={styles.dataValue}>
                {formatValue(energyData?.current, 'A', 3)}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Power</Text>
              <Text style={styles.dataValue}>
                {formatValue(energyData?.power, 'W', 1)}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Energy</Text>
              <Text style={styles.dataValue}>
                {formatValue(energyData?.energy, 'kWh', 3)}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Frequency</Text>
              <Text style={styles.dataValue}>
                {formatValue(energyData?.frequency, 'Hz', 1)}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Power Factor</Text>
              <Text style={styles.dataValue}>
                {formatValue(energyData?.powerFactor, '', 2)}
              </Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Temperature Data */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Temperature Sensors (NTC)</Title>
          <View style={styles.dataGrid}>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>NTC1</Text>
              <Text style={styles.dataValue}>
                {formatValue(temperatureData?.t1, '°C', 1)}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>NTC2</Text>
              <Text style={styles.dataValue}>
                {formatValue(temperatureData?.t2, '°C', 1)}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Max Temp</Text>
              <Text style={styles.dataValue}>
                {formatValue(temperatureData?.maxTemp || settings?.limits?.maxTemperature, '°C', 1)}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Status</Text>
              <Text style={[
                styles.dataValue,
                { 
                  color: (temperatureData?.t1 > (settings?.limits?.maxTemperature || 80) || 
                          temperatureData?.t2 > (settings?.limits?.maxTemperature || 80)) ? '#F44336' : '#4CAF50'
                }
              ]}>
                {(temperatureData?.t1 > (settings?.limits?.maxTemperature || 80) || 
                  temperatureData?.t2 > (settings?.limits?.maxTemperature || 80)) ? 'HIGH' : 'NORMAL'}
              </Text>
            </View>
          </View>
          
          {/* Debug info for temperature */}
          {/* <Text style={styles.debugText}>
            Temp Debug: {temperatureData ? JSON.stringify(temperatureData) : 'No temperature data'}
          </Text> */}
        </Card.Content>
      </Card>

      {/* Battery Data */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Battery Monitor</Title>
          <View style={styles.dataGrid}>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Voltage</Text>
              <Text style={styles.dataValue}>
                {formatValue(batteryData?.voltage, 'V', 3)}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Current</Text>
              <Text style={styles.dataValue}>
                {formatValue(shuntData?.current || batteryData?.current || energyData?.current, 'A', 2)}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Vmin</Text>
              <Text style={styles.dataValue}>
                {formatValue(batteryData?.vmin, 'V', 2)}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Vmax</Text>
              <Text style={styles.dataValue}>
                {formatValue(batteryData?.vmax, 'V', 2)}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Status</Text>
              <Text style={styles.dataValue}>
                {batteryData?.status || '--'}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Threshold</Text>
              <Text style={styles.dataValue}>
                {batteryData?.threshold || '--'}
              </Text>
            </View>
          </View>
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
                style={[
                  styles.outputButton,
                  {
                    backgroundColor: outputStatus?.[`out${output}`] ? '#4CAF50' : '#E0E0E0',
                    borderColor: outputStatus?.[`out${output}`] ? '#2E7D32' : '#BDBDBD',
                    borderWidth: 2,
                  },
                ]}
                onPress={() => toggleOutput(output)}
                disabled={!isConnected}
              >
                <Text style={[
                  styles.outputText,
                  { color: outputStatus?.[`out${output}`] ? 'white' : 'black' }
                ]}>
                  OUT{output}
                </Text>
                <Text style={[
                  styles.outputStatus,
                  { color: outputStatus?.[`out${output}`] ? 'white' : 'black' }
                ]}>
                  {outputStatus?.[`out${output}`] ? 'ON' : 'OFF'}
                </Text>
                {!isConnected && (
                  <Text style={styles.disabledText}>Disconnected</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
          {!isConnected && (
            <Text style={styles.connectionWarning}>
              MQTT disconnected - Output control unavailable
            </Text>
          )}
        </Card.Content>
      </Card>

      {/* Calibration Data */}
      <Card style={[styles.card, styles.calibrationCard]}>
        <Card.Content>
          <Title>Calibration</Title>
          <View style={styles.dataGrid}>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>A/mV</Text>
              <Text style={styles.dataValue}>
                {formatValue(calibrationData?.aPerMv, 'A/mV', 6)}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Offset</Text>
              <Text style={styles.dataValue}>
                {formatValue(calibrationData?.iOffsetMv, 'mV', 2)}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Gain</Text>
              <Text style={styles.dataValue}>
                {formatValue(calibrationData?.gain, '', 1)}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={styles.dataLabel}>Rshunt</Text>
              <Text style={styles.dataValue}>
                {formatValue(calibrationData?.rshuntMohm, 'mΩ', 6)}
              </Text>
            </View>
          </View>

          <View style={styles.buttonRow}>
            <Button
              mode="outlined"
              icon="tune"
              onPress={() => handleCalibration('zero')}
              style={styles.calibButtonHalf}
              contentStyle={styles.buttonContent}
            >
              Calib Zero
            </Button>
            <Button
              mode="outlined"
              icon="gauge"
              onPress={() => handleCalibration('gain')}
              style={styles.calibButtonHalf}
              contentStyle={styles.buttonContent}
            >
              Calib Gain
            </Button>
            <Button
              mode="outlined"
              icon="restart"
              onPress={resetEnergy}
              style={styles.calibButtonFull}
              contentStyle={styles.buttonContent}
            >
              Reset Energy
            </Button>
          </View>
          
          {/* Debug info for calibration */}
          {/* <Text style={styles.debugText}>
            Calibration Debug: {calibrationData ? JSON.stringify(calibrationData) : 'No calibration data'}
          </Text> */}
        </Card.Content>
      </Card>

      {/* Navigation Buttons */}
      {/* <View style={styles.navigationRow}>
        <Button
          mode="contained"
          onPress={() => navigation.navigate('settings')}
          style={styles.navButton}
        >
          Settings
        </Button>
        <Button
          mode="contained"
          onPress={() => navigation.navigate('energy-history')}
          style={styles.navButton}
        >
          Energy History
        </Button>
        <Button
          mode="contained"
          onPress={() => navigation.navigate('mqtt-config')}
          style={styles.navButton}
        >
          MQTT Config
        </Button>
        <Button
          mode="contained"
          onPress={() => navigation.navigate('demo')}
          style={styles.navButton}
        >
          Demo
        </Button>
      </View> */}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  statusCard: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  card: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  dataGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  dataItem: {
    width: '48%',
    marginBottom: 16,
    alignItems: 'center',
  },
  dataLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  dataValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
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
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  outputText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  outputStatus: {
    fontSize: 12,
    marginTop: 2,
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  buttonContent: {
    height: 44,
  },
  calibButtonHalf: {
    flexBasis: '48%',
    marginBottom: 12,
  },
  calibButtonFull: {
    flexBasis: '100%',
    marginTop: 4,
  },
  navigationRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
    marginBottom: 32,
  },
  navButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  calibrationCard: {
    marginBottom: 24,
  },
  disabledText: {
    fontSize: 10,
    color: '#9E9E9E',
    marginTop: 4,
  },
  connectionWarning: {
    fontSize: 12,
    color: '#F44336',
    textAlign: 'center',
    marginTop: 12,
  },
  debugText: {
    fontSize: 12,
    color: '#666',
    marginTop: 12,
    textAlign: 'center',
  },
});

export default Dashboard; 