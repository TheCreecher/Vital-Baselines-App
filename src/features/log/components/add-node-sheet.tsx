import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { useLabsStore } from '@/features/labs/store/labs-store';
import { AddCustomMetric, CADENCES } from '@/features/log/components/add-custom-metric';
import { useLogStore } from '@/features/log/store/log-store';
import type { NodeCadence, SectionID } from '@/features/log/types/log';
import { useMicros } from '@/features/nutrition/hooks/use-micros';
import { useSelectionStore } from '@/features/selection/store/selection-store';
import type { PickGroup } from '@/features/selection/types/selection';
import { buildCategories, coreKeysFor, legacyKeys, MACRO_ITEMS, SECTION_PURPOSE, SESSION_ITEMS, type PickCategory } from '@/features/selection/utils/pick-catalog';
import { useSettingsStore } from '@/features/settings/store/settings-store';
import { cn } from '@/lib/cn';

type Step = 'start' | 'family' | 'cadence' | 'metrics';
type Mode = 'all' | 'core' | 'custom';

interface NodePreset {
  id: string;
  label: string;
  detail: string;
  family: string;
  cadence: NodeCadence;
  mode: Mode;
  extra: string[];
}

const PRESETS: NodePreset[] = [
  { id: 'shift', label: 'Fast shift check-in', detail: 'Core vitals plus measurement, wake and fasting times', family: 'vitals', cadence: 'Daily', mode: 'core', extra: SESSION_ITEMS.map((i) => i.key) },
  { id: 'pap', label: 'Sleep apnea & PAP', detail: 'AHI, leak, usage hours and mask fit', family: 'apnea', cadence: 'Weekly', mode: 'core', extra: [] },
  { id: 'mind', label: 'Mood & behavior check-in', detail: 'Mood, anxiety, irritability, focus and motivation, plus a journal', family: 'mind', cadence: 'Daily', mode: 'core', extra: ['mind:journal'] },
  { id: 'tailor', label: 'Full tailor audit', detail: 'Every body and tailoring measurement', family: 'body', cadence: 'Monthly', mode: 'all', extra: [] },
  { id: 'eyes', label: 'Eye prescription', detail: 'Glasses and contact lens Rx fields', family: 'vision', cadence: 'Annually', mode: 'all', extra: [] },
  { id: 'labs', label: 'Core lab panels', detail: 'CMP, lipids, A1C and the quick status card', family: 'labs', cadence: 'Quarterly', mode: 'core', extra: [] },
  { id: 'nutrition', label: 'Macros & key micros', detail: 'Calories, protein, net carbs, fat, fiber and core micronutrients', family: 'micros', cadence: 'Daily', mode: 'core', extra: MACRO_ITEMS.map((i) => i.key) },
];

/** Families that only appear while their optional purpose is on. */
const OPT_IN_SECTIONS: SectionID[] = ['mind'];

const GROUPS: PickGroup[] = ['Daily', 'Periodic', 'Exams & Labs', 'Nutrition'];
const STEP_TITLE: Record<Step, string> = {
  start: 'Add a tracking node',
  family: 'Step 1 · Choose the family',
  cadence: 'Step 2 · How often',
  metrics: 'Step 3 · Pick the metrics',
};

interface AddNodeSheetProps {
  open: boolean;
  onClose: () => void;
  profileID: string;
}

