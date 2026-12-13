import { useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { Keyboard, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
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
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import type { RecipeDraft } from '@/features/nutrition/types/cookbook';
import { parseRecipes } from '@/features/nutrition/utils/cook/recipe-import';
import { draftToRecipe } from '@/features/nutrition/utils/cook/recipe-draft';
import { ingredientText, recipeTimes } from '@/features/nutrition/utils/cook/scale-recipe';
import { trimNumber } from '@/lib/units';

type RecipeImportProps = {
  profileID: string;
  onBack: () => void;
  onClose: () => void;
  onSaved: (ids: string[]) => void;
};

/** Paste or pick recipes, check each one, then save the ones you keep. Nothing leaves the phone. */
export function RecipeImport({ profileID, onBack, onClose, onSaved }: RecipeImportProps) {
  const addRecipe = useNutritionStore((s) => s.addRecipe);
  const pickFile = useImportRaw();
  const [text, setText] = useState('');
  const [format, setFormat] = useState<ImportFormat>('text');
  const [note, setNote] = useState('');
  const [drafts, setDrafts] = useState<RecipeDraft[] | null>(null);
  const [skip, setSkip] = useState<number[]>([]);
  const [open, setOpen] = useState<number | null>(null);

  const read = (body: string, f: ImportFormat, source: string) => {
    Keyboard.dismiss();
    const found = parseRecipes(body, f, aliasIndexFor(profileID));
    setDrafts(found);
    setSkip([]);
    setOpen(found.length === 1 ? 0 : null);
    setNote(found.length === 0 ? `No recipe found in ${source}. A recipe needs a title and an Ingredients or Steps list; see the examples in the guide.` : `Read ${found.length} ${found.length === 1 ? 'recipe' : 'recipes'} from ${source}. Check them before saving.`);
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

  const keep = (drafts ?? []).filter((_, i) => !skip.includes(i));
  const save = () => {
    const ids = keep.map((d) => addRecipe(draftToRecipe(d, profileID)));
    Presets.System.notificationSuccess();
    onSaved(ids);
  };

  return (
    <View className="flex-1">
      <OverlayHeader title="Import recipes" subtitle="Read on this phone; nothing is sent" onBack={onBack} onClose={onClose} closeLabel="Close cookbook" />
      <KeyboardAwareScrollView bottomOffset={96} keyboardShouldPersistTaps="handled" className="flex-1" contentContainerClassName="px-5 pt-2 pb-safe-offset-4 gap-6">
        <Text className="text-sm text-muted">
          Paste one or more recipes you prepared anywhere (notes, a document, an outside AI tool), or open a .txt, .md, .csv or .json file. Separate several recipes with a line of three dashes.
        </Text>
        <FieldInput
          label="Recipe text"
          value={text}
          onChangeText={(t) => {
            setText(t);
            setFormat(formatOf('', t));
          }}
          multiline
          placeholder={'# Seed turkey chili\nServings: 4\nPrep: 15 min\n\n## Ingredients\n- 1 lb ground turkey\n- 1 can black beans\n\n## Steps\n1. Brown the turkey.\n2. Simmer 20 min.'}
        />
        <MintButton label="Paste from clipboard" sublabel="Reads it right away" icon="clipboard-arrow-down-outline" onPress={pasteClip} />
        <View className="flex-row gap-2">
          <MintButton className="flex-1" label="Read text" icon="text-search" variant="ghost" onPress={() => read(text, format, 'the text')} disabled={text.trim() === ''} />
          <MintButton className="flex-1" label="Open a file" icon="file-document-outline" variant="ghost" onPress={pick} />
        </View>
        {note !== '' ? <Text className="text-sm text-muted">{note}</Text> : null}

        {drafts && drafts.length > 0 ? (
          <Section title={`Review · ${keep.length} of ${drafts.length} selected`}>
            {drafts.map((d, i) => {
              const on = !skip.includes(i);
              const times = recipeTimes(d);
              return (
                <Card key={`${i}-${d.title}`}>
                  <View className="flex-row items-center gap-3">
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityLabel={`Keep ${d.title}`}
                      accessibilityState={{ checked: on }}
                      onPress={() => setSkip((s) => (on ? [...s, i] : s.filter((x) => x !== i)))}>
                      <Icon name={on ? 'checkbox-marked' : 'checkbox-blank-outline'} size={24} color={on ? Palette.mint : Palette.dim} />
                    </Pressable>
                    <Pressable className="flex-1 gap-0.5" accessibilityRole="button" onPress={() => setOpen(open === i ? null : i)}>
                      <Text className="text-base font-semibold text-foreground">{d.title}</Text>
                      <Text className="text-xs text-muted">
                        {[
                          `Makes ${trimNumber(d.servings, 2)}`,
                          `${d.ingredients.length} ${d.ingredients.length === 1 ? 'ingredient' : 'ingredients'}`,
                          `${d.steps.length} ${d.steps.length === 1 ? 'step' : 'steps'}`,
                          d.perServing ? `${Math.round(d.perServing.calories)} cal per serving` : 'Nutrition from ingredients',
                        ].join(' · ')}
                      </Text>
                      {d.category || times !== '' ? <Text className="text-xs text-dim">{[d.category, times].filter((x) => !!x).join(' · ')}</Text> : null}
                    </Pressable>
                    <Icon name={open === i ? 'chevron-up' : 'chevron-down'} size={20} color={Palette.dim} />
                  </View>
                  {open === i ? (
                    <View className="gap-3">
                      {d.tags.length > 0 ? (
                        <View className="flex-row flex-wrap gap-2">
                          {d.tags.map((t) => (
                            <Chip key={t} label={t} tone="mint" />
                          ))}
                        </View>
                      ) : null}
                      <View className="gap-1">
                        <Text className="text-xs font-semibold uppercase tracking-wider text-muted">Ingredients</Text>
                        {d.ingredients.map((ing, k) => (
                          <Text key={`${k}-${ing.name}`} className="text-sm text-foreground">
                            • {ingredientText(ing)}
                          </Text>
                        ))}
                      </View>
                      {d.steps.length > 0 ? (
                        <View className="gap-1">
                          <Text className="text-xs font-semibold uppercase tracking-wider text-muted">Steps</Text>
                          {d.steps.map((st, k) => (
                            <Text key={`${k}-${st}`} className="text-sm text-foreground">
                              {k + 1}. {st}
                            </Text>
                          ))}
                        </View>
                      ) : null}
                      {d.notes ? <Text className="text-xs text-muted">Notes: {d.notes}</Text> : null}
                    </View>
                  ) : null}
                </Card>
              );
            })}
            <MintButton label={keep.length === 1 ? 'Save 1 recipe' : `Save ${keep.length} recipes`} icon="check" onPress={save} disabled={keep.length === 0} />
            <Text className="text-xs text-dim">You can edit any recipe after saving. Values come from the text; this is not dietary advice.</Text>
          </Section>
        ) : null}
      </KeyboardAwareScrollView>
    </View>
  );
}
