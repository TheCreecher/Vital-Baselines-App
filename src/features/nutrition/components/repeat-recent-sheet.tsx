import { Text } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Sheet } from '@/components/sheet';
import { netCarbs } from '@/features/nutrition/store/nutrition-store';
import type { Meal } from '@/features/nutrition/types/nutrition';
import { fmtDate } from '@/lib/dates';

type RepeatRecentSheetProps = {
  open: boolean;
  onClose: () => void;
  recent: Meal[];
  dayLabel: string;
  onRepeat: (m: Meal) => void;
};

export function RepeatRecentSheet({ open, onClose, recent, dayLabel, onRepeat }: RepeatRecentSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title="Repeat recent" subtitle={`Your last ${recent.length} different meals. Tap one to log it again for ${dayLabel}.`}>
      {recent.length === 0 ? (
        <Text className="text-sm text-muted">Nothing logged yet. Meals you log show up here.</Text>
      ) : (
        <Card list>
          {recent.map((m) => (
            <ListRow
              key={m.id}
              title={m.flags?.includes('rough') ? `${m.name} · rough` : m.name}
              subtitle={`${Math.round(m.calories)} cal · ${Math.round(m.protein)}P ${Math.round(netCarbs(m))} net C ${Math.round(m.fat)}F · last ${fmtDate(m.eatenAt)}`}
              onPress={() => {
                onRepeat(m);
                Presets.System.notificationSuccess();
                onClose();
              }}
            />
          ))}
        </Card>
      )}
    </Sheet>
  );
}
