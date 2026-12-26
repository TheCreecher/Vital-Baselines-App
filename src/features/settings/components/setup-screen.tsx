import { useEffect, useState } from "react";
import {
  BackHandler,
  Keyboard,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  KeyboardAwareScrollView,
  KeyboardStickyView,
} from "react-native-keyboard-controller";
import { Presets } from "react-native-pulsar";
import Animated from "react-native-reanimated";
import { useUniwind } from "uniwind";

import { AppLogo } from "@/components/app-logo";
import { Card } from "@/components/card";
import { Chip } from "@/components/chip";
import { FieldInput } from "@/components/field-input";
import { Icon, type IconName } from "@/components/icon-badge";
import { Pressable } from "@/components/pressable";
import { Segmented } from "@/components/segmented";
import { applyPalette, Palette } from "@/constants/theme";
import {
  DEFAULT_PROFILE_NAME,
  DEFAULT_UNITS,
  useProfileStore,
} from "@/features/profile/store/profile-store";
import type { Sex, Units } from "@/features/profile/types/profile";
import { Disclaimer } from "@/features/settings/components/settings-screen";
import {
  DEFAULT_PURPOSES,
  displayName,
  PURPOSES,
  useNoticeDue,
  useSettingsStore,
  useUIStore,
} from "@/features/settings/store/settings-store";
import type {
  BodyBasics,
  Purpose,
  SetupArchetype,
} from "@/features/settings/types/settings-state";
import { useLogStore } from "@/features/log/store/log-store";
import {
  DEFAULT_TARGETS,
  useNutritionStore,
} from "@/features/nutrition/store/nutrition-store";
import { SetupTargetsCard } from "@/features/nutrition/components/setup-targets-card";
import type { BMRFormula, GoalOffset, MetabolicInputs, TargetsDraft } from "@/features/nutrition/types/nutrition";
import { IN_CM, LB_KG, buildMetabolic, targetsFrom } from "@/features/nutrition/utils/metabolic-form";
import { ACTIVITY, DEFAULT_METABOLIC, GOAL_OFFSET } from "@/features/nutrition/utils/plan";
import { parseNumber } from "@/lib/units";
import type { SectionID } from "@/features/log/types/log";
import { MetricPicker } from "@/features/selection/components/metric-picker";
import { DailyFormPicker } from "@/features/log/components/daily-form-picker";
import { applyPurposeOn } from "@/features/settings/utils/purpose-effects";
import { useSelectionStore } from "@/features/selection/store/selection-store";
import {
  defaultKeys,
  SECTION_PURPOSE,
  sectionKeys,
} from "@/features/selection/utils/pick-catalog";
import { ArchetypeStep } from "@/features/settings/components/archetype-step";
import { seedPurposesForArchetype } from "@/features/settings/utils/setup-archetype";
import { cn } from "@/lib/cn";
import { fadeIn } from "@/lib/motion";

type Step = "archetype" | "purpose" | "profile" | "metrics" | "daily";

/**
 * First launch: step 1 picks what to track, step 2 creates the profile. Nothing is saved until
 * the profile step finishes. Reopened from Settings with a profile already saved, it edits purposes only.
 */
/** Setup opens only after the opening notice is read; iOS shows one Modal at a time, so it waits for the notice's fade. */
const AFTER_NOTICE_MS = 450;

