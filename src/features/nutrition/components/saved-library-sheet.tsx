import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { ListRow } from '@/components/list-row';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { DayBadge } from '@/features/day/components/day-badge';
import { FOOD_LIBRARY, type FoodLibraryItem } from '@/features/nutrition/data/food-library';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { LibraryFilter, SavedMeal } from '@/features/nutrition/types/nutrition';
import { logPreset } from '@/features/nutrition/utils/log-preset';
import { confirmDelete } from '@/lib/confirm';
import { fadeIn } from '@/lib/motion';
import { trimNumber } from '@/lib/units';

type SavedLibrarySheetProps = {
  open: boolean;
  onClose: () => void;
  profileID: string;
  initialFilter?: LibraryFilter;
  dayKey: string;
  todayKey: string;
  /** The slot a food lands in, and when it and a drink are recorded. */
  slotID?: string;
  slotName?: string;
  foodAt: () => Date;
  drinkAt: () => Date;
  /** Open a food preset to change its serving before logging. */
  onAdjust: (s: SavedMeal) => void;
};

const RECENT_COUNT = 12;

export function SavedLibrarySheet(props: SavedLibrarySheetProps) {
  if (!props.open) return null;
  return <Library {...props} />;
}

const summary = (s: SavedMeal) =>
  s.drink
    ? `${trimNumber(s.drink.volumeOz, 1)} fl oz · ${Math.round(s.calories)} cal`
    : `${Math.round(s.calories)} cal · ${Math.round(s.protein)}P ${Math.round(s.carbs)}C ${Math.round(s.fat)}F`;

