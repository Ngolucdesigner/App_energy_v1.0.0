import { useLanguage } from './useLanguage';

const dict = {
  en: {
    dashboard: 'Dashboard',
    info: 'Info',
    mqttConfig: 'MQTT Configuration',
    energyHistory: 'Energy History',
    settings: 'Settings',
    demo: 'Demo',
  },
  vi: {
    dashboard: 'Bảng điều khiển',
    info: 'Thông tin',
    mqttConfig: 'Cấu hình MQTT',
    energyHistory: 'Lịch sử năng lượng',
    settings: 'Cài đặt',
    demo: 'Trình diễn',
  },
} as const;

export type TranslationKey = keyof typeof dict['en'];

export function useTranslation() {
  const lang = useLanguage();
  const t = (key: TranslationKey) => dict[lang][key] ?? key;
  return { t, lang };
}


