import { Text, View } from 'react-native';

import { COMMON_PANELS } from '@/features/labs/utils/common-panels';
import { MARKERS, panelByID } from '@/features/labs/utils/lab-catalog';

/** Reference list of named lab orders and where each of their markers is kept in the app. */
export function CommonPanelsList() {
  return (
    <View className="gap-3">
      <Text className="text-xs text-muted">Reference only. Each marker is kept in one place; a report can name these orders differently.</Text>
      {COMMON_PANELS.map((p) => {
        const homes = [...new Set(p.keys.map((k) => MARKERS.find((mk) => mk.key === k)?.panelID).filter((x) => x !== undefined))];
        const names = p.keys.map((k) => MARKERS.find((mk) => mk.key === k)).filter((mk) => mk !== undefined).map((mk) => mk.short ?? mk.label);
        return (
          <View key={p.id} className="gap-1 rounded-2xl bg-inset p-3">
            <View className="flex-row items-center gap-2">
              <Text className="flex-1 text-sm font-semibold text-foreground">{p.title}</Text>
              <Text className="text-xs text-muted">{p.short}</Text>
            </View>
            <Text className="text-xs text-foreground">{names.join(', ')}</Text>
            <Text className="text-xs text-muted">Entered under: {homes.map((h) => panelByID(h).short).join(', ')}</Text>
            {p.note ? <Text className="text-xs text-muted">{p.note}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}
