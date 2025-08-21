import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { Card, Title, Paragraph, Button, Switch, TextInput as PaperTextInput } from 'react-native-paper';
import MQTTService from '../services/MQTTService';
import SettingsService from '../services/SettingsService';

interface MQTTConfigProps {
  navigation: any;
}

const MQTTConfig: React.FC<MQTTConfigProps> = ({ navigation }) => {
  const [config, setConfig] = useState({
    broker: '',
    port: '1883',
    username: '',
    password: '',
    clientId: '',
    autoConnect: true,
  });
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [testResult, setTestResult] = useState('');

  useEffect(() => {
    loadConfig();
    checkConnectionStatus();
  }, []);

  const loadConfig = async () => {
    try {
      const mqttSettings = SettingsService.getMQTTSettings();
      setConfig({
        broker: mqttSettings.broker || '',
        port: mqttSettings.port?.toString() || '1883',
        username: mqttSettings.username || '',
        password: mqttSettings.password || '',
        clientId: mqttSettings.clientId || '',
        autoConnect: mqttSettings.autoConnect !== false,
      });
    } catch (error) {
      console.error('Failed to load MQTT config:', error);
    }
  };

  const checkConnectionStatus = () => {
    setIsConnected(MQTTService.isMQTTConnected());
  };

  const updateConfig = (field: string, value: string | boolean) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const saveConfig = async () => {
    try {
      if (!config.broker.trim()) {
        Alert.alert('Error', 'Broker address is required');
        return;
      }

      const port = parseInt(config.port);
      if (isNaN(port) || port < 1 || port > 65535) {
        Alert.alert('Error', 'Invalid port number');
        return;
      }

      await SettingsService.updateMQTTSettings({
        broker: config.broker.trim(),
        port,
        username: config.username.trim() || undefined,
        password: config.password.trim() || undefined,
        clientId: config.clientId.trim() || undefined,
        autoConnect: config.autoConnect,
      });

      // Update MQTT service config
      await MQTTService.updateConfig({
        broker: config.broker.trim(),
        port,
        username: config.username.trim() || undefined,
        password: config.password.trim() || undefined,
        clientId: config.clientId.trim() || undefined,
      });

      Alert.alert('Success', 'MQTT configuration saved');
    } catch (error) {
      console.error('Failed to save MQTT config:', error);
      Alert.alert('Error', 'Failed to save configuration');
    }
  };

  const testConnection = async () => {
    try {
      setIsConnecting(true);
      setTestResult('Testing connection...');

      // Temporarily update MQTT service config for testing
      const testConfig = {
        broker: config.broker.trim(),
        port: parseInt(config.port),
        username: config.username.trim() || undefined,
        password: config.password.trim() || undefined,
        clientId: config.clientId.trim() || undefined,
      };

      await MQTTService.updateConfig(testConfig);

      // Wait a bit for connection attempt
      setTimeout(() => {
        const connected = MQTTService.isMQTTConnected();
        if (connected) {
          setTestResult('Connection successful!');
        } else {
          setTestResult('Connection failed. Check broker address and credentials.');
        }
        setIsConnecting(false);
      }, 3000);

    } catch (error) {
      console.error('Connection test failed:', error);
      setTestResult('Connection test failed');
      setIsConnecting(false);
    }
  };

  const connect = async () => {
    try {
      setIsConnecting(true);
      await MQTTService.connect();
      
      setTimeout(() => {
        checkConnectionStatus();
        setIsConnecting(false);
      }, 2000);
    } catch (error) {
      console.error('Failed to connect:', error);
      setIsConnecting(false);
      Alert.alert('Error', 'Failed to connect to MQTT broker');
    }
  };

  const disconnect = async () => {
    try {
      MQTTService.disconnect();
      checkConnectionStatus();
    } catch (error) {
      console.error('Failed to disconnect:', error);
    }
  };

  const resetToDefaults = async () => {
    Alert.alert(
      'Reset to Defaults',
      'Are you sure you want to reset MQTT configuration to defaults?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              await SettingsService.resetToDefaults();
              await loadConfig();
              Alert.alert('Success', 'Configuration reset to defaults');
            } catch (error) {
              console.error('Failed to reset config:', error);
              Alert.alert('Error', 'Failed to reset configuration');
            }
          },
        },
      ]
    );
  };

  const generateClientId = () => {
    const newClientId = `esp32_iot_${Math.random().toString(36).substr(2, 9)}`;
    updateConfig('clientId', newClientId);
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title>MQTT Configuration</Title>
          <Paragraph>
            Configure MQTT broker connection settings for IoT device communication.
          </Paragraph>
        </Card.Content>
      </Card>

      {/* Connection Status */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Connection Status</Title>
          <View style={styles.statusRow}>
            <View style={[
              styles.statusDot,
              { backgroundColor: isConnected ? '#4CAF50' : '#F44336' }
            ]} />
            <Text style={styles.statusText}>
              {isConnected ? 'Connected' : 'Disconnected'}
            </Text>
          </View>
          
          <View style={styles.buttonRow}>
            <Button
              mode="contained"
              onPress={connect}
              disabled={isConnecting || isConnected}
              loading={isConnecting}
              style={styles.button}
            >
              Connect
            </Button>
            <Button
              mode="outlined"
              onPress={disconnect}
              disabled={!isConnected}
              style={styles.button}
            >
              Disconnect
            </Button>
          </View>
        </Card.Content>
      </Card>

      {/* Broker Configuration */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Broker Settings</Title>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Broker Address *</Text>
            <PaperTextInput
              mode="outlined"
              value={config.broker}
              onChangeText={(text) => updateConfig('broker', text)}
              placeholder="e.g., broker.emqx.io"
              style={styles.input}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Port *</Text>
            <PaperTextInput
              mode="outlined"
              value={config.port}
              onChangeText={(text) => updateConfig('port', text)}
              placeholder="1883"
              keyboardType="numeric"
              style={styles.input}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Username (optional)</Text>
            <PaperTextInput
              mode="outlined"
              value={config.username}
              onChangeText={(text) => updateConfig('username', text)}
              placeholder="MQTT username"
              style={styles.input}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password (optional)</Text>
            <PaperTextInput
              mode="outlined"
              value={config.password}
              onChangeText={(text) => updateConfig('password', text)}
              placeholder="MQTT password"
              secureTextEntry
              style={styles.input}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Client ID</Text>
            <View style={styles.clientIdRow}>
              <PaperTextInput
                mode="outlined"
                value={config.clientId}
                onChangeText={(text) => updateConfig('clientId', text)}
                placeholder="Auto-generated"
                style={[styles.input, { flex: 1 }]}
              />
              <Button
                mode="outlined"
                onPress={generateClientId}
                style={styles.generateButton}
              >
                Generate
              </Button>
            </View>
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.label}>Auto-connect on startup</Text>
            <Switch
              value={config.autoConnect}
              onValueChange={(value) => updateConfig('autoConnect', value)}
            />
          </View>
        </Card.Content>
      </Card>

      {/* Test Connection */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Test Connection</Title>
          <Paragraph>
            Test the MQTT connection with current settings before saving.
          </Paragraph>
          
          <Button
            mode="contained"
            onPress={testConnection}
            disabled={isConnecting || !config.broker.trim()}
            loading={isConnecting}
            style={styles.testButton}
          >
            Test Connection
          </Button>
          
          {testResult ? (
            <View style={styles.testResult}>
              <Text style={styles.testResultText}>{testResult}</Text>
            </View>
          ) : null}
        </Card.Content>
      </Card>

      {/* Action Buttons */}
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.buttonRow}>
            <Button
              mode="contained"
              onPress={saveConfig}
              disabled={!config.broker.trim()}
              style={styles.button}
            >
              Save Configuration
            </Button>
            <Button
              mode="outlined"
              onPress={resetToDefaults}
              style={styles.button}
            >
              Reset to Defaults
            </Button>
          </View>
        </Card.Content>
      </Card>

      {/* Navigation */}
      <View style={styles.navigationRow}>
        <Button
          mode="contained"
          onPress={() => navigation.goBack()}
          style={styles.navButton}
        >
          Back
        </Button>
      </View>
    </ScrollView>
  );
};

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
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  input: {
    backgroundColor: '#fff',
  },
  clientIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  generateButton: {
    marginLeft: 8,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 8,
  },
  button: {
    flex: 1,
  },
  testButton: {
    marginTop: 8,
  },
  testResult: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  testResultText: {
    fontSize: 14,
    textAlign: 'center',
  },
  navigationRow: {
    marginTop: 16,
    marginBottom: 32,
  },
  navButton: {
    width: '100%',
  },
});

export default MQTTConfig; 