function Library({ onClose, profileID, initialFilter = 'all', dayKey, todayKey, slotID, slotName, foodAt, drinkAt, onAdjust }: SavedLibrarySheetProps) {
  const allSaved = useNutritionStore((s) => s.saved);
  const allCats = useNutritionStore((s) => s.categories);
  const [filter, setFilter] = useState<LibraryFilter>(initialFilter);
  const [query, setQuery] = useState('');
  const [editingID, setEditingID] = useState<string | null>(null);
  const [managing, setManaging] = useState(false);
  const [logged, setLogged] = useState<{ key: number; text: string } | null>(null);

  const saved = allSaved.filter((s) => s.profileID === profileID);
  const cats = (allCats ?? []).filter((c) => c.profileID === profileID).sort((a, b) => a.order - b.order);
  const recentIDs = new Set(
    [...saved].sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')).slice(0, RECENT_COUNT).map((s) => s.id),
  );
  const q = query.trim().toLowerCase();
  const shown = saved
    .filter((s) => {
      if (filter === 'food') return !s.drink;
      if (filter === 'drinks') return !!s.drink;
      if (filter === 'recent') return recentIDs.has(s.id);
      if (filter === 'all') return true;
      if (filter === 'common') return false;
      return s.categoryIDs?.includes(filter) ?? false;
    })
    .filter((s) => (q ? s.name.toLowerCase().includes(q) : true))
    .sort((a, b) => (filter === 'recent' ? (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '') : a.name.localeCompare(b.name)));
  const common = FOOD_LIBRARY.filter((f) => {
    if (filter === 'drinks') return f.category === 'Drinks';
    if (filter === 'food') return f.category !== 'Drinks';
    if (filter === 'recent') return false;
    if (filter === 'common' || filter === 'all') return true;
    return false;
  }).filter((f) => (q ? f.name.toLowerCase().includes(q) : true));
  const editing = saved.find((s) => s.id === editingID) ?? null;

  const log = (s: SavedMeal) => {
    logPreset(s, slotID, s.drink ? drinkAt() : foodAt());
    Presets.System.notificationSuccess();
    const where = s.drink ? 'the Drinks Tracker' : (slotName ?? 'the day');
    setLogged({ key: Date.now(), text: `Logged ${s.name} to ${where}.` });
  };

  const logCommon = (f: FoodLibraryItem) => {
    logPreset({ ...f.nutrients, id: f.id, profileID, name: f.name }, slotID, foodAt());
    Presets.System.notificationSuccess();
    setLogged({ key: Date.now(), text: `Logged ${f.name} to ${slotName ?? 'the day'}.` });
  };

  const saveCommon = (f: FoodLibraryItem) => {
    useNutritionStore.getState().addSaved({ ...f.nutrients, profileID, name: f.name }, 'keep');
    Presets.System.notificationSuccess();
    setLogged({ key: Date.now(), text: `Saved ${f.name} to your library.` });
  };

  if (editing) return <PresetEditor saved={editing} onDone={() => setEditingID(null)} onAdjust={() => onAdjust(editing)} />;
  if (managing) return <CategoryManager profileID={profileID} onDone={() => setManaging(false)} />;

  return (
    <Sheet
      open
      onClose={onClose}
      title="Saved Library"
      subtitle="Tap to log one serving to the day shown. Hold for edit, categories or delete."
      footer={<MintButton label="Done" icon="check" onPress={onClose} />}>
      <DayBadge dayKey={dayKey} today={todayKey} />
      <FieldInput label="Search" value={query} onChangeText={setQuery} placeholder="Search saved foods and drinks" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2" keyboardShouldPersistTaps="handled">
        <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label="Food" selected={filter === 'food'} onPress={() => setFilter('food')} />
        <Chip label="Drinks" selected={filter === 'drinks'} onPress={() => setFilter('drinks')} />
        <Chip label="Recent" selected={filter === 'recent'} onPress={() => setFilter('recent')} />
        <Chip label="Common foods" tone="mint" selected={filter === 'common'} onPress={() => setFilter('common')} />
        {cats
          .filter((c) => c.name !== 'Drinks')
          .map((c) => (
            <Chip key={c.id} label={c.name} tone="indigo" selected={filter === c.id} onPress={() => setFilter(c.id)} />
          ))}
        <Chip label="Categories…" tone="mint" selected={false} onPress={() => setManaging(true)} />
      </ScrollView>
      {logged ? (
        <Animated.View key={logged.key} entering={fadeIn} className="flex-row items-center gap-2 rounded-2xl bg-mint/15 px-3 py-2">
          <Icon name="check-circle" size={16} color={Palette.mint} />
          <Text className="flex-1 text-sm text-foreground">{logged.text}</Text>
        </Animated.View>
      ) : null}
      {shown.length === 0 && common.length === 0 ? (
        <Text className="text-sm text-muted">
          {saved.length === 0 ? 'Nothing saved yet. Save a food or drink from any review or entry sheet and it appears here.' : 'No saved items match.'}
        </Text>
      ) : null}
      {shown.length > 0 ? (
        <Card list>
          {shown.map((s) => (
            <ListRow key={s.id} title={s.name} subtitle={summary(s)} onPress={() => log(s)} onLongPress={() => setEditingID(s.id)} />
          ))}
        </Card>
      ) : null}
      {common.length > 0 ? (
        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-wider text-muted">Common foods · one serving</Text>
          <Card list>
            {common.map((f) => (
              <ListRow
                key={f.id}
                title={f.name}
                subtitle={`${Math.round(f.nutrients.calories)} cal · ${Math.round(f.nutrients.protein)}P ${Math.round(f.nutrients.carbs)}C ${Math.round(f.nutrients.fat)}F`}
                onPress={() => logCommon(f)}
                onLongPress={() => saveCommon(f)}
              />
            ))}
          </Card>
          <Text className="text-xs text-dim">Tap to log one serving. Hold to save it to your library.</Text>
        </View>
      ) : null}
    </Sheet>
  );
}

function PresetEditor({ saved, onDone, onAdjust }: { saved: SavedMeal; onDone: () => void; onAdjust: () => void }) {
  const allCats = useNutritionStore((s) => s.categories);
  const renameSaved = useNutritionStore((s) => s.renameSaved);
  const setSavedCategories = useNutritionStore((s) => s.setSavedCategories);
  const deleteSaved = useNutritionStore((s) => s.deleteSaved);
  const [name, setName] = useState(saved.name);
  const cats = (allCats ?? []).filter((c) => c.profileID === saved.profileID).sort((a, b) => a.order - b.order);
  const mine = saved.categoryIDs ?? [];

  const done = () => {
    const n = name.trim();
    if (n && n !== saved.name) renameSaved(saved.id, n);
    onDone();
  };

  const toggle = (id: string) => setSavedCategories(saved.id, mine.includes(id) ? mine.filter((c) => c !== id) : [...mine, id]);

  const remove = () =>
    confirmDelete({
      title: `Delete ${saved.name}?`,
      message: 'It leaves the Saved Library. Anything already logged from it stays as it is.',
      onConfirm: () => {
        deleteSaved(saved.id);
        onDone();
      },
    });

  return (
    <Sheet open onClose={done} title={saved.name} subtitle={summary(saved)} footer={<MintButton label="Done" icon="check" onPress={done} />}>
      <FieldInput label="Name" value={name} onChangeText={setName} />
      <View className="gap-2">
        <Text className="text-xs font-semibold uppercase tracking-wider text-muted">Categories</Text>
        {cats.length === 0 ? (
          <Text className="text-sm text-muted">No categories yet. Add one from Categories… in the library.</Text>
        ) : (
          <View className="flex-row flex-wrap gap-2">
            {cats.map((c) => (
              <Chip key={c.id} label={c.name} tone="indigo" selected={mine.includes(c.id)} onPress={() => toggle(c.id)} />
            ))}
          </View>
        )}
        <Text className="text-xs text-dim">None picked means Uncategorized.</Text>
      </View>
      {saved.drink ? null : <MintButton label="Change serving, then log" icon="tune-variant" variant="ghost" onPress={onAdjust} />}
      <MintButton label="Delete from library" icon="trash-can-outline" variant="ghost" onPress={remove} />
    </Sheet>
  );
}

