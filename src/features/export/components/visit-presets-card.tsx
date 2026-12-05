import { useState } from 'react';
import { Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { FieldInput } from '@/components/field-input';
import { Icon, IconBadge, type IconName } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { useReportAvailability } from '@/features/export/hooks/use-report-availability';
import { type ReportSection, usePrefsStore } from '@/features/prefs/store/prefs-store';
import { confirmDelete } from '@/lib/confirm';

function Action({ icon, label, onPress, disabled }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      isDisabled={disabled}
      onPress={onPress}
      className="min-h-11 flex-row items-center gap-1.5 rounded-xl border border-border bg-inset px-3 py-2">
      <Icon name={icon} size={16} color={Palette.lavender} />
      <Text className="text-sm text-foreground">{label}</Text>
    </Pressable>
  );
}

export function VisitPresetsCard() {
  const presets = usePrefsStore((s) => s.presets);
  const activeID = usePrefsStore((s) => s.activePresetID);
  const sections = usePrefsStore((s) => s.sections);
  const { applyPreset, createPreset, savePreset, renamePreset, duplicatePreset, deletePreset } = usePrefsStore.getState();
  const available = useReportAvailability();
  const fits = (p: (typeof presets)[number]) => (p.id === 'psych' ? available.mental : (Object.keys(p.sections) as ReportSection[]).some((k) => k !== 'meds' && p.sections[k] && available[k]));
  const shown = presets.filter((p) => p.id === activeID || fits(p));
  const active = presets.find((p) => p.id === activeID);
  const [editing, setEditing] = useState<'new' | 'rename' | null>(null);
  const [name, setName] = useState('');
  const changed = active ? Object.keys(sections).some((k) => sections[k as keyof typeof sections] !== active.sections[k as keyof typeof sections]) : false;

  const commit = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (editing === 'new') createPreset(trimmed);
    if (editing === 'rename' && active) renamePreset(active.id, trimmed);
    Presets.System.notificationSuccess();
    setEditing(null);
    setName('');
  };

  return (
    <Card compact>
      <View className="flex-row items-center gap-2.5">
        <IconBadge icon="stethoscope" tint="violet" />
        <View className="flex-1">
          <Text className="text-base font-semibold text-foreground">Visit presets</Text>
          <Text className="text-xs text-lavender">Pick a visit to set which sections go in the report</Text>
        </View>
      </View>
      <View className="flex-row flex-wrap gap-2">
        {shown.length === 0 ? <Text className="text-xs text-muted">None of the presets match your tracked metrics. Make one from the sections below.</Text> : null}
        {shown.map((p) => (
          <Chip key={p.id} label={p.name} selected={p.id === activeID} onPress={() => applyPreset(p.id)} />
        ))}
      </View>
      {editing ? (
        <View className="gap-2">
          <FieldInput label={editing === 'new' ? 'New preset name' : 'Rename preset'} value={name} onChangeText={setName} placeholder="Cardiology follow-up" autoFocus />
          <View className="flex-row flex-wrap gap-2">
            <Action icon="check" label="Save" onPress={commit} disabled={!name.trim()} />
            <Action icon="close" label="Cancel" onPress={() => setEditing(null)} />
          </View>
        </View>
      ) : (
        <View className="flex-row flex-wrap gap-2">
          <Action
            icon="plus"
            label="New from current"
            onPress={() => {
              setName('');
              setEditing('new');
            }}
          />
          {active ? (
            <>
              {changed ? (
                <Action
                  icon="content-save-outline"
                  label="Update preset"
                  onPress={() => {
                    savePreset(active.id);
                    Presets.System.notificationSuccess();
                  }}
                />
              ) : null}
              <Action
                icon="pencil-outline"
                label="Rename"
                onPress={() => {
                  setName(active.name);
                  setEditing('rename');
                }}
              />
              <Action icon="content-copy" label="Duplicate" onPress={() => duplicatePreset(active.id)} />
              <Action
                icon="trash-can-outline"
                label="Delete"
                onPress={() => confirmDelete({ title: `Delete “${active.name}”?`, message: 'The preset is removed. Your health data is not affected.', onConfirm: () => deletePreset(active.id) })}
              />
            </>
          ) : null}
        </View>
      )}
    </Card>
  );
}
