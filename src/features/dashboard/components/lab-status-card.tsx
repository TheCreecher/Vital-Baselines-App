import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { IconBadge } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import type { LabStatusSummary } from '@/features/dashboard/types/dashboard';
import type { RangeStatus } from '@/features/labs/store/labs-store';
import { cn } from '@/lib/cn';
import { fmtShort, localTime } from '@/lib/dates';

const TONE: Record<RangeStatus, string> = { 'Below Range': 'text-sky', 'Within Range': 'text-mint', 'Above Range': 'text-amber' };

interface LabStatusCardProps {
  labs: LabStatusSummary;
  rangeLabel: string;
  hasAnyLabs: boolean;
}

/** Latest result per marker in the range, counted by Below / Within / Above Range; markers outside their range are listed. */
export function LabStatusCard({ labs, rangeLabel, hasAnyLabs }: LabStatusCardProps) {
  const total = labs.below + labs.within + labs.above;
  const outside = labs.rows.filter((r) => r.status !== 'Within Range');
  return (
    <Card compact className="gap-3 px-3">
      <View className="flex-row items-center gap-2.5">
        <IconBadge icon="flask-outline" tint="sky" size="sm" />
        <View className="flex-1">
          <Text className="text-sm font-semibold text-foreground">Lab results</Text>
          <Text className="text-xs text-lavender">Latest result per marker · app comparison with printed range · {rangeLabel}</Text>
        </View>
      </View>
      {total === 0 ? (
        <Text className="text-sm text-muted">
          {hasAnyLabs ? 'No lab results dated in this range. Pick a longer range to include older panels.' : 'No lab results yet. Add a panel on Medical or import a lab report.'}
        </Text>
      ) : (
        <>
          <View className="flex-row gap-2">
            {(
              [
                ['Below Range', labs.below],
                ['Within Range', labs.within],
                ['Above Range', labs.above],
              ] as const
            ).map(([status, n]) => (
              <View key={status} accessible accessibilityLabel={`${n} ${status}`} className="flex-1 items-center gap-0.5 rounded-xl bg-field py-2">
                <Text className={cn('text-lg font-bold', TONE[status])}>{n}</Text>
                <Text className="text-xs text-muted">{status}</Text>
              </View>
            ))}
          </View>
          {outside.map((r) => (
            <View key={r.key} className="flex-row items-center gap-2">
              <Text className="flex-1 text-sm text-foreground">{r.label}</Text>
              <Text className="text-sm text-foreground">{r.value}</Text>
              {r.printedFlag ? <Text className="text-xs text-muted">Report flag {r.printedFlag}</Text> : null}
              <Text className={cn('w-24 text-right text-xs font-semibold', TONE[r.status])}>{r.status}</Text>
              <Text className="w-12 text-right text-xs text-muted">{fmtShort(localTime(r.date.slice(0, 10)))}</Text>
            </View>
          ))}
          {labs.noRange > 0 ? <Text className="text-xs text-muted">{labs.noRange} without a numeric reference range, not tagged.</Text> : null}
        </>
      )}
      <Pressable accessibilityRole="button" onPress={() => router.navigate('/labs')} className="items-center rounded-xl bg-field py-2.5">
        <Text className="text-sm font-semibold text-foreground">Open Medical</Text>
      </Pressable>
    </Card>
  );
}
