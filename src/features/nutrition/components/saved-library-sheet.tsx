import { useState } from 'react';
import { Keyboard, ScrollView, Text, View } from 'react-native';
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
import {
  ALL_FOOD_LIBRARY,
  LIBRARY_GROUPS,
  filterByChain,
  filterByConfidence,
  filterByGroup,
  listChains,
  recipesForProfile,
  searchFoodLibrary,
  type FoodLibraryItem,
  type LibraryGroup,
  type SourceConfidence,
} from '@/features/nutrition/data';
import { CeilingPreview } from '@/features/nutrition/components/ceiling-preview';
import { ServingMultiplier } from '@/features/nutrition/components/serving-multiplier';
import { ServingSummary } from '@/features/nutrition/components/serving-summary';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { DrinkInfo, DrinkKind, LibraryFilter, Recipe, SavedMeal } from '@/features/nutrition/types/nutrition';
import { guessKind, kindDef, parseVolumeOz } from '@/features/nutrition/utils/drinks';
import { logPreset } from '@/features/nutrition/utils/log-preset';
import { perServing } from '@/features/nutrition/utils/recipe';
import { scaleNutrients } from '@/features/nutrition/utils/scale';
import { cn } from '@/lib/cn';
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
const LIBRARY_PAGE = 60;

const CONFIDENCE_LABELS: Record<SourceConfidence, string> = {
  verified: 'Verified',
  'needs-review': 'Needs review',
  'caffeine-override': 'Caffeine override',
  'bug-flagged': 'Bug flagged',
};

const CONFIDENCE_STYLES: Record<SourceConfidence, { bg: string; text: string }> = {
  verified: { bg: 'bg-mint/15', text: 'text-mint' },
  'needs-review': { bg: 'bg-amber/15', text: 'text-amber' },
  'caffeine-override': { bg: 'bg-sky/15', text: 'text-sky' },
  'bug-flagged': { bg: 'bg-rose/15', text: 'text-rose' },
};

const CONFIDENCE_OPTIONS: { id: SourceConfidence | 'all'; label: string }[] = [
  { id: 'all', label: 'All confidence' },
  { id: 'verified', label: 'Verified' },
  { id: 'needs-review', label: 'Needs review' },
  { id: 'caffeine-override', label: 'Caffeine override' },
  { id: 'bug-flagged', label: 'Bug flagged' },
];

export function SavedLibrarySheet(props: SavedLibrarySheetProps) {
  if (!props.open) return null;
  return <Library {...props} />;
}

const summary = (s: SavedMeal) =>
  s.drink
    ? `${trimNumber(s.drink.volumeOz, 1)} fl oz · ${Math.round(s.calories)} cal`
    : `${Math.round(s.calories)} cal · ${Math.round(s.protein)}P ${Math.round(s.carbs)}C ${Math.round(s.fat)}F`;

function drinkKindFor(f: FoodLibraryItem): DrinkKind {
  const name = f.name;
  if (/root beer/i.test(name)) return 'soda';
  if (/tonic/i.test(name) && /juice/i.test(name)) return 'juice';
  if (/coffee|roast|latte|macchiato|cappuccino|mocha|frapp|espresso|americano|cold brew|iced capp|hot chocolate|hot tea|chai|matcha/i.test(name)) return 'coffee_tea';
  if (/refresher/i.test(name)) return 'juice';
  if (/shake|frosty|smoothie/i.test(name)) return 'other';
  if (/hi-c|orange lavaburst|fruit punch|lemonade|limeade/i.test(name)) return 'juice';
  if (f.section === 'DRINKS' && /cola|coke|sprite|dr\.? pepper|root beer|hi-c|vanilla swirl/i.test(name)) return 'soda';
  return guessKind(name);
}

function drinkFor(f: FoodLibraryItem): DrinkInfo | undefined {
  if (!f.isDrink) return undefined;
  const kind = drinkKindFor(f);
  const volumeOz = f.volumeFlOz ?? parseVolumeOz(f.servingLabel ?? '') ?? parseVolumeOz(f.name) ?? 0;
  return { kind, volumeOz, waterBased: kindDef(kind).waterBased };
}

function savedFromItem(f: FoodLibraryItem, profileID: string): SavedMeal {
  const drink = drinkFor(f);
  return { ...f.nutrients, id: f.id, profileID, name: f.name, ...(drink ? { drink } : {}) };
}

