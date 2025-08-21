import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Switch,
} from 'react-native';
import { Card, Title, Paragraph, Button, TextInput as PaperTextInput, List } from 'react-native-paper';
import SettingsService from '../services/SettingsService';
import MQTTService from '../services/MQTTService';

interface SettingsProps {
  navigation: any;
}

const Settings: React.FC<SettingsProps> = ({ navigation }) => {
  const [settings, setSettings] = useState<any>(null);
  const [displaySettings, setDisplaySettings] = useState<any>(null);
  const [notificationSettings, setNotificationSettings] = useState<any>(null);
  const [unitSettings, setUnitSettings] = useState<any>(null);
  const [batterySettings, setBatterySettings] = useState<any>(null);
  const [limitsSettings, setLimitsSettings] = useState<any>(null);
  const [calibrationSettings, setCalibrationSettings] = useState<any>(null);

  useEffect(() => {
    loadSettings();
    
    // Subscribe to settings updates
    SettingsService.subscribe('display', setDisplaySettings);
    SettingsService.subscribe('notifications', setNotificationSettings);
    SettingsService.subscribe('units', setUnitSettings);
    SettingsService.subscribe('battery', setBatterySettings);
    SettingsService.subscribe('limits', setLimitsSettings);
    SettingsService.subscribe('calibration', setCalibrationSettings);
    
    return () => {
      SettingsService.unsubscribe('display', setDisplaySettings);
      SettingsService.unsubscribe('notifications', setNotificationSettings);
      SettingsService.unsubscribe('units', setUnitSettings);
      SettingsService.unsubscribe('battery', setBatterySettings);
      SettingsService.unsubscribe('limits', setLimitsSettings);
      SettingsService.unsubscribe('calibration', setCalibrationSettings);
    };
  }, []);

  const loadSettings = () => {
    const allSettings = SettingsService.getSettings();
    setSettings(allSettings);
    setDisplaySettings(allSettings.display);
    setNotificationSettings(allSettings.notifications);
    setUnitSettings(allSettings.units);
    setBatterySettings(allSettings.battery);
    setLimitsSettings(allSettings.limits);
    setCalibrationSettings(allSettings.calibration);
  };

  const updateDisplaySetting = async (field: string, value: any) => {
    try {
      await SettingsService.updateDisplaySettings({ [field]: value });
    } catch (error) {
      console.error('Failed to update display setting:', error);
      Alert.alert('Error', 'Failed to update setting');
    }
  };

  const updateNotificationSetting = async (field: string, value: boolean) => {
    try {
      await SettingsService.updateNotificationSettings({ [field]: value });
    } catch (error) {
      console.error('Failed to update notification setting:', error);
      Alert.alert('Error', 'Failed to update setting');
    }
  };

  const updateUnitSetting = async (field: string, value: any) => {
    try {
      await SettingsService.updateUnitSettings({ [field]: value });
    } catch (error) {
      console.error('Failed to update unit setting:', error);
      Alert.alert('Error', 'Failed to update setting');
    }
  };

  const updateBatterySetting = async (field: string, value: any) => {
    try {
      await SettingsService.updateBatterySettings({ [field]: value });
      const latest = SettingsService.getBatterySettings();
      MQTTService.setBatteryThresholds(latest.vmin, latest.vmax);
    } catch (error) {
      console.error('Failed to update battery setting:', error);
      Alert.alert('Error', 'Failed to update setting');
    }
  };

  const updateLimitSetting = async (field: string, value: any) => {
    try {
      await SettingsService.updateLimitsSettings({ [field]: value });
      const latest = SettingsService.getLimitsSettings();
      if (field === 'maxTemperature') {
        MQTTService.setMaxTemperature(latest.maxTemperature);
      }
    } catch (error) {
      console.error('Failed to update limits setting:', error);
      Alert.alert('Error', 'Failed to update setting');
    }
  };

  const updateCalibrationSetting = async (field: string, value: any) => {
    try {
      await SettingsService.updateCalibrationSettings({ [field]: value });
    } catch (error) {
      console.error('Failed to update calibration setting:', error);
      Alert.alert('Error', 'Failed to update setting');
    }
  };

  const resetToDefaults = async () => {
    Alert.alert(
      'Reset to Defaults',
      'Are you sure you want to reset all settings to defaults?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              await SettingsService.resetToDefaults();
              loadSettings();
              Alert.alert('Success', 'Settings reset to defaults');
            } catch (error) {
              console.error('Failed to reset settings:', error);
              Alert.alert('Error', 'Failed to reset settings');
            }
          },
        },
      ]
    );
  };

  const exportSettings = () => {
    try {
      const settingsJson = SettingsService.exportSettings();
      
      if (typeof window !== 'undefined' && 'Blob' in globalThis) {
        // For web, create download link
        const blob = new Blob([settingsJson], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'iot_app_settings.json';
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
        // For mobile, show alert with data
        Alert.alert('Settings Data', 'Copy this data to a .json file:\n\n' + settingsJson);
      }
    } catch (error) {
      console.error('Failed to export settings:', error);
      Alert.alert('Error', 'Failed to export settings');
    }
  };

  const importSettings = () => {
    Alert.alert(
      'Import Settings',
      'This will replace all current settings. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Import',
          onPress: () => {
            // For web, trigger file input
            if (typeof window !== 'undefined' && 'FileReader' in globalThis) {
              const input = document.createElement('input');
              input.type = 'file';
              input.accept = '.json';
              input.onchange = async (e: any) => {
                const file = e.target.files[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = async (e: any) => {
                    try {
                      const success = await SettingsService.importSettings(e.target.result);
                      if (success) {
                        loadSettings();
                        Alert.alert('Success', 'Settings imported successfully');
                      } else {
                        Alert.alert('Error', 'Invalid settings file');
                      }
                    } catch (error) {
                      console.error('Failed to import settings:', error);
                      Alert.alert('Error', 'Failed to import settings');
                    }
                  };
                  reader.readAsText(file);
                }
              };
              input.click();
            } else {
              // For mobile, show prompt
              Alert.prompt(
                'Import Settings',
                'Paste the settings JSON:',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Import',
                    onPress: async (jsonText) => {
                      if (jsonText) {
                        try {
                          const success = await SettingsService.importSettings(jsonText);
                          if (success) {
                            loadSettings();
                            Alert.alert('Success', 'Settings imported successfully');
                          } else {
                            Alert.alert('Error', 'Invalid settings data');
                          }
                        } catch (error) {
                          console.error('Failed to import settings:', error);
                          Alert.alert('Error', 'Failed to import settings');
                        }
                      }
                    },
                  },
                ],
                'plain-text'
              );
            }
          },
        },
      ]
    );
  };

  if (!settings) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading settings...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title>App Settings</Title>
          <Paragraph>
            Configure display, notifications, and unit preferences.
          </Paragraph>
        </Card.Content>
      </Card>

      {/* Display Settings */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Display Settings</Title>
          
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Theme</Text>
            <View style={styles.settingControl}>
              <Button
                mode={displaySettings?.theme === 'light' ? 'contained' : 'outlined'}
                onPress={() => updateDisplaySetting('theme', 'light')}
                style={styles.themeButton}
              >
                Light
              </Button>
              <Button
                mode={displaySettings?.theme === 'dark' ? 'contained' : 'outlined'}
                onPress={() => updateDisplaySetting('theme', 'dark')}
                style={styles.themeButton}
              >
                Dark
              </Button>
              <Button
                mode={displaySettings?.theme === 'auto' ? 'contained' : 'outlined'}
                onPress={() => updateDisplaySetting('theme', 'auto')}
                style={styles.themeButton}
              >
                Auto
              </Button>
            </View>
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Language</Text>
            <View style={styles.settingControl}>
              <Button
                mode={displaySettings?.language === 'en' ? 'contained' : 'outlined'}
                onPress={() => updateDisplaySetting('language', 'en')}
                style={styles.languageButton}
              >
                English
              </Button>
              <Button
                mode={displaySettings?.language === 'vi' ? 'contained' : 'outlined'}
                onPress={() => updateDisplaySetting('language', 'vi')}
                style={styles.languageButton}
              >
                Tiếng Việt
              </Button>
            </View>
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Refresh Interval (ms)</Text>
            <PaperTextInput
              mode="outlined"
              value={displaySettings?.refreshInterval?.toString() || '1000'}
              onChangeText={(text) => updateDisplaySetting('refreshInterval', parseInt(text) || 1000)}
              placeholder="1000"
              keyboardType="numeric"
              style={styles.input}
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Decimal Places</Text>
            <PaperTextInput
              mode="outlined"
              value={displaySettings?.decimalPlaces?.toString() || '3'}
              onChangeText={(text) => updateDisplaySetting('decimalPlaces', parseInt(text) || 3)}
              placeholder="3"
              keyboardType="numeric"
              style={styles.input}
            />
          </View>
        </Card.Content>
      </Card>

      {/* Notification Settings */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Notification Settings</Title>
          
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Enable Notifications</Text>
            <Switch
              value={notificationSettings?.enabled !== false}
              onValueChange={(value) => updateNotificationSetting('enabled', value)}
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Battery Low Alert</Text>
            <Switch
              value={notificationSettings?.batteryLow !== false}
              onValueChange={(value) => updateNotificationSetting('batteryLow', value)}
              disabled={!notificationSettings?.enabled}
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Temperature High Alert</Text>
            <Switch
              value={notificationSettings?.temperatureHigh !== false}
              onValueChange={(value) => updateNotificationSetting('temperatureHigh', value)}
              disabled={!notificationSettings?.enabled}
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Power High Alert</Text>
            <Switch
              value={notificationSettings?.powerHigh !== false}
              onValueChange={(value) => updateNotificationSetting('powerHigh', value)}
              disabled={!notificationSettings?.enabled}
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Offline Alert</Text>
            <Switch
              value={notificationSettings?.offlineAlert !== false}
              onValueChange={(value) => updateNotificationSetting('offlineAlert', value)}
              disabled={!notificationSettings?.enabled}
            />
          </View>
        </Card.Content>
      </Card>

      {/* Unit Settings */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Unit Preferences</Title>
          
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Temperature</Text>
            <View style={styles.settingControl}>
              <Button
                mode={unitSettings?.temperature === 'celsius' ? 'contained' : 'outlined'}
                onPress={() => updateUnitSetting('temperature', 'celsius')}
                style={styles.unitButton}
              >
                °C
              </Button>
              <Button
                mode={unitSettings?.temperature === 'fahrenheit' ? 'contained' : 'outlined'}
                onPress={() => updateUnitSetting('temperature', 'fahrenheit')}
                style={styles.unitButton}
              >
                °F
              </Button>
            </View>
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Power</Text>
            <View style={styles.settingControl}>
              <Button
                mode={unitSettings?.power === 'watt' ? 'contained' : 'outlined'}
                onPress={() => updateUnitSetting('power', 'watt')}
                style={styles.unitButton}
              >
                W
              </Button>
              <Button
                mode={unitSettings?.power === 'kilowatt' ? 'contained' : 'outlined'}
                onPress={() => updateUnitSetting('power', 'kilowatt')}
                style={styles.unitButton}
              >
                kW
              </Button>
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Battery Settings */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Battery Settings</Title>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Vmin (V)</Text>
            <PaperTextInput
              mode="outlined"
              value={batterySettings?.vmin?.toString() || '3.2'}
              onChangeText={(text) => setBatterySettings((prev: any) => ({ ...(prev||{}), vmin: parseFloat(text) || 0 }))}
              placeholder="3.2"
              keyboardType="numeric"
              style={styles.input}
            />
          </View>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Vmax (V)</Text>
            <PaperTextInput
              mode="outlined"
              value={batterySettings?.vmax?.toString() || '4.2'}
              onChangeText={(text) => setBatterySettings((prev: any) => ({ ...(prev||{}), vmax: parseFloat(text) || 0 }))}
              placeholder="4.2"
              keyboardType="numeric"
              style={styles.input}
            />
          </View>
          <View style={styles.actionButtons}>
            <Button
              mode="contained"
              onPress={async () => {
                try {
                  await SettingsService.updateBatterySettings({ vmin: batterySettings?.vmin, vmax: batterySettings?.vmax });
                  const latest = SettingsService.getBatterySettings();
                  MQTTService.setBatteryThresholds(latest.vmin, latest.vmax);
                  Alert.alert('Saved', 'Battery thresholds updated');
                } catch (e) {
                  Alert.alert('Error', 'Failed to save battery settings');
                }
              }}
              style={styles.actionButton}
            >
              Save Battery
            </Button>
          </View>
        </Card.Content>
      </Card>

      {/* Limits Settings */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Limits</Title>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Max Temperature (°C)</Text>
            <PaperTextInput
              mode="outlined"
              value={limitsSettings?.maxTemperature?.toString() || '80'}
              onChangeText={(text) => setLimitsSettings((prev: any) => ({ ...(prev||{}), maxTemperature: parseFloat(text) || 0 }))}
              placeholder="80"
              keyboardType="numeric"
              style={styles.input}
            />
          </View>
          <View style={styles.actionButtons}>
            <Button
              mode="contained"
              onPress={async () => {
                try {
                  await SettingsService.updateLimitsSettings({ maxTemperature: limitsSettings?.maxTemperature });
                  const latest = SettingsService.getLimitsSettings();
                  MQTTService.setMaxTemperature(latest.maxTemperature);
                  Alert.alert('Saved', 'Temperature limit updated');
                } catch (e) {
                  Alert.alert('Error', 'Failed to save temperature limit');
                }
              }}
              style={styles.actionButton}
            >
              Save Limit
            </Button>
          </View>
        </Card.Content>
      </Card>

      {/* Calibration Settings */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Calibration</Title>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Gain Reference Current (A)</Text>
            <PaperTextInput
              mode="outlined"
              value={calibrationSettings?.gainRefCurrent?.toString() || '3.0'}
              onChangeText={(text) => updateCalibrationSetting('gainRefCurrent', parseFloat(text) || 0)}
              placeholder="3.0"
              keyboardType="numeric"
              style={styles.input}
            />
          </View>
          <View style={styles.actionButtons}>
            <Button
              mode="contained"
              onPress={() => MQTTService.calibrateGainWithRef(calibrationSettings?.gainRefCurrent || 3.0)}
              style={styles.actionButton}
            >
              Calibrate Gain
            </Button>
          </View>
        </Card.Content>
      </Card>

      {/* Action Buttons */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Settings Management</Title>
          <View style={styles.actionButtons}>
            <Button mode="contained" onPress={exportSettings} style={styles.actionButton}>
              Export Settings
            </Button>
            <Button mode="outlined" onPress={importSettings} style={styles.actionButton}>
              Import Settings
            </Button>
            <Button mode="outlined" onPress={resetToDefaults} style={styles.actionButton}>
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
  loadingText: {
    textAlign: 'center',
    fontSize: 16,
    marginTop: 50,
    color: '#666',
  },
  card: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 8,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  settingControl: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  themeButton: {
    marginHorizontal: 2,
    minWidth: 60,
  },
  languageButton: {
    marginHorizontal: 2,
    minWidth: 80,
  },
  unitButton: {
    marginHorizontal: 2,
    minWidth: 50,
  },
  input: {
    backgroundColor: '#fff',
    width: 100,
  },
  actionButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    minWidth: 100,
  },
  navigationRow: {
    marginTop: 16,
    marginBottom: 32,
  },
  navButton: {
    width: '100%',
  },
});

export default Settings; 