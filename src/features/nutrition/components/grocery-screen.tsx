import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert, Keyboard, Share, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Section } from '@/components/section';
import { Palette } from '@/constants/theme';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { OverlayFrame, OverlayHeader } from '@/features/nutrition/components/overlay-frame';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { useNutritionUIStore } from '@/features/nutrition/store/nutrition-ui-store';
import type { GroceryItem } from '@/features/nutrition/types/cookbook';
import { AISLE_ORDER, aisleOf, groceryCSV, groceryLine, groceryText } from '@/features/nutrition/utils/cook/grocery';
import { groceryFromPlans } from '@/features/nutrition/utils/cook/grocery-from-plans';
import { parseIngredientLine } from '@/features/nutrition/utils/cook/ingredient-line';
import { confirmDelete } from '@/lib/confirm';
import { addDays, dayKey } from '@/lib/dates';

/** The grocery list: one per profile, kept on this phone, built from plans and recipes or by hand. */
export function GroceryScreen() {
  const open = useNutritionUIStore((s) => s.groceryOpen);
  const close = useNutritionUIStore((s) => s.closeGrocery);
  return (
    <OverlayFrame open={open} onBack={close}>
      <GroceryBody onClose={close} />
    </OverlayFrame>
  );
}

const RANGES = [
  { label: 'Next 7 days', days: 7 },
  { label: 'Next 14 days', days: 14 },
];

const aisleRank = (a: string) => {
  const i = AISLE_ORDER.indexOf(a);
  return i < 0 ? AISLE_ORDER.length : i;
};