export function SetupScreen() {
  const onboarded = useSettingsStore((s) => s.onboarded);
  const hasProfile = useProfileStore((s) => s.profiles.length > 0);
  const setupOpen = useUIStore((s) => s.setupOpen);
  const noticeOpen = useUIStore((s) => s.noticeOpen);
  const metricsPending = useSettingsStore((s) => s.metricsPending);
  const blocked = useNoticeDue() || noticeOpen;
  const [ready, setReady] = useState(!blocked);
  useEffect(() => {
    if (blocked) {
      setReady(false);
      return;
    }
    const t = setTimeout(() => setReady(true), AFTER_NOTICE_MS);
    return () => clearTimeout(t);
  }, [blocked]);
  const visible = ready && (!onboarded || !hasProfile || setupOpen || metricsPending);
  const close = useUIStore((s) => s.closeSetup);
  const { theme } = useUniwind();
  const inWindow = Platform.OS === "android";
  useEffect(() => {
    if (!inWindow || !visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (hasProfile) close();
      return true;
    });
    const { remove: detach } = sub;
    return () => detach.call(sub);
  }, [inWindow, visible, hasProfile, close]);
  // Android: drawn in the main window, because an Android Modal is its own window and the
  // keyboard insets never reach it, so the keyboard covered the fields and the Save button.
  if (inWindow) {
    return visible ? (
      <Animated.View
        entering={fadeIn}
        style={StyleSheet.absoluteFill}
        className="bg-background"
      >
        <SetupBody
          key={theme}
          needsProfile={!hasProfile}
          startOnMetrics={hasProfile && metricsPending}
          onDone={close}
        />
      </Animated.View>
    ) : null;
  }
  return (
    <Modal
      visible={visible}
      animationType="fade"
      onRequestClose={hasProfile ? close : undefined}
      statusBarTranslucent
    >
      {visible ? (
        <SetupBody
          key={theme}
          needsProfile={!hasProfile}
          startOnMetrics={hasProfile && metricsPending}
          onDone={close}
        />
      ) : null}
    </Modal>
  );
}

function SetupBody({
  needsProfile,
  startOnMetrics,
  onDone,
}: {
  needsProfile: boolean;
  startOnMetrics: boolean;
  onDone: () => void;
}) {
  const { theme: resolved } = useUniwind();
  applyPalette(resolved === "light" ? "light" : "dark");
  const current = useSettingsStore((s) => s.purposes);
  const finish = useSettingsStore((s) => s.finishOnboarding);
  const addProfile = useProfileStore((s) => s.addProfile);
  const setMetricsPending = useSettingsStore((s) => s.setMetricsPending);
  const setPurposes = useSettingsStore((s) => s.setPurposes);
  const activeID = useProfileStore((s) => s.activeProfileID);
  const savedResume = useSettingsStore((s) => s.setupResume);
  const saveSetupResume = useSettingsStore((s) => s.saveSetupResume);
  const clearSetupResume = useSettingsStore((s) => s.clearSetupResume);
  const [step, setStep] = useState<Step>(
    startOnMetrics ? "metrics" : needsProfile ? (savedResume?.step ?? "archetype") : "purpose",
  );
  const [archetype, setArchetype] = useState<SetupArchetype | null>(savedResume?.archetype ?? null);
  const [picked, setPicked] = useState<Purpose[]>(
    needsProfile ? (savedResume?.picked ?? []) : current,
  );

  const toPurposeDone = (list: Purpose[]) => {
    setPicked(list);
    if (needsProfile) {
      saveSetupResume({ step: "profile", picked: list, archetype });
      setStep("profile");
      return;
    }
    Presets.System.notificationSuccess();
    if (list.includes("mental") && !current.includes("mental")) applyPurposeOn("mental");
    finish(list);
    onDone();
  };

  const saveProfile = (name: string, sex: Sex, units: Units, body: BodyBasics, draft?: TargetsDraft) => {
    const id = addProfile(name, sex, units);
    const metabolic = setupMetabolic(sex, body, draft);
    if (draft) useNutritionStore.getState().setTargets(id, targetsFrom(metabolic, draft.presetID).targets);
    if (!draft && hasBasics(body)) useNutritionStore.getState().setTargets(id, { ...DEFAULT_TARGETS, metabolic });
    useSelectionStore.getState().setKeys(id, defaultKeys(picked));
    setMetricsPending(true);
    finish(picked);
    saveSetupResume({ step: "metrics", picked, archetype });
    setStep("metrics");
  };

  const finishMetrics = () => {
    const keys = useSelectionStore.getState().byProfile[activeID] ?? [];
    const { customFields } = useLogStore.getState();
    const needed = new Set(useSettingsStore.getState().purposes);
    for (const id of Object.keys(SECTION_PURPOSE) as SectionID[]) {
      if (sectionKeys(id, activeID, customFields).some((k) => keys.includes(k)))
        needed.add(SECTION_PURPOSE[id][0]);
    }
    if (keys.some((k) => k === "lab:quick" || k.startsWith("panel:")))
      needed.add("labs");
    if (keys.some((k) => k.startsWith("mind:"))) needed.add("mental");
    if (
      keys.some(
        (k) =>
          k.startsWith("session:") ||
          k.startsWith("macro:") ||
          k.startsWith("micro:"),
      )
    )
      needed.add("health");
    setPurposes(Array.from(needed));
    setMetricsPending(false);
    clearSetupResume();
    Presets.System.notificationSuccess();
    onDone();
  };

  if (step === "archetype")
    return (
      <ArchetypeStep
        onPick={(a) => {
          const seeded = seedPurposesForArchetype(a);
          setArchetype(a);
          setPicked(seeded);
          saveSetupResume({ step: "purpose", picked: seeded, archetype: a });
          setStep("purpose");
        }}
      />
    );
  if (step === "metrics")
    return <MetricsStep profileID={activeID} onDone={() => setStep("daily")} />;
  if (step === "daily")
    return <DailyFormStep profileID={activeID} onBack={() => setStep("metrics")} onDone={finishMetrics} />;
  return step === "purpose" ? (
    <PurposeStep
      picked={picked}
      setPicked={setPicked}
      stepped={needsProfile}
      onSkip={() => toPurposeDone(DEFAULT_PURPOSES)}
      onNext={() => toPurposeDone(picked)}
    />
  ) : (
    <ProfileStep onBack={() => setStep("purpose")} onSave={saveProfile} />
  );
}

