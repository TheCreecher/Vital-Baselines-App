import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { IconBadge } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { FieldRow } from '@/features/log/components/field-row';
import { SaveEntryButton } from '@/features/log/components/save-entry-button';
import { latestEntryWith, profileEntries, useDraft, useLogStore } from '@/features/log/store/log-store';
import type { FieldDef } from '@/features/log/types/log';
import { sectionByID } from '@/features/log/utils/catalog';
import { dayNaK, dayTotals, FLUIDS_KEY } from '@/features/log/utils/day-totals';
import { latestMealAt, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { useToday } from '@/hooks/use-today';
import { trimNumber, unitSpec } from '@/lib/units';

const FIELDS: FieldDef[] = sectionByID('hydration')?.fields ?? [];
const ELECTROLYTES = ['sodium', 'potassium', 'magnesium', 'calcium'];

/** Today's fluids and the electrolytes added from drinks and supplements, with a sheet to log more. */
export function HydrationCard() {
  const profile = useActiveProfile();
  const allEntries = useLogStore((s) => s.entries);
  const today = useToday();
  const [open, setOpen] = useState(false);
  const entries = profileEntries(allEntries, profile.id);
  // Saved values only: anything still being typed shows once it is saved.
  const totals = dayTotals(entries, {}, profile.id, FIELDS, today);
  const fluidSpec = unitSpec('fluid', undefined, profile.units);
  const fluid = totals.combined[FLUIDS_KEY];
  const naK = dayNaK(totals);
  const shown = ELECTROLYTES.filter((k) => typeof totals.combined[k] === 'number');

  return (
    <Card compact className="gap-3 px-3">
      <View className="flex-row items-center gap-2.5">
        <IconBadge icon="water" tint="mint" />
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-semibold text-foreground">Hydration</Text>
          <Text className="text-xs text-muted">Today, from saved entries</Text>
        </View>
      </View>
      <View className="flex-row items-baseline gap-1.5">
        <Text className="text-2xl font-bold text-foreground">{typeof fluid === 'number' ? trimNumber(fluidSpec.toDisplay(fluid), fluidSpec.digits) : '—'}</Text>
        <Text className="text-sm text-muted">{fluidSpec.label} fluids</Text>
      </View>
      <View className="gap-1.5">
        <Text className="text-xs font-semibold uppercase tracking-wider text-lavender">Electrolytes added (drinks and supplements)</Text>
        {shown.length === 0 ? <Text className="text-sm text-muted">None logged today.</Text> : null}
        {shown.map((k) => {
          const f = FIELDS.find((x) => x.key === k);
          const v = totals.combined[k];
          return (
            <View key={k} className="flex-row items-center justify-between">
              <Text className="text-sm text-foreground">{f?.label ?? k}</Text>
              <Text className="text-sm text-muted">{typeof v === 'number' ? `${trimNumber(v, 0)} mg` : '—'}</Text>
            </View>
          );
        })}
        {naK !== undefined ? (
          <View className="flex-row items-center justify-between">
            <Text className="text-sm text-foreground">Sodium : potassium</Text>
            <Text className="text-sm text-muted">{trimNumber(naK, 2)}</Text>
          </View>
        ) : null}
      </View>
      <MintButton label="Log hydration" icon="cup-water" variant="indigo" onPress={() => setOpen(true)} />
      {open ? <HydrationSheet onClose={() => setOpen(false)} /> : null}
    </Card>
  );
}

function HydrationSheet({ onClose }: { onClose: () => void }) {
  const profile = useActiveProfile();
  const draft = useDraft(profile.id);
  const allEntries = useLogStore((s) => s.entries);
  const setDraftValue = useLogStore((s) => s.setDraftValue);
  const saveDraft = useLogStore((s) => s.saveDraft);
  const meals = useNutritionStore((s) => s.meals);
  const [more, setMore] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);
  const entries = profileEntries(allEntries, profile.id);
  const core = FIELDS.filter((f) => f.tier === 'core');
  const extra = FIELDS.filter((f) => f.tier !== 'core');
  const shown = more ? FIELDS : core;
  const keys = FIELDS.map((f) => f.key);
  const hasValues = keys.some((k) => draft.values[k] !== undefined && draft.values[k] !== '');

  return (
    <Sheet
      open
      onClose={onClose}
      title="Log hydration"
      subtitle="Fluids and electrolytes from drinks and supplements. Food electrolytes count in your meals."
      footer={
        <SaveEntryButton
          label="Save hydration"
          savedLabel="Saved"
          disabled={!hasValues}
          onSave={() => {
            const saved = saveDraft(profile.id, { keys, section: 'hydration', lastMealFallback: latestMealAt(meals, profile.id) });
            if (!saved) return false;
            closeTimer.current = setTimeout(onClose, 1100);
            return true;
          }}
        />
      }>
      {shown.map((f) => (
        <FieldRow
          key={f.key}
          field={f}
          value={draft.values[f.key]}
          previous={latestEntryWith(entries, profile.id, f.key)}
          units={profile.units}
          onChange={(v) => setDraftValue(profile.id, f.key, v)}
        />
      ))}
      {extra.length > 0 ? (
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: more }} onPress={() => setMore(!more)} className="self-start py-1">
          <Text className="text-xs font-semibold text-lavender">{more ? 'Show fewer fields' : `More fields (${extra.length})`}</Text>
        </Pressable>
      ) : null}
    </Sheet>
  );
}
