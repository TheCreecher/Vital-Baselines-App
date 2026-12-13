import { useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { Icon, IconBadge } from '@/components/icon-badge';
import { ListRow } from '@/components/list-row';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { profileEntries, useLogStore } from '@/features/log/store/log-store';
import { sectionByID } from '@/features/log/utils/catalog';
import { entrySummary, HydrationSheet } from '@/features/nutrition/components/hydration-card';
import { HydrationEditSheet } from '@/features/nutrition/components/hydration-edit-sheet';
import { DrinkSheet } from '@/features/nutrition/components/drink-sheet';
import { DrinkTargetSheet } from '@/features/nutrition/components/drink-target-sheet';
import { DrinksHelpNotice, DrinksHelpSheet } from '@/features/nutrition/components/drinks-help';
import { PasteReviewSheet } from '@/features/nutrition/components/paste-review-sheet';
import { PasteSheet } from '@/features/nutrition/components/paste-sheet';
import { WaterGauge } from '@/features/nutrition/components/water-gauge';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { useNutritionUIStore } from '@/features/nutrition/store/nutrition-ui-store';
import type { LogEntry } from '@/features/log/types/log';
import type { Meal, RecipeIngredient, SavedMeal } from '@/features/nutrition/types/nutrition';
import { drinkDay, drinksOn, waterTargetOz } from '@/features/nutrition/utils/drink-day';
import { kindDef } from '@/features/nutrition/utils/drinks';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { confirmDelete } from '@/lib/confirm';
import { dayKey, fmtDate, fmtTime } from '@/lib/dates';
import { trimNumber, unitSpec } from '@/lib/units';

const HYDRATION_KEYS = (sectionByID('hydration')?.fields ?? []).map((f) => f.key);

type Panel = 'log' | 'paste' | 'help' | 'target' | 'fluids' | null;

type DrinksTrackerCardProps = {
  day: Date;
  isToday: boolean;
  /** When a drink logged "now" on the chosen day happened. */
  defaultAt: Date;
  savedDrinks: SavedMeal[];
  recentDrinks: Meal[];
  onAddToRecipe: (ingredients: RecipeIngredient[]) => void;
};

/** Every drink, neutrally: total fluid across all of them and the water-based part against its target. */
export function DrinksTrackerCard({ day, isToday, defaultAt, savedDrinks, recentDrinks, onAddToRecipe }: DrinksTrackerCardProps) {
  const profile = useActiveProfile();
  const meals = useNutritionStore((s) => s.meals);
  const targets = useNutritionStore((s) => s.targets[profile.id]);
  const helpHidden = useNutritionStore((s) => s.drinksHelpHidden);
  const deleteSaved = useNutritionStore((s) => s.deleteSaved);
  const allEntries = useLogStore((s) => s.entries);
  const openScan = useNutritionUIStore((s) => s.openScan);
  const [panel, setPanel] = useState<Panel>(null);
  const [editing, setEditing] = useState<Meal | null>(null);
  const [editingEntry, setEditingEntry] = useState<LogEntry | null>(null);
  const [pasted, setPasted] = useState('');
  const [reviewing, setReviewing] = useState<string | null>(null);
  const close = () => setPanel(null);

  const key = dayKey(day);
  const entries = profileEntries(allEntries, profile.id);
  const totals = drinkDay(meals, entries, profile.id, key);
  const list = drinksOn(meals, profile.id, key);
  const legacy = entries
    .filter((e) => dayKey(e.measuredAt) === key && HYDRATION_KEYS.some((k) => e.values[k] !== undefined))
    .sort((a, b) => b.measuredAt.localeCompare(a.measuredAt));
  const target = waterTargetOz(targets);
  const spec = unitSpec('fluid', undefined, profile.units);
  const show = (oz: number) => `${trimNumber(spec.toDisplay(oz), spec.digits)} ${spec.label}`;
  const caffeine = list.reduce((s, m) => s + (m.micros.caffeine ?? 0), 0);
  const sugars = list.reduce((s, m) => s + (m.micros.total_sugar ?? 0), 0);
  const kcal = list.reduce((s, m) => s + m.calories, 0);

  const removeSaved = (s: SavedMeal) =>
    confirmDelete({ title: `Delete the ${s.name} preset?`, message: 'Drinks already logged stay as they are.', onConfirm: () => deleteSaved(s.id) });

  return (
    <Card compact className="gap-3 px-3">
      <View className="flex-row items-center gap-2.5">
        <IconBadge icon="cup-water" tint="sky" />
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-semibold text-foreground">Drinks Tracker</Text>
          <Text className="text-xs text-muted">{isToday ? 'Today' : fmtDate(day)} · every drink, recorded on this phone</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="How text, scan and upload work" onPress={() => setPanel('help')} className="h-9 w-9 items-center justify-center rounded-full bg-inset">
          <Icon name="information-outline" size={18} color={Palette.lavender} />
        </Pressable>
      </View>

      {helpHidden ? null : <DrinksHelpNotice onMore={() => setPanel('help')} />}

      <WaterGauge ratio={target > 0 ? totals.waterOz / target : 0} water={show(totals.waterOz)} target={show(target)} total={show(totals.totalOz)} count={totals.count} />
      <View className="flex-row flex-wrap items-center gap-2">
        <Chip label={`Target ${show(target)} · Edit`} tone="indigo" selected={false} onPress={() => setPanel('target')} />
        {list.length > 0 ? (
          <Text className="flex-1 text-xs text-muted">
            {Math.round(kcal)} cal · {trimNumber(sugars, 1)} g sugars{caffeine > 0 ? ` · ${Math.round(caffeine)} mg caffeine` : ''}
          </Text>
        ) : null}
      </View>

      {list.length === 0 && legacy.length === 0 ? (
        <Text className="text-sm text-muted">No drinks recorded {isToday ? 'today' : 'on this day'} yet.</Text>
      ) : null}
      {list.length > 0 ? (
        <View className="gap-0.5">
          <Text className="text-xs font-semibold uppercase tracking-wider text-lavender">Drinks</Text>
          {list.map((m) => (
            <ListRow
              key={m.id}
              title={m.name}
              subtitle={`${fmtTime(m.eatenAt)} · ${show(m.drink?.volumeOz ?? 0)} · ${m.drink ? kindDef(m.drink.kind).label : 'Drink'} · ${Math.round(m.calories)} cal`}
              onPress={() => setEditing(m)}
            />
          ))}
        </View>
      ) : null}
      {legacy.length > 0 ? (
        <View className="gap-0.5">
          <Text className="text-xs font-semibold uppercase tracking-wider text-lavender">Fluids and electrolytes entries</Text>
          {legacy.map((e) => (
            <ListRow key={e.id} title={entrySummary(e, spec)} subtitle={`${fmtTime(e.measuredAt)} · Tap to edit`} onPress={() => setEditingEntry(e)} />
          ))}
        </View>
      ) : null}

      {savedDrinks.length > 0 ? (
        <View className="gap-1.5">
          <Text className="text-xs font-semibold uppercase tracking-wider text-lavender">Saved drinks</Text>
          <View className="flex-row flex-wrap gap-2">
            {savedDrinks.map((s) => (
              <Chip key={s.id} label={s.name} tone="violet" selected={false} onPress={() => setPanel('log')} onLongPress={() => removeSaved(s)} />
            ))}
          </View>
          <Text className="text-xs text-dim">Tap to log from a preset, hold to delete it.</Text>
        </View>
      ) : null}

      <View className="flex-row gap-2">
        <MintButton label="Log a drink" icon="plus" variant="indigo" onPress={() => setPanel('log')} className="flex-1" />
        <MintButton label="Paste drinks" icon="text-box-plus-outline" variant="ghost" onPress={() => setPanel('paste')} className="flex-1" />
      </View>
      <View className="flex-row gap-2">
        <MintButton
          label="Scan label"
          icon="camera-outline"
          variant="ghost"
          onPress={() => openScan({ mode: 'drink', profileID: profile.id, defaultAt })}
          className="flex-1"
        />
        <MintButton label="Electrolytes" sublabel="Supplements" icon="flask-outline" variant="ghost" onPress={() => setPanel('fluids')} className="flex-1" />
      </View>

      <DrinkSheet
        open={panel === 'log' || editing !== null}
        onClose={() => {
          setEditing(null);
          close();
        }}
        profileID={profile.id}
        meal={editing ?? undefined}
        defaultAt={defaultAt}
        savedDrinks={savedDrinks}
        recentDrinks={recentDrinks}
      />
      <PasteSheet
        open={panel === 'paste'}
        variant="drinks"
        initial={pasted}
        onClose={close}
        onRead={(t) => {
          setPasted(t);
          setPanel(null);
          setReviewing(t);
        }}
      />
      <PasteReviewSheet
        text={reviewing}
        source="paste"
        mode="drink"
        onClose={() => {
          setReviewing(null);
          setPasted('');
        }}
        onBack={() => {
          setReviewing(null);
          setPanel('paste');
        }}
        profileID={profile.id}
        slots={[]}
        defaultAt={defaultAt}
        onAddToRecipe={onAddToRecipe}
      />
      <DrinksHelpSheet open={panel === 'help'} onClose={close} />
      <DrinkTargetSheet open={panel === 'target'} onClose={close} />
      {panel === 'fluids' ? <HydrationSheet onClose={close} /> : null}
      {editingEntry ? <HydrationEditSheet entry={editingEntry} onClose={() => setEditingEntry(null)} /> : null}
    </Card>
  );
}
