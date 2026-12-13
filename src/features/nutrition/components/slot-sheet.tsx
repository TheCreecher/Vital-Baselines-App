import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { MealSlot } from '@/features/nutrition/types/nutrition';
import { confirmDelete } from '@/lib/confirm';
import { cn } from '@/lib/cn';

type SlotSheetProps = {
  /** null = closed, 'new' = add a slot, otherwise the slot being edited. */
  target: MealSlot | 'new' | null;
  profileID: string;
  onClose: () => void;
  onAddMeal: (slot: MealSlot) => void;
};

const slotTitle = (s: MealSlot) => (s.label ? `${s.name} · ${s.label}` : s.name);

export function SlotSheet({ target, profileID, onClose, onAddMeal }: SlotSheetProps) {
  if (!target) return null;
  return <Body key={target === 'new' ? 'new' : target.id} target={target} profileID={profileID} onClose={onClose} onAddMeal={onAddMeal} />;
}

function Body({ target, profileID, onClose, onAddMeal }: SlotSheetProps & { target: MealSlot | 'new' }) {
  const addSlot = useNutritionStore((s) => s.addSlot);
  const renameSlot = useNutritionStore((s) => s.renameSlot);
  const deleteSlot = useNutritionStore((s) => s.deleteSlot);
  const reorderSlots = useNutritionStore((s) => s.reorderSlots);
  const allSlots = useNutritionStore((s) => s.slots);
  const mine = allSlots.filter((s) => s.profileID === profileID).sort((a, b) => a.order - b.order);
  const isNew = target === 'new';
  const [label, setLabel] = useState(isNew ? '' : target.label);
  const others = isNew ? [] : mine.filter((s) => s.id !== target.id);
  const [moveTo, setMoveTo] = useState<string | null>(others[0]?.id ?? null);

  const save = () => {
    const l = label.trim() || 'Snack';
    if (isNew) addSlot(profileID, l);
    else renameSlot(target.id, l);
    onClose();
  };

  const move = (id: string, by: -1 | 1) => {
    const ids = mine.map((s) => s.id);
    const i = ids.indexOf(id);
    const j = i + by;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    reorderSlots(profileID, ids);
  };

  const remove = () => {
    if (isNew) return;
    const dest = others.find((s) => s.id === moveTo);
    if (!dest) return;
    confirmDelete({
      title: `Remove ${target.name}?`,
      message: `Meals move to ${slotTitle(dest)}.`,
      confirmLabel: 'Remove',
      onConfirm: () => {
        if (deleteSlot(target.id, dest.id)) onClose();
      },
    });
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={isNew ? 'Add a meal slot' : `${target.name} options`}
      subtitle={isNew ? 'A custom slot, like a mid-shift snack or a post-workout shake.' : 'Rename the slot, change the order, log into it or remove it.'}
      footer={<MintButton label={isNew ? 'Add slot' : 'Save name'} icon="check" onPress={save} />}>
      <FieldInput label="Slot label" value={label} onChangeText={setLabel} placeholder="e.g. Mid-Shift" autoFocus={isNew} />
      {isNew ? null : (
        <View className="gap-4">
          <View className="gap-2">
            <Text className="text-xs font-semibold uppercase tracking-wider text-muted">Order</Text>
            <View className="gap-2">
              {mine.map((s, i) => (
                <View key={s.id} className={cn('flex-row items-center gap-3 rounded-2xl px-3 py-2', s.id === target.id ? 'bg-inset' : null)}>
                  <Text className="flex-1 text-sm text-foreground" numberOfLines={1}>
                    {slotTitle(s)}
                  </Text>
                  <Pressable
                    accessibilityLabel={`Move ${s.name} up`}
                    isDisabled={i === 0}
                    onPress={() => move(s.id, -1)}
                    className={cn('size-8 items-center justify-center rounded-full bg-inset', i === 0 ? 'opacity-40' : null)}>
                    <Icon name="arrow-up" size={16} color={Palette.muted} />
                  </Pressable>
                  <Pressable
                    accessibilityLabel={`Move ${s.name} down`}
                    isDisabled={i === mine.length - 1}
                    onPress={() => move(s.id, 1)}
                    className={cn('size-8 items-center justify-center rounded-full bg-inset', i === mine.length - 1 ? 'opacity-40' : null)}>
                    <Icon name="arrow-down" size={16} color={Palette.muted} />
                  </Pressable>
                </View>
              ))}
            </View>
          </View>

          <MintButton label="Log a meal here" icon="plus" variant="ghost" onPress={() => { onClose(); onAddMeal(target); }} />

          <View className="gap-2">
            <Text className="text-xs font-semibold uppercase tracking-wider text-muted">Remove this slot</Text>
            {others.length === 0 ? (
              <Text className="text-sm text-muted">This is the only meal slot, so it stays. Add another slot first to remove this one.</Text>
            ) : (
              <View className="gap-3">
                <Text className="text-sm text-muted">Every meal and planned meal in {target.name}, past days included, moves to the slot picked here.</Text>
                <View className="flex-row flex-wrap gap-2">
                  {others.map((s) => (
                    <Chip key={s.id} label={slotTitle(s)} selected={moveTo === s.id} onPress={() => setMoveTo(s.id)} />
                  ))}
                </View>
                <MintButton label="Remove slot" icon="trash-can-outline" variant="ghost" onPress={remove} disabled={!moveTo} />
              </View>
            )}
          </View>
        </View>
      )}
    </Sheet>
  );
}
