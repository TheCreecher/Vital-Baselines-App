import { Platform, Switch, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { DisclaimerFooter } from '@/components/disclaimer-footer';
import { Card } from '@/components/card';
import { DateField } from '@/components/date-field';
import { Icon, IconBadge } from '@/components/icon-badge';
import { Image } from '@/components/image';
import { MintButton } from '@/components/mint-button';
import { PillToggle } from '@/components/pill-toggle';
import { TopBar } from '@/components/top-bar';
import { Palette } from '@/constants/theme';
import { ActionTile } from '@/features/export/components/action-tile';
import { TransferGuideCard } from '@/features/export/components/transfer-guide-card';
import { VisitPresetsCard } from '@/features/export/components/visit-presets-card';
import { JournalTextRow } from '@/features/export/components/journal-text-row';
import { SectionToggleRow } from '@/features/export/components/section-toggle-row';
import { useExportScreen } from '@/features/export/hooks/use-export-screen';
import { BeforeVisitCard } from '@/features/reminders/components/before-visit-card';
import type { RangePreset } from '@/features/export/types/export';

const PRESETS: RangePreset[] = ['7', '30', 'all'];

export default function ExportScreen() {
  const s = useExportScreen();
  return (
    <KeyboardAwareScrollView className="flex-1 bg-background" contentContainerClassName="px-3 pt-safe-offset-2 pb-safe-offset-22 gap-2.5" bottomOffset={96} keyboardShouldPersistTaps="handled">
      <TopBar showUnits={false} />
      <View className="flex-row items-center gap-2">
        <View className="flex-1 gap-2">
          <Text className="text-2xl font-bold text-foreground">Reports & data packets</Text>
          <Text className="text-sm text-lavender">Build a pre-visit report, export your data, or back it all up.</Text>
        </View>
        <Image source={require('../../assets/images/art/mascot-export.png')} className="h-24 w-20" contentFit="contain" accessibilityIgnoresInvertColors />
      </View>

      <BeforeVisitCard />

      <Card compact>
        <View className="flex-row items-center gap-2.5">
          <IconBadge icon="calendar-range" tint="indigo" />
          <View className="flex-1">
            <Text className="text-base font-semibold text-foreground">Date range</Text>
            <Text className="text-xs text-lavender">Choose the period for your export</Text>
          </View>
        </View>
        <PillToggle values={[...PRESETS, 'custom'] as const} labels={['7 days', '30 days', 'All time', 'Custom']} value={s.preset} onChange={s.setPreset} fill />
        <View className="flex-row gap-2">
          <DateField className="flex-1" label="Start date" value={s.startDate} onChange={s.setStart} maximumDate={s.endDate} />
          <DateField className="flex-1" label="End date" value={s.endDate} onChange={s.setEnd} maximumDate={new Date()} />
        </View>
        <Text className="text-xs text-lavender">{s.days === 1 ? '1 day of data will be included' : `${s.days} days of data will be included`}</Text>
      </Card>

      <VisitPresetsCard />

      <Card compact>
        <View className="flex-row items-center gap-2.5">
          <IconBadge icon="format-list-bulleted" tint="indigo" />
          <View className="flex-1">
            <Text className="text-base font-semibold text-foreground">Report sections</Text>
            <Text className="text-xs text-lavender">Select what to include in your PDF and CSV</Text>
          </View>
        </View>
        <View>
          {s.available.body ? <SectionToggleRow icon="clipboard-pulse-outline" color={Palette.mint} title="Body deltas & composition" subtitle="Weight, body fat, measurements" summary={s.summaries.body} value={s.sections.body} onToggle={() => s.toggleSection('body')} /> : null}
          {s.available.sleep ? <SectionToggleRow icon="weather-night" color={Palette.sky} title="Sleep & apnea" subtitle="Sleep, AHI, PAP usage" summary={s.summaries.sleep} value={s.sections.sleep} onToggle={() => s.toggleSection('sleep')} /> : null}
          {s.available.fasting ? <SectionToggleRow icon="silverware-fork-knife" color={Palette.mint} title="Fasting & macros" subtitle="Fasting windows, nutrition, calories" summary={s.summaries.fasting} value={s.sections.fasting} onToggle={() => s.toggleSection('fasting')} /> : null}
          {s.available.hydration ? <SectionToggleRow icon="water-outline" color={Palette.sky} title="Hydration & electrolytes" subtitle="Daily fluids, sodium, potassium, magnesium, calcium" summary={s.summaries.hydration} value={s.sections.hydration} onToggle={() => s.toggleSection('hydration')} /> : null}
          <SectionToggleRow icon="pill" color={Palette.violet} title="Meds & supplements" subtitle="Current medications and supplements" summary={s.summaries.meds} value={s.sections.meds} onToggle={() => s.toggleSection('meds')} />
          {s.available.vision ? <SectionToggleRow icon="eye-outline" color={Palette.violet} title="Vision & eye health" subtitle="Vision, eye pressure, screen time" summary={s.summaries.vision} value={s.sections.vision} onToggle={() => s.toggleSection('vision')} /> : null}
          {s.available.mental ? <SectionToggleRow icon="head-heart-outline" color={Palette.violet} title="Mental health & behavior" subtitle="Your own 1–5 ratings, episodes and visit prep" summary={s.summaries.mental} value={s.sections.mental} onToggle={() => s.toggleSection('mental')} /> : null}
          {s.available.mental && s.sections.mental ? <JournalTextRow value={s.includeJournalText} onChange={s.setIncludeJournalText} /> : null}
          {s.available.labs ? <SectionToggleRow icon="flask-outline" color={Palette.lavender} title="Labs & health markers" subtitle="Latest lab results and trends" summary={s.summaries.labs} value={s.sections.labs} onToggle={() => s.toggleSection('labs')} /> : null}
          {s.available.notes ? <SectionToggleRow icon="note-text-outline" color={Palette.sky} title="Chart notes" subtitle="Notes you pinned to dates in Charts" summary={s.summaries.notes} value={s.sections.notes} onToggle={() => s.toggleSection('notes')} /> : null}
        </View>
      </Card>

      <View className="flex-row gap-2">
        <MintButton className="flex-1" icon="content-save" label={s.busy === 'pdf' ? 'Creating…' : 'Generate PDF'} sublabel="Create your health report" onPress={s.generatePDF} disabled={!s.anySection || s.busy !== null} />
        <MintButton icon="export-variant" variant="ghost" label="Share" sublabel={s.hasPDF ? 'Send the last report' : 'Send or save'} onPress={s.sharePDF} disabled={!s.anySection || s.busy !== null} />
      </View>

      <View className="flex-row gap-2">
        <ActionTile icon="code-json" color={Palette.lavender} title="Export JSON" subtitle="Full data backup" busy={s.busy === 'json'} onPress={s.exportJSON} />
        <ActionTile icon="backup-restore" color={Palette.lavender} title="Restore from JSON Backup" subtitle="Pick a backup file" busy={s.busy === 'restore'} onPress={s.restore} />
      </View>
      <View className="flex-row gap-2">
        <ActionTile icon="file-table-outline" color={Palette.mint} title="Export CSV" subtitle="Data for your own analysis" busy={s.busy === 'csv'} onPress={s.exportCSV} />
      </View>
      <View className="flex-row gap-2">
        <ActionTile icon="cellphone-arrow-down" color={Palette.sky} title="Transfer Between Devices" subtitle="Send a JSON snapshot to your new phone" busy={s.busy === 'transfer'} onPress={s.transfer} />
      </View>
      <TransferGuideCard />

      <Card compact>
        <View className="flex-row items-center gap-3">
          <Icon name="lock" size={24} color={Palette.text} />
          <View className="flex-1">
            <Text className="text-sm font-semibold text-foreground">Require device unlock</Text>
            <Text className="text-xs text-lavender">{Platform.OS === 'ios' ? 'Ask for Face ID before exporting' : 'Ask for your fingerprint or PIN before exporting'}</Text>
          </View>
          <Switch
            accessibilityLabel="Require device unlock"
            value={s.lockEnabled}
            onValueChange={(v) => void s.toggleLock(v)}
            trackColor={{ true: Palette.mint, false: Palette.inset }}
            thumbColor={Palette.white}
            ios_backgroundColor={Palette.inset}
          />
        </View>
      </Card>
      <Text className="px-2 text-xs text-lavender">Adds an extra layer of privacy to your exports. Everything stays on this phone until you share it.</Text>
      <DisclaimerFooter variant="strong" />
    </KeyboardAwareScrollView>
  );
}
