import { useState } from 'react';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Presets } from 'react-native-pulsar';

import { DisclaimerFooter } from '@/components/disclaimer-footer';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { ScreenHeader } from '@/components/screen-header';
import { TopBar } from '@/components/top-bar';
import { Palette } from '@/constants/theme';
import { AddMenuSheet, type AddChoice } from '@/features/nutrition/components/add-menu-sheet';
import { DaySwitcher } from '@/features/nutrition/components/day-switcher';
import { DrinksTrackerCard } from '@/features/nutrition/components/drinks-tracker-card';
import { MealSheet } from '@/features/nutrition/components/meal-sheet';
import { MealSlotCard } from '@/features/nutrition/components/meal-slot-card';
import { MetricTiersSheet } from '@/features/nutrition/components/metric-tiers-sheet';
import { MicrosCard } from '@/features/nutrition/components/micros-card';
import { NetCarbSheet } from '@/features/nutrition/components/net-carb-sheet';
import { PasteAliasesSheet } from '@/features/nutrition/components/paste-aliases-sheet';
import { PasteReviewSheet } from '@/features/nutrition/components/paste-review-sheet';
import { PasteSheet } from '@/features/nutrition/components/paste-sheet';
import { PresetPickerSheet } from '@/features/nutrition/components/preset-picker-sheet';
import { QuickLogSheet } from '@/features/nutrition/components/quick-log-sheet';
import { RepeatRecentSheet } from '@/features/nutrition/components/repeat-recent-sheet';
import { SavedMealsCard } from '@/features/nutrition/components/saved-meals-card';
import { SpotlightTour } from '@/features/nutrition/components/spotlight-tour';
import { SlotSheet } from '@/features/nutrition/components/slot-sheet';
import { TargetsSheet } from '@/features/nutrition/components/targets-sheet';
import { TargetsCard } from '@/features/nutrition/components/targets-card';
import { UseSavedSheet } from '@/features/nutrition/components/use-saved-sheet';
import { useNutritionScreen } from '@/features/nutrition/hooks/use-nutrition-screen';
import { useNutritionTour } from '@/features/nutrition/hooks/use-nutrition-tour';
import { useNutritionStore } from '@/features/nutrition/store/nutrition-store';
import { useNutritionUIStore } from '@/features/nutrition/store/nutrition-ui-store';
import type { Meal, MealSlot, SavedMeal } from '@/features/nutrition/types/nutrition';
import { fmtDate } from '@/lib/dates';

interface MealEditor {
  meal?: Meal;
  template?: Parameters<typeof MealSheet>[0]['template'];
  slotID?: string;
}

type Panel = 'targets' | 'rule' | 'tiers' | 'quick' | 'recent' | 'add' | 'paste' | 'presets' | 'aliases' | null;

