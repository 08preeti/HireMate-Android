import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { publicService } from '../services/publicService';
import type { PublicJobCategory, PublicSettings } from '../types';

interface PlatformSettingsContextValue {
  settings: PublicSettings | null;
  loading: boolean;
  jarvisEnabled: boolean;
  voiceEnabled: boolean;
  maintenance: { enabled: boolean; message: string };
  jobCategories: PublicJobCategory[];
  languageCodes: string[];
  platformName: string;
  supportEmail: string;
  refreshSettings: () => Promise<void>;
}

const DEFAULT_SETTINGS: PublicSettings = {
  platform: { name: 'HireMate', supportEmail: 'support@hiremate.local' },
  maintenance: { enabled: false, message: '' },
  jobCategories: [],
  languages: ['English', 'Hindi', 'Marathi'],
  languageCodes: ['en', 'hi', 'mr'],
  jarvis: { enabled: true, voiceEnabled: true },
};

const PlatformSettingsContext = createContext<PlatformSettingsContextValue | undefined>(undefined);

export function PlatformSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await publicService.getSettings();
      setSettings(data);
    } catch {
      setSettings((prev) => prev ?? DEFAULT_SETTINGS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  const effective = settings ?? DEFAULT_SETTINGS;

  const value = useMemo<PlatformSettingsContextValue>(
    () => ({
      settings: effective,
      loading,
      jarvisEnabled: effective.jarvis?.enabled ?? true,
      voiceEnabled: effective.jarvis?.voiceEnabled ?? true,
      maintenance: effective.maintenance ?? { enabled: false, message: '' },
      jobCategories: effective.jobCategories ?? [],
      languageCodes: effective.languageCodes ?? ['en', 'hi', 'mr'],
      platformName: effective.platform?.name || 'HireMate',
      supportEmail: effective.platform?.supportEmail || 'support@hiremate.local',
      refreshSettings,
    }),
    [effective, loading, refreshSettings],
  );

  return (
    <PlatformSettingsContext.Provider value={value}>
      {children}
    </PlatformSettingsContext.Provider>
  );
}

export function usePlatformSettings(): PlatformSettingsContextValue {
  const ctx = useContext(PlatformSettingsContext);
  if (!ctx) {
    throw new Error('usePlatformSettings must be used inside PlatformSettingsProvider.');
  }
  return ctx;
}
