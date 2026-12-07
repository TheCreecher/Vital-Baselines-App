import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';

import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { GroupedFields } from '@/features/log/components/field-blocks';
import { SaveEntryButton } from '@/features/log/components/save-entry-button';
import { profileEntries, useDraft, useLogStore } from '@/features/log/store/log-store';
import type { FieldDef } from '@/features/log/types/log';
import { sectionByID } from '@/features/log/utils/catalog';
import { useActiveProfile } from '@/features/profile/store/profile-store';

const FIELDS: FieldDef[] = sectionByID('vision')?.fields ?? [];

/** A vision exam or a new glasses or contact lens prescription, saved as one entry. Blank fields are never saved. */
export function VisionExamSheet({ onClose }: { onClose: () => void }) {
  const profile = useActiveProfile();
  const draft = useDraft(profile.id);
  const allEntries = useLogStore((s) => s.entries);
  const setDraftValue = useLogStore((s) => s.setDraftValue);
  const saveDraft = useLogStore((s) => s.saveDraft);
  const [more, setMore] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);
  const entries = profileEntries(allEntries, profile.id);
  const extra = FIELDS.filter((f) => f.tier !== 'core');
  const shown = more ? FIELDS : FIELDS.filter((f) => f.tier === 'core');
  const keys = FIELDS.map((f) => f.key);
  const hasValues = keys.some((k) => draft.values[k] !== undefined && draft.values[k] !== '');

  return (
    <Sheet
      open
      onClose={onClose}
      title="Vision exam"
      subtitle="Copy what your exam or prescription shows. Fill in what you have; blank fields are not saved."
      keyboardRoom={48}
      footer={
        <SaveEntryButton
          label="Save vision exam"
          savedLabel="Saved"
          disabled={!hasValues}
          onSave={() => {
            const saved = saveDraft(profile.id, { keys, section: 'vision' });
            if (!saved) return false;
            closeTimer.current = setTimeout(onClose, 1100);
            return true;
          }}
        />
      }>
      <GroupedFields fields={shown} draft={draft} entries={entries} profileID={profile.id} units={profile.units} onChange={(k, v) => setDraftValue(profile.id, k, v)} />
      {extra.length > 0 ? (
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: more }} onPress={() => setMore(!more)} className="self-start py-1">
          <Text className="text-xs font-semibold text-lavender">{more ? 'Show fewer fields' : `More fields (${extra.length})`}</Text>
        </Pressable>
      ) : null}
    </Sheet>
  );
}
