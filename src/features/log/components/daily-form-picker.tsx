import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { Pressable } from '@/components/pressable';
import { useLogStore } from '@/features/log/store/log-store';
import { dailyChoices, DEFAULT_DAILY_KEYS } from '@/features/log/utils/quick-forms';

/** Chips for the fields the Daily Quick Log shows. Each tap saves right away. */
export function DailyFormPicker({ profileID }: { profileID: string }) {
  const customFields = useLogStore((s) => s.customFields);
  const saved = useLogStore((s) => s.dailyForm?.[profileID]);
  const setDailyForm = useLogStore((s) => s.setDailyForm);
  const keys = saved ?? DEFAULT_DAILY_KEYS;
  const groups = dailyChoices({ profileID, customFields, dailyKeys: keys });
  const toggle = (k: string) => setDailyForm(profileID, keys.includes(k) ? keys.filter((x) => x !== k) : [...keys, k]);

  return (
    <View className="gap-4">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="flex-1 text-xs text-muted">
          {keys.length === 1 ? '1 field' : `${keys.length} fields`} on your Daily form. Fields keep the order you pick them in.
        </Text>
        {saved ? (
          <Pressable accessibilityRole="button" onPress={() => setDailyForm(profileID, DEFAULT_DAILY_KEYS)} className="rounded-full bg-inset px-3 py-1.5">
            <Text className="text-xs text-lavender">Use defaults</Text>
          </Pressable>
        ) : null}
      </View>
      {groups.map((g) => (
        <View key={g.id} className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-wider text-lavender">{g.title}</Text>
          <View className="flex-row flex-wrap gap-2">
            {g.fields.map((f) => (
              <Chip key={f.key} label={f.label} tone="mint" selected={keys.includes(f.key)} onPress={() => toggle(f.key)} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
