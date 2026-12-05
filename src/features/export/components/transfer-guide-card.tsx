import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { IconBadge } from '@/components/icon-badge';

const STEPS: { title: string; body: string }[] = [
  {
    title: 'On the old device',
    body: 'Tap Export JSON or Transfer Between Devices. Share or save the file somewhere the new device can open it: AirDrop (iPhone), Quick Share (Android), email to yourself, a cloud drive you choose, or a USB cable. Open it on the new device and check it before you wipe the old one.',
  },
  {
    title: 'On the new device',
    body: 'Install the app and finish setup. Open Reports & Export, tap Restore from JSON Backup and pick the file. Check the schema version and record counts in the confirmation, then tap Restore. The app saves a safety copy of the new device’s data first.',
  },
  {
    title: 'Why the file matters',
    body: 'Your data lives only on this phone. There is no account and no cloud copy, so a dated JSON backup is the only way to move your history or get it back after a lost or reset phone.',
  },
];

export function TransferGuideCard() {
  return (
    <Card compact>
      <View className="flex-row items-center gap-2.5">
        <IconBadge icon="swap-horizontal" tint="indigo" />
        <View className="flex-1">
          <Text className="text-base font-semibold text-foreground">How to Transfer to Another Device</Text>
          <Text className="text-xs text-lavender">Three steps, all offline</Text>
        </View>
      </View>
      {STEPS.map((step, i) => (
        <View key={step.title} className="flex-row gap-3">
          <View className="size-7 items-center justify-center rounded-full bg-inset">
            <Text className="text-sm font-semibold text-foreground">{i + 1}</Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-sm font-semibold text-foreground">{step.title}</Text>
            <Text className="text-xs text-muted">{step.body}</Text>
          </View>
        </View>
      ))}
    </Card>
  );
}
