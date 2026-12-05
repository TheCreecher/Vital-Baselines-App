import { useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { FieldInput } from '@/components/field-input';
import { Icon, IconBadge } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { useLabsStore } from '@/features/labs/store/labs-store';
import { useActiveProfile } from '@/features/profile/store/profile-store';

export function DoctorPrepCard({ onOpenTopics }: { onOpenTopics: () => void }) {
  const profile = useActiveProfile();
  const topics = useLabsStore((s) => s.topics).filter((t) => t.profileID === profile.id);
  const checked = useLabsStore((s) => s.checkedTopics);
  const notes = useLabsStore((s) => s.prepNotes[profile.id] ?? '');
  const { toggleChecked, setPrepNotes, addTopic } = useLabsStore.getState();
  const [draft, setDraft] = useState('');
  const done = topics.filter((t) => checked[t.id]).length;

  return (
    <Card compact>
      <View className="flex-row items-center gap-2.5">
        <IconBadge icon="clipboard-check-outline" tint="violet" />
        <View className="flex-1">
          <Text className="text-base font-semibold text-foreground">Doctor prep</Text>
          <Text className="text-xs text-lavender">{topics.length ? `${done} of ${topics.length} covered` : 'Questions to bring to your visit'}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Browse topic ideas" onPress={onOpenTopics} className="min-h-11 justify-center px-2">
          <Text className="text-sm font-semibold text-accent">Ideas</Text>
        </Pressable>
      </View>
      <View>
        {topics.map((t) => {
          const on = !!checked[t.id];
          return (
            <Pressable
              key={t.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              onPress={() => toggleChecked(t.id)}
              className="min-h-11 flex-row items-center gap-3 py-2">
              <Icon name={on ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'} size={22} color={on ? Palette.mint : Palette.lavender} />
              <Text className={on ? 'flex-1 text-sm text-muted line-through' : 'flex-1 text-sm text-foreground'}>{t.text}</Text>
            </Pressable>
          );
        })}
      </View>
      <View className="flex-row items-end gap-2">
        <FieldInput className="flex-1" label="Add to checklist" value={draft} onChangeText={setDraft} placeholder="Ask about morning blurriness" />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add checklist item"
          isDisabled={!draft.trim()}
          onPress={() => {
            addTopic(profile.id, draft.trim());
            setDraft('');
          }}
          className="size-12 items-center justify-center rounded-xl bg-accent">
          <Icon name="plus" size={22} color={Palette.onAccent} />
        </Pressable>
      </View>
      <FieldInput label="Scratchpad" value={notes} onChangeText={(t) => setPrepNotes(profile.id, t)} placeholder="Symptoms since last visit, refills needed, questions…" multiline />
    </Card>
  );
}
