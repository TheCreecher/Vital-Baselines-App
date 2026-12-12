import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon } from '@/components/icon-badge';
import { ListRow } from '@/components/list-row';
import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { useMicros } from '@/features/nutrition/hooks/use-micros';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { MACRO_METRICS } from '@/features/nutrition/utils/metric-catalog';
import { confirmDelete } from '@/lib/confirm';

type PasteAliasesSheetProps = { open: boolean; profileID: string; onClose: () => void };

const MACRO_FIELD_LABELS: Record<string, string> = {
  fiberTotal: 'Total fiber',
  fiberSoluble: 'Soluble fiber',
  fiberInsoluble: 'Insoluble fiber',
};

/** Label names Quick Paste learned from "Remember this name", with a delete for each. */
export function PasteAliasesSheet({ open, profileID, onClose }: PasteAliasesSheetProps) {
  const aliases = useNutritionStore((s) => s.pasteAliases?.[profileID]) ?? {};
  const remove = useNutritionStore((s) => s.removePasteAlias);
  const micros = useMicros();
  const labelOf = (key: string) => MACRO_FIELD_LABELS[key] ?? MACRO_METRICS.find((m) => m.key === key)?.label ?? micros.find((m) => m.key === key)?.label ?? key;
  const entries = Object.entries(aliases).sort(([a], [b]) => a.localeCompare(b));

  return (
    <Sheet open={open} onClose={onClose} title="Remembered paste aliases" subtitle="Names Quick Paste reads as a metric on this phone. Deleting one only stops it being matched next time.">
      {entries.length > 0 ? (
        <Card list>
          {entries.map(([alias, key]) => (
            <ListRow
              key={alias}
              title={`“${alias}”`}
              subtitle={`Read as ${labelOf(key)}`}
              right={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Delete alias ${alias}`}
                  onPress={() =>
                    confirmDelete({
                      title: 'Delete this alias?',
                      message: `Quick Paste will stop reading “${alias}” as ${labelOf(key)}. Meals already logged are not changed.`,
                      confirmLabel: 'Delete alias',
                      onConfirm: () => remove(profileID, alias),
                    })
                  }
                  className="size-9 items-center justify-center rounded-full bg-inset">
                  <Icon name="trash-can-outline" size={16} color={Palette.rose} />
                </Pressable>
              }
            />
          ))}
        </Card>
      ) : (
        <View className="items-center gap-1 py-6">
          <Text className="text-sm font-semibold text-foreground">No remembered names</Text>
          <Text className="text-center text-xs text-muted">When a pasted label uses a name Quick Paste doesn't know, match it and choose “Remember this name”.</Text>
        </View>
      )}
    </Sheet>
  );
}
