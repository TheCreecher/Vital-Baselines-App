import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon, IconBadge } from '@/components/icon-badge';
import { PillToggle } from '@/components/pill-toggle';
import { Pressable } from '@/components/pressable';
import { Palette } from '@/constants/theme';
import { CommonPanelsSheet } from '@/features/labs/components/common-panels-sheet';
import { PanelRow } from '@/features/labs/components/panel-row';
import { ReviewImportSheet } from '@/features/labs/components/review-import-sheet';
import { useLabsScreen } from '@/features/labs/hooks/use-labs-screen';
import { usePanelSheets } from '@/features/labs/hooks/use-panel-sheets';
import type { Tier } from '@/features/log/types/log';

/** Lab panels inside the Exams & Labs view: core panels by default, every panel on Expanded. */
export function LabPanelsCard() {
  const s = useLabsScreen();
  const [tier, setTier] = useState<Tier>('core');
  const sheets = usePanelSheets();
  const [common, setCommon] = useState(false);
  const rows = s.views.filter((v) => tier === 'expanded' || v.panel.tier === 'core');

  return (
    <>
      <Card compact className="gap-1 px-3">
        <View className="flex-row items-center gap-2.5">
          <IconBadge icon="flask-outline" tint="violet" />
          <View className="flex-1 gap-0.5">
            <Text className="text-sm font-semibold text-foreground">Lab panels</Text>
            <Text className="text-xs text-muted">Annual or as needed · charted in View charts</Text>
          </View>
          <PillToggle values={['core', 'expanded'] as const} labels={['Core', 'Expanded']} value={tier} onChange={setTier} />
        </View>
        {rows.map((v, i) => (
          <View key={v.panel.id} className={i > 0 ? 'border-t border-border' : undefined}>
            <PanelRow view={v} trends={false} onPress={() => sheets.open(v.panel.id)} onPin={() => sheets.pin(v.panel.id)} onRetake={() => sheets.retake(v.panel.id)} />
          </View>
        ))}
        <Pressable accessibilityRole="button" onPress={() => s.setImportOpen(true)} className="flex-row items-center justify-center gap-1.5 border-t border-border pt-2">
          <Icon name="file-import-outline" size={14} color={Palette.mint} />
          <Text className="text-xs font-semibold text-mint">Import lab report</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setCommon(true)} className="flex-row items-center justify-center gap-1.5 border-t border-border pt-2">
          <Text className="text-xs font-semibold text-lavender">Common panels</Text>
          <Icon name="information-outline" size={14} color={Palette.lavender} />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.navigate('/labs')} className="flex-row items-center justify-center gap-1.5 border-t border-border pt-2">
          <Text className="text-xs font-semibold text-lavender">Medications, conditions & all panels</Text>
          <Icon name="arrow-right" size={14} color={Palette.lavender} />
        </Pressable>
      </Card>
      {sheets.sheets}
      <CommonPanelsSheet open={common} onClose={() => setCommon(false)} />
      <ReviewImportSheet open={s.importOpen} onClose={() => s.setImportOpen(false)} />
    </>
  );
}
