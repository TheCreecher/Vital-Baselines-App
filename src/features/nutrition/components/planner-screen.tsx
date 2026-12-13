import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { DateBar } from '@/components/date-bar';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';

import { Card } from '@/components/card';
import { Icon, IconBadge } from '@/components/icon-badge';
import { ListRow } from '@/components/list-row';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { OverlayFrame, OverlayHeader } from '@/features/nutrition/components/overlay-frame';
import { PlanImport } from '@/features/nutrition/components/plan-import';
import { PlanItemSheet, type PlanDraft } from '@/features/nutrition/components/plan-item-sheet';
import { PlanStatusBadge } from '@/features/nutrition/components/plan-status-badge';
import { PlannedVsActual } from '@/features/nutrition/components/planned-vs-actual';
import { useSelectedDay } from '@/features/day/hooks/use-selected-day';
import { usePlanner, type PlannerDay } from '@/features/nutrition/hooks/use-planner';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { useNutritionUIStore } from '@/features/nutrition/store/nutrition-ui-store';
import type { PlannedMeal } from '@/features/nutrition/types/nutrition';
import { planTotal } from '@/features/nutrition/utils/recipe';
import { dayKey, fmtShort, localTime } from '@/lib/dates';
import { durations, easings } from '@/lib/motion';
import { trimNumber } from '@/lib/units';

/** The Meal Planner: a full-screen week of planned meals over Nutrition. */
export function PlannerScreen() {
  const open = useNutritionUIStore((s) => s.plannerOpen);
  const close = useNutritionUIStore((s) => s.closePlanner);
  return (
    <OverlayFrame open={open} onBack={close}>
      <PlannerBody onClose={close} />
    </OverlayFrame>
  );
}

