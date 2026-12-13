import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Card } from '@/components/card';
import { Icon } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Section } from '@/components/section';
import { Palette } from '@/constants/theme';
import { OverlayHeader } from '@/features/nutrition/components/overlay-frame';
import type { Recipe } from '@/features/nutrition/types/nutrition';
import { clock, stepTimer } from '@/features/nutrition/utils/cook/cook-steps';
import { ingredientText } from '@/features/nutrition/utils/cook/scale-recipe';
import { durations, easings } from '@/lib/motion';
import { trimNumber } from '@/lib/units';

type CookModeProps = {
  recipe: Recipe;
  factor: number;
  onBack: () => void;
  onClose: () => void;
};

const stepIn = FadeIn.duration(durations.base).easing(easings.enter);

/** Step-by-step cooking with large text. The screen stays on while this is open. */
export function CookMode({ recipe, factor, onBack, onClose }: CookModeProps) {
  useKeepAwake();
  const steps = recipe.steps ?? [];
  const [index, setIndex] = useState(0);
  const [checked, setChecked] = useState<string[]>([]);
  const step = steps[index] ?? '';
  const last = index >= steps.length - 1;

  const toggle = (id: string) => setChecked((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  return (
    <View className="flex-1">
      <OverlayHeader title={recipe.name} subtitle={`Cook Mode · ${trimNumber(factor, 2)}x · screen stays on`} onBack={onBack} onClose={onClose} closeLabel="Close cookbook" />
      <ScrollView className="flex-1" contentContainerClassName="px-5 pt-2 pb-safe-offset-4 gap-6">
        <View className="gap-3">
          <Text className="text-sm font-semibold uppercase tracking-wider text-accent">
            Step {index + 1} of {steps.length}
          </Text>
          <Animated.View key={index} entering={stepIn}>
            <Text className="text-3xl font-semibold leading-snug text-foreground">{step}</Text>
          </Animated.View>
        </View>
        <StepTimer key={`timer-${index}`} step={step} />
        <View className="flex-row gap-2">
          <MintButton className="flex-1" label="Previous" icon="chevron-left" variant="ghost" disabled={index === 0} onPress={() => setIndex((i) => Math.max(0, i - 1))} />
          <MintButton
            className="flex-1"
            label={last ? 'Done' : 'Next'}
            icon={last ? 'check' : 'arrow-right'}
            onPress={() => {
              if (last) {
                Presets.System.notificationSuccess();
                onBack();
                return;
              }
              setIndex((i) => i + 1);
            }}
          />
        </View>
        {recipe.ingredients.length > 0 ? (
          <Section title={`Ingredients · ${checked.length} of ${recipe.ingredients.length} ready`}>
            <Card list>
              {recipe.ingredients.map((i) => {
                const on = checked.includes(i.id);
                return (
                  <Pressable
                    key={i.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    onPress={() => toggle(i.id)}
                    className="flex-row items-center gap-3 py-3">
                    <Icon name={on ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'} size={22} color={on ? Palette.mint : Palette.dim} />
                    <Text className={on ? 'flex-1 text-base text-dim line-through' : 'flex-1 text-base text-foreground'}>{ingredientText(i, factor)}</Text>
                  </Pressable>
                );
              })}
            </Card>
          </Section>
        ) : null}
      </ScrollView>
    </View>
  );
}

/** A countdown for the time a step names ("simmer 20 min"). Nothing shows when the step names none. */
function StepTimer({ step }: { step: string }) {
  const total = stepTimer(step);
  const [left, setLeft] = useState(total ?? 0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!running || left > 0) return;
    setRunning(false);
    Presets.System.notificationSuccess();
  }, [running, left]);

  if (total === undefined) return null;
  const done = left === 0;
  return (
    <Card>
      <View className="flex-row items-center gap-3">
        <Icon name="timer-outline" size={22} color={done ? Palette.mint : Palette.sky} />
        <View className="flex-1">
          <Text className="text-xs text-muted">{done ? 'Timer done' : `Timer from this step · ${clock(total)}`}</Text>
          <Text className="text-3xl font-bold tabular-nums text-foreground">{clock(left)}</Text>
        </View>
      </View>
      <View className="flex-row gap-2">
        <MintButton
          className="flex-1"
          label={running ? 'Pause' : done ? 'Restart' : left === total ? 'Start' : 'Resume'}
          icon={running ? 'pause' : 'play'}
          variant="indigo"
          onPress={() => {
            if (done) setLeft(total);
            setRunning((r) => !r);
          }}
        />
        <MintButton
          className="flex-1"
          label="Reset"
          icon="restore"
          variant="ghost"
          onPress={() => {
            setRunning(false);
            setLeft(total);
          }}
        />
      </View>
    </Card>
  );
}
