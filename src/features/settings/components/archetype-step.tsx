import { useState } from 'react';
import { Disclaimer } from "@/features/settings/components/settings-screen";
import type { IconName } from '@/components/icon-badge';
import Animated, { FadeIn } from 'react-native-reanimated';
import { ScrollView } from 'react-native-gesture-handler';
import { fadeIn } from '@/lib/motion';
import { Text, View } from 'react-native';

import { Icon } from '@/components/icon-badge';
import { AppLogo } from '@/components/app-logo';
import { displayName, useSettingsStore } from '@/features/settings/store/settings-store';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { cn } from '@/lib/cn';
import {
  ARCHETYPE_CARDS,
  QUIZ_QUESTIONS,
  QUIZ_RESULT_DEFAULT,
  QUIZ_RESULT_TAILORED,
  suggestArchetype,
  type QuizAnswers,
} from '@/features/settings/utils/setup-archetype';
import type { SetupArchetype } from '@/features/settings/types/settings-state';

const QUIZ_RESULT: Record<string, string> = {
  default: QUIZ_RESULT_DEFAULT,
  tailored: QUIZ_RESULT_TAILORED,
};

interface ArchetypeStepProps {
  onPick: (a: SetupArchetype) => void;
}

/** Step 1 of 5 on first launch: how the person wants the app tailored. */
export function ArchetypeStep({ onPick }: ArchetypeStepProps) {
  const appName = useSettingsStore((s) => s.appName);
  const [quizOpen, setQuizOpen] = useState(false);
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const suggestion = Object.keys(answers).length === 3 ? suggestArchetype(answers) : undefined;

  if (quizOpen) {
    return (
      <Animated.View entering={fadeIn} className="flex-1 bg-background">
        <ScrollView contentContainerClassName="px-5 pt-safe-offset-4 pb-12 gap-6">
          <View className="gap-2">
            <Text className="text-3xl font-bold text-foreground">Not sure? Three questions.</Text>
            <Text className="text-base text-muted">Yes or no, about 30 seconds. Answers stay on this device. A suggestion only — not a diagnosis. You choose below.</Text>
          </View>
          {QUIZ_QUESTIONS.map((q, i) => (
            <View key={q.id} className="gap-2">
              <Text className="text-base font-semibold text-foreground">{i + 1}. {q.text}</Text>
              <View className="flex-row gap-2">
                <Pressable accessibilityRole="radio" accessibilityState={{ checked: answers[q.id] === true }} onPress={() => setAnswers({ ...answers, [q.id]: true })} className={cn('flex-1 items-center rounded-xl border py-3', answers[q.id] === true ? 'border-accent bg-inset' : 'border-border bg-field')}>
                  <Text className="text-base font-semibold text-foreground">Yes</Text>
                </Pressable>
                <Pressable accessibilityRole="radio" accessibilityState={{ checked: answers[q.id] === false }} onPress={() => setAnswers({ ...answers, [q.id]: false })} className={cn('flex-1 items-center rounded-xl border py-3', answers[q.id] === false ? 'border-accent bg-inset' : 'border-border bg-field')}>
                  <Text className="text-base font-semibold text-foreground">No</Text>
                </Pressable>
              </View>
            </View>
          ))}
          {suggestion ? (
            <View key="quiz-result" className="gap-2">
              <View className="gap-2 rounded-2xl border border-sky/50 bg-sky/10 p-4">
                <Text className="text-sm font-semibold text-foreground">Your pick is ready</Text>
                <Text className="text-sm text-muted">{suggestion === 'tailored' ? QUIZ_RESULT.tailored : QUIZ_RESULT.default}</Text>
              </View>
              <Pressable accessibilityRole="button" onPress={() => onPick(suggestion)} className="items-center rounded-full bg-accent py-4">
                <Text className="text-base font-semibold text-on-accent">Continue with {suggestion === 'tailored' ? 'Tailored' : 'Default'}</Text>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      </Animated.View>
    );
  }
  return (
    <Animated.View entering={fadeIn} className="flex-1 bg-background">
      <ScrollView contentContainerClassName="px-5 pt-safe-offset-4 pb-12 gap-6">
        <View className="flex-row items-center gap-3">
          <AppLogo className="size-12 rounded-2xl" />
          <View className="flex-1 gap-0.5">
            <Text className="text-lg font-bold text-foreground">{displayName(appName)}</Text>
            <Text className="text-xs font-semibold uppercase tracking-wider text-accent">Step 1 of 5</Text>
          </View>
        </View>
        <View className="gap-2">
          <Text className="text-3xl font-bold text-foreground">How do you want the app tailored?</Text>
          <Text className="text-base text-muted">One pick now, changeable any time in Settings without losing data.</Text>
        </View>
        {ARCHETYPE_CARDS.map((c) => (
          <Pressable key={c.id} accessibilityRole="button" onPress={() => onPick(c.id)} className="flex-row items-center gap-4 rounded-xl border border-border bg-field p-4">
            <View className="size-12 items-center justify-center rounded-2xl bg-inset">
              <Icon name={c.icon as IconName} size={24} color={Palette.lavender} />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-base font-semibold text-foreground">{c.title}</Text>
              <Text className="text-sm text-muted">{c.body}</Text>
            </View>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" onPress={() => setQuizOpen(true)} className="items-center rounded-full py-3">
          <Text className="text-base font-medium text-muted">Not sure? Take the 3-question self-check</Text>
        </Pressable>
        <Disclaimer />
      </ScrollView>
    </Animated.View>
  );
}
