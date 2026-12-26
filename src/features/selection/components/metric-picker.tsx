import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { Chevron } from '@/components/chevron';
import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { useLabsStore } from '@/features/labs/store/labs-store';
import { useLogStore } from '@/features/log/store/log-store';
import { useMicros } from '@/features/nutrition/hooks/use-micros';
import { DEFAULT_TARGETS, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { PRESETS, macrosFor, planFromPreset } from '@/features/nutrition/utils/plan';
import { useSelectionStore } from '@/features/selection/store/selection-store';
import type { PickGroup } from '@/features/selection/types/selection';
import { buildCategories, type PickCategory } from '@/features/selection/utils/pick-catalog';
import { fadeIn } from '@/lib/motion';

const GROUPS: PickGroup[] = ['Daily', 'Periodic', 'Exams & Labs', 'Nutrition'];

/** How long the per-card saved confirmation stays before fading back out. */
const BANNER_MS = 1800;

export function MetricPicker({ profileID }: { profileID: string }) {
  const customFields = useLogStore((s) => s.customFields);
  const customMarkers = useLabsStore((s) => s.customMarkers);
  const micros = useMicros();
  const keys = useSelectionStore((s) => s.byProfile[profileID]) ?? [];
  const cats = buildCategories(profileID, customFields, customMarkers, micros);
  return (
    <View className="gap-4">
      {GROUPS.map((g) => (
        <View key={g} className="gap-2">
          <Text className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">{g}</Text>
          {cats
            .filter((c) => c.group === g)
            .map((c) => (
              <CategoryCard key={c.id} cat={c} keys={keys} profileID={profileID} />
            ))}
          {g === 'Nutrition' ? <NutritionSetup profileID={profileID} /> : null}
        </View>
      ))}
    </View>
  );
}

function CategoryCard({ cat, keys, profileID }: { cat: PickCategory; keys: string[]; profileID: string }) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [unit, setUnit] = useState('');
  const [note, setNote] = useState<{ key: number; text: string } | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (noteTimer.current) clearTimeout(noteTimer.current);
    };
  }, []);
  const { setMany, toggle } = useSelectionStore.getState();
  const addCustomField = useLogStore((s) => s.addCustomField);
  const addCustomMicro = useNutritionStore((s) => s.addCustomMicro);
  const addCustomMarker = useLabsStore((s) => s.addCustomMarker);
  const count = cat.items.filter((i) => keys.includes(i.key)).length;
  const all = cat.items.map((i) => i.key);
  const [dirty, setDirty] = useState(false);
  const showNote = (text: string) => {
    Presets.System.notificationSuccess();
    setNote({ key: Date.now(), text });
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(null), BANNER_MS);
  };

  const add = () => {
    const name = label.trim();
    if (!name) return;
    if (cat.add === 'field' && cat.section) {
      addCustomField(profileID, { label: name, group: 'Custom', section: cat.section, type: 'number', unit: unit.trim() || undefined, tier: 'core' });
    }
    if (cat.add === 'micro') useSelectionStore.getState().enable(profileID, [`micro:${addCustomMicro(profileID, name, unit.trim() || 'mg')}`]);
    if (cat.add === 'marker') addCustomMarker({ profileID, label: name, unit: unit.trim() });
    setLabel('');
    setUnit('');
    showNote(`${name} added and selected`);
  };

  return (
    <Card compact className="gap-0 px-3 py-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${cat.title}, ${count} of ${cat.items.length} selected`}
        onPress={() => {
          const wasOpen = open;
          setOpen(!wasOpen);
          if (wasOpen && dirty) {
            showNote('Selection saved');
            setDirty(false);
          }
        }}
        className="flex-row items-center gap-2.5 py-1.5">
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-semibold text-foreground">{cat.title}</Text>
          <Text className="text-xs text-muted">
            {count} of {cat.items.length} selected
          </Text>
        </View>
        <Chevron direction={open ? 'up' : 'down'} color={Palette.lavender} />
      </Pressable>
      {note ? (
        <Animated.View key={note.key} entering={fadeIn} className="flex-row items-center gap-2 rounded-2xl bg-mint/15 px-3 py-2">
          <Icon name="check-circle" size={16} color={Palette.mint} />
          <Text className="flex-1 text-sm text-foreground">{note.text}</Text>
        </Animated.View>
      ) : null}
      {open ? (
        <View className="gap-1">
          <View className="flex-row gap-2 pb-1">
            <Chip label="Select all" selected={count === cat.items.length} tone="mint" onPress={() => {
              setMany(profileID, all, true);
              setDirty(true);
            }} />
            <Chip label="Clear" onPress={() => {
              setMany(profileID, all, false);
              setDirty(true);
            }} />
          </View>
          {cat.items.map((i) => {
            const on = keys.includes(i.key);
            return (
              <Pressable
                key={i.key}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={i.label}
                onPress={() => {
                  toggle(profileID, i.key);
                  setDirty(true);
                }}
                className="min-h-11 flex-row items-center gap-3 py-1.5">
                <Icon name={on ? 'checkbox-marked' : 'checkbox-blank-outline'} size={22} color={on ? Palette.sky : Palette.muted} />
                <Text className="flex-1 text-sm text-foreground">{i.label}</Text>
              </Pressable>
            );
          })}
          {cat.add ? (
            <View className="gap-2 pt-2">
              <View className="flex-row items-end gap-2">
                <FieldInput
                  className="flex-1"
                  label={cat.add === 'marker' ? '+ Add custom biomarker' : '+ Add custom'}
                  placeholder={cat.add === 'micro' ? 'e.g. Selenium' : 'Metric name'}
                  value={label}
                  onChangeText={setLabel}
                />
                <FieldInput className="w-20" label="Unit" placeholder={cat.add === 'micro' ? 'mg' : 'opt.'} value={unit} onChangeText={setUnit} />
              </View>
              <Pressable
                accessibilityRole="button"
                isDisabled={!label.trim()}
                onPress={add}
                className="flex-row items-center gap-1.5 self-start rounded-full border border-border bg-inset px-3 py-2">
                <Icon name="plus" size={14} color={Palette.lavender} />
                <Text className="text-xs text-lavender">Add and select</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

function NutritionSetup({ profileID }: { profileID: string }) {
  const allSlots = useNutritionStore((s) => s.slots);
  const target = useNutritionStore((s) => s.targets[profileID]);
  const { addSlot, renameSlot, setTargets } = useNutritionStore.getState();
  const slots = allSlots.filter((s) => s.profileID === profileID).sort((a, b) => a.order - b.order);
  const [newSlot, setNewSlot] = useState('');
  const targets = target ?? DEFAULT_TARGETS;
  const pick = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    const plan = planFromPreset(p, targets.plan);
    const calories = p.kcalRange && (targets.calories < p.kcalRange[0] || targets.calories > p.kcalRange[1]) ? p.kcalRange[1] : targets.calories;
    const g = macrosFor(calories, plan, targets.metabolic);
    setTargets(profileID, { ...targets, calories, plan, ...(g ? { protein: g.protein, netCarbs: g.netCarbs, fat: g.fat } : {}) });
  };
  return (
    <>
      <Card compact className="px-3">
        <Text className="text-base font-semibold text-foreground">Meal slots</Text>
        <Text className="text-xs text-muted">Rename or add slots. Meals already logged keep their slot.</Text>
        {slots.map((s) => (
          <FieldInput key={s.id} label={s.name} value={s.label} onChangeText={(v) => renameSlot(s.id, v)} />
        ))}
        <View className="flex-row items-end gap-2">
          <FieldInput className="flex-1" label="+ Add meal slot" placeholder="e.g. Shutdown meal" value={newSlot} onChangeText={setNewSlot} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add meal slot"
            isDisabled={!newSlot.trim()}
            onPress={() => {
              addSlot(profileID, newSlot.trim());
              setNewSlot('');
            }}
            className="size-11 items-center justify-center rounded-xl border border-border bg-inset">
            <Icon name="plus" size={18} color={Palette.lavender} />
          </Pressable>
        </View>
      </Card>
      <Card compact className="px-3">
        <Text className="text-base font-semibold text-foreground">Lifestyle preset</Text>
        <Text className="text-xs text-muted">A starting template for your macro targets. Every number stays editable in Nutrition › Targets.</Text>
        <View className="flex-row flex-wrap gap-2">
          {PRESETS.map((p) => (
            <Chip key={p.id} label={p.name} selected={targets.plan?.presetID === p.id} onPress={() => pick(p.id)} />
          ))}
        </View>
      </Card>
    </>
  );
}
