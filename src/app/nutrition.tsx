import { useState } from "react";
import { Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Presets } from "react-native-pulsar";

import { DisclaimerFooter } from "@/components/disclaimer-footer";
import { Icon } from "@/components/icon-badge";
import { MintButton } from "@/components/mint-button";
import { Pressable } from "@/components/pressable";
import { ScreenHeader } from "@/components/screen-header";
import { TopBar } from "@/components/top-bar";
import { Palette } from "@/constants/theme";
import { AddEntrySheet } from "@/features/nutrition/components/add-entry-sheet";
import { DateBar } from "@/components/date-bar";
import { DrinkSheet } from "@/features/nutrition/components/drink-sheet";
import { ImportGuideSheet } from "@/features/nutrition/components/drinks-help";
import { DrinksTrackerCard } from "@/features/nutrition/components/drinks-tracker-card";
import { MealSheet } from "@/features/nutrition/components/meal-sheet";
import { MealSlotCard } from "@/features/nutrition/components/meal-slot-card";
import { MetricTiersSheet } from "@/features/nutrition/components/metric-tiers-sheet";
import { NetCarbSheet } from "@/features/nutrition/components/net-carb-sheet";
import { PasteAliasesSheet } from "@/features/nutrition/components/paste-aliases-sheet";
import { PasteReviewSheet } from "@/features/nutrition/components/paste-review-sheet";
import { PasteSheet } from "@/features/nutrition/components/paste-sheet";
import { QuickLogSheet } from "@/features/nutrition/components/quick-log-sheet";
import { RepeatRecentSheet } from "@/features/nutrition/components/repeat-recent-sheet";
import { SavedLibraryCard } from "@/features/nutrition/components/saved-library-card";
import { SavedLibrarySheet } from "@/features/nutrition/components/saved-library-sheet";
import { SuggestionsSheet } from "@/features/nutrition/components/suggestions-sheet";
import { SpotlightTour } from "@/features/nutrition/components/spotlight-tour";
import { SlotSheet } from "@/features/nutrition/components/slot-sheet";
import { TargetsSheet } from "@/features/nutrition/components/targets-sheet";
import { TargetsCard } from "@/features/nutrition/components/targets-card";
import { ThirdSlotCard } from "@/features/nutrition/components/third-slot-card";
import { useImportFile } from "@/features/import-kit/hooks/use-import-file";
import { UseSavedSheet } from "@/features/nutrition/components/use-saved-sheet";
import { useNutritionScreen } from "@/features/nutrition/hooks/use-nutrition-screen";
import { useNutritionTour } from "@/features/nutrition/hooks/use-nutrition-tour";
import { useNutritionStore } from "@/features/nutrition/store/nutrition-store";
import { useNutritionUIStore } from "@/features/nutrition/store/nutrition-ui-store";
import type {
  EntryKind,
  EntryMethod,
  Meal,
  MealSlot,
  SavedMeal,
} from "@/features/nutrition/types/nutrition";
import { logPreset } from "@/features/nutrition/utils/log-preset";
import { dayKey, fmtDate } from "@/lib/dates";

interface MealEditor {
  meal?: Meal;
  template?: Parameters<typeof MealSheet>[0]["template"];
  slotID?: string;
}

type Panel =
  | "targets"
  | "rule"
  | "tiers"
  | "quick"
  | "recent"
  | "add"
  | "paste"
  | "library"
  | "guide"
  | "drink"
  | "aliases"
  | "suggest"
  | null;

interface Review {
  text: string;
  kind: EntryKind;
}

