import type { ThemeChoice } from '@/components/theme-switch-host';

export type Purpose = 'health' | 'labs' | 'fitness' | 'tailoring' | 'mental';

export interface SettingsState {
  appName: string;
  theme: ThemeChoice;
  purposes: Purpose[];
  /** False until the first-launch setup is finished or skipped. */
  onboarded: boolean;
  showSteps: boolean;
  /** "Don't show again on launch" for the privacy and data notice. */
  hideLaunchNotice: boolean;
  setHideLaunchNotice: (on: boolean) => void;
  /** True between saving the first profile and finishing Step 3 (metric picker). */
  metricsPending: boolean;
  setMetricsPending: (on: boolean) => void;
  setAppName: (name: string) => void;
  setTheme: (theme: ThemeChoice) => void;
  togglePurpose: (p: Purpose) => void;
  setPurposes: (p: Purpose[]) => void;
  finishOnboarding: (p: Purpose[]) => void;
  setShowSteps: (on: boolean) => void;
}

export interface UIState {
  settingsOpen: boolean;
  setupOpen: boolean;
  unlocked: boolean;
  /** The launch notice was acknowledged during this app session. */
  noticeAcked: boolean;
  noticeOpen: boolean;
  ackNotice: () => void;
  openNotice: () => void;
  metricPickerOpen: boolean;
  openMetricPicker: () => void;
  closeMetricPicker: () => void;
  openSettings: () => void;
  closeSettings: () => void;
  openSetup: () => void;
  closeSetup: () => void;
  setUnlocked: (on: boolean) => void;
}

/** Optional Step 2 inputs for the calorie estimate, stored metric. */
export interface BodyBasics {
  heightCm?: number;
  weightKg?: number;
  age?: number;
  activity?: number;
}
