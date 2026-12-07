import { useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon, IconBadge } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { ClinicianSheet } from '@/features/clinicians/components/clinician-sheet';
import { MODE_LABEL, useCliniciansStore } from '@/features/clinicians/store/clinicians-store';
import type { Clinician } from '@/features/clinicians/types/clinicians';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { fmtMonthYear } from '@/lib/dates';

/** The people this profile sees for care: who, what for, where and how. */
export function ClinicianBookCard() {
  const profile = useActiveProfile();
  const all = useCliniciansStore((s) => s.clinicians);
  const [target, setTarget] = useState<Clinician | 'new' | null>(null);
  const list = all.filter((c) => c.profileID === profile.id).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <Card compact>
        <View className="flex-row items-center gap-2.5">
          <IconBadge icon="card-account-details-outline" tint="violet" />
          <Text className="flex-1 text-base font-semibold text-foreground">Clinician Book</Text>
          <Text className="text-xs text-muted">{list.length}</Text>
        </View>
        {list.length === 0 ? <Text className="py-1 text-xs text-muted">Add your doctors, therapists and pharmacist to link reminders and visit prep to them.</Text> : null}
        <View>
          {list.map((c, i) => (
            <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`Edit ${c.name}`} onPress={() => setTarget(c)} className={i > 0 ? 'gap-0.5 border-t border-border py-2' : 'gap-0.5 py-2'}>
              <View className="flex-row items-center gap-2">
                <Text className="flex-1 text-sm font-semibold text-foreground" numberOfLines={1}>
                  {c.name}
                </Text>
                <Text className="text-xs text-muted">{MODE_LABEL[c.mode]}</Text>
              </View>
              <Text className="text-xs text-muted" numberOfLines={1}>
                {[c.specialization, c.location, c.startedAt ? `since ${fmtMonthYear(c.startedAt)}` : undefined].filter(Boolean).join(' · ') || 'No details yet'}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable accessibilityRole="button" onPress={() => setTarget('new')} className="flex-row items-center justify-center gap-1.5 rounded-xl border border-border py-2">
          <Icon name="plus" size={16} color={Palette.mint} />
          <Text className="text-sm font-semibold text-mint">Add clinician</Text>
        </Pressable>
      </Card>
      <ClinicianSheet target={target} onClose={() => setTarget(null)} />
    </>
  );
}
