import { useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { Keyboard, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { FieldInput } from '@/components/field-input';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { Palette } from '@/constants/theme';
import { useImportRaw } from '@/features/import-kit/hooks/use-import-raw';
import type { ImportFormat } from '@/features/import-kit/types/import';
import { formatOf } from '@/features/import-kit/utils/read-import';
import { OverlayHeader } from '@/features/nutrition/components/overlay-frame';
import { aliasIndexFor } from '@/features/nutrition/hooks/use-multi-paste-review';
import { useProfileSlots } from '@/features/nutrition/hooks/use-profile-slots';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { parsePlan, resolvePlan, type ResolvedPlanItem } from '@/features/nutrition/utils/cook/plan-import';
import { EMPTY_NUTRIENTS, perServing } from '@/features/nutrition/utils/recipe';
import { trimNumber } from '@/lib/units';

type PlanImportProps = {
  profileID: string;
  onBack: () => void;
  onClose: () => void;
  onSaved: (count: number, firstDate: string | undefined) => void;
};

const dayTitle = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });
};

/** Paste or pick a meal plan, check each item, then add the ones you keep to the planner. Nothing leaves the phone. */
export function PlanImport({ profileID, onBack, onClose, onSaved }: PlanImportProps) {
  const addPlan = useNutritionStore((s) => s.addPlan);
  const allRecipes = useNutritionStore((s) => s.recipes ?? []);
  const allSaved = useNutritionStore((s) => s.saved);
  const slots = useProfileSlots(profileID);
  const pickFile = useImportRaw();
  const [text, setText] = useState('');
  const [format, setFormat] = useState<ImportFormat>('text');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<ResolvedPlanItem[] | null>(null);
  const [unread, setUnread] = useState<string[]>([]);
  const [skip, setSkip] = useState<number[]>([]);

  const read = (body: string, f: ImportFormat, source: string) => {
    Keyboard.dismiss();
    const days = parsePlan(body, f, new Date(), aliasIndexFor(profileID));
    const resolved = resolvePlan(days, {
      slots,
      recipes: allRecipes.filter((r) => r.profileID === profileID),
      saved: allSaved.filter((s) => s.profileID === profileID),
      recipeNutrients: perServing,
      empty: EMPTY_NUTRIENTS,
    });
    setItems(resolved);
    setSkip([]);
    setUnread(days.filter((d) => !d.dayKey).map((d) => d.label));
    const dayCount = new Set(resolved.map((r) => r.date)).size;
    setNote(
      resolved.length === 0
        ? `No planned meals found in ${source}. A plan needs a day line ("Monday", "2026-12-15", "Day 2") with meals under it; see the examples in the guide.`
        : `Read ${resolved.length} ${resolved.length === 1 ? 'meal' : 'meals'} across ${dayCount} ${dayCount === 1 ? 'day' : 'days'} from ${source}. Check them before adding.`,
    );
  };

  const pasteClip = async () => {
    pressHaptic();
    const clip = await Clipboard.getStringAsync();
    if (clip.trim() === '') {
      setNote('The clipboard is empty. Copy an example in the guide, or text from another app, then try again.');
      return;
    }
    const f = formatOf('', clip);
    setText(clip);
    setFormat(f);
    read(clip, f, 'the clipboard');
  };

  const pick = async () => {
    const file = await pickFile();
    if (!file) return;
    if (file.error) {
      setNote(file.error);
      return;
    }
    setText(file.body);
    setFormat(file.format);
    read(file.body, file.format, file.name);
  };

  const list = items ?? [];
  const keep = list.filter((_, i) => !skip.includes(i));
  const dates = [...new Set(list.map((r) => r.date))].sort();
  const slotName = (id: string) => slots.find((s) => s.id === id)?.name ?? 'Meal';

  const save = () => {
    for (const r of keep) {
      addPlan({ profileID, date: r.date, slotID: r.slotID, name: r.name, sourceKind: r.sourceKind, recipeID: r.recipeID, savedID: r.savedID, servings: r.servings, nutrients: r.nutrients });
    }
    Presets.System.notificationSuccess();
    onSaved(keep.length, keep.map((r) => r.date).sort()[0]);
  };

  return (
    <View className="flex-1">
      <OverlayHeader title="Import a meal plan" subtitle="Read on this phone; nothing is sent" onBack={onBack} onClose={onClose} closeLabel="Close planner" />
      <KeyboardAwareScrollView bottomOffset={96} keyboardShouldPersistTaps="handled" className="flex-1" contentContainerClassName="px-5 pt-2 pb-safe-offset-4 gap-6">
        <Text className="text-sm text-muted">
          Paste a plan you prepared anywhere (notes, a document, an outside AI tool), or open a .txt, .md, .csv or .json file. Days can be weekdays, dates or "Day 1"; future dates are fine. Names that match a Cookbook recipe or Saved Library entry use its nutrition.
        </Text>
        <FieldInput
          label="Plan text"
          value={text}
          onChangeText={(t) => {
            setText(t);
            setFormat(formatOf('', t));
          }}
          multiline
          placeholder={'## Monday\nBreakfast: Greek yogurt bowl\nLunch: Turkey chili x2\n\n## 2026-12-20\nDinner: Salmon and rice'}
        />
        <MintButton label="Paste from clipboard" sublabel="Reads it right away" icon="clipboard-arrow-down-outline" onPress={pasteClip} />
        <View className="flex-row gap-2">
          <MintButton className="flex-1" label="Read text" icon="text-search" variant="ghost" onPress={() => read(text, format, 'the text')} disabled={text.trim() === ''} />
          <MintButton className="flex-1" label="Open a file" icon="file-document-outline" variant="ghost" onPress={pick} />
        </View>
        {note !== '' ? <Text className="text-sm text-muted">{note}</Text> : null}
        {unread.length > 0 ? <Text className="text-sm text-muted">Not read as a day, skipped: {unread.join(', ')}</Text> : null}

        {list.length > 0 ? (
          <Section title={`Review · ${keep.length} of ${list.length} selected`}>
            {dates.map((date) => (
              <Card key={date} list>
                <Text className="py-3 text-sm font-semibold text-foreground">{dayTitle(date)}</Text>
                {list.map((r, i) => {
                  if (r.date !== date) return null;
                  const on = !skip.includes(i);
                  return (
                    <Pressable
                      key={`${i}-${r.name}`}
                      accessibilityRole="checkbox"
                      accessibilityLabel={`Keep ${r.name}`}
                      accessibilityState={{ checked: on }}
                      onPress={() => setSkip((s) => (on ? [...s, i] : s.filter((x) => x !== i)))}
                      className="flex-row items-center gap-3 py-3">
                      <Icon name={on ? 'checkbox-marked' : 'checkbox-blank-outline'} size={24} color={on ? Palette.mint : Palette.dim} />
                      <View className="flex-1 gap-0.5">
                        <Text className="text-base text-foreground">{r.name}</Text>
                        <Text className="text-xs text-muted">
                          {[slotName(r.slotID), `${trimNumber(r.servings, 2)} ${r.servings === 1 ? 'serving' : 'servings'}`, `${Math.round(r.nutrients.calories * r.servings)} cal`, r.matchedBy].join(' · ')}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </Card>
            ))}
            <MintButton label={keep.length === 1 ? 'Add 1 meal to the planner' : `Add ${keep.length} meals to the planner`} icon="calendar-check" onPress={save} disabled={keep.length === 0} />
            <Text className="text-xs text-dim">Planned meals never count until you log them. You can edit or remove each one in the planner.</Text>
          </Section>
        ) : null}
      </KeyboardAwareScrollView>
    </View>
  );
}
