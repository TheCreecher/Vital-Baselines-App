import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { Icon, IconBadge } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { useMindStore } from '@/features/mind/store/mind-store';
import type { JournalEntry, JournalSlot } from '@/features/mind/types/mind';
import { JOURNAL_TAGS, SLOTS, slotForNow } from '@/features/mind/utils/mind-catalog';
import { confirmDelete } from '@/lib/confirm';
import { dayKey, fmtTime } from '@/lib/dates';
import { fadeIn, fadeOut, reflow } from '@/lib/motion';

interface JournalCardProps {
  profileID: string;
}

/** Daily journal: a slot, free text and context tags. Today's entries are grouped by slot below. */
export function JournalCard({ profileID }: JournalCardProps) {
  const all = useMindStore((s) => s.entries);
  const { addEntry, updateEntry, deleteEntry } = useMindStore.getState();
  const today = dayKey(new Date());
  const todays = all.filter((e) => e.profileID === profileID && e.date === today).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const [slot, setSlot] = useState<JournalSlot>(() => slotForNow());
  const [text, setText] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [editingID, setEditingID] = useState<string | null>(null);
  const canSave = text.trim().length > 0;

  const reset = () => {
    setText('');
    setTags([]);
    setEditingID(null);
    setSlot(slotForNow());
  };
  const toggle = (t: string) => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t]);
  const save = () => {
    if (!canSave) return;
    if (editingID) updateEntry(editingID, { slot, text, tags });
    if (!editingID) addEntry({ profileID, date: today, slot, text, tags });
    Presets.System.notificationSuccess();
    reset();
  };
  const edit = (e: JournalEntry) => {
    setEditingID(e.id);
    setSlot(e.slot);
    setText(e.text);
    setTags(e.tags);
  };
  const groups = SLOTS.map((s) => ({ ...s, items: todays.filter((e) => e.slot === s.id) })).filter((g) => g.items.length > 0);

  return (
    <Card compact>
      <View className="gap-3">
        <View className="flex-row items-center gap-2.5">
          <IconBadge icon="notebook-outline" tint="violet" />
          <View className="flex-1">
            <Text className="text-base font-semibold text-foreground">Journal</Text>
            <Text className="text-xs text-lavender">Private notes. Reports print the text only if you turn on journal text.</Text>
          </View>
        </View>
        <View className="gap-1.5">
          <Text className="text-xs text-muted">When</Text>
          <View className="flex-row flex-wrap gap-2">
            {SLOTS.map((s) => (
              <Chip key={s.id} label={s.label} selected={slot === s.id} onPress={() => setSlot(s.id)} />
            ))}
          </View>
        </View>
        <FieldInput label={editingID ? 'Edit entry' : 'Entry'} value={text} onChangeText={setText} placeholder="What happened, how you felt, what helped" multiline />
        <View className="gap-1.5">
          <Text className="text-xs text-muted">Tags</Text>
          <View className="flex-row flex-wrap gap-2">
            {JOURNAL_TAGS.map((t) => (
              <Chip key={t} label={t} tone="indigo" selected={tags.includes(t)} onPress={() => toggle(t)} />
            ))}
          </View>
        </View>
        {editingID ? (
          <View className="flex-row gap-2">
            <MintButton className="flex-1" label="Save Changes" icon="check" onPress={save} disabled={!canSave} />
            <MintButton label="Cancel" variant="ghost" onPress={reset} />
          </View>
        ) : (
          <MintButton label="Add Journal Entry" icon="plus" onPress={save} disabled={!canSave} />
        )}
        {groups.length === 0 ? <Text className="text-xs text-muted">No journal entries today.</Text> : null}
        {groups.map((g) => (
          <Animated.View key={g.id} layout={reflow} className="gap-1 border-t border-border pt-2">
            <Text className="text-xs font-semibold uppercase tracking-wide text-muted">{g.label}</Text>
            {g.items.map((e) => (
              <Animated.View key={e.id} entering={fadeIn} exiting={fadeOut} layout={reflow} className="flex-row items-start gap-2 py-1.5">
                <View className="flex-1 gap-0.5">
                  <Text className="text-sm text-foreground">{e.text}</Text>
                  <Text className="text-xs text-muted">{[fmtTime(e.createdAt), ...e.tags].join(' · ')}</Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Edit journal entry" hitSlop={10} onPress={() => edit(e)}>
                  <Icon name="pencil-outline" size={18} color={editingID === e.id ? Palette.sky : Palette.dim} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Delete journal entry"
                  hitSlop={10}
                  onPress={() =>
                    confirmDelete({
                      title: 'Delete journal entry?',
                      message: 'This entry is removed from this phone. Backups you already made still contain it.',
                      confirmLabel: 'Delete',
                      onConfirm: () => {
                        if (editingID === e.id) reset();
                        deleteEntry(e.id);
                      },
                    })
                  }>
                  <Icon name="trash-can-outline" size={18} color={Palette.dim} />
                </Pressable>
              </Animated.View>
            ))}
          </Animated.View>
        ))}
      </View>
    </Card>
  );
}