function librarySubtitle(f: FoodLibraryItem): string {
  const size = f.isDrink && f.volumeFlOz ? `${trimNumber(f.volumeFlOz, 1)} fl oz` : null;
  const head = [f.chain, f.servingLabel ?? size].filter((x): x is string => !!x).join(' · ');
  const macros = `${Math.round(f.nutrients.calories)} cal · ${Math.round(f.nutrients.protein)}P ${Math.round(f.nutrients.carbs)}C ${Math.round(f.nutrients.fat)}F`;
  return [head, macros, f.caffeineEstimated ? 'Converted / estimated' : null].filter((x): x is string => !!x).join(' · ');
}

function ConfidenceBadge({ confidence }: { confidence?: SourceConfidence }) {
  if (!confidence) return null;
  const style = CONFIDENCE_STYLES[confidence];
  return (
    <View className={cn('rounded-full px-2 py-0.5', style.bg)}>
      <Text className={cn('text-xs font-semibold', style.text)}>{CONFIDENCE_LABELS[confidence]}</Text>
    </View>
  );
}

function Library({ onClose, profileID, initialFilter = 'all', dayKey, todayKey, slotID, slotName, foodAt, drinkAt, onAdjust }: SavedLibrarySheetProps) {
  const allSaved = useNutritionStore((s) => s.saved);
  const allCats = useNutritionStore((s) => s.categories);
  const allRecipes = useNutritionStore((s) => s.recipes ?? []);
  const [filter, setFilter] = useState<LibraryFilter>(initialFilter);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<LibraryGroup | 'all'>('all');
  const [confidence, setConfidence] = useState<SourceConfidence | 'all'>('all');
  const [chain, setChain] = useState('all');
  const [showAll, setShowAll] = useState(false);
  const [editingID, setEditingID] = useState<string | null>(null);
  const [managing, setManaging] = useState(false);
  const [logging, setLogging] = useState<FoodLibraryItem | null>(null);
  const [loggingRecipe, setLoggingRecipe] = useState<Recipe | null>(null);
  const [logged, setLogged] = useState<{ key: number; text: string } | null>(null);

  const saved = allSaved.filter((s) => s.profileID === profileID);
  const cats = (allCats ?? []).filter((c) => c.profileID === profileID).sort((a, b) => a.order - b.order);
  const recipes = recipesForProfile(allRecipes, profileID);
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
      return s.categoryIDs?.includes(filter) ?? false;
    })
    .filter((s) => (q ? s.name.toLowerCase().includes(q) : true))
    .sort((a, b) => (filter === 'recent' ? (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '') : a.name.localeCompare(b.name)));

  const groupItems = group === 'recipes' ? [] : group === 'all' ? ALL_FOOD_LIBRARY : filterByGroup(ALL_FOOD_LIBRARY, group);
  const chains = listChains(groupItems);
  const libraryItems = searchFoodLibrary(filterByConfidence(filterByChain(groupItems, chain), confidence), query);
  const visibleLibrary = showAll ? libraryItems : libraryItems.slice(0, LIBRARY_PAGE);
  const shownRecipes = recipes.filter((r) => {
    if (!q) return true;
    const hay = [r.name, r.category ?? '', ...(r.tags ?? [])].join(' ').toLowerCase();
    return q.split(/\s+/).every((token) => hay.includes(token));
  });
  const editing = saved.find((s) => s.id === editingID) ?? null;

  const pickGroup = (next: LibraryGroup | 'all') => {
    setGroup(next);
    setChain('all');
    setShowAll(false);
  };

  const pickConfidence = (next: SourceConfidence | 'all') => {
    setConfidence(next);
    setShowAll(false);
  };

  const pickChain = (next: string) => {
    setChain(next);
    setShowAll(false);
  };

  const log = (s: SavedMeal) => {
    Keyboard.dismiss();
    logPreset(s, slotID, s.drink ? drinkAt() : foodAt());
    Presets.System.notificationSuccess();
    const where = s.drink ? 'the Drinks Tracker' : (slotName ?? 'the day');
    setLogged({ key: Date.now(), text: `Logged ${s.name} to ${where}.` });
  };

  const saveCommon = (f: FoodLibraryItem) => {
    Keyboard.dismiss();
    const drink = drinkFor(f);
    useNutritionStore.getState().addSaved({ ...f.nutrients, profileID, name: f.name, ...(drink ? { drink } : {}) }, 'keep');
    Presets.System.notificationSuccess();
    setLogged({ key: Date.now(), text: `Saved ${f.name} to your library.` });
  };

  const onLogged = (text: string) => {
    setLogging(null);
    setLoggingRecipe(null);
    setLogged({ key: Date.now(), text });
  };

  if (editing) return <PresetEditor saved={editing} onDone={() => setEditingID(null)} onAdjust={() => onAdjust(editing)} />;
  if (managing) return <CategoryManager profileID={profileID} onDone={() => setManaging(false)} />;
  if (logging) {
    return (
      <FoodLogSheet
        item={logging}
        profileID={profileID}
        slotID={slotID}
        slotName={slotName}
        foodAt={foodAt}
        drinkAt={drinkAt}
        onClose={() => setLogging(null)}
        onLogged={onLogged}
        onSave={(f) => {
          saveCommon(f);
          setLogging(null);
        }}
      />
    );
  }
  if (loggingRecipe) {
    return (
      <RecipeLogSheet
        recipe={loggingRecipe}
        slotID={slotID}
        slotName={slotName}
        foodAt={foodAt}
        onClose={() => setLoggingRecipe(null)}
        onLogged={onLogged}
      />
    );
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title="Saved Library"
      subtitle="Tap a saved item to log one serving. Hold to edit. Browse the Food Library below for built-in foods and drinks."
      footer={<MintButton label="Done" icon="check" onPress={onClose} />}>
      <DayBadge dayKey={dayKey} today={todayKey} />
      <FieldInput
        label="Search"
        value={query}
        onChangeText={(t) => {
          setQuery(t);
          setShowAll(false);
        }}
        placeholder="Search saved items, foods, chains or variants"
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2" keyboardShouldPersistTaps="handled">
        <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label="Food" selected={filter === 'food'} onPress={() => setFilter('food')} />
        <Chip label="Drinks" selected={filter === 'drinks'} onPress={() => setFilter('drinks')} />
        <Chip label="Recent" selected={filter === 'recent'} onPress={() => setFilter('recent')} />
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
      {shown.length > 0 ? (
        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-wider text-muted">Saved items</Text>
          <Card list>
            {shown.map((s) => (
              <ListRow key={s.id} title={s.name} subtitle={summary(s)} onPress={() => log(s)} onLongPress={() => setEditingID(s.id)} />
            ))}
          </Card>
        </View>
      ) : null}
      {saved.length === 0 ? (
        <Text className="text-sm text-muted">
          Nothing saved yet. Save a food or drink from any review or entry sheet, or hold a Food Library item below to save it here.
        </Text>
      ) : null}
      {saved.length > 0 && shown.length === 0 ? <Text className="text-sm text-muted">No saved items match.</Text> : null}

      <View className="gap-2">
        <Text className="text-xs font-semibold uppercase tracking-wider text-muted">Food Library</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2" keyboardShouldPersistTaps="handled">
          <Chip label="All" tone="mint" selected={group === 'all'} onPress={() => pickGroup('all')} />
          {LIBRARY_GROUPS.map((g) => (
            <Chip key={g.id} label={g.label} tone="mint" selected={group === g.id} onPress={() => pickGroup(g.id)} />
          ))}
        </ScrollView>
        {group !== 'recipes' ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2" keyboardShouldPersistTaps="handled">
            {CONFIDENCE_OPTIONS.map((c) => (
              <Chip key={c.id} label={c.label} selected={confidence === c.id} onPress={() => pickConfidence(c.id)} />
            ))}
          </ScrollView>
        ) : null}
        {group !== 'recipes' && chains.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2" keyboardShouldPersistTaps="handled">
            <Chip label="All chains" tone="indigo" selected={chain === 'all'} onPress={() => pickChain('all')} />
            {chains.map((c) => (
              <Chip key={c} label={c} tone="indigo" selected={chain === c} onPress={() => pickChain(c)} />
            ))}
          </ScrollView>
        ) : null}

        {group === 'recipes' ? (
          shownRecipes.length === 0 ? (
            <Text className="text-sm text-muted">
              {recipes.length === 0 ? 'No recipes yet. Add one in the Cookbook and it appears here.' : 'No recipes match.'}
            </Text>
          ) : (
            <Card list>
              {shownRecipes.map((r) => (
                <ListRow
                  key={r.id}
                  title={r.name}
                  subtitle={`${trimNumber(r.servings, 2)} ${r.servings === 1 ? 'serving' : 'servings'} · ${Math.round(perServing(r).calories)} cal per serving`}
                  onPress={() => setLoggingRecipe(r)}
                />
              ))}
            </Card>
          )
        ) : libraryItems.length === 0 ? (
          <Text className="text-sm text-muted">
            {group === 'energy-drinks' || group === 'supplements'
              ? 'No built-in items in this group yet.'
              : query.trim()
                ? 'No Food Library items match.'
                : 'No items in this group.'}
          </Text>
        ) : (
          <>
            <Card list>
              {visibleLibrary.map((f) => (
                <ListRow
                  key={f.id}
                  title={f.name}
                  subtitle={librarySubtitle(f)}
                  right={<ConfidenceBadge confidence={f.sourceConfidence} />}
                  onPress={() => setLogging(f)}
                  onLongPress={() => saveCommon(f)}
                />
              ))}
            </Card>
            {libraryItems.length > LIBRARY_PAGE && !showAll ? (
              <MintButton label={`Show all ${libraryItems.length}`} icon="chevron-down" variant="ghost" onPress={() => setShowAll(true)} />
            ) : null}
            <Text className="text-xs text-dim">Tap for servings and a ceiling preview. Hold to save it to your library.</Text>
          </>
        )}
      </View>
    </Sheet>
  );
}