/** "+ Add Node": start blank or from a preset, then family → cadence → child metrics. Hiding keeps every saved value. */
export function AddNodeSheet({ open, onClose, profileID }: AddNodeSheetProps) {
  const customFields = useLogStore((s) => s.customFields);
  const nodeCadence = useLogStore((s) => s.nodeCadence);
  const setNodeCadence = useLogStore((s) => s.setNodeCadence);
  const customMarkers = useLabsStore((s) => s.customMarkers);
  const micros = useMicros();
  const purposes = useSettingsStore((s) => s.purposes);
  const current = useSelectionStore((s) => s.byProfile[profileID]);
  const setKeys = useSelectionStore((s) => s.setKeys);
  const cats = buildCategories(profileID, customFields, customMarkers, micros).filter((c) => !(c.section && OPT_IN_SECTIONS.includes(c.section) && !SECTION_PURPOSE[c.section].some((p) => purposes.includes(p))));

  const [step, setStep] = useState<Step>('start');
  const [familyID, setFamilyID] = useState<string | null>(null);
  const [cadence, setCadence] = useState<NodeCadence>('Daily');
  const [mode, setMode] = useState<Mode>('core');
  const [picked, setPicked] = useState<string[]>([]);
  const [extra, setExtra] = useState<string[]>([]);
  const [seen, setSeen] = useState<string[]>([]);

  const family = cats.find((c) => c.id === familyID) ?? null;
  const base = current ?? legacyKeys(profileID, purposes, customFields, customMarkers, micros);

  const reset = () => {
    setStep('start');
    setFamilyID(null);
    setMode('core');
    setPicked([]);
    setExtra([]);
    setSeen([]);
  };
  const close = () => {
    reset();
    onClose();
  };

  const chooseFamily = (cat: PickCategory) => {
    setFamilyID(cat.id);
    setCadence(nodeCadence[`${profileID}:${cat.id}`] ?? defaultCadence(cat));
  };
  const enterMetrics = (cat: PickCategory, m: Mode) => {
    setSeen(cat.items.map((i) => i.key));
    setMode(m);
    setPicked(keysFor(cat, m, base));
    setStep('metrics');
  };
  const pickMode = (m: Mode) => {
    if (!family) return;
    setMode(m);
    setPicked(keysFor(family, m, base));
  };
  const applyPreset = (p: NodePreset) => {
    const cat = cats.find((c) => c.id === p.family);
    if (!cat) return;
    setFamilyID(cat.id);
    setCadence(p.cadence);
    setExtra(p.extra);
    enterMetrics(cat, p.mode);
  };

  // A custom metric added inline in step 3 joins the node straight away.
  const chosen = family ? family.items.filter((i) => picked.includes(i.key) || !seen.includes(i.key)).map((i) => i.key) : [];
  const toggle = (key: string) => {
    setMode('custom');
    setPicked(chosen.includes(key) ? chosen.filter((k) => k !== key) : [...chosen, key]);
  };

  const save = () => {
    if (!family) return;
    const familyKeys = family.items.map((i) => i.key);
    const kept = base.filter((k) => !familyKeys.includes(k));
    setKeys(profileID, [...kept, ...chosen, ...extra]);
    setNodeCadence(profileID, family.id, cadence);
    close();
  };

  const back = () => {
    if (step === 'metrics' && extra.length > 0) {
      reset();
      return;
    }
    const prev: Record<Step, Step> = { start: 'start', family: 'start', cadence: 'family', metrics: 'cadence' };
    setStep(prev[step]);
  };

  const footer =
    step === 'start' ? null : (
      <View className="flex-row gap-2">
        <Pressable accessibilityRole="button" onPress={back} className="flex-1 items-center rounded-full border border-border py-3.5">
          <Text className="text-sm font-medium text-muted">Back</Text>
        </Pressable>
        <View className="flex-[2]">
          {step === 'family' ? <MintButton label="Next" onPress={() => setStep('cadence')} disabled={!family} /> : null}
          {step === 'cadence' && family ? <MintButton label="Next" onPress={() => enterMetrics(family, mode)} /> : null}
          {step === 'metrics' ? <MintButton label={`Save Node · ${chosen.length + extra.length}`} onPress={save} disabled={chosen.length + extra.length === 0} /> : null}
        </View>
      </View>
    );

  return (
    <Sheet open={open} onClose={close} title={STEP_TITLE[step]} subtitle={family && step !== 'family' ? `${family.title} · ${cadence}` : 'Hidden metrics keep every value you saved.'} footer={footer}>
      {step === 'start' ? (
        <View className="gap-3">
          <Pressable accessibilityRole="button" onPress={() => setStep('family')} className="flex-row items-center gap-3 rounded-2xl border border-border bg-inset p-4">
            <Icon name="file-outline" size={22} color={Palette.sky} />
            <View className="flex-1 gap-0.5">
              <Text className="text-base font-semibold text-foreground">Start Blank</Text>
              <Text className="text-xs text-muted">Choose a family, how often you log it, and which metrics it holds.</Text>
            </View>
          </Pressable>
          <Text className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">Load Preset</Text>
          {PRESETS.filter((p) => cats.some((c) => c.id === p.family)).map((p) => (
            <Pressable key={p.id} accessibilityRole="button" onPress={() => applyPreset(p)} className="flex-row items-center gap-3 rounded-2xl border border-border bg-field p-3">
              <Icon name="playlist-star" size={20} color={Palette.violet} />
              <View className="flex-1 gap-0.5">
                <Text className="text-sm font-semibold text-foreground">{p.label}</Text>
                <Text className="text-xs text-muted">
                  {p.detail} · {p.cadence}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}

      {step === 'family'
        ? GROUPS.map((g) => (
            <View key={g} className="gap-2">
              <Text className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">{g}</Text>
              {cats
                .filter((c) => c.group === g)
                .map((c) => {
                  const on = familyID === c.id;
                  const saved = nodeCadence[`${profileID}:${c.id}`];
                  return (
                    <Pressable
                      key={c.id}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      onPress={() => chooseFamily(c)}
                      className={cn('flex-row items-center gap-3 rounded-xl border px-3 py-3', on ? 'border-accent bg-inset' : 'border-border bg-field')}>
                      <Icon name={on ? 'radiobox-marked' : 'radiobox-blank'} size={18} color={on ? Palette.sky : Palette.dim} />
                      <Text className="flex-1 text-sm font-medium text-foreground">{c.title}</Text>
                      <Text className="text-xs text-muted">{saved ? `${saved} · ` : ''}{c.items.length}</Text>
                    </Pressable>
                  );
                })}
            </View>
          ))
        : null}

      {step === 'cadence' ? (
        <View className="gap-3">
          <Text className="text-sm text-muted">How often do you plan to log this? You can change it later by running + Add Node on the same family.</Text>
          <View className="flex-row flex-wrap gap-2">
            {CADENCES.map((c) => (
              <Chip key={c} label={c} tone="indigo" selected={cadence === c} onPress={() => setCadence(c)} />
            ))}
          </View>
        </View>
      ) : null}

      {step === 'metrics' && family ? (
        <View className="gap-3">
          <View className="flex-row gap-2">
            <Chip label="Select All" tone="indigo" selected={mode === 'all'} onPress={() => pickMode('all')} />
            <Chip label="Core Only" tone="indigo" selected={mode === 'core'} onPress={() => pickMode('core')} />
            <Chip label="Custom" tone="indigo" selected={mode === 'custom'} onPress={() => pickMode('custom')} />
          </View>
          {extra.length > 0 ? <Text className="text-xs text-muted">This preset also turns on {extra.length} related items.</Text> : null}
          <View className="gap-1">
            {family.items.map((i) => {
              const on = chosen.includes(i.key);
              return (
                <Pressable
                  key={i.key}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => toggle(i.key)}
                  className="flex-row items-center gap-3 border-b border-border py-2.5">
                  <Icon name={on ? 'checkbox-marked' : 'checkbox-blank-outline'} size={20} color={on ? Palette.sky : Palette.dim} />
                  <Text className="flex-1 text-sm text-foreground">{i.label}</Text>
                </Pressable>
              );
            })}
          </View>
          {mode === 'custom' && family.section ? <AddCustomMetric profileID={profileID} section={family.section} defaultCadence={cadence} /> : null}
          {mode === 'custom' && !family.section ? <Text className="text-xs text-muted">Tick the items you want. New lab markers and micronutrients are added from their own cards.</Text> : null}
        </View>
      ) : null}
    </Sheet>
  );
}

function keysFor(cat: PickCategory, mode: Mode, base: string[]): string[] {
  if (mode === 'all') return cat.items.map((i) => i.key);
  if (mode === 'core') return coreKeysFor(cat);
  return cat.items.map((i) => i.key).filter((k) => base.includes(k));
}

function defaultCadence(cat: PickCategory): NodeCadence {
  if (cat.group === 'Periodic') return 'Monthly';
  if (cat.group === 'Exams & Labs') return 'Quarterly';
  return 'Daily';
}
