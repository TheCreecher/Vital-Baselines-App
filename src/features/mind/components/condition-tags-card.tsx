import { useState } from 'react';
import { Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { Icon, IconBadge } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { useMindStore } from '@/features/mind/store/mind-store';
import { STARTER_CONDITION_TAGS } from '@/features/mind/utils/mind-catalog';
import { confirmDelete } from '@/lib/confirm';

interface ConditionTagsCardProps {
  profileID: string;
}

/** Self-chosen labels for the Psychiatry / Therapy report. Kept apart from dated Conditions. */
export function ConditionTagsCard({ profileID }: ConditionTagsCardProps) {
  const activeTags = useMindStore((s) => s.activeTags);
  const active = activeTags[profileID] ?? [];
  const allCustom = useMindStore((s) => s.customTags);
  const { toggleTag, addCustomTag, deleteCustomTag } = useMindStore.getState();
  const custom = allCustom.filter((t) => t.profileID === profileID);
  const [query, setQuery] = useState('');
  const [taken, setTaken] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const labels = [...STARTER_CONDITION_TAGS, ...custom.map((t) => t.label)];
  const shown = q ? labels.filter((l) => l.toLowerCase().includes(q)) : labels;
  const isOn = (l: string) => active.some((a) => a.toLowerCase() === l.toLowerCase());

  const add = () => {
    const name = query.trim();
    if (!name) return;
    if (!addCustomTag(profileID, name)) {
      setTaken(name);
      return;
    }
    toggleTag(profileID, name);
    Presets.System.notificationSuccess();
    setTaken(null);
    setQuery('');
  };

  return (
    <Card compact>
      <View className="gap-3">
        <View className="flex-row items-center gap-2.5">
          <IconBadge icon="tag-multiple-outline" tint="violet" />
          <View className="flex-1">
            <Text className="text-base font-semibold text-foreground">Condition tags</Text>
            <Text className="text-xs text-lavender">Labels you choose. Not a diagnosis.</Text>
          </View>
          <Text className="text-xs text-muted">{active.length} on</Text>
        </View>
        <FieldInput
          label="Search or name a new tag"
          value={query}
          onChangeText={(t) => {
            setQuery(t);
            setTaken(null);
          }}
          placeholder="e.g. Seasonal mood"
        />
        <View className="flex-row flex-wrap gap-2">
          {shown.map((l) => (
            <Chip key={l} label={l} selected={isOn(l)} onPress={() => toggleTag(profileID, l)} />
          ))}
          {shown.length === 0 ? <Text className="text-xs text-muted">No tag matches “{query.trim()}”.</Text> : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add custom tag"
          isDisabled={!q}
          onPress={add}
          className="flex-row items-center justify-center gap-1.5 rounded-xl border border-border py-2">
          <Icon name="plus" size={16} color={q ? Palette.mint : Palette.dim} />
          <Text className={q ? 'text-sm font-semibold text-mint' : 'text-sm font-semibold text-muted'}>{q ? `Add Custom Tag “${query.trim()}”` : 'Add Custom Tag'}</Text>
        </Pressable>
        {taken ? <Text className="text-xs text-rose">“{taken}” is already in your tags. Tap it above to turn it on.</Text> : null}
        {custom.length > 0 ? (
          <View className="gap-1 border-t border-border pt-2">
            <Text className="text-xs font-semibold uppercase tracking-wide text-muted">Your custom tags</Text>
            {custom.map((t) => (
              <View key={t.id} className="flex-row items-center gap-2 py-1.5">
                <Text className="flex-1 text-sm text-foreground">{t.label}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Delete tag ${t.label}`}
                  hitSlop={10}
                  onPress={() =>
                    confirmDelete({
                      title: `Delete “${t.label}”?`,
                      message: 'The tag is removed from this list. Journal entries that used it keep it.',
                      confirmLabel: 'Delete',
                      onConfirm: () => deleteCustomTag(t.id),
                    })
                  }>
                  <Icon name="trash-can-outline" size={18} color={Palette.dim} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </Card>
  );
}