type FoodLogSheetProps = {
  item: FoodLibraryItem;
  profileID: string;
  slotID?: string;
  slotName?: string;
  foodAt: () => Date;
  drinkAt: () => Date;
  onClose: () => void;
  onLogged: (text: string) => void;
  onSave: (f: FoodLibraryItem) => void;
};

function FoodLogSheet({ item, profileID, slotID, slotName, foodAt, drinkAt, onClose, onLogged, onSave }: FoodLogSheetProps) {
  const [by, setBy] = useState(1);
  const drink = drinkFor(item);
  const at = drink ? drinkAt() : foodAt();
  const total = scaleNutrients(item.nutrients, by);
  const saved = savedFromItem(item, profileID);

  const log = () => {
    Keyboard.dismiss();
    logPreset(saved, slotID, at, by);
    Presets.System.notificationSuccess();
    onLogged(`Logged ${item.name} to ${drink ? 'the Drinks Tracker' : (slotName ?? 'the day')}.`);
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={item.name}
      subtitle={[item.chain, item.servingLabel].filter((x): x is string => !!x).join(' · ') || item.category}
      footer={<MintButton label={`Log ${trimNumber(by, 2)} serving${by === 1 ? '' : 's'}`} icon="check" onPress={log} disabled={by <= 0} />}>
      <View className="flex-row flex-wrap items-center gap-2">
        <ConfidenceBadge confidence={item.sourceConfidence} />
        {item.caffeineEstimated ? (
          <View className="rounded-full bg-amber/15 px-2 py-0.5">
            <Text className="text-xs font-semibold text-amber">Converted / estimated</Text>
          </View>
        ) : null}
      </View>
      {item.notes ? <Text className="text-xs text-muted">{item.notes}</Text> : null}
      <ServingMultiplier serving={{ label: item.servingLabel }} value={by} onChange={setBy} label="Servings" />
      <ServingSummary n={total} />
      <CeilingPreview profileID={profileID} draft={total} at={at} />
      <Text className="text-xs text-muted">
        {drink
          ? `Goes to the Drinks Tracker · ${trimNumber(drink.volumeOz * by, 1)} fl oz`
          : `Goes to ${slotName ?? 'the day'}.`}
      </Text>
      <MintButton
        label="Save to library"
        icon="bookmark-outline"
        variant="ghost"
        onPress={() => {
          Keyboard.dismiss();
          onSave(item);
        }}
      />
    </Sheet>
  );
}