function PlannerBody({ onClose }: { onClose: () => void }) {
  const p = usePlanner();
  const plans = useNutritionStore((s) => s.plans ?? []);
  const request = useNutritionUIStore((s) => s.planRequest);
  const clearRequest = useNutritionUIStore((s) => s.clearPlanRequest);
  const [editingID, setEditingID] = useState<string | null>(null);
  const [draft, setDraft] = useState<PlanDraft | null>(null);
  const [celebrate, setCelebrate] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState('');
  const day = useSelectedDay({ allowFuture: true });
  const editing = plans.find((x) => x.id === editingID) ?? null;

  useEffect(() => {
    if (!request) return;
    setDraft({ date: p.selected, recipeID: request.recipeID, servings: request.servings });
    clearRequest();
  }, [request, clearRequest, p.selected]);

  useEffect(() => {
    if (!celebrate) return;
    const t = setTimeout(() => setCelebrate(null), 2600);
    return () => clearTimeout(t);
  }, [celebrate]);

  const weekEnd = p.days[6]?.date ?? p.start;

  if (importing) {
    return (
      <PlanImport
        profileID={p.profile.id}
        onBack={() => setImporting(false)}
        onClose={onClose}
        onSaved={(count, first) => {
          if (first) day.setDay(first);
          setImported(`Added ${count} planned ${count === 1 ? 'meal' : 'meals'}${first ? ` starting ${fmtShort(localTime(first))}` : ''}.`);
          setImporting(false);
        }}
      />
    );
  }

  return (
    <View className="flex-1">
      <OverlayHeader title="Meal planner" subtitle="Prepare meals ahead. Nothing here counts until you log it." onClose={onClose} closeLabel="Close planner" />
      {celebrate ? (
        <Animated.View entering={FadeInUp.duration(durations.gentle).easing(easings.enter)} exiting={FadeOutUp.duration(durations.base).easing(easings.exit)} className="px-5 pb-2">
          <View className="flex-row items-center gap-3 rounded-2xl bg-mint px-4 py-3">
            <Icon name="check-circle" size={20} color={Palette.ink} />
            <Text className="flex-1 text-sm font-semibold text-ink">{celebrate} logged. It now counts on Nutrition.</Text>
          </View>
        </Animated.View>
      ) : null}
      <View className="px-5 pb-2">
        <DateBar allowFuture />
      </View>
      <View className="flex-row items-center gap-2 px-5 pb-3">
        <Pressable accessibilityRole="button" accessibilityLabel="Previous week" onPress={() => p.shiftWeek(-1)} className="size-10 items-center justify-center rounded-full border border-border bg-surface">
          <Icon name="arrow-left" size={20} color={Palette.text} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="This week" onPress={p.thisWeek} className="flex-1 items-center gap-0.5">
          <Text className="text-base font-semibold text-foreground">
            {fmtShort(p.start)} – {fmtShort(weekEnd)}
          </Text>
          <Text className="text-xs text-muted">{p.isThisWeek ? 'This week' : 'Tap for this week'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Next week" onPress={() => p.shiftWeek(1)} className="size-10 items-center justify-center rounded-full border border-border bg-surface">
          <Icon name="arrow-right" size={20} color={Palette.text} />
        </Pressable>
      </View>
      <ScrollView className="flex-1" contentContainerClassName="px-5 pt-1 pb-safe-offset-4 gap-4">
        <MintButton label="Import a plan" sublabel="Paste text or open a file" icon="file-import-outline" variant="ghost" onPress={() => {
            setImported('');
            setImporting(true);
          }} />
        {imported !== '' ? <Text className="text-sm text-muted">{imported}</Text> : null}
        {p.days.map((d) => (
          <DayCard key={d.key} day={d} profileID={p.profile.id} onAdd={() => setDraft({ date: d.key })} onOpen={(item) => setEditingID(item.id)} />
        ))}
        <Text className="text-xs text-dim">The planner organizes what you intend to eat. It is a record you prepare, not dietary advice.</Text>
      </ScrollView>
      <PlanItemSheet
        profileID={p.profile.id}
        plan={editing}
        draft={editing ? null : draft}
        onClose={() => {
          setEditingID(null);
          setDraft(null);
        }}
        onLogged={(name) => {
          setEditingID(null);
          setCelebrate(name);
        }}
      />
    </View>
  );
}

function DayCard({ day, profileID, onAdd, onOpen }: { day: PlannerDay; profileID: string; onAdd: () => void; onOpen: (p: PlannedMeal) => void }) {
  const filled = day.slots.filter((s) => s.items.length > 0);
  const title = day.date.toLocaleDateString('en-US', { weekday: 'long' });
  return (
    <Card className="gap-3">
      <View className="flex-row items-center gap-3">
        <IconBadge icon={day.isToday ? 'calendar-today' : 'calendar-blank-outline'} tint={day.isToday ? 'mint' : 'inset'} size="sm" />
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-semibold text-foreground">
            {title}
            {day.isToday ? ' · Today' : ''}
          </Text>
          <Text className="text-xs text-muted">
            {fmtShort(day.date)} · {day.count === 0 ? 'Nothing planned' : `${day.count} planned ${day.count === 1 ? 'item' : 'items'}`}
          </Text>
        </View>
        <MintButton label="Plan" icon="plus" variant="ghost" onPress={onAdd} />
      </View>
      {filled.length > 0 || day.orphans.length > 0 ? (
        <Card list compact>
          {[...filled.flatMap((s) => s.items.map((item) => ({ item, slot: s.slot.name }))), ...day.orphans.map((item) => ({ item, slot: 'Removed slot' }))].map(({ item, slot }) => {
            const t = planTotal(item);
            return (
              <ListRow
                key={item.id}
                title={item.name}
                subtitle={`${slot} · ${trimNumber(item.servings, 2)}x · ${Math.round(t.calories)} cal · ${trimNumber(t.protein, 1)} g protein`}
                right={<PlanStatusBadge status={item.status} />}
                onPress={() => onOpen(item)}
              />
            );
          })}
        </Card>
      ) : null}
      {day.count > 0 || day.hasActual ? <PlannedVsActual profileID={profileID} planned={day.planned} actual={day.actual} /> : null}
    </Card>
  );
}
