// The schema upgrade must run before any store module loads its row, so this import stays first.
import '@/lib/boot';
import { StatusBar } from 'expo-status-bar';
import '@/global.css';

import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { HeroUINativeProvider } from 'heroui-native';
import { useEffect } from 'react';
import { Appearance, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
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
import { GroceryScreen } from '@/features/nutrition/components/grocery-screen';
import { ScanScreen } from '@/features/nutrition/components/scan-screen';
import { LabScanScreen } from '@/features/labs/components/lab-scan-screen';
import { SettingsScreen } from '@/features/settings/components/settings-screen';
import { ChartsScreen } from '@/features/trends/components/charts-screen';
import { SetupScreen } from '@/features/settings/components/setup-screen';
import { useSettingsStore } from '@/features/settings/store/settings-store';
import { DataPrep } from '@/features/storage/components/data-prep';
import { hideExpoDeveloperUi } from '@/lib/dev-menu';

// Dashboard sits in the middle of the tab bar but is still the screen the app opens on.
export const unstable_settings = { initialRouteName: 'index' };

// Usage analytics are off on purpose: Vital Baselines keeps everything on this phone and makes
// no analytics network calls. The Newly SDK is never initialised, so it sends nothing.
// src/lib/newly-analytics.json is left as Newly writes it; nothing here reads it.

// Expo's floating gear and developer menu belong to whoever is debugging Expo, not to
// the person looking at their own app. See src/lib/dev-menu.ts for why this is JS and
// not an app.json plugin option.
hideExpoDeveloperUi();
Uniwind.setTheme(useSettingsStore.getState().theme);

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
        <GroceryScreen />
        <ScanScreen />
        <LabScanScreen />
        <SettingsScreen />
        <SetupScreen />
        <MetricPickerSheet />
        <DailyFormSheet />
        <LaunchNotice />
        <LockGate />
        <DataPrep />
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
