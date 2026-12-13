import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { IconBadge } from '@/components/icon-badge';
import { ListRow } from '@/components/list-row';
import { MintButton } from '@/components/mint-button';
import { OverlayFrame, OverlayHeader } from '@/features/nutrition/components/overlay-frame';
import { RecipeDetail } from '@/features/nutrition/components/recipe-detail';
import { RecipeEditor } from '@/features/nutrition/components/recipe-editor';
import { netCarbs, useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { useNutritionUIStore } from '@/features/nutrition/store/nutrition-ui-store';
import { perServing } from '@/features/nutrition/utils/recipe';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { trimNumber } from '@/lib/units';

type View_ = { kind: 'list' } | { kind: 'detail'; id: string } | { kind: 'edit'; id?: string };

/** The Recipe Cookbook: a full-screen page over Nutrition. */
export function CookbookScreen() {
  const open = useNutritionUIStore((s) => s.cookbookOpen);
  const close = useNutritionUIStore((s) => s.closeCookbook);
  const [view, setView] = useState<View_>({ kind: 'list' });
  const back = () => {
    if (view.kind === 'list') return close();
    setView({ kind: 'list' });
  };
  const closeAll = () => {
    setView({ kind: 'list' });
    close();
  };
  return (
    <OverlayFrame open={open} onBack={back}>
      <CookbookBody view={view} setView={setView} onClose={closeAll} />
    </OverlayFrame>
  );
}

function CookbookBody({ view, setView, onClose }: { view: View_; setView: (v: View_) => void; onClose: () => void }) {
  const profile = useActiveProfile();
  const recipes = useNutritionStore((s) => s.recipes ?? []).filter((r) => r.profileID === profile.id);
  const rule = useNutritionStore((s) => s.netCarbRule);
  const forLog = useNutritionUIStore((s) => s.cookbookForLog);
  const pending = useNutritionUIStore((s) => s.pendingIngredients);
  const clearPending = useNutritionUIStore((s) => s.clearPendingIngredient);
  const openPlanner = useNutritionUIStore((s) => s.openPlanner);
  const [tag, setTag] = useState<string | null>(null);
  const tags = [...new Set(recipes.flatMap((r) => r.tags ?? []))].sort();
  const shown = recipes.filter((r) => !tag || (r.tags ?? []).includes(tag)).sort((a, b) => a.name.localeCompare(b.name));

  if (view.kind === 'edit') {
    const recipe = view.id ? recipes.find((r) => r.id === view.id) : undefined;
    return (
      <RecipeEditor
        key={view.id ?? 'new'}
        profileID={profile.id}
        recipe={recipe}
        pending={pending}
        onSaved={(id) => {
          clearPending();
          setView({ kind: 'detail', id });
        }}
        onBack={() => setView(recipe ? { kind: 'detail', id: recipe.id } : { kind: 'list' })}
        onClose={onClose}
      />
    );
  }

  if (view.kind === 'detail') {
    const recipe = recipes.find((r) => r.id === view.id);
    if (!recipe) return null;
    return (
      <RecipeDetail
        key={recipe.id}
        recipe={recipe}
        startLogging={forLog}
        onBack={() => setView({ kind: 'list' })}
        onClose={onClose}
        onEdit={() => setView({ kind: 'edit', id: recipe.id })}
        onPlan={(servings) => {
          onClose();
          openPlanner({ recipeID: recipe.id, servings });
        }}
        onLogged={() => {
          if (forLog) onClose();
        }}
      />
    );
  }

  return (
    <View className="flex-1">
      <OverlayHeader title="Cookbook" subtitle={forLog ? 'Pick a recipe to log' : 'Recipes saved only on this phone'} onClose={onClose} closeLabel="Close cookbook" />
      <ScrollView className="flex-1" contentContainerClassName="px-5 pt-2 pb-safe-offset-4 gap-6">
        {pending.length > 0 ? (
          <Card>
            <View className="flex-row items-center gap-3">
              <IconBadge icon="clipboard-check-outline" tint="mint" size="sm" />
              <View className="flex-1 gap-0.5">
                <Text className="text-sm font-semibold text-foreground">{pending.length === 1 ? `Adding “${pending[0].name}”` : `Adding ${pending.length} ingredients`}</Text>
                <Text className="text-xs text-muted">{pending.length === 1 ? 'Choose a recipe to add it to, or start a new one.' : `${pending.map((p) => p.name).join(', ')}. Choose a recipe to add them to, or start a new one.`}</Text>
              </View>
            </View>
            <MintButton label={pending.length === 1 ? 'Discard ingredient' : 'Discard ingredients'} variant="ghost" onPress={clearPending} />
          </Card>
        ) : null}
        <MintButton label="New recipe" icon="plus" onPress={() => setView({ kind: 'edit' })} />
        {tags.length > 0 ? (
          <View className="flex-row flex-wrap gap-2">
            <Chip label="All" selected={tag === null} onPress={() => setTag(null)} />
            {tags.map((t) => (
              <Chip key={t} label={t} tone="mint" selected={tag === t} onPress={() => setTag(tag === t ? null : t)} />
            ))}
          </View>
        ) : null}
        {shown.length > 0 ? (
          <Card list>
            {shown.map((r) => {
              const one = perServing(r);
              return (
                <ListRow
                  key={r.id}
                  title={r.name}
                  subtitle={`${r.ingredients.length} ${r.ingredients.length === 1 ? 'ingredient' : 'ingredients'} · ${Math.round(one.calories)} cal · ${trimNumber(one.protein, 1)} g protein · ${trimNumber(netCarbs(one, rule), 1)} g net per serving`}
                  left={<IconBadge icon="chef-hat" tint="mint" size="sm" />}
                  onPress={() => setView(pending.length > 0 ? { kind: 'edit', id: r.id } : { kind: 'detail', id: r.id })}
                />
              );
            })}
          </Card>
        ) : (
          <View className="items-center gap-2 py-10">
            <IconBadge icon="chef-hat" tint="mint" />
            <Text className="text-base font-semibold text-foreground">{recipes.length === 0 ? 'No recipes yet' : 'No recipes with this tag'}</Text>
            <Text className="text-center text-sm text-muted">Record a recipe's ingredients once, then log or plan servings of it.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