interface PurposeStepProps {
  picked: Purpose[];
  setPicked: (p: Purpose[]) => void;
  stepped: boolean;
  onSkip: () => void;
  onNext: () => void;
}

function PurposeStep({
  picked,
  setPicked,
  stepped,
  onSkip,
  onNext,
}: PurposeStepProps) {
  const appName = useSettingsStore((s) => s.appName);
  const toggle = (p: Purpose) =>
    setPicked(
      picked.includes(p) ? picked.filter((x) => x !== p) : [...picked, p],
    );
  const nextLabel = stepped ? "Continue" : "Save";
  return (
    <Animated.View entering={fadeIn} className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-safe-offset-4 pb-12 gap-6"
      >
        <View className="flex-row items-center gap-3">
          <AppLogo className="size-12 rounded-2xl" />
          <View className="flex-1 gap-0.5">
            <Text className="text-lg font-bold text-foreground">
              {displayName(appName)}
            </Text>
            {stepped ? (
              <Text className="text-xs font-semibold uppercase tracking-wider text-accent">
                Step 2 of 5
              </Text>
            ) : null}
          </View>
        </View>
        <View className="gap-2">
          <Text className="text-3xl font-bold text-foreground">
            What are you tracking?
          </Text>
          <Text className="text-base text-muted">
            Pick one or more. Only those modules show up, and you can change
            this any time in Settings without losing data.
          </Text>
        </View>
        <View className="gap-3">
          {PURPOSES.map((p) => {
            const on = picked.includes(p.id);
            return (
              <Pressable
                key={p.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => toggle(p.id)}
                className={cn(
                  "flex-row items-center gap-4 rounded-xl border p-4",
                  on ? "border-accent bg-inset" : "border-border bg-field",
                )}
              >
                <View
                  className={cn(
                    "size-12 items-center justify-center rounded-2xl",
                    on ? "bg-accent" : "bg-inset",
                  )}
                >
                  <Icon
                    name={p.icon as IconName}
                    size={24}
                    color={on ? Palette.onAccent : Palette.muted}
                  />
                </View>
                <View className="flex-1 gap-0.5">
                  <Text className="text-base font-semibold text-foreground">
                    {p.title}
                  </Text>
                  <Text className="text-sm text-muted">{p.body}</Text>
                </View>
                <Icon
                  name={
                    on
                      ? "checkbox-marked-circle"
                      : "checkbox-blank-circle-outline"
                  }
                  size={24}
                  color={on ? Palette.sky : Palette.dim}
                />
              </Pressable>
            );
          })}
        </View>
        <Disclaimer />
      </ScrollView>
      <View className="gap-2 border-t border-border bg-background px-5 pt-3 pb-safe-offset-4">
        <Pressable
          accessibilityRole="button"
          isDisabled={picked.length === 0}
          onPress={onNext}
          className={cn(
            "items-center rounded-full bg-accent py-4",
            picked.length ? null : "opacity-50",
          )}
        >
          <Text className="text-base font-semibold text-on-accent">
            {picked.length ? nextLabel : "Pick at least one"}
          </Text>
        </Pressable>
        {stepped ? (
          <Pressable
            accessibilityRole="button"
            onPress={onSkip}
            className="items-center rounded-full py-3"
          >
            <Text className="text-base font-medium text-muted">
              Skip · Health & Labs default
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

const SEX_VALUES = ["male", "female", "custom"] as const;

function ProfileStep({
  onBack,
  onSave,
}: {
  onBack: () => void;
  onSave: (name: string, sex: Sex, units: Units, body: BodyBasics, draft?: TargetsDraft) => void;
}) {
  const [name, setName] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [age, setAge] = useState("");
  const [activity, setActivity] = useState(DEFAULT_METABOLIC.activity);
  const [sex, setSex] = useState<Sex>("custom");
  const [units, setUnits] = useState<Units>(DEFAULT_UNITS);
  const [targetsOpen, setTargetsOpen] = useState(false);
  const [goal, setGoal] = useState<GoalOffset>("maintain");
  const [formula, setFormula] = useState<BMRFormula>("mifflin");
  const [bodyFat, setBodyFat] = useState("");
  const [presetID, setPresetID] = useState("balanced");
  const set =
    <K extends keyof Units>(k: K) =>
    (v: Units[K]) => {
      Keyboard.dismiss();
      setUnits({ ...units, [k]: v });
    };
  const pickSex = (v: Sex) => {
    Keyboard.dismiss();
    setSex(v);
  };
  const trimmed = name.trim();
  const body = (): BodyBasics => {
    const h = parseNumber(height);
    const w = parseNumber(weight);
    const a = parseNumber(age);
    const anything = h !== undefined || w !== undefined || a !== undefined;
    return {
      heightCm: h === undefined ? undefined : units.length === "in" ? h * IN_CM : h,
      weightKg: w === undefined ? undefined : units.weight === "lb" ? w * LB_KG : w,
      age: a === undefined ? undefined : Math.round(a),
      activity: anything || activity !== DEFAULT_METABOLIC.activity ? activity : undefined,
    };
  };
  const draft = (): TargetsDraft | undefined => {
    if (!targetsOpen) return undefined;
    const bf = parseNumber(bodyFat);
    return { goal, formula, presetID, bodyFatPct: bf !== undefined && bf > 0 && bf < 100 ? bf : undefined };
  };

  return (
    <Animated.View entering={fadeIn} className="flex-1 bg-background">
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        className="flex-1"
        contentContainerClassName="px-5 pt-safe-offset-4 pb-6 gap-6"
      >
        <View className="flex-row items-center gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to purposes"
            onPress={onBack}
            className="size-11 items-center justify-center rounded-full border border-border bg-surface"
          >
            <Icon name="chevron-left" size={24} color={Palette.text} />
          </Pressable>
          <Text className="flex-1 text-xs font-semibold uppercase tracking-wider text-accent">
            Step 3 of 5
          </Text>
        </View>
        <View className="gap-2">
          <Text className="text-3xl font-bold text-foreground">
            Create Your Profile
          </Text>
          <Text className="text-base text-muted">
            Your log, labs and units are kept per profile. You can add more
            profiles or change units later.
          </Text>
        </View>

        <Card className="gap-4">
          <FieldInput
            label="Profile name"
            value={name}
            onChangeText={setName}
            placeholder="Your name or a nickname"
          />
          <View className="gap-2">
            <Text className="text-xs text-muted">Profile type</Text>
            <Segmented
              values={SEX_VALUES}
              labels={["Male", "Female", "Custom"]}
              value={sex}
              onChange={pickSex}
            />
            <Text className="text-xs text-muted">
              Only used to pick which body measurements and reference labels to
              show.
            </Text>
          </View>
        </Card>

        <Card className="gap-4">
          <Text className="text-base font-semibold text-foreground">
            Preferred units
          </Text>
          <UnitRow label="Length">
            <Segmented
              values={["in", "cm"] as const}
              labels={["in", "cm"]}
              value={units.length}
              onChange={set("length")}
            />
          </UnitRow>
          <UnitRow label="Weight">
            <Segmented
              values={["lb", "kg"] as const}
              labels={["lbs", "kg"]}
              value={units.weight}
              onChange={set("weight")}
            />
          </UnitRow>
          <UnitRow label="Fluids">
            <Segmented
              values={["oz", "ml", "l"] as const}
              labels={["oz", "mL", "L"]}
              value={units.fluid}
              onChange={set("fluid")}
            />
          </UnitRow>
          <UnitRow label="Glucose">
            <Segmented
              values={["mgdl", "mmol"] as const}
              labels={["mg/dL", "mmol/L"]}
              value={units.glucose}
              onChange={set("glucose")}
            />
          </UnitRow>
          <View className="flex-row items-center justify-between gap-3">
            <Text className="text-sm text-foreground">Blood pressure</Text>
            <Text className="text-sm font-medium text-muted">mmHg</Text>
          </View>
        </Card>

        <Card className="gap-4">
          <View className="gap-1">
            <Text className="text-base font-semibold text-foreground">
              Body basics · optional
            </Text>
            <Text className="text-xs text-muted">
              Used only for the calorie estimate on Nutrition. Leave blank and
              add them later.
            </Text>
          </View>
          <View className="flex-row gap-3">
            <FieldInput
              className="flex-1"
              label="Height"
              value={height}
              onChangeText={setHeight}
              numeric
              unit={units.length}
              placeholder="Optional"
            />
            <FieldInput
              className="flex-1"
              label="Weight"
              value={weight}
              onChangeText={setWeight}
              numeric
              unit={units.weight}
              placeholder="Optional"
            />
          </View>
          <FieldInput
            label="Age"
            value={age}
            onChangeText={setAge}
            numeric
            unit="years"
            placeholder="Optional"
          />
          <View className="gap-2">
            <Text className="text-xs text-muted">Activity level</Text>
            <View className="flex-row flex-wrap gap-1.5">
              {ACTIVITY.map((a) => (
                <Chip
                  key={a.value}
                  label={a.label}
                  tone="indigo"
                  selected={activity === a.value}
                  onPress={() => {
                    Keyboard.dismiss();
                    setActivity(a.value);
                  }}
                />
              ))}
            </View>
          </View>
        </Card>

        <SetupTargetsCard
          open={targetsOpen}
          onToggle={() => setTargetsOpen(!targetsOpen)}
          basics={{ height, weight, age }}
          profile={sex}
          units={units}
          metabolic={setupMetabolic(sex, { ...body(), activity }, draft() ?? { goal, formula, presetID })}
          goal={goal}
          onGoal={setGoal}
          formula={formula}
          onFormula={setFormula}
          bodyFat={bodyFat}
          onBodyFat={setBodyFat}
          presetID={presetID}
          onPreset={setPresetID}
        />
      </KeyboardAwareScrollView>
      <KeyboardStickyView>
        <View className="gap-2 border-t border-border bg-background px-5 pt-3 pb-safe-offset-4">
          <Pressable
            accessibilityRole="button"
            isDisabled={!trimmed}
            onPress={() => onSave(trimmed, sex, units, body(), draft())}
            className={cn(
              "items-center rounded-full bg-accent py-4",
              trimmed ? null : "opacity-50",
            )}
          >
            <Text className="text-base font-semibold text-on-accent">
              {trimmed ? "Save profile" : "Enter a profile name"}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => onSave(DEFAULT_PROFILE_NAME, sex, units, body(), draft())}
            className="items-center rounded-full py-3"
          >
            <Text className="text-base font-medium text-muted">
              Skip · use “{DEFAULT_PROFILE_NAME}”
            </Text>
          </Pressable>
        </View>
      </KeyboardStickyView>
    </Animated.View>
  );
}

function MetricsStep({
  profileID,
  onDone,
}: {
  profileID: string;
  onDone: () => void;
}) {
  const count = useSelectionStore((s) => s.byProfile[profileID]?.length ?? 0);
  return (
    <Animated.View entering={fadeIn} className="flex-1 bg-background">
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        className="flex-1"
        contentContainerClassName="px-5 pt-safe-offset-4 pb-6 gap-6"
      >
        <Text className="text-xs font-semibold uppercase tracking-wider text-accent">
          Step 4 of 5
        </Text>
        <View className="gap-2">
          <Text className="text-3xl font-bold text-foreground">
            Choose What You Log
          </Text>
          <Text className="text-base text-muted">
            Open a category to pick exactly what shows up in Log, Nutrition,
            Trends, Labs and your visit report. A starting set is already ticked
            from your purposes. Change it any time in Settings; nothing you log
            is ever deleted by unticking.
          </Text>
        </View>
        <MetricPicker profileID={profileID} />
      </KeyboardAwareScrollView>
      <KeyboardStickyView>
        <View className="gap-2 border-t border-border bg-background px-5 pt-3 pb-safe-offset-4">
          <Pressable
            accessibilityRole="button"
            onPress={onDone}
            className="items-center rounded-full bg-accent py-4"
          >
            <Text className="text-base font-semibold text-on-accent">
              Continue · {count} selected
            </Text>
          </Pressable>
        </View>
      </KeyboardStickyView>
    </Animated.View>
  );
}

function DailyFormStep({
  profileID,
  onBack,
  onDone,
}: {
  profileID: string;
  onBack: () => void;
  onDone: () => void;
}) {
  return (
    <Animated.View entering={fadeIn} className="flex-1 bg-background">
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        className="flex-1"
        contentContainerClassName="px-5 pt-safe-offset-4 pb-6 gap-6"
      >
        <Text className="text-xs font-semibold uppercase tracking-wider text-accent">
          Step 5 of 5
        </Text>
        <View className="gap-2">
          <Text className="text-3xl font-bold text-foreground">
            Your Daily Form
          </Text>
          <Text className="text-base text-muted">
            Pick the fields for the Daily Quick Log, the one you fill in most
            days. Body audits, mental health and general health have their own
            forms. Change it any time from your profile or Settings.
          </Text>
        </View>
        <DailyFormPicker profileID={profileID} />
      </KeyboardAwareScrollView>
      <KeyboardStickyView>
        <View className="flex-row gap-2 border-t border-border bg-background px-5 pt-3 pb-safe-offset-4">
          <Pressable
            accessibilityRole="button"
            onPress={onBack}
            className="items-center rounded-full border border-border px-6 py-4"
          >
            <Text className="text-base font-semibold text-foreground">Back</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={onDone}
            className="flex-1 items-center rounded-full bg-accent py-4"
          >
            <Text className="text-base font-semibold text-on-accent">
              Finish setup
            </Text>
          </Pressable>
        </View>
      </KeyboardStickyView>
    </Animated.View>
  );
}

function UnitRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <View className="gap-2">
      <Text className="text-sm text-foreground">{label}</Text>
      {children}
    </View>
  );
}

function setupMetabolic(sex: Sex, body: BodyBasics, draft?: TargetsDraft): MetabolicInputs {
  return buildMetabolic({
    profile: sex,
    heightCm: body.heightCm,
    weightKg: body.weightKg,
    age: body.age,
    activity: body.activity,
    ...(draft ? { goal: draft.goal, offset: GOAL_OFFSET[draft.goal], formula: draft.formula, bodyFatPct: draft.bodyFatPct } : {}),
  });
}

function hasBasics(b: BodyBasics): boolean {
  return Object.values(b).some((v) => v !== undefined);
}