export default function NutritionScreen() {
  const s = useNutritionScreen();
  const tour = useNutritionTour();
  const deleteSaved = useNutritionStore((st) => st.deleteSaved);
  const openCookbook = useNutritionUIStore((st) => st.openCookbook);
  const openPlanner = useNutritionUIStore((st) => st.openPlanner);
  const openScan = useNutritionUIStore((st) => st.openScan);
  const [editor, setEditor] = useState<MealEditor | null>(null);
  const [slotTarget, setSlotTarget] = useState<MealSlot | 'new' | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [using, setUsing] = useState<SavedMeal | null>(null);
  const [pasted, setPasted] = useState('');
  const [reviewing, setReviewing] = useState<string | null>(null);
  const slots = s.slotViews.map((v) => v.slot);
  const nextSlot = s.slotViews.find((v) => v.meals.length === 0)?.slot ?? slots[slots.length - 1];
  const close = () => setPanel(null);
  const editorSlot = slots.find((x) => x.id === editor?.slotID);
  const dayLabel = s.isToday ? 'today' : fmtDate(s.day);

  const pickAdd = (choice: AddChoice) => {
    if (choice === 'manual') {
      setPanel(null);
      setEditor({ slotID: nextSlot?.id });
      return;
    }
    if (choice === 'paste') return setPanel('paste');
    if (choice === 'quick') return setPanel('quick');
    if (choice === 'preset') return setPanel('presets');
    if (choice === 'scan') {
      setPanel(null);
      openScan({ mode: 'meal', profileID: s.profile.id, slotID: nextSlot?.id, defaultAt: s.timeOnDay(nextSlot) });
      return;
    }
    if (choice === 'recipe') {
      setPanel(null);
      openCookbook({ forLog: true });
    }
  };

  return (
    <KeyboardAwareScrollView
      ref={tour.scrollRef}
      onScroll={(e) => tour.onScroll(e.nativeEvent.contentOffset.y)}
      scrollEventThrottle={16}
      bottomOffset={96}
      className="flex-1 bg-background"
      contentContainerClassName="px-3 pt-safe-offset-2 pb-safe-offset-22 gap-2.5"
      keyboardShouldPersistTaps="handled">
      <TopBar />
      <ScreenHeader icon="food-apple" iconColor={Palette.mint} title="Nutrition" subtitle="Fuel your goals" art={require('../../assets/images/art/mascot-nutrition.png')} />
      <DaySwitcher day={s.day} isToday={s.isToday} onChange={s.setDay} />
      <TargetsCard
        total={s.total}
        net={s.net}
        targets={s.targets}
        rule={s.rule}
        lastMealAt={s.lastMealAt}
        isToday={s.isToday}
        onEdit={() => setPanel('targets')}
        onRule={() => setPanel('rule')}
        onMetrics={() => setPanel('tiers')}
      />
      <View className="flex-row gap-2">
        <MintButton label="Quick log" icon="lightning-bolt" variant="ghost" onPress={() => setPanel('quick')} className="flex-1" />
        <MintButton label="Repeat recent" icon="history" variant="ghost" onPress={() => setPanel('recent')} className="flex-1" />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Replay the Nutrition tour"
        onPress={tour.start}
        className="flex-row items-center gap-1.5 self-end rounded-full bg-inset px-3 py-1.5">
        <Icon name="map-marker-path" size={14} color={Palette.sky} />
        <Text className="text-xs font-semibold text-muted">Nutrition tour</Text>
      </Pressable>
      {s.slotViews.map((v, i) => {
        const card = (
          <MealSlotCard
            key={v.slot.id}
            view={v}
            index={i}
            onRepeat={() => {
              if (s.repeatLast(v)) Presets.System.notificationSuccess();
            }}
            onMenu={() => setSlotTarget(v.slot)}
            onOpenMeal={(meal) => setEditor({ meal })}
            onAdd={() => setEditor({ slotID: v.slot.id })}
          />
        );
        return i === 0 ? (
          <View key={v.slot.id} ref={tour.targets.slots} collapsable={false}>
            {card}
          </View>
        ) : (
          card
        );
      })}
      <View ref={tour.targets.add} collapsable={false} className="flex-row gap-2">
        <MintButton label="Add a meal" icon="plus" variant="indigo" onPress={() => setPanel('add')} className="flex-1" />
        <MintButton label="Add slot" icon="playlist-plus" variant="ghost" onPress={() => setSlotTarget('new')} />
      </View>
      <View ref={tour.targets.cookbook} collapsable={false} className="flex-row gap-2">
        <MintButton label="Cookbook" sublabel="Recipes" icon="chef-hat" variant="ghost" onPress={() => openCookbook()} className="flex-1" />
        <MintButton label="Meal planner" sublabel="Week ahead" icon="calendar-week" variant="ghost" onPress={() => openPlanner()} className="flex-1" />
      </View>
      <View ref={tour.targets.drinks} collapsable={false}>
        <DrinksTrackerCard
          day={s.day}
          isToday={s.isToday}
          defaultAt={s.timeOnDay()}
          savedDrinks={s.savedDrinks}
          recentDrinks={s.recentDrinks}
          onAddToRecipe={(ingredients) => openCookbook({ ingredients })}
        />
      </View>
      <SavedMealsCard saved={s.saved} onUse={setUsing} onDelete={deleteSaved} />
      <MicrosCard total={s.total} targets={s.targets} rule={s.rule} onEdit={() => setPanel('tiers')} />
      <DisclaimerFooter />
      <MealSheet
        open={editor !== null}
        onClose={() => setEditor(null)}
        profileID={s.profile.id}
        slots={slots}
        meal={editor?.meal}
        template={editor?.template}
        slotID={editor?.slotID}
        defaultAt={s.timeOnDay(editorSlot)}
      />
      <QuickLogSheet open={panel === 'quick'} onClose={close} profileID={s.profile.id} slots={slots} slotID={nextSlot?.id} defaultAt={s.timeOnDay(nextSlot)} />
      <RepeatRecentSheet open={panel === 'recent'} onClose={close} recent={s.recent} dayLabel={dayLabel} onRepeat={(m) => s.repeatMeal(m)} />
      <UseSavedSheet
        saved={using}
        onClose={() => setUsing(null)}
        slots={slots}
        slotID={nextSlot?.id}
        at={() => s.timeOnDay(nextSlot)}
        onCustomize={(t) => {
          setUsing(null);
          setEditor({ template: { ...t, image: using?.image }, slotID: nextSlot?.id });
        }}
      />
      <AddMenuSheet open={panel === 'add'} onClose={close} onPick={pickAdd} hasPresets={s.saved.length > 0} />
      <PasteSheet
        open={panel === 'paste'}
        initial={pasted}
        onClose={close}
        onRead={(t) => {
          setPasted(t);
          setPanel(null);
          setReviewing(t);
        }}
      />
      <PasteReviewSheet
        text={reviewing}
        source="paste"
        onClose={() => {
          setReviewing(null);
          setPasted('');
        }}
        onBack={() => {
          setReviewing(null);
          setPanel('paste');
        }}
        profileID={s.profile.id}
        slots={slots}
        slotID={nextSlot?.id}
        defaultAt={s.timeOnDay(nextSlot)}
        onAddToRecipe={(ingredients) => openCookbook({ ingredients })}
      />
      <PresetPickerSheet
        open={panel === 'presets'}
        saved={s.saved}
        onClose={close}
        onPick={(saved) => {
          setPanel(null);
          setUsing(saved);
        }}
      />
      <NetCarbSheet open={panel === 'rule'} onClose={close} onAliases={() => setPanel('aliases')} />
      <PasteAliasesSheet open={panel === 'aliases'} profileID={s.profile.id} onClose={close} />
      <MetricTiersSheet open={panel === 'tiers'} onClose={close} />
      <SlotSheet target={slotTarget} profileID={s.profile.id} onClose={() => setSlotTarget(null)} onAddMeal={(slot) => setEditor({ slotID: slot.id })} />
      <TargetsSheet open={panel === 'targets'} onClose={close} profileID={s.profile.id} targets={s.targets} />
      <SpotlightTour
        step={tour.step}
        index={tour.index ?? 0}
        count={tour.count}
        rect={tour.rect}
        bounds={tour.bounds}
        onBack={tour.back}
        onNext={tour.next}
        onSkip={tour.skip}
      />
    </KeyboardAwareScrollView>
  );
}