export default function NutritionScreen() {
  const s = useNutritionScreen();
  const tour = useNutritionTour();
  const addSlot = useNutritionStore((st) => st.addSlot);
  const thirdSlotHidden = useNutritionStore(
    (st) => st.thirdSlotHidden?.[s.profile.id] ?? false,
  );
  const setThirdSlotHidden = useNutritionStore((st) => st.setThirdSlotHidden);
  const importFile = useImportFile();
  const openCookbook = useNutritionUIStore((st) => st.openCookbook);
  const openPlanner = useNutritionUIStore((st) => st.openPlanner);
  const openGrocery = useNutritionUIStore((st) => st.openGrocery);
  const openScan = useNutritionUIStore((st) => st.openScan);
  const [editor, setEditor] = useState<MealEditor | null>(null);
  const [slotTarget, setSlotTarget] = useState<MealSlot | "new" | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [using, setUsing] = useState<SavedMeal | null>(null);
  const [pasted, setPasted] = useState("");
  const [reviewing, setReviewing] = useState<Review | null>(null);
  const [kind, setKind] = useState<EntryKind>("food");
  const [fileNote, setFileNote] = useState("");
  const [libraryFilter, setLibraryFilter] = useState<"all" | "food" | "drinks">(
    "all",
  );
  const slots = s.slotViews.map((v) => v.slot);
  const nextSlot =
    s.slotViews.find((v) => v.meals.length === 0)?.slot ??
    slots[slots.length - 1];
  const close = () => setPanel(null);
  const editorSlot = slots.find((x) => x.id === editor?.slotID);
  const dayLabel = s.isToday ? "today" : fmtDate(s.day);

  const todayKey = dayKey(new Date());
  const shownKey = dayKey(s.day);
  const slotTitle = (x?: MealSlot) =>
    x ? (x.label ? `${x.name} · ${x.label}` : x.name) : undefined;
  const drinkAt = () => s.timeOnDay();
  const allSaved = [...s.saved, ...s.savedDrinks];

  const openAdd = (k: EntryKind) => {
    setKind(k);
    setFileNote("");
    setPanel("add");
  };

  const openFile = async () => {
    const res = await importFile();
    if (!res) return;
    if (!res.ok) return setFileNote(res.note);
    setPanel(null);
    setReviewing({ text: res.text, kind });
  };

  const pickAdd = (method: EntryMethod) => {
    const drink = kind === "drink";
    if (method === "file") return void openFile();
    if (method === "paste") return setPanel("paste");
    if (method === "quick") return setPanel(drink ? "drink" : "quick");
    if (method === "saved") {
      setLibraryFilter(drink ? "drinks" : "food");
      return setPanel("library");
    }
    if (method === "manual") {
      if (drink) return setPanel("drink");
      setPanel(null);
      setEditor({ slotID: nextSlot?.id });
      return;
    }
    if (method === "scan") {
      setPanel(null);
      if (drink)
        return openScan({
          mode: "drink",
          profileID: s.profile.id,
          defaultAt: drinkAt(),
        });
      openScan({
        mode: "meal",
        profileID: s.profile.id,
        slotID: nextSlot?.id,
        defaultAt: s.timeOnDay(nextSlot),
      });
      return;
    }
    setPanel(null);
    openCookbook({ forLog: true });
  };

  const quickLog = (saved: SavedMeal) => {
    logPreset(
      saved,
      nextSlot?.id,
      saved.drink ? drinkAt() : s.timeOnDay(nextSlot),
    );
    Presets.System.notificationSuccess();
  };

  return (
    <KeyboardAwareScrollView
      ref={tour.scrollRef}
      onScroll={(e) => tour.onScroll(e.nativeEvent.contentOffset.y)}
      scrollEventThrottle={16}
      bottomOffset={96}
      className="flex-1 bg-background"
      contentContainerClassName="px-3 pt-safe-offset-2 pb-safe-offset-22 gap-2.5"
      keyboardShouldPersistTaps="handled"
    >
      <View ref={tour.targets.top} collapsable={false}>
        <TopBar />
      </View>
      <View ref={tour.targets.header} collapsable={false}>
        <ScreenHeader
          icon="food-apple"
          iconColor={Palette.mint}
          title="Nutrition"
          subtitle="Fuel your goals"
          art={require("../../assets/images/art/mascot-nutrition.png")}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Replay the Nutrition tour"
        onPress={tour.start}
        className="flex-row items-center gap-1.5 self-end rounded-full bg-inset px-3 py-1.5"
      >
        <Icon name="map-marker-path" size={14} color={Palette.sky} />
        <Text className="text-xs font-semibold text-muted">Nutrition tour</Text>
      </Pressable>
      <View ref={tour.targets.day} collapsable={false}>
        <DateBar />
      </View>
      <View ref={tour.targets.targets} collapsable={false}>
        <TargetsCard
          total={s.total}
          net={s.net}
          targets={s.targets}
          rule={s.rule}
          lastMealAt={s.lastMealAt}
          isToday={s.isToday}
          onEdit={() => setPanel("targets")}
          onRule={() => setPanel("rule")}
          onMetrics={() => setPanel("tiers")}
        />
      </View>
      <View className="flex-row gap-2">
        <MintButton
          label="Quick log"
          icon="lightning-bolt"
          variant="ghost"
          onPress={() => setPanel("quick")}
          className="flex-1"
        />
        <MintButton
          label="Repeat recent"
          icon="history"
          variant="ghost"
          onPress={() => setPanel("recent")}
          className="flex-1"
        />
      </View>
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
        return card;
      })}
      {slots.length === 2 && !thirdSlotHidden ? (
        <ThirdSlotCard
          onAdd={() => addSlot(s.profile.id, "")}
          onDismiss={() => setThirdSlotHidden(s.profile.id, true)}
        />
      ) : null}
      <View className="gap-2">
        <MintButton
          label="Add food or drink"
          icon="plus"
          variant="indigo"
          onPress={() => openAdd("food")}
        />
        <MintButton
          label="Add a meal slot"
          icon="playlist-plus"
          variant="ghost"
          onPress={() => setSlotTarget("new")}
        />
      </View>
      <View ref={tour.targets.library} collapsable={false} className="gap-2.5">
        <View className="flex-row gap-2">
          <MintButton
            label="Cookbook"
            sublabel="Recipes"
            icon="chef-hat"
            variant="ghost"
            onPress={() => openCookbook()}
            className="flex-1"
          />
          <MintButton
            label="Meal planner"
            sublabel="Week ahead"
            icon="calendar-week"
            variant="ghost"
            onPress={() => openPlanner()}
            className="flex-1"
          />
        </View>
        <View className="flex-row gap-2">
          <MintButton
            label="Grocery list"
            sublabel="From your plan"
            icon="cart-outline"
            variant="ghost"
            onPress={() => openGrocery()}
            className="flex-1"
          />
          <MintButton
            label="What fits"
            sublabel="Room left"
            icon="format-list-checks"
            variant="ghost"
            onPress={() => setPanel("suggest")}
            className="flex-1"
          />
        </View>
      </View>
      <View>
        <DrinksTrackerCard
          day={s.day}
          isToday={s.isToday}
          defaultAt={s.timeOnDay()}
          savedDrinks={s.savedDrinks}
          recentDrinks={s.recentDrinks}
          onAddToRecipe={(ingredients) => openCookbook({ ingredients })}
        />
      </View>
      <SavedLibraryCard
        saved={allSaved}
        onLog={quickLog}
        onOpen={() => {
          setLibraryFilter("all");
          setPanel("library");
        }}
      />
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
      <QuickLogSheet
        open={panel === "quick"}
        onClose={close}
        profileID={s.profile.id}
        slots={slots}
        slotID={nextSlot?.id}
        defaultAt={s.timeOnDay(nextSlot)}
      />
      <RepeatRecentSheet
        open={panel === "recent"}
        onClose={close}
        recent={s.recent}
        dayLabel={dayLabel}
        onRepeat={(m) => s.repeatMeal(m)}
      />
      <UseSavedSheet
        saved={using}
        onClose={() => setUsing(null)}
        slots={slots}
        slotID={nextSlot?.id}
        at={() => s.timeOnDay(nextSlot)}
        onCustomize={(t) => {
          setUsing(null);
          setEditor({
            template: { ...t, image: using?.image },
            slotID: nextSlot?.id,
          });
        }}
      />
      <AddEntrySheet
        open={panel === "add"}
        onClose={close}
        kind={kind}
        onKind={(k) => {
          setKind(k);
          setFileNote("");
        }}
        onPick={pickAdd}
        onGuide={() => setPanel("guide")}
        dayKey={shownKey}
        todayKey={todayKey}
        slotName={slotTitle(nextSlot)}
        savedCount={kind === "drink" ? s.savedDrinks.length : s.saved.length}
        fileNote={fileNote}
      />
      <SuggestionsSheet
        open={panel === "suggest"}
        onClose={close}
        profileID={s.profile.id}
        day={s.day}
        dayLabel={dayLabel}
        total={s.total}
        targets={s.targets}
        slots={slots}
        slotID={nextSlot?.id}
      />
      <ImportGuideSheet
        open={panel === "guide"}
        onClose={() => setPanel("add")}
        topic={kind === "drink" ? "drinks" : "food"}
      />
      <SavedLibrarySheet
        open={panel === "library"}
        onClose={close}
        profileID={s.profile.id}
        initialFilter={libraryFilter}
        dayKey={shownKey}
        todayKey={todayKey}
        slotID={nextSlot?.id}
        slotName={slotTitle(nextSlot)}
        foodAt={() => s.timeOnDay(nextSlot)}
        drinkAt={drinkAt}
        onAdjust={(saved) => {
          setPanel(null);
          setUsing(saved);
        }}
      />
      <DrinkSheet
        open={panel === "drink"}
        onClose={close}
        profileID={s.profile.id}
        defaultAt={drinkAt()}
        savedDrinks={s.savedDrinks}
        recentDrinks={s.recentDrinks}
      />
      <PasteSheet
        open={panel === "paste"}
        variant={kind === "drink" ? "drinks" : undefined}
        initial={pasted}
        onClose={close}
        onRead={(t) => {
          setPasted(t);
          setPanel(null);
          setReviewing({ text: t, kind });
        }}
      />
      <PasteReviewSheet
        text={reviewing?.text ?? null}
        source="paste"
        mode={reviewing?.kind === "drink" ? "drink" : undefined}
        onClose={() => {
          setReviewing(null);
          setPasted("");
        }}
        onBack={() => {
          setReviewing(null);
          setPanel("paste");
        }}
        profileID={s.profile.id}
        slots={reviewing?.kind === "drink" ? [] : slots}
        slotID={reviewing?.kind === "drink" ? undefined : nextSlot?.id}
        defaultAt={
          reviewing?.kind === "drink" ? drinkAt() : s.timeOnDay(nextSlot)
        }
        onAddToRecipe={(ingredients) => openCookbook({ ingredients })}
      />
      <NetCarbSheet
        open={panel === "rule"}
        onClose={close}
        onAliases={() => setPanel("aliases")}
      />
      <PasteAliasesSheet
        open={panel === "aliases"}
        profileID={s.profile.id}
        onClose={close}
      />
      <MetricTiersSheet open={panel === "tiers"} onClose={close} />
      <SlotSheet
        target={slotTarget}
        profileID={s.profile.id}
        onClose={() => setSlotTarget(null)}
        onAddMeal={(slot) => setEditor({ slotID: slot.id })}
      />
      <TargetsSheet
        open={panel === "targets"}
        onClose={close}
        profileID={s.profile.id}
        targets={s.targets}
      />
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
