import type { ThemeChoice } from '@/components/theme-switch-host';

export type Purpose = 'health' | 'labs' | 'fitness' | 'tailoring';

export interface SettingsState {
  appName: string;
  theme: ThemeChoice;
  purposes: Purpose[];
  /** False until the first-launch setup is finished or skipped. */
  onboarded: boolean;
  showSteps: boolean;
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
  openSettings: () => void;
  closeSettings: () => void;
  openSetup: () => void;
  closeSetup: () => void;
  setUnlocked: (on: boolean) => void;
}
