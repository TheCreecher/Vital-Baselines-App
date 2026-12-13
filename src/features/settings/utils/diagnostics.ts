import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { ARCHIVE_DAYS, archivedCount } from '@/lib/archive';

import { useLabsStore } from '@/features/labs/store/labs-store';
import { useLogStore } from '@/features/log/store/log-store';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { usePrefsStore } from '@/features/prefs/store/prefs-store';
import { displayName, PURPOSES, useSettingsStore } from '@/features/settings/store/settings-store';
import { APP_VERSION } from '@/lib/app-version';
import { SCHEMA_VERSION } from '@/lib/db';

/** App and device facts plus entry COUNTS only. Never a health value, a name or a date of a reading. */
export function diagnosticText(): string {
  const s = useSettingsStore.getState();
  const labs = useLabsStore.getState();
  const purposes = PURPOSES.filter((p) => s.purposes.includes(p.id)).map((p) => p.title);
  const lines = [
    `App: ${displayName(s.appName)} ${APP_VERSION}`,
    `Data schema: v${SCHEMA_VERSION}`,
    `OS: ${Platform.OS} ${Platform.Version}`,
    `Device: ${Device.manufacturer ?? ''} ${Device.modelName ?? 'unknown'}`.trim(),
    `Theme: ${s.theme}`,
    `Modules: ${purposes.join(', ')}${s.showSteps ? ', steps on' : ''}`,
    `App lock: ${usePrefsStore.getState().lockEnabled ? 'on' : 'off'}`,
    `Entries: ${useLogStore.getState().entries.length + archivedCount('entries')} logs, ${useNutritionStore.getState().meals.length + archivedCount('meals')} meals, ${labs.results.length} lab results, ${labs.meds.length} meds`,
    `Archive: ${archivedCount('entries')} logs, ${archivedCount('meals')} meals, ${archivedCount('marks')} dose marks older than ${ARCHIVE_DAYS} days`,
  ];
  return lines.join('\n');
}