function GroceryBody({ onClose }: { onClose: () => void }) {
  const profile = useActiveProfile();
  const all = useNutritionStore((s) => s.grocery ?? []);
  const plans = useNutritionStore((s) => s.plans ?? []);
  const recipes = useNutritionStore((s) => s.recipes ?? []);
  const addGrocery = useNutritionStore((s) => s.addGrocery);
  const toggleGrocery = useNutritionStore((s) => s.toggleGrocery);
  const deleteGrocery = useNutritionStore((s) => s.deleteGrocery);
  const clearChecked = useNutritionStore((s) => s.clearCheckedGrocery);
  const clearAll = useNutritionStore((s) => s.clearGrocery);
  const [from, setFrom] = useState(() => new Date());
  const [to, setTo] = useState(() => addDays(new Date(), 6));
  const [manual, setManual] = useState('');
  const [note, setNote] = useState('');

  const items = all.filter((g) => g.profileID === profile.id);
  const checkedCount = items.filter((g) => g.checked).length;
  const byAisle = new Map<string, GroceryItem[]>();
  for (const g of items) byAisle.set(g.aisle ?? 'Other', [...(byAisle.get(g.aisle ?? 'Other') ?? []), g]);
  const aisles = [...byAisle.keys()].sort((a, b) => aisleRank(a) - aisleRank(b) || a.localeCompare(b));

  const fromPlans = () => {
    const { items: lines, planCount } = groceryFromPlans(plans, recipes, profile.id, dayKey(from), dayKey(to));
    if (planCount === 0) {
      setNote('No planned meals in those days. Add meals in the Meal planner first.');
      return;
    }
    addGrocery(profile.id, lines);
    Presets.System.notificationSuccess();
    setNote(`Added ${lines.length} ${lines.length === 1 ? 'line' : 'lines'} from ${planCount} planned ${planCount === 1 ? 'meal' : 'meals'}. Matching items were added together.`);
  };

  const addManual = () => {
    const t = manual.trim();
    if (t === '') return;
    const parsed = parseIngredientLine(t) ?? { name: t };
    addGrocery(profile.id, [{ name: parsed.name, quantity: parsed.amount, unit: parsed.unit, aisle: aisleOf(parsed.name), sourceLabel: 'Added by hand' }]);
    setManual('');
    Keyboard.dismiss();
  };

  const share = (style: 'text' | 'markdown') => {
    void Share.share({ message: groceryText(items, style, `Grocery list · ${profile.name}`) });
  };

  const shareCSV = async () => {
    const ok = await Sharing.isAvailableAsync();
    if (!ok) {
      Alert.alert('Sharing is not available here', 'This phone cannot open the share menu for a CSV file.');
      return;
    }
    const f = new File(Paths.cache, `grocery-list-${dayKey(new Date())}.csv`);
    if (f.exists) f.delete();
    f.create();
    f.write(groceryCSV(items));
    Presets.System.notificationSuccess();
    await Sharing.shareAsync(f.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text', dialogTitle: f.name });
  };

  const removeItem = (g: GroceryItem) =>
    confirmDelete({ title: 'Remove this item?', message: `${groceryLine(g)} is removed from the list.`, confirmLabel: 'Remove', onConfirm: () => deleteGrocery(g.id) });

  return (
    <View className="flex-1">
      <OverlayHeader title="Grocery list" subtitle={`${items.length} ${items.length === 1 ? 'item' : 'items'} · ${checkedCount} checked · kept on this phone`} onClose={onClose} closeLabel="Close grocery list" />
      <KeyboardAwareScrollView bottomOffset={96} keyboardShouldPersistTaps="handled" className="flex-1" contentContainerClassName="px-5 pt-2 pb-safe-offset-4 gap-6">
        <Section title="From the meal planner">
          <View className="flex-row flex-wrap gap-2">
            {RANGES.map((r) => (
              <Chip
                key={r.days}
                label={r.label}
                tone="indigo"
                selected={dayKey(from) === dayKey(new Date()) && dayKey(to) === dayKey(addDays(new Date(), r.days - 1))}
                onPress={() => {
                  setFrom(new Date());
                  setTo(addDays(new Date(), r.days - 1));
                }}
              />
            ))}
          </View>
          <View className="flex-row gap-3">
            <DateField className="flex-1" label="From" value={from} onChange={setFrom} />
            <DateField className="flex-1" label="To" value={to} onChange={setTo} />
          </View>
          <MintButton label="Add from planned meals" sublabel="Recipes bring their ingredients, scaled to the planned servings" icon="cart-arrow-down" onPress={fromPlans} />
          {note !== '' ? <Text className="text-sm text-muted">{note}</Text> : null}
          <Text className="text-xs text-dim">To add one recipe at a chosen scale, open it in the Cookbook and tap Add to grocery list.</Text>
        </Section>

        <Section title="Add an item">
          <View className="flex-row items-end gap-2">
            <FieldInput className="flex-1" label="Item" value={manual} onChangeText={setManual} placeholder="2 lb chicken thighs" />
            <MintButton label="Add" icon="plus" variant="indigo" onPress={addManual} disabled={manual.trim() === ''} />
          </View>
        </Section>

        {items.length === 0 ? (
          <Card>
            <Text className="text-sm text-muted">The list is empty. Add items from planned meals, from a recipe, or by hand. Same items in compatible units are added together; different kinds of units stay on separate lines.</Text>
          </Card>
        ) : null}
        {aisles.map((a) => (
          <Section key={a} title={`${a} · ${(byAisle.get(a) ?? []).length}`}>
            <Card list>
              {(byAisle.get(a) ?? []).map((g) => (
                <Pressable key={g.id} accessibilityRole="checkbox" accessibilityState={{ checked: g.checked }} accessibilityHint="Long press to remove" onPress={() => toggleGrocery(g.id)} onLongPress={() => removeItem(g)} className="flex-row items-center gap-3 py-3">
                  <Icon name={g.checked ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'} size={22} color={g.checked ? Palette.mint : Palette.dim} />
                  <View className="flex-1 gap-0.5">
                    <Text className={g.checked ? 'text-base text-dim line-through' : 'text-base text-foreground'}>{groceryLine(g)}</Text>
                    {g.sourceLabel ? <Text className="text-xs text-muted">{g.sourceLabel}</Text> : null}
                  </View>
                </Pressable>
              ))}
            </Card>
          </Section>
        ))}

        {items.length > 0 ? (
          <View className="gap-2">
            <View className="flex-row gap-2">
              <MintButton className="flex-1" label="Share as text" icon="share-variant" variant="ghost" onPress={() => share('text')} />
              <MintButton className="flex-1" label="Share Markdown" icon="language-markdown-outline" variant="ghost" onPress={() => share('markdown')} />
            </View>
            <MintButton label="Share CSV" sublabel="One row per item, for a spreadsheet" icon="table-arrow-down" variant="ghost" onPress={() => void shareCSV()} />
            <Text className="text-xs text-dim">Sharing opens your phone's share menu; nothing is sent unless you pick an app. Long press an item to remove it.</Text>
            <MintButton
              label={`Clear ${checkedCount} checked`}
              icon="checkbox-multiple-marked-outline"
              variant="ghost"
              disabled={checkedCount === 0}
              onPress={() => confirmDelete({ title: 'Clear checked items?', message: `${checkedCount} checked ${checkedCount === 1 ? 'item is' : 'items are'} removed from the list.`, confirmLabel: 'Clear checked', onConfirm: () => clearChecked(profile.id) })}
            />
            <MintButton
              label="Clear the whole list"
              icon="trash-can-outline"
              variant="ghost"
              onPress={() => confirmDelete({ title: 'Clear the grocery list?', message: `All ${items.length} items for ${profile.name} are removed.`, confirmLabel: 'Clear list', onConfirm: () => clearAll(profile.id) })}
            />
          </View>
        ) : null}
      </KeyboardAwareScrollView>
    </View>
  );
}
