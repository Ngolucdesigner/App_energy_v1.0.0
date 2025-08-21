import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { useTranslation } from '@/components/i18n';
import SettingsService from '@/services/SettingsService';
import MQTTService from '@/services/MQTTService';
import NotificationService from '@/services/NotificationService';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { t } = useTranslation();

  // Auto-apply MQTT settings and connect on startup if enabled
  useEffect(() => {
    (async () => {
      try {
        await SettingsService.waitUntilReady();
        await NotificationService.initialize();
        const s = SettingsService.getMQTTSettings();
        await MQTTService.updateConfig({
          broker: s.broker,
          port: s.port,
          username: s.username,
          password: s.password,
          clientId: s.clientId,
        });
        const hasBroker = !!s.broker && !!s.port;
        const needsAuth = (!!s.port && (s.port === 443 || s.port === 8084 || s.port === 8884)) || (s.broker || '').toLowerCase().includes('hivemq');
        const hasAuth = !!s.username && !!s.password;
        if (s.autoConnect && hasBroker && (!needsAuth || hasAuth)) {
          await MQTTService.connect();
        }
      } catch (e) {
        console.warn('MQTT auto-connect failed:', e);
      }
    })();
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen 
          name="mqtt-config" 
          options={{ 
            title: t('mqttConfig'),
            presentation: 'card'
          }} 
        />
        <Stack.Screen 
          name="energy-history" 
          options={{ 
            title: t('energyHistory'),
            presentation: 'card'
          }} 
        />
        <Stack.Screen 
          name="settings" 
          options={{ 
            title: t('settings'),
            presentation: 'card'
          }} 
        />
        <Stack.Screen 
          name="demo" 
          options={{ 
            title: t('demo'),
            presentation: 'card'
          }} 
        />
      </Stack>
    </ThemeProvider>
  );
}
