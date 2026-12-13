import { Text, View } from 'react-native';

import { MintButton } from '@/components/mint-button';
import { PillToggle } from '@/components/pill-toggle';
import { Sheet } from '@/components/sheet';
import { useMetricTiers, type Placement } from '@/features/nutrition/hooks/use-metric-tiers';
import { METRIC_GROUPS } from '@/features/nutrition/utils/metric-catalog';
import { confirmDelete } from '@/lib/confirm';

type MetricTiersSheetProps = { open: boolean; onClose: () => void };

const PLACEMENTS = ['primary', 'secondary', 'hidden'] as const;

export function MetricTiersSheet(props: MetricTiersSheetProps) {
  if (!props.open) return null;
  return <MetricTiersBody {...props} />;
}

function MetricTiersBody({ open, onClose }: MetricTiersSheetProps) {
  const tiers = useMetricTiers();
  const groups = [...METRIC_GROUPS, 'Custom'].map((g) => ({ g, items: tiers.all.filter((m) => m.def.group === g) })).filter((x) => x.items.length > 0);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Metrics"
      subtitle={`${tiers.primary.length} Primary · ${tiers.secondary.length} Secondary. Hidden matches “Choose tracked metrics”; values already logged are kept.`}
      footer={
        <View className="gap-2">
          <MintButton label="Done" icon="check" onPress={onClose} />
          <MintButton
            label="Reset to the 6 core"
            icon="restore"
            variant="ghost"
            onPress={() =>
              confirmDelete({
                title: 'Reset to the 6 core?',
                message:
                  'Primary becomes Protein, Total fat, Total carbs, Total sugars, Fiber and Cholesterol, plus Calories. Every other tracked metric moves to Secondary, hidden ones stay hidden, and logged values stay as they are.',
                confirmLabel: 'Reset',
                onConfirm: tiers.resetToCore,
              })
            }
          />
        </View>
      }>
      <Text className="text-xs text-muted">Primary shows on Daily targets and in a meal&apos;s Core fields. Secondary sits in the collapsed section under Daily targets and in Expanded.</Text>
      {groups.map(({ g, items }) => (
        <View key={g} className="gap-2">
          <Text className="text-xs font-semibold uppercase text-lavender">{g}</Text>
          {items.map((m) => (
            <View key={m.id} className="flex-row items-center gap-3">
              <View className="flex-1">
                <Text className="text-sm text-foreground" numberOfLines={2}>
                  {m.def.label}
                </Text>
                <Text className="text-xs text-dim">
                  {m.def.unit}
                  {m.def.derived ? ' · calculated' : ''}
                </Text>
              </View>
              <PillToggle<Placement>
                values={PLACEMENTS}
                labels={['Primary', 'Secondary', 'Hidden']}
                value={m.placement}
                onChange={(to) => tiers.place(m.id, to)}
              />
            </View>
          ))}
        </View>
      ))}
    </Sheet>
  );
}
