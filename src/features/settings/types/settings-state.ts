import type { ThemeChoice } from '@/components/theme-switch-host';
import type { CustomRange, RangeID } from '@/features/dashboard/types/range';
import type { SectionID } from '@/features/log/types/log';

export type Purpose = 'health' | 'labs' | 'fitness' | 'tailoring' | 'mental';

export interface SettingsState {
  appName: string;
  theme: ThemeChoice;
  purposes: Purpose[];
  /** False until the first-launch setup is finished or skipped. */
  onboarded: boolean;
  showSteps: boolean;
  /** Kept from before v0.8.0 so old saved settings still load; the notice no longer reads it. */
  hideLaunchNotice: boolean;
  /** The app version + build the opening notice was hidden for. A new version shows it again. */
  hideLaunchNoticeFor?: string;
  /** Hides the opening notice for this version and build only. */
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
  /** The phrase typed to confirm deleting a profile. */
  deletePhrase: string;
  setDeletePhrase: (phrase: string) => void;
  /** Save-as-you-go resume state for first-launch setup; null once setup finishes. */
  setupResume: SetupResume | null;
  saveSetupResume: (r: SetupResume) => void;
  clearSetupResume: () => void;
}

export interface SetupResume {
  step: 'archetype' | 'purpose' | 'profile' | 'metrics' | 'daily';
  picked: Purpose[];
  archetype: SetupArchetype | null;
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
  dailyFormOpen: boolean;
  openDailyForm: () => void;
  closeDailyForm: () => void;
  openMetricPicker: () => void;
  closeMetricPicker: () => void;
  openSettings: () => void;
  closeSettings: () => void;
  openSetup: () => void;
  closeSetup: () => void;
  setUnlocked: (on: boolean) => void;
  chartsOpen: boolean;
  /** The range Charts starts on, handed over by whoever opened it. */
  chartsRange: { range: RangeID; custom: CustomRange } | null;
  openCharts: (start?: { range: RangeID; custom: CustomRange }) => void;
  closeCharts: () => void;
  /** A Dashboard quick-log tile asks Log to open this section; Log clears it once applied. */
  focusSection: SectionID | null;
  setFocusSection: (id: SectionID | null) => void;
  /** Dashboard "Show all" for metrics with no recent activity. Session only, never persisted. */
  showAllMetrics: boolean;
  setShowAllMetrics: (on: boolean) => void;
}

/** Optional Step 2 inputs for the calorie estimate, stored metric. */
export interface BodyBasics {
  heightCm?: number;
  weightKg?: number;
  age?: number;
  activity?: number;
}

/** The first-launch setup archetype: which card the person picked on Step 1. */
export type SetupArchetype = 'default' | 'tailored' | 'custom';
