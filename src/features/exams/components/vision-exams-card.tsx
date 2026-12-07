import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { RxSummaryCard } from '@/features/exams/components/rx-summary-card';
import { useLogStore } from '@/features/log/store/log-store';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { useSectionVisible } from '@/features/selection/hooks/use-section-visible';
import { useUIStore } from '@/features/settings/store/settings-store';
import { useNow } from '@/hooks/use-now';

/** Vision exams on Medical: the current prescription and a way to log the next exam. Daily vision comfort stays in Quick Log. */
export function VisionExamsCard() {
  const profile = useActiveProfile();
  const all = useLogStore((s) => s.entries);
  const visible = useSectionVisible('vision');
  const setFocusSection = useUIStore((s) => s.setFocusSection);
  const now = useNow();
  if (!visible) return null;
  const entries = all.filter((e) => e.profileID === profile.id);
  return (
    <View className="gap-1.5">
      <RxSummaryCard entries={entries} now={now} />
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setFocusSection('vision');
          router.navigate('/log');
        }}
        className="flex-row items-center justify-center gap-1.5 py-1">
        <Icon name="glasses" size={16} color={Palette.lavender} />
        <Text className="text-xs font-semibold text-lavender">Log a vision exam or new prescription</Text>
      </Pressable>
    </View>
  );
}
