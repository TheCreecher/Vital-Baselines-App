import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Sheet } from '@/components/sheet';
import type { SavedMeal } from '@/features/nutrition/types/nutrition';
import { trimNumber } from '@/lib/units';

type PresetPickerSheetProps = {
  open: boolean;
  saved: SavedMeal[];
  onClose: () => void;
  onPick: (saved: SavedMeal) => void;
};

export function PresetPickerSheet({ open, saved, onClose, onPick }: PresetPickerSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title="From preset" subtitle="Pick a saved meal, then choose the servings.">
      <Card list>
        {saved.map((s) => (
          <ListRow
            key={s.id}
            title={s.name}
            subtitle={`${Math.round(s.calories)} cal · ${trimNumber(s.protein, 1)} g protein · ${trimNumber(s.carbs, 1)} g carbs · ${trimNumber(s.fat, 1)} g fat`}
            onPress={() => onPick(s)}
          />
        ))}
      </Card>
    </Sheet>
  );
}
