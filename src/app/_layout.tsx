import { StatusBar } from 'expo-status-bar';
import '@/global.css';

import Constants from 'expo-constants';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { HeroUINativeProvider } from 'heroui-native';
import { useEffect } from 'react';
import { Appearance, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { Newly } from '@newly/sdk-react-native';
import { Uniwind, useUniwind } from 'uniwind';

import AppTabs from '@/components/app-tabs';
import { ThemeSwitchHost } from '@/components/theme-switch-host';
import { applyPalette, type Scheme } from '@/constants/theme';
import { MetricPickerSheet } from '@/features/selection/components/metric-picker-sheet';
import { DailyFormSheet } from '@/features/log/components/daily-form-sheet';
import { LaunchNotice } from '@/features/settings/components/launch-notice';
import { LockGate } from '@/features/settings/components/lock-gate';
import { CookbookScreen } from '@/features/nutrition/components/cookbook-screen';
import { PlannerScreen } from '@/features/nutrition/components/planner-screen';
import { ScanScreen } from '@/features/nutrition/components/scan-screen';
import { SettingsScreen } from '@/features/settings/components/settings-screen';
import { ChartsScreen } from '@/features/trends/components/charts-screen';
import { SetupScreen } from '@/features/settings/components/setup-screen';
import { useSettingsStore } from '@/features/settings/store/settings-store';
import { migrateStorage } from '@/lib/db';
import { hideExpoDeveloperUi } from '@/lib/dev-menu';
import generatedAnalytics from '@/lib/newly-analytics.json';

// Dashboard sits in the middle of the tab bar but is still the screen the app opens on.
export const unstable_settings = { initialRouteName: 'index' };

type NewlyAnalyticsExtra = {
  newlyAnalyticsEnabled?: unknown;
  newlyAnalyticsSamplingRate?: unknown;
  newlyApiUrl?: unknown;
  newlyIngestKey?: unknown;
};

// Newly writes this project's own analytics settings into src/lib/newly-analytics.json,
// which ships empty. They are deliberately NOT in app.json `expo.extra`: everything under
// `extra` is a native input, so a per-project value there gives the project its own
// fingerprint and costs it a full native build instead of the shared pre-built shell.
// Projects scaffolded before the move still carry the four keys in `extra`, so that stays
// the fallback.
const generated = generatedAnalytics as {
  ingestKey?: string;
  apiUrl?: string;
  enabled?: boolean;
  samplingRate?: number | null;
};
const analyticsExtra = (Constants.expoConfig?.extra ?? {}) as NewlyAnalyticsExtra;
const analytics = generated.ingestKey
  ? {
      ingestKey: generated.ingestKey,
      apiUrl: generated.apiUrl,
      enabled: generated.enabled,
      sampling: generated.samplingRate,
    }
  : {
      ingestKey: analyticsExtra.newlyIngestKey,
      apiUrl: analyticsExtra.newlyApiUrl,
      enabled: analyticsExtra.newlyAnalyticsEnabled,
      sampling: analyticsExtra.newlyAnalyticsSamplingRate,
    };

const newlyIngestKey = typeof analytics.ingestKey === 'string' ? analytics.ingestKey : '';
const newlyApiUrl = typeof analytics.apiUrl === 'string' ? analytics.apiUrl : '';
const newlyAnalyticsSampling = typeof analytics.sampling === 'number' ? analytics.sampling : undefined;

// Expo's floating gear and developer menu belong to whoever is debugging Expo, not to
// the person looking at their own app. See src/lib/dev-menu.ts for why this is JS and
// not an app.json plugin option.
hideExpoDeveloperUi();
migrateStorage();
Uniwind.setTheme(useSettingsStore.getState().theme);

if (analytics.enabled !== false && newlyIngestKey && newlyApiUrl) {
  Newly.init({
    ingestKey: newlyIngestKey,
    apiUrl: newlyApiUrl,
    sampling: newlyAnalyticsSampling,
  });
}

// The theme comes from Settings (Light / Dark / System). Native props (tab bar, icons, charts)
// read the mutable Palette, so the tab tree remounts under the resolved scheme. Settings, setup
// and the lock screen live outside that key so switching the theme never closes them.
function ThemedApp() {
  const { theme } = useUniwind();
  const scheme: Scheme = theme === 'light' ? 'light' : 'dark';
  applyPalette(scheme);
  const choice = useSettingsStore((st) => st.theme);
  useEffect(() => {
    Appearance.setColorScheme(choice === 'system' ? 'unspecified' : choice);
  }, [choice]);
  return (
    <ThemeProvider value={scheme === 'light' ? DefaultTheme : DarkTheme}>
      <ThemeSwitchHost>
        <View key={scheme} style={{ flex: 1 }}>
          <AppTabs />
          <View pointerEvents="none" className="absolute left-0 right-0 top-0 pt-safe bg-background" />
        </View>
        <StatusBar style={scheme === 'light' ? 'dark' : 'light'} />
        <ChartsScreen />
        <CookbookScreen />
        <PlannerScreen />
        <ScanScreen />
        <SettingsScreen />
        <SetupScreen />
        <MetricPickerSheet />
        <DailyFormSheet />
        <LaunchNotice />
        <LockGate />
      </ThemeSwitchHost>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <HeroUINativeProvider>
          <ThemedApp />
        </HeroUINativeProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
