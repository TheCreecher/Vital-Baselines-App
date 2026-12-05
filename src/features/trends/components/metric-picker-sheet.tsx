import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { Sheet } from '@/components/sheet';
import type { MetricDef } from '@/features/trends/types/trends';

type MetricPickerSheetProps = {
  open: boolean;
  onClose: () => void;
  metricA: string;
  metricB: string | null;
  onChangeA: (id: string) => void;
  onChangeB: (id: string | null) => void;
  metrics: MetricDef[];
};

/** Pick the primary metric and an optional overlay metric for the dual-axis chart. */
export function MetricPickerSheet({ open, onClose, metricA, metricB, onChangeA, onChangeB, metrics }: MetricPickerSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title="Compare metrics" subtitle="Primary on the left axis, overlay on the right.">
      <View className="gap-4">
        <MetricGroup metrics={metrics} title="Primary · violet line" selected={metricA} onPick={onChangeA} tone="violet" />
        <View className="gap-2">
          <MetricGroup metrics={metrics} title="Overlay · mint line" selected={metricB} onPick={(id) => onChangeB(id === metricB ? null : id)} tone="mint" exclude={metricA} />
          <Chip label="No overlay" selected={metricB === null} tone="mint" onPress={() => onChangeB(null)} />
        </View>
      </View>
    </Sheet>
  );
}

function MetricGroup({ metrics, title, selected, onPick, tone, exclude }: { metrics: MetricDef[]; title: string; selected: string | null; onPick: (id: string) => void; tone: 'violet' | 'mint'; exclude?: string }) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-semibold text-foreground">{title}</Text>
      {[...new Set(metrics.map((m) => m.group))].map((g) => (
        <View key={g} className="gap-1.5">
          <Text className="text-xs uppercase text-muted">{g}</Text>
          <View className="flex-row flex-wrap gap-1.5">
            {metrics.filter((m) => m.group === g && m.id !== exclude).map((m) => (
              <Chip key={m.id} label={m.label} selected={selected === m.id} tone={tone} onPress={() => onPick(m.id)} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
