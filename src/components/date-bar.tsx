import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { DayBadge } from '@/features/day/components/day-badge';
import { useSelectedDay } from '@/features/day/hooks/use-selected-day';
import { addDays, dayKey, localTime } from '@/lib/dates';
import { useUniwind } from 'uniwind';

type DateBarProps = {
  /** Meal planner only. Every other screen stops at today. */
  allowFuture?: boolean;
};

/** Today / Yesterday / 2 days ago / Date. The day it sets is shared by every screen and resets to Today on launch. */
export function DateBar({ allowFuture = false }: DateBarProps) {
  const d = useSelectedDay({ allowFuture });
  const [picking, setPicking] = useState(false);
  const [draft, setDraft] = useState(d.date);
  const { theme } = useUniwind();
  const today = new Date(localTime(d.today));
  const back = (n: number) => dayKey(addDays(today, -n));
  const quick = [d.today, back(1), back(2)];
  const maximumDate = allowFuture ? undefined : today;

  const openPicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: d.date,
        mode: 'date',
        maximumDate,
        onChange: (e, picked) => {
          if (e.type !== 'set' || !picked) return;
          d.setDay(picked);
        },
      });
      return;
    }
    setDraft(d.date);
    setPicking(true);
  };

  return (
    <Card compact className="gap-2 px-3">
      <View className="flex-row flex-wrap gap-2">
        <Chip label="Today" tone="mint" selected={d.key === quick[0]} onPress={() => d.setDay(quick[0])} />
        <Chip label="Yesterday" tone="mint" selected={d.key === quick[1]} onPress={() => d.setDay(quick[1])} />
        <Chip label="2 days ago" tone="mint" selected={d.key === quick[2]} onPress={() => d.setDay(quick[2])} />
        <Chip label="Date" tone="mint" selected={!quick.includes(d.key)} onPress={openPicker} />
      </View>
      <DayBadge dayKey={d.key} today={d.today} />
      <Sheet
        open={picking}
        onClose={() => setPicking(false)}
        title="Pick a day"
        subtitle={allowFuture ? 'Past days and planned days' : 'Today or any earlier day'}
        footer={
          <MintButton
            label="Show this day"
            onPress={() => {
              d.setDay(draft);
              setPicking(false);
            }}
          />
        }>
        <DateTimePicker
          value={draft}
          mode="date"
          display="inline"
          themeVariant={theme === 'dark' ? 'dark' : 'light'}
          accentColor={Palette.mint}
          maximumDate={maximumDate}
          onChange={(_, picked) => {
            if (picked) setDraft(picked);
          }}
        />
      </Sheet>
    </Card>
  );
}