type RecipeLogSheetProps = {
  recipe: Recipe;
  slotID?: string;
  slotName?: string;
  foodAt: () => Date;
  onClose: () => void;
  onLogged: (text: string) => void;
};

function RecipeLogSheet({ recipe, slotID, slotName, foodAt, onClose, onLogged }: RecipeLogSheetProps) {
  const [by, setBy] = useState(1);
  const base = perServing(recipe);
  const total = scaleNutrients(base, by);
  const at = foodAt();

  const log = () => {
    Keyboard.dismiss();
    logPreset({ ...base, id: recipe.id, profileID: recipe.profileID, name: recipe.name }, slotID, at, by, 'recipe');
    Presets.System.notificationSuccess();
    onLogged(`Logged ${recipe.name} to ${slotName ?? 'the day'}.`);
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={recipe.name}
      subtitle={`${trimNumber(recipe.servings, 2)} ${recipe.servings === 1 ? 'serving' : 'servings'} · ${Math.round(base.calories)} cal per serving`}
      footer={<MintButton label={`Log ${trimNumber(by, 2)} serving${by === 1 ? '' : 's'}`} icon="check" onPress={log} disabled={by <= 0} />}>
      <ServingMultiplier serving={{ label: '1 serving' }} value={by} onChange={setBy} label="Servings eaten" />
      <ServingSummary n={total} />
      <CeilingPreview profileID={recipe.profileID} draft={total} at={at} />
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
    Keyboard.dismiss();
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
