import { useState } from 'react';
import { Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { MintButton } from '@/components/mint-button';
import { Segmented } from '@/components/segmented';
import { Sheet } from '@/components/sheet';
import { timeOnDay } from '@/features/nutrition/hooks/use-nutrition-screen';
import { useSuggestions, type SuggestSource } from '@/features/nutrition/hooks/use-suggestions';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Suggestion } from '@/features/nutrition/types/cookbook';
import type { MealSlot, Nutrients, Targets } from '@/features/nutrition/types/nutrition';
import { logPreset } from '@/features/nutrition/utils/log-preset';
import { perServing } from '@/features/nutrition/utils/recipe';
import { addDays, dayKey, fmtShort } from '@/lib/dates';

type SuggestionsSheetProps = {
  open: boolean;
  onClose: () => void;
  profileID: string;
  day: Date;
  dayLabel: string;
  total: Nutrients;
  targets: Targets;
  slots: MealSlot[];
  slotID: string | undefined;
};

const SOURCES: readonly SuggestSource[] = ['all', 'library', 'cookbook'];

/** Saved Library food and Cookbook recipes ranked by the room left against the person's own targets. No AI. */
export function SuggestionsSheet(props: SuggestionsSheetProps) {
  if (!props.open) return null;
  return <Body {...props} />;
}

function Body({ onClose, profileID, day, dayLabel, total, targets, slots, slotID: initialSlot }: SuggestionsSheetProps) {
  const [slotID, setSlotID] = useState(initialSlot ?? slots[0]?.id);
  const [note, setNote] = useState('');
  const addMeal = useNutritionStore((s) => s.addMeal);
  const addPlan = useNutritionStore((s) => s.addPlan);
  const s = useSuggestions(profileID, total, targets, slotID);
  const slot = slots.find((x) => x.id === slotID);
  const tomorrow = addDays(new Date(), 1);

  const log = (sg: Suggestion) => {
    const at = timeOnDay(day, slot);
    const c = sg.candidate;
    if (c.source === 'library') {
      const saved = s.savedByID(c.id);
      if (!saved) return;
      logPreset(saved, slotID, at);
    } else {
      const recipe = s.recipeByID(c.id);
      if (!recipe) return;
      const base = perServing(recipe);
      const now = new Date().toISOString();
      addMeal({ ...base, micros: { ...base.micros }, profileID, slotID: slotID ?? '', name: recipe.name, eatenAt: at.toISOString(), source: 'recipe', serving: { label: 'serving', multiplier: 1, base }, createdAt: now, updatedAt: now });
    }
    Presets.System.notificationSuccess();
    setNote(`${c.name} logged to ${slot?.name ?? 'the meal'} ${dayLabel}.`);
  };

  const plan = (sg: Suggestion) => {
    const c = sg.candidate;
    addPlan({
      profileID,
      date: dayKey(tomorrow),
      slotID: slotID ?? '',
      name: c.name,
      sourceKind: c.source === 'cookbook' ? 'recipe' : 'preset',
      recipeID: c.source === 'cookbook' ? c.id : undefined,
      savedID: c.source === 'library' ? c.id : undefined,
      servings: 1,
      nutrients: c.nutrients,
    });
    Presets.System.notificationSuccess();
    setNote(`${c.name} added to the planner for ${fmtShort(tomorrow)}, ${slot?.name ?? 'first slot'}.`);
  };

  return (
    <Sheet open onClose={onClose} title="What fits" subtitle={`From your Saved Library and Cookbook, against your own targets for ${dayLabel}. Sorted on this phone; no AI.`}>
      <View className="flex-row flex-wrap gap-2">
        {slots.map((x) => (
          <Chip key={x.id} label={x.name} tone="indigo" selected={x.id === slotID} onPress={() => setSlotID(x.id)} />
        ))}
      </View>
      <Segmented values={SOURCES} value={s.source} onChange={s.setSource} labels={['All', 'Saved Library', 'Cookbook']} />
      {s.groups.length > 0 ? (
        <View className="flex-row flex-wrap gap-2">
          <Chip label="Any category" tone="mint" selected={s.group === 'all'} onPress={() => s.setGroup('all')} />
          {s.groups.map((g) => (
            <Chip key={g} label={g} tone="mint" selected={s.group === g} onPress={() => s.setGroup(g)} />
          ))}
        </View>
      ) : null}
      {note !== '' ? <Text className="text-sm text-accent">{note}</Text> : null}
      {s.blocked ? <Text className="text-sm text-muted">{s.blocked} Nothing is listed until there is room.</Text> : null}
      {!s.blocked && s.candidateCount === 0 ? <Text className="text-sm text-muted">Save foods to the library or add recipes to the Cookbook, and the ones that fit show here.</Text> : null}
      {!s.blocked && s.candidateCount > 0 && s.list.length === 0 ? <Text className="text-sm text-muted">Nothing saved fits the room left with these filters.</Text> : null}
      {s.list.map((sg) => (
        <Card key={`${sg.candidate.source}-${sg.candidate.id}`} className="gap-3">
          <View className="gap-1">
            <Text className="text-base font-semibold text-foreground">{sg.candidate.name}</Text>
            <Text className="text-xs text-accent">{sg.reason}</Text>
            <Text className="text-xs text-muted">
              {sg.candidate.source === 'cookbook' ? 'Cookbook · 1 serving' : 'Saved Library'} · {sg.detail}
            </Text>
          </View>
          <View className="flex-row gap-2">
            <MintButton className="flex-1" label="Log" icon="plus" onPress={() => log(sg)} />
            <MintButton className="flex-1" label="Plan tomorrow" icon="calendar-plus" variant="ghost" onPress={() => plan(sg)} />
          </View>
        </Card>
      ))}
      <Text className="text-xs text-dim">This list only sorts your own saved records by the numbers you set. It is not dietary advice.</Text>
    </Sheet>
  );
}
