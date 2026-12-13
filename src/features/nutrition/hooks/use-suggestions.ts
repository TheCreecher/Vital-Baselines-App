import { useState } from 'react';

import { useNutritionStore, netCarbs } from '@/features/nutrition/store/nutrition-store';
import type { SuggestionCandidate } from '@/features/nutrition/types/cookbook';
import type { Nutrients, Targets } from '@/features/nutrition/types/nutrition';
import { noRoomReason, roomFor, suggest } from '@/features/nutrition/utils/cook/suggest';
import { MACRO_METRICS, MICROS } from '@/features/nutrition/utils/metric-catalog';
import { perServing } from '@/features/nutrition/utils/recipe';

export type SuggestSource = 'all' | 'library' | 'cookbook';

const labelOf = (key: string) => MACRO_METRICS.find((m) => m.key === key)?.label ?? MICROS.find((m) => m.key === key)?.label ?? key;

/** Saved Library food and Cookbook recipes that fit what is left of the day, for one slot. Same records, same list. */
export function useSuggestions(profileID: string, consumed: Nutrients, targets: Targets, slotID: string | undefined) {
  const saved = useNutritionStore((s) => s.saved);
  const recipes = useNutritionStore((s) => s.recipes ?? []);
  const categories = useNutritionStore((s) => s.categories ?? []);
  const meals = useNutritionStore((s) => s.meals);
  const rule = useNutritionStore((s) => s.netCarbRule);
  const [source, setSource] = useState<SuggestSource>('all');
  const [group, setGroup] = useState('all');
  const net = (n: Nutrients) => netCarbs(n, rule);

  const mineMeals = meals.filter((m) => m.profileID === profileID && m.slotID === slotID);
  const usesOf = (name: string) => mineMeals.filter((m) => m.name.toLowerCase() === name.toLowerCase()).length;
  const catName = new Map(categories.filter((c) => c.profileID === profileID).map((c) => [c.id, c.name.toLowerCase()]));

  const fromLibrary: SuggestionCandidate[] = saved
    .filter((s) => s.profileID === profileID && !s.drink)
    .map((s) => ({
      id: s.id,
      source: 'library',
      name: s.name,
      nutrients: s,
      groups: (s.categoryIDs ?? []).map((c) => catName.get(c)).filter((c): c is string => !!c),
      slotUses: usesOf(s.name),
    }));
  const fromCookbook: SuggestionCandidate[] = recipes
    .filter((r) => r.profileID === profileID)
    .map((r) => ({
      id: r.id,
      source: 'cookbook',
      name: r.name,
      nutrients: perServing(r),
      groups: [r.category, ...(r.tags ?? [])].filter((g): g is string => !!g).map((g) => g.toLowerCase()),
      slotUses: usesOf(r.name),
    }));
  const candidates = [...fromLibrary, ...fromCookbook];

  const groups = [...new Set(candidates.filter((c) => source === 'all' || c.source === source).flatMap((c) => c.groups))].sort();
  const room = roomFor(consumed, targets, net);
  const blocked = noRoomReason(room);
  const list = blocked ? [] : suggest(candidates, room, { netCarbs: net, group: groups.includes(group) ? group : 'all', source, limit: 20, labelOf });

  return {
    list,
    blocked,
    room,
    groups,
    group: groups.includes(group) ? group : 'all',
    setGroup,
    source,
    setSource,
    candidateCount: candidates.length,
    savedByID: (id: string) => saved.find((s) => s.id === id),
    recipeByID: (id: string) => recipes.find((r) => r.id === id),
  };
}