function CategoryManager({ profileID, onDone }: { profileID: string; onDone: () => void }) {
  const allCats = useNutritionStore((s) => s.categories);
  const allSaved = useNutritionStore((s) => s.saved);
  const addCategory = useNutritionStore((s) => s.addCategory);
  const renameCategory = useNutritionStore((s) => s.renameCategory);
  const deleteCategory = useNutritionStore((s) => s.deleteCategory);
  const moveCategory = useNutritionStore((s) => s.moveCategory);
  const [newCat, setNewCat] = useState('');
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const cats = (allCats ?? []).filter((c) => c.profileID === profileID).sort((a, b) => a.order - b.order);
  const countOf = (id: string) => allSaved.filter((s) => s.categoryIDs?.includes(id)).length;

  const create = () => {
    const n = newCat.trim();
    if (!n) return;
    addCategory(profileID, n);
    setNewCat('');
  };

  const saveRename = () => {
    if (renaming && renaming.name.trim()) renameCategory(renaming.id, renaming.name);
    setRenaming(null);
  };

  return (
    <Sheet open onClose={onDone} title="Categories" subtitle="Group saved foods and drinks your way. The arrows set the order of the library chips." footer={<MintButton label="Done" icon="check" onPress={onDone} />}>
      <View className="flex-row items-end gap-2">
        <FieldInput className="flex-1" label="New category" value={newCat} onChangeText={setNewCat} placeholder="e.g. Breakfasts" />
        <MintButton label="Add" icon="plus" variant="ghost" onPress={create} disabled={!newCat.trim()} />
      </View>
      {renaming ? (
        <View className="flex-row items-end gap-2">
          <FieldInput className="flex-1" label="Rename" value={renaming.name} onChangeText={(name) => setRenaming({ ...renaming, name })} autoFocus />
          <MintButton label="Save" icon="check" variant="ghost" onPress={saveRename} />
        </View>
      ) : null}
      {cats.length === 0 ? (
        <Text className="text-sm text-muted">No categories yet.</Text>
      ) : (
        <Card list>
          {cats.map((c, i) => (
            <ListRow
              key={c.id}
              title={c.name}
              subtitle={`${countOf(c.id)} saved · tap to rename, hold to delete`}
              right={
                <View className="flex-row gap-1">
                  <Pressable accessibilityRole="button" accessibilityLabel={`Move ${c.name} up`} isDisabled={i === 0} onPress={() => moveCategory(c.id, -1)} className="p-2">
                    <Icon name="chevron-up" size={22} color={i === 0 ? Palette.dim : Palette.mint} />
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Move ${c.name} down`} isDisabled={i === cats.length - 1} onPress={() => moveCategory(c.id, 1)} className="p-2">
                    <Icon name="chevron-down" size={22} color={i === cats.length - 1 ? Palette.dim : Palette.mint} />
                  </Pressable>
                </View>
              }
              onPress={() => setRenaming({ id: c.id, name: c.name })}
              onLongPress={() =>
                confirmDelete({
                  title: `Delete the ${c.name} category?`,
                  message: 'Its saved foods and drinks stay in the library, uncategorized.',
                  onConfirm: () => deleteCategory(c.id),
                })
              }
            />
          ))}
        </Card>
      )}
    </Sheet>
  );
}
