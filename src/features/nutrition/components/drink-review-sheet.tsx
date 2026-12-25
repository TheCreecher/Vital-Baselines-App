import { useState } from 'react';
import { Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { MintButton } from '@/components/mint-button';
import { Sheet } from '@/components/sheet';
import { CeilingPreview } from '@/features/nutrition/components/ceiling-preview';
import { DrinkDayPreview } from '@/features/nutrition/components/drink-day-preview';
import { DrinkFields } from '@/features/nutrition/components/drink-fields';
import { NutrientFields } from '@/features/nutrition/components/nutrient-fields';
import { PasteConflict } from '@/features/nutrition/components/paste-conflict';
import { PasteRow } from '@/features/nutrition/components/paste-row';
import { ServingMultiplier } from '@/features/nutrition/components/serving-multiplier';
import { TimeShortcuts } from '@/features/nutrition/components/time-shortcuts';
import { type DrinkLive, useDrinkReview } from '@/features/nutrition/hooks/use-drink-review';
import { aliasIndexFor } from '@/features/nutrition/hooks/use-multi-paste-review';
import { useNutrientForm } from '@/features/nutrition/hooks/use-nutrient-form';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { Nutrients, RecipeIngredient, VolumeUnit } from '@/features/nutrition/types/nutrition';
import { combineDrinks, DRINK_SLOT, waterPortion } from '@/features/nutrition/utils/drinks';
import { drinkIndex } from '@/features/nutrition/utils/drinks';
import type { AliasIndex } from '@/features/nutrition/utils/parse/aliases';
import { splitItems, type SplitItem, type SplitResult } from '@/features/nutrition/utils/parse/split-items';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { cn } from '@/lib/cn';
import { trimNumber } from '@/lib/units';
import { uid } from '@/lib/uid';
import { savePresets as savePresetsPrompt } from '@/features/nutrition/utils/save-preset';

type DrinkReviewSheetProps = {
  text: string;
  source: 'paste' | 'ocr';
  onClose: () => void;
  onBack?: () => void;
  onSaved?: () => void;
  profileID: string;
  defaultAt: Date;
  onAddToRecipe?: (ingredients: RecipeIngredient[]) => void;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** A first line with no numbers reads as the drink's name ("Diet Cola", then the label). */
function guessName(text: string): string {
  const first = text.split('\n').map((l) => l.trim()).find((l) => l !== '');
  if (!first || /\d/.test(first) || first.length > 60 || /nutrition facts|supplement facts/i.test(first)) return '';
  return first.replace(/[:\-–—]+$/, '').trim();
}

/** Drinks read from a paste or a label photo. Several drinks open as separate cards; one reads as one drink. */
export function DrinkReviewSheet(props: DrinkReviewSheetProps) {
  const [index] = useState<AliasIndex>(() => drinkIndex(aliasIndexFor(props.profileID)));
  const [split] = useState<SplitResult>(() => splitItems(props.text, index, { volume: true }));
  const multi = split.items.length >= 2;
  const [asOne, setAsOne] = useState(!multi);
  const items: SplitItem[] = asOne ? [{ name: guessName(props.text), text: props.text }] : split.items;
  return (
    <DrinkReviewBody
      key={asOne ? 'one' : 'many'}
      {...props}
      index={index}
      items={items}
      totals={asOne ? [] : split.totals}
      canSwitch={multi}
      asOne={asOne}
      onSwitch={() => setAsOne(!asOne)}
    />
  );
}

type BodyProps = DrinkReviewSheetProps & { index: AliasIndex; items: SplitItem[]; totals: string[]; canSwitch: boolean; asOne: boolean; onSwitch: () => void };

function DrinkReviewBody({ source, onClose, onBack, onSaved, profileID, defaultAt, onAddToRecipe, index, items, totals, canSwitch, asOne, onSwitch }: BodyProps) {
  const profile = useActiveProfile();
  const unit: VolumeUnit = profile.units.fluid === 'oz' ? 'oz' : 'ml';
  const r = useDrinkReview(items, index, unit, profileID, 'drink');
  const addMeal = useNutritionStore((s) => s.addMeal);
  const [at, setAt] = useState(defaultAt);
  const [combinedName, setCombinedName] = useState('');
  const [savedPresets, setSavedPresets] = useState(0);
  const done = onSaved ?? onClose;
  const fromPhoto = source === 'ocr';
  const fallback = fromPhoto ? 'Scanned drink' : 'Pasted drink';
  const n = r.chosen.length;
  const single = r.items.length === 1;
  const nameOf = (it: DrinkLive, i: number) => it.name.trim() || (single ? fallback : `Drink ${i + 1}`);
  const autoName = r.chosen.map((it, i) => nameOf(it, i)).join(' + ');
  const c = r.combined;
  const addOz = r.chosen.reduce((s, it) => s + it.info.volumeOz, 0);
  const addWater = r.chosen.reduce((s, it) => s + waterPortion(it.info), 0);
  const noVolume = r.chosen.filter((it) => it.info.volumeOz <= 0).length;

  const logSeparate = () => {
    r.recordCorrections();
    const now = new Date().toISOString();
    r.chosen.forEach((it, i) => {
      const s = it.result.serving;
      addMeal({
        ...it.nutrients,
        profileID,
        slotID: DRINK_SLOT,
        name: nameOf(it, i),
        eatenAt: at.toISOString(),
        source,
        serving: { label: s.label, grams: s.grams, ml: s.ml, multiplier: it.review.multiplier, base: it.out.base },
        flags: it.out.flags,
        drink: it.info,
        createdAt: now,
        updatedAt: now,
      });
    });
    Presets.System.notificationSuccess();
    done();
  };

  const logCombined = () => {
    r.recordCorrections();
    const now = new Date().toISOString();
    addMeal({
      ...c,
      profileID,
      slotID: DRINK_SLOT,
      name: combinedName.trim() || autoName,
      eatenAt: at.toISOString(),
      source,
      serving: { label: plural(n, 'drink', 'drinks'), multiplier: 1, base: c },
      flags: r.combinedFlags,
      drink: combineDrinks(r.chosen.map((it) => it.info)),
      createdAt: now,
      updatedAt: now,
    });
    Presets.System.notificationSuccess();
    done();
  };

  const addIngredients = () => {
    if (!onAddToRecipe) return;
    r.recordCorrections();
    onAddToRecipe(
      r.chosen.map((it, i) => ({
        ...it.nutrients,
        id: uid('ing'),
        name: nameOf(it, i),
        amount: it.info.volumeOz > 0 ? it.info.volumeOz : it.review.multiplier,
        unit: it.info.volumeOz > 0 ? 'fl oz' : it.review.multiplier === 1 ? 'serving' : 'servings',
        source,
        flags: it.out.flags,
      })),
    );
    Presets.System.notificationSuccess();
    done();
  };

  const savePresets = async () => {
    const count = await savePresetsPrompt(r.chosen.map((it, i) => ({ ...it.out.base, profileID, name: nameOf(it, i), drink: { ...it.info, volumeOz: it.perOz ?? 0 } })));
    if (count === 0) return;
    Presets.System.notificationSuccess();
    setSavedPresets(count);
  };

  const footer = (
    <View className="gap-2">
      <MintButton
        label={n === 0 ? 'Nothing to log yet' : single ? 'Log drink' : `Log as separate items (${n})`}
        icon={single ? 'check' : 'format-list-checks'}
        onPress={logSeparate}
        disabled={n === 0}
      />
      {single ? null : <MintButton label="Combine as 1 entry" icon="call-merge" variant="ghost" onPress={logCombined} disabled={n === 0} />}
    </View>
  );

  return (
    <Sheet
      open
      onClose={onClose}
      title="Check the drinks"
      subtitle={`Read ${plural(r.items.length, 'drink', 'drinks')} from your ${fromPhoto ? 'photo' : 'text'} on this phone. Check each one; nothing is saved until you choose below.`}
      footer={footer}>
      <TimeShortcuts label="Drank" value={at} onChange={setAt} />

      {totals.length > 0 ? (
        <Text className="text-xs text-muted">
          Left out {totals.length === 1 ? 'a total line' : `${totals.length} total lines`} (“{totals[0]}”) so these drinks are not counted twice.
        </Text>
      ) : null}

      {r.items.map((it, i) => (
        <DrinkItemCard
          key={it.id}
          item={it}
          position={i + 1}
          total={r.items.length}
          placeholder={single ? fallback : `Drink ${i + 1}`}
          onName={(v) => r.setName(it.id, v)}
          onToggleIncluded={() => r.toggleIncluded(it.id)}
          onMultiplier={(m) => r.setMultiplier(it.id, m)}
          onDraft={(p) => r.setDraft(it.id, p)}
          onEdit={(rowID, v) => r.setEdit(it.id, rowID, v)}
          onToggleExcluded={(rowID) => r.toggleExcluded(it.id, rowID)}
          onToggleDV={(rowID) => r.toggleDV(it.id, rowID)}
          onPickForm={(rowID, form) => r.pickForm(it.id, rowID, form)}
          onPickConflict={(key, rowID) => r.pickConflict(it.id, key, rowID)}
          onManual={(n) => r.setManual(it.id, n)}
        />
      ))}

      <View className="gap-2">
        <Text className="text-xs font-semibold uppercase text-muted">
          {single ? 'This drink' : `Included · ${n} of ${r.items.length}`}
        </Text>
        <View className="gap-0.5 rounded-xl bg-inset px-3 py-2.5">
          <Text className="text-sm font-semibold text-foreground">
            {trimNumber(addOz, 1)} fl oz · {Math.round(c.calories)} cal
          </Text>
          <Text className="text-xs text-muted">{drinkLine(c)}</Text>
        </View>
        {noVolume > 0 ? <Text className="text-xs text-amber">{plural(noVolume, 'drink has', 'drinks have')} no volume yet, so {noVolume === 1 ? 'it adds' : 'they add'} no fluid. Type a volume on the card to count it.</Text> : null}
      </View>
      <DrinkDayPreview profileID={profileID} at={at} addOz={addOz} addWaterOz={addWater} />
      <CeilingPreview profileID={profileID} draft={c} at={at} title="Day ceilings after these drinks" />
      {single ? null : <FieldInput label="Name if combined" value={combinedName} onChangeText={setCombinedName} placeholder={autoName || 'Combined drinks'} />}

      <View className="gap-2">
        {onAddToRecipe ? (
          <MintButton label="Add to recipe" sublabel={single ? 'As an ingredient, in fl oz' : `As ${plural(n, 'separate ingredient', 'separate ingredients')}, in fl oz`} icon="chef-hat" variant="ghost" onPress={addIngredients} disabled={n === 0} />
        ) : null}
        <MintButton
          label={savedPresets > 0 ? `Saved ${plural(savedPresets, 'preset', 'presets')}` : 'Save as preset'}
          sublabel={savedPresets > 0 ? undefined : single ? 'One serving, with its volume' : `${plural(n, 'preset', 'presets')}, one per drink`}
          icon={savedPresets > 0 ? 'bookmark-check' : 'bookmark-outline'}
          variant="ghost"
          onPress={savePresets}
          disabled={n === 0 || savedPresets > 0}
        />
        {canSwitch ? (
          <MintButton
            label={asOne ? `Read as ${plural(items.length > 1 ? items.length : 2, 'separate drink', 'separate drinks').replace(/^2 /, 'several ')}` : 'Read as one drink instead'}
            sublabel={asOne ? 'Each drink keeps its own values' : 'Every value as one label'}
            icon={asOne ? 'format-list-checks' : 'text-box-outline'}
            variant="ghost"
            onPress={onSwitch}
          />
        ) : null}
      </View>
      {savedPresets > 0 ? <Text className="text-xs text-mint">Saved at 1 serving each. Find them under Saved drinks in the Drinks Tracker.</Text> : null}
      {onBack ? <MintButton label={fromPhoto ? 'Back to the photo' : 'Back to the text'} icon="arrow-left" variant="ghost" onPress={onBack} /> : null}
      <Text className="text-xs text-dim">
        Informational record only. Values come from the {fromPhoto ? 'photo you scanned' : 'text you pasted'} and may contain reading errors; this is not medical or dietary advice.
      </Text>
      <View className="h-20" />
    </Sheet>
  );
}

function drinkLine(n: { protein: number; carbs: number; fat: number; micros: Record<string, number> }): string {
  const parts: string[] = [];
  if (n.protein > 0) parts.push(`${trimNumber(n.protein, 1)} g protein`);
  parts.push(`${trimNumber(n.carbs, 1)} g carbs`);
  if (n.fat > 0) parts.push(`${trimNumber(n.fat, 1)} g fat`);
  const m = n.micros;
  if (m.total_sugar !== undefined) parts.push(`${trimNumber(m.total_sugar, 1)} g sugars`);
  if (m.added_sugar !== undefined) parts.push(`${trimNumber(m.added_sugar, 1)} g added`);
  if (m.sodium !== undefined) parts.push(`${Math.round(m.sodium)} mg sodium`);
  if (m.potassium !== undefined) parts.push(`${Math.round(m.potassium)} mg potassium`);
  if (m.caffeine !== undefined) parts.push(`${Math.round(m.caffeine)} mg caffeine`);
  if (m.alcohol !== undefined) parts.push(`${trimNumber(m.alcohol, 1)} g alcohol`);
  return parts.join(' · ');
}

/** Full nutrient fields for a drink card, opened with "Type values". Typed values replace the parsed ones. */
function DrinkManualFields({ item, onChange }: { item: DrinkLive; onChange: (nutrients: Nutrients | undefined) => void }) {
  const nf = useNutrientForm(item.manual ?? item.out.nutrients, onChange);
  return (
    <View className="gap-3">
      <NutrientFields nf={nf} />
      {item.manual !== undefined ? (
        <View className="flex-row flex-wrap gap-2">
          <Chip
            label="Back to parsed values"
            tone="indigo"
            onPress={() => {
              nf.reset(item.out.nutrients);
              onChange(undefined);
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

type DrinkItemCardProps = {
  item: DrinkLive;
  position: number;
  total: number;
  placeholder: string;
  onName: (name: string) => void;
  onToggleIncluded: () => void;
  onMultiplier: (m: number) => void;
  onDraft: (patch: Partial<DrinkLive['draft']>) => void;
  onEdit: (rowID: string, value: string | undefined) => void;
  onToggleExcluded: (rowID: string) => void;
  onToggleDV: (rowID: string) => void;
  onPickForm: (rowID: string, form: string) => void;
  onPickConflict: (key: string, rowID: string) => void;
  onManual: (nutrients: Nutrients | undefined) => void;
};

function DrinkItemCard({ item, position, total, placeholder, onName, onToggleIncluded, onMultiplier, onDraft, onEdit, onToggleExcluded, onToggleDV, onPickForm, onPickConflict, onManual }: DrinkItemCardProps) {
  const [open, setOpen] = useState(total === 1);
  const [typing, setTyping] = useState(false);
  const { count } = item.out;
  const printed = item.result.rows.filter((row) => !row.derived);
  const plain = printed.filter((row) => !row.badges.includes('conflict'));
  const conflictKeys = [...new Set(printed.filter((row) => row.badges.includes('conflict')).map((row) => row.key))];
  const m = item.review.multiplier;
  const off = !item.included;
  const nu = item.nutrients;

  return (
    <View className="gap-2">
      {total > 1 ? (
        <View className="flex-row items-center gap-2">
          <Text className={cn('flex-1 text-xs font-semibold uppercase', off ? 'text-dim' : 'text-muted')}>
            Drink {position} of {total}
            {off ? ' · left out' : ''}
          </Text>
          <Chip label={off ? 'Left out' : 'Included'} tone="mint" selected={!off} onPress={onToggleIncluded} />
        </View>
      ) : null}
      <Card>
        <View className={cn('gap-3', off ? 'opacity-50' : '')}>
          <FieldInput label="Name" value={item.name} onChangeText={onName} placeholder={placeholder} />
          <DrinkFields draft={item.draft} onChange={onDraft} multiplier={m} compact={total > 1} />
          <ServingMultiplier serving={item.result.serving} value={m} onChange={onMultiplier} label="Servings / containers" />
          <View className="gap-0.5 rounded-xl bg-inset px-3 py-2.5">
            <Text className="text-sm font-semibold text-foreground">
              {trimNumber(item.info.volumeOz, 1)} fl oz · {count === 0 && item.manual === undefined ? 'no label values' : `${Math.round(nu.calories)} cal`}
            </Text>
            {count === 0 && item.manual === undefined && nu.micros.alcohol === undefined ? null : <Text className="text-xs text-muted">{drinkLine(nu)}</Text>}
            {item.alcoholEstimated ? <Text className="text-xs text-muted">Alcohol grams estimated from volume × ABV.</Text> : null}
          </View>
          {count > 0 ? (
            <View className="flex-row flex-wrap gap-2">
              <Chip label={open ? 'Hide values' : `Check ${count} value${count === 1 ? '' : 's'}`} tone="indigo" selected={open} onPress={() => setOpen(!open)} />
              <Chip label={typing ? 'Done typing' : 'Type values'} tone="mint" selected={typing} onPress={() => setTyping(!typing)} />
            </View>
          ) : (
            <View className="flex-row flex-wrap gap-2">
              <Chip label={typing ? 'Done typing' : 'Type values'} tone="mint" selected={typing} onPress={() => setTyping(!typing)} />
            </View>
          )}
          {typing ? <DrinkManualFields item={item} onChange={onManual} /> : null}
          {item.result.unmatched.length > 0 ? (
            <Text className="text-xs text-amber">
              {plural(item.result.unmatched.length, 'line', 'lines')} not matched for this drink and left out. Edit the text to read {item.result.unmatched.length === 1 ? 'it' : 'them'}, or type the values in Log a drink.
            </Text>
          ) : null}
        </View>
      </Card>
      {open && conflictKeys.length > 0 ? (
        <Card list>
          {conflictKeys.map((key) => (
            <PasteConflict key={key} metric={key} rows={printed.filter((row) => row.key === key && row.badges.includes('conflict'))} review={item.review} onPick={onPickConflict} />
          ))}
        </Card>
      ) : null}
      {open && plain.length > 0 ? (
        <Card list>
          {plain.map((row) => (
            <PasteRow key={row.id} row={row} review={item.review} onEdit={onEdit} onToggleExcluded={onToggleExcluded} onToggleDV={onToggleDV} onPickForm={onPickForm} />
          ))}
        </Card>
      ) : null}
    </View>
  );
}
