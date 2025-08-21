import { useColorScheme as _useSystemColorScheme } from 'react-native';
import { useEffect, useState } from 'react';
import SettingsService from '@/services/SettingsService';

// Respect app Display Settings: theme = 'light' | 'dark' | 'auto'
export function useColorScheme(): 'light' | 'dark' {
  const system = _useSystemColorScheme() as 'light' | 'dark';
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const pref = SettingsService.getDisplaySettings().theme;
    return pref === 'auto' ? system : (pref as 'light' | 'dark');
  });

  useEffect(() => {
    const handleDisplayUpdate = (display: any) => {
      const pref = display?.theme ?? 'auto';
      setTheme(pref === 'auto' ? system : pref);
    };

    SettingsService.subscribe('display', handleDisplayUpdate);
    return () => {
      SettingsService.unsubscribe('display', handleDisplayUpdate);
    };
  }, [system]);

  // Also update when system changes and pref is auto
  useEffect(() => {
    const pref = SettingsService.getDisplaySettings().theme;
    if (pref === 'auto') {
      setTheme(system);
    }
  }, [system]);

  return theme;
}