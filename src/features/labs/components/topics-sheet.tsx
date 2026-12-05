import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chevron } from '@/components/chevron';
import { FieldInput } from '@/components/field-input';
import { Icon, type IconName } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { PillToggle } from '@/components/pill-toggle';
import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { useLabsStore } from '@/features/labs/store/labs-store';
import { DOCTOR_TOPICS } from '@/features/labs/utils/lab-catalog';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { confirmDelete } from '@/lib/confirm';

/** Your own list (Core) plus a library of suggested questions to bring to an appointment (Expanded). */
export function TopicsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useActiveProfile();
  const topics = useLabsStore((s) => s.topics).filter((t) => t.profileID === profile.id);
  const checked = useLabsStore((s) => s.checkedTopics);
  const toggle = useLabsStore((s) => s.toggleChecked);
  const addTopic = useLabsStore((s) => s.addTopic);
  const deleteTopic = useLabsStore((s) => s.deleteTopic);
  const [tier, setTier] = useState<'core' | 'expanded'>('core');
  const [draft, setDraft] = useState('');
  const [openCat, setOpenCat] = useState<string | null>(DOCTOR_TOPICS[0].id);
  const have = new Set(topics.map((t) => t.text));

  return (
    <Sheet open={open} onClose={onClose} title="Topics to discuss with your doctor" subtitle="Questions to bring, not advice. Tick them off once covered.">
      <View className="gap-3">
        <PillToggle values={['core', 'expanded'] as const} labels={['My list', 'Suggestions']} value={tier} onChange={setTier} fill />
        {tier === 'core' ? (
          <View className="gap-2">
            {topics.length === 0 ? <Text className="text-xs text-muted">Nothing on your list yet.</Text> : null}
            {topics.map((t) => (
              <View key={t.id} className="flex-row items-center gap-2 rounded-xl bg-inset px-3 py-2.5">
                <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: Boolean(checked[t.id]) }} onPress={() => toggle(t.id)} className="flex-1 flex-row items-center gap-2">
                  <Icon name={checked[t.id] ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'} size={20} color={checked[t.id] ? Palette.mint : Palette.muted} />
                  <Text className={checked[t.id] ? 'flex-1 text-sm text-muted line-through' : 'flex-1 text-sm text-foreground'}>{t.text}</Text>
                </Pressable>
                <Pressable accessibilityLabel={`Remove ${t.text}`} onPress={() => confirmDelete({ title: 'Remove this topic?', confirmLabel: 'Remove', onConfirm: () => deleteTopic(t.id) })}>
                  <Icon name="close" size={16} color={Palette.muted} />
                </Pressable>
              </View>
            ))}
            <View className="flex-row items-end gap-2">
              <FieldInput className="flex-1" label="Add your own" value={draft} onChangeText={setDraft} placeholder="Ask about knee pain on long hauls" />
              <MintButton
                label="Add"
                variant="indigo"
                disabled={draft.trim() === ''}
                onPress={() => {
                  addTopic(profile.id, draft.trim());
                  setDraft('');
                }}
              />
            </View>
          </View>
        ) : (
          <View className="gap-2">
            {DOCTOR_TOPICS.map((cat) => (
              <View key={cat.id} className="rounded-xl bg-inset">
                <Pressable accessibilityRole="button" onPress={() => setOpenCat(openCat === cat.id ? null : cat.id)} className="flex-row items-center gap-2 px-3 py-2.5">
                  <Icon name={cat.icon as IconName} size={18} color={Palette.lavender} />
                  <Text className="flex-1 text-sm font-semibold text-foreground">{cat.title}</Text>
                  <Chevron direction={openCat === cat.id ? 'up' : 'down'} size={14} />
                </Pressable>
                {openCat === cat.id ? (
                  <View className="gap-2 px-3 pb-3">
                    {cat.items.map((it) => (
                      <View key={it.id} className="gap-1 border-t border-border pt-2">
                        <View className="flex-row items-center gap-2">
                          <Text className="flex-1 text-sm text-foreground">{it.title}</Text>
                          <Pressable accessibilityRole="button" isDisabled={have.has(it.title)} onPress={() => addTopic(profile.id, it.title)}>
                            <Text className={have.has(it.title) ? 'text-xs text-muted' : 'text-xs font-semibold text-mint'}>{have.has(it.title) ? 'On your list' : '+ Add'}</Text>
                          </Pressable>
                        </View>
                        <Text className="text-xs text-muted">{it.body}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </View>
    </Sheet>
  );
}
