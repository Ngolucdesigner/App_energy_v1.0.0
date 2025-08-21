import { useEffect, useState } from 'react';
import SettingsService from '@/services/SettingsService';

export type SupportedLanguage = 'en' | 'vi';

export function useLanguage(): SupportedLanguage {
  const [lang, setLang] = useState<SupportedLanguage>(() => {
    return (SettingsService.getDisplaySettings().language || 'en') as SupportedLanguage;
  });

  useEffect(() => {
    const handleDisplayUpdate = (display: any) => {
      const next = (display?.language || 'en') as SupportedLanguage;
      setLang(next);
    };
    SettingsService.subscribe('display', handleDisplayUpdate);
    return () => {
      SettingsService.unsubscribe('display', handleDisplayUpdate);
    };
  }, []);

  return lang;
}


