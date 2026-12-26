import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Purpose, SettingsState, UIState } from '@/features/settings/types/settings-state';
import { NOTICE_KEY } from '@/lib/app-version';
import { sqliteStorage } from '@/lib/db';

export const DEFAULT_APP_NAME = 'Vital Baselines';
export const DEFAULT_DELETE_PHRASE = 'DELETE';
export const DEFAULT_PURPOSES: Purpose[] = ['health', 'labs'];

export const PURPOSES: { id: Purpose; title: string; body: string; icon: string }[] = [
  { id: 'health', title: 'Health & metabolic tracking', body: 'Vitals, sleep, fasting, hydration, energy and nutrition.', icon: 'heart-pulse' },
  { id: 'labs', title: 'Medical & lab logbook', body: 'Lab panels, vision Rx, diagnoses, medications and visit prep.', icon: 'flask-outline' },
  { id: 'fitness', title: 'Fitness & body composition', body: 'Strength, conditioning, mobility and exertion sessions.', icon: 'dumbbell' },
  { id: 'tailoring', title: 'Clothing & tailoring', body: 'Full-body tape measurements with left and right sides.', icon: 'tape-measure' },
  { id: 'mental', title: 'Mental health & behavioral', body: 'Mood, anxiety, focus and behavior ratings you score yourself. Optional.', icon: 'head-heart-outline' },
];

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      appName: DEFAULT_APP_NAME,
      theme: 'dark',
      purposes: DEFAULT_PURPOSES,
      onboarded: false,
      setupResume: null,
      showSteps: false,
      hideLaunchNotice: false,
      hideLaunchNoticeFor: '',
      setHideLaunchNotice: (on) => set({ hideLaunchNotice: on, hideLaunchNoticeFor: on ? NOTICE_KEY : '' }),
      metricsPending: false,
      setMetricsPending: (metricsPending) => set({ metricsPending }),
      setAppName: (appName) => set({ appName }),
      setTheme: (theme) => set({ theme }),
      togglePurpose: (p) => {
        const has = get().purposes.includes(p);
        const next = has ? get().purposes.filter((x) => x !== p) : [...get().purposes, p];
        set({ purposes: next.length ? next : DEFAULT_PURPOSES });
      },
      setPurposes: (purposes) => set({ purposes: purposes.length ? purposes : DEFAULT_PURPOSES }),
      finishOnboarding: (purposes) => set({ purposes: purposes.length ? purposes : DEFAULT_PURPOSES, onboarded: true }),
      setShowSteps: (showSteps) => set({ showSteps }),
      deletePhrase: DEFAULT_DELETE_PHRASE,
      setDeletePhrase: (phrase) => set({ deletePhrase: phrase.trim() || DEFAULT_DELETE_PHRASE }),
      saveSetupResume: (setupResume) => set({ setupResume }),
      clearSetupResume: () => set({ setupResume: null }),
    }),
    { name: 'vl-settings', storage: createJSONStorage(() => sqliteStorage) },
  ),
);

export const useUIStore = create<UIState>()((set) => ({
  settingsOpen: false,
  setupOpen: false,
  unlocked: false,
  noticeAcked: false,
  noticeOpen: false,
  ackNotice: () => set({ noticeAcked: true, noticeOpen: false }),
  openNotice: () => set({ noticeOpen: true }),
  metricPickerOpen: false,
  dailyFormOpen: false,
  openDailyForm: () => set({ dailyFormOpen: true }),
  closeDailyForm: () => set({ dailyFormOpen: false }),
  openMetricPicker: () => set({ metricPickerOpen: true }),
  closeMetricPicker: () => set({ metricPickerOpen: false }),
  openSettings: () => set({ settingsOpen: true }),
  closeSettings: () => set({ settingsOpen: false }),
  openSetup: () => set({ setupOpen: true }),
  closeSetup: () => set({ setupOpen: false }),
  setUnlocked: (unlocked) => set({ unlocked }),
  chartsOpen: false,
  chartsRange: null,
  openCharts: (start) => set({ chartsOpen: true, chartsRange: start ?? null }),
  closeCharts: () => set({ chartsOpen: false }),
  focusSection: null,
  setFocusSection: (focusSection) => set({ focusSection }),
  showAllMetrics: false,
  setShowAllMetrics: (showAllMetrics) => set({ showAllMetrics }),
}));

export function useHasPurpose(p: Purpose): boolean {
  return useSettingsStore((s) => s.purposes.includes(p));
}

export function displayName(name: string): string {
  return name.trim() || DEFAULT_APP_NAME;
}

/** True while the opening notice still has to be read this launch: not yet acknowledged, and not hidden for this version. */
export function useNoticeDue(): boolean {
  const hiddenFor = useSettingsStore((s) => s.hideLaunchNoticeFor ?? '');
  const acked = useUIStore((s) => s.noticeAcked);
  return !acked && hiddenFor !== NOTICE_KEY;
}

/** Whether the opening notice is hidden for the version running now. */
export function useNoticeHidden(): boolean {
  return useSettingsStore((s) => (s.hideLaunchNoticeFor ?? '') === NOTICE_KEY);
}
