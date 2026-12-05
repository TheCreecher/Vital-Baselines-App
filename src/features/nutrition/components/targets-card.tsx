import { useWindowDimensions, Text, View } from "react-native";

import { Card } from "@/components/card";
import { Icon } from "@/components/icon-badge";
import { ProgressBar, type BarTone } from "@/components/progress-bar";
import { Pressable } from "@/components/pressable";
import { Palette } from "@/constants/theme";
import { MacroRing } from "@/features/nutrition/components/macro-ring";
import type { Nutrients, Targets } from "@/features/nutrition/types/nutrition";
import { KCAL } from "@/features/nutrition/utils/plan";
import { useSelection } from "@/features/selection/store/selection-store";
import { useNow } from "@/hooks/use-now";
import { fmtDuration, fmtTime } from "@/lib/dates";

type TargetsCardProps = {
  total: Nutrients;
  net: number;
  fiber: number;
  targets: Targets;
  lastMealAt: string | undefined;
  onEdit: () => void;
};

export function TargetsCard({
  total,
  net,
  fiber,
  targets,
  lastMealAt,
  onEdit,
}: TargetsCardProps) {
  const now = useNow();
  const fasting = lastMealAt
    ? `Fasting ${fmtDuration(now - new Date(lastMealAt).getTime())} · since ${fmtTime(lastMealAt)}`
    : "Fasting · no meal logged yet";
  const { width } = useWindowDimensions();
  const ring = Math.min(84, Math.floor((width - 24 - 32 - 36) / 4));
  const sel = useSelection();
  const ringKeys: Record<string, string> = {
    Calories: "macro:calories",
    Protein: "macro:protein",
    "Net carbs": "macro:netCarbs",
    Fat: "macro:fat",
    Fiber: "macro:fiber",
  };
  const shown = (label: string) => sel.isOn(ringKeys[label]);
  const macroCal =
    total.protein * KCAL.protein + net * KCAL.carbs + total.fat * KCAL.fat;
  const pct = (kcal: number) =>
    macroCal > 0 ? Math.round((kcal / macroCal) * 100) : 0;
  const allRings = [
    {
      label: "Calories",
      value: total.calories,
      target: targets.calories,
      color: Palette.mint,
      icon: "fire" as const,
      tone: "mint" as BarTone,
    },
    {
      label: "Protein",
      value: total.protein,
      target: targets.protein,
      unit: "g",
      color: Palette.violet,
      icon: "dumbbell" as const,
      tone: "violet" as BarTone,
    },
    {
      label: "Net carbs",
      value: net,
      target: targets.netCarbs,
      unit: "g",
      color: Palette.sky,
      icon: "barley" as const,
      tone: "sky" as BarTone,
    },
    {
      label: "Fat",
      value: total.fat,
      target: targets.fat,
      unit: "g",
      color: Palette.amber,
      icon: "water-outline" as const,
      tone: "amber" as BarTone,
    },
  ];
  const rings = allRings.filter((r) => shown(r.label));
  const bars = [
    ...rings.map((r) => ({ ...r, unit: r.unit ?? "cal" })),
    {
      label: "Fiber",
      value: fiber,
      target: targets.fiber,
      unit: "g",
      tone: "mint" as BarTone,
      color: Palette.mint,
    },
  ].filter((b) => shown(b.label));
  return (
    <Card>
      <View className="flex-row items-center gap-3">
        <Icon name="bullseye-arrow" size={26} color={Palette.mint} />
        <View className="flex-1">
          <Text className="text-base font-semibold text-foreground">
            Daily targets
          </Text>
          <View className="flex-row items-center gap-1">
            <Icon name="timer-outline" size={12} color={Palette.mint} />
            <Text className="text-xs font-medium text-mint">{fasting}</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onEdit}
          className="rounded-full bg-inset px-3 py-1.5"
        >
          <Text className="text-xs font-medium text-foreground">
            Edit targets
          </Text>
        </Pressable>
      </View>
      {rings.length === 0 && bars.length === 0 ? (
        <Text className="text-sm text-muted">
          No macros selected. Pick them in Settings › Choose tracked metrics;
          logged meals are kept.
        </Text>
      ) : null}
      <View
        className={
          rings.length < 4
            ? "flex-row justify-around"
            : "flex-row justify-between"
        }
      >
        {rings.map((r) => (
          <View key={r.label} className="items-center gap-1">
            <MacroRing
              value={r.value}
              target={r.target}
              unit={r.unit}
              color={r.color}
              icon={r.icon}
              size={ring}
            />
            <Text
              className="text-xs"
              style={{
                color: r.label === "Calories" ? Palette.mint : Palette.text,
              }}
            >
              {r.label}
            </Text>
          </View>
        ))}
      </View>
      <View className="h-px bg-border" />
      <View className="flex-row flex-wrap gap-y-3">
        {bars.map((b) => (
          <View key={b.label} className="w-1/3 gap-1 pr-3">
            <Text className="text-xs text-muted">{b.label}</Text>
            <Text className="text-xs text-foreground">
              <Text style={{ color: b.color }}>
                {Math.round(b.value).toLocaleString()}
              </Text>{" "}
              / {Math.round(b.target).toLocaleString()} {b.unit}
            </Text>
            <ProgressBar
              value={b.target ? b.value / b.target : 0}
              tone={b.tone}
            />
          </View>
        ))}
        {shown("Fiber") ? (
          <View className="w-1/3 gap-1 pr-3">
            <Text className="text-xs text-muted">Soluble · Insoluble</Text>
            <Text className="text-xs text-foreground">
              {Math.round(total.fiberSoluble)} g ·{" "}
              {Math.round(total.fiberInsoluble)} g
            </Text>
            <Text className="text-xs text-dim">
              Net = {Math.round(total.carbs)} carbs − {Math.round(fiber)} fiber
            </Text>
          </View>
        ) : null}
      </View>
      {macroCal > 0 ? (
        <Text className="text-xs text-muted">
          Macro kcal {Math.round(macroCal).toLocaleString()} · Protein{" "}
          {pct(total.protein * KCAL.protein)}% · Net carbs{" "}
          {pct(net * KCAL.carbs)}% · Fat {pct(total.fat * KCAL.fat)}% (4/4/9
          kcal per g)
        </Text>
      ) : null}
    </Card>
  );
}
