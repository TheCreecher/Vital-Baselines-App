import { useState } from 'react';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { DisclaimerFooter } from '@/components/disclaimer-footer';
import { Card } from '@/components/card';
import { Chevron } from '@/components/chevron';
import { Chip } from '@/components/chip';
import { Icon, IconBadge, type IconName } from '@/components/icon-badge';
import { PillToggle } from '@/components/pill-toggle';
import { Pressable } from '@/components/pressable';
import { DateBar } from '@/components/date-bar';
import { ScreenHeader } from '@/components/screen-header';
import { TopBar } from '@/components/top-bar';
import { Palette } from '@/constants/theme';
import { DoctorPrepCard } from '@/features/labs/components/doctor-prep-card';
import { LabQuickStatus } from '@/features/labs/components/lab-quick-status';
import { LabRecordBanner } from '@/features/labs/components/lab-record-banner';
import { useLabsUIStore } from '@/features/labs/store/labs-ui-store';
import { ConditionChip } from '@/features/labs/components/condition-chip';
import { ConditionSheet } from '@/features/labs/components/condition-sheet';
import { ConditionTagsCard } from '@/features/mind/components/condition-tags-card';
import { useSectionVisible } from '@/features/selection/hooks/use-section-visible';
import { useSelection } from '@/features/selection/store/selection-store';
import { MedRow } from '@/features/labs/components/med-row';
import { MedSheet } from '@/features/labs/components/med-sheet';
import { PanelRow } from '@/features/labs/components/panel-row';
import { ReviewImportSheet } from '@/features/labs/components/review-import-sheet';
import { TopicsSheet } from '@/features/labs/components/topics-sheet';
import { useLabsScreen } from '@/features/labs/hooks/use-labs-screen';
import { usePanelSheets } from '@/features/labs/hooks/use-panel-sheets';
import type { Condition, Med } from '@/features/labs/types/labs';
import { VisionExamsCard } from '@/features/exams/components/vision-exams-card';
import { ClinicianBookCard } from '@/features/clinicians/components/clinician-book-card';
import { DueBanner } from '@/features/reminders/components/due-banner';
import { RemindersCard } from '@/features/reminders/components/reminders-card';

function CardHeader({ icon, title, children }: { icon: IconName; title: string; children?: React.ReactNode }) {
  return (
    <View className="flex-row items-center gap-2.5">
      <IconBadge icon={icon} tint="violet" />
      <Text className="flex-1 text-base font-semibold text-foreground">{title}</Text>
      {children}
    </View>
  );
}

function AddLink({ label, icon = 'plus', onPress }: { label: string; icon?: IconName; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="flex-row items-center justify-center gap-1.5 rounded-xl border border-border py-2">
      <Icon name={icon} size={16} color={Palette.mint} />
      <Text className="text-sm font-semibold text-mint">{label}</Text>
    </Pressable>
  );
}

export default function LabsScreen() {
  const s = useLabsScreen();
  const sheets = usePanelSheets();
  const [med, setMed] = useState<Med | 'new' | null>(null);
  const [cond, setCond] = useState<Condition | 'new' | null>(null);
  const [topicsOpen, setTopicsOpen] = useState(false);
  const sel = useSelection();
  const openScan = useLabsUIStore((st) => st.openScan);
  const importOpen = useLabsUIStore((st) => st.importOpen);
  const openImport = useLabsUIStore((st) => st.openImport);
  const closeImport = useLabsUIStore((st) => st.closeImport);
  const mindVisible = useSectionVisible('mind');
  // Selections saved before the Condition tags pick existed don't list it, so a tracked mind metric shows it too.
  const showTags = s.mentalOn && (sel.isOn('mind:tags') || mindVisible);

  return (
    <>
      <KeyboardAwareScrollView bottomOffset={96} keyboardShouldPersistTaps="handled" className="flex-1 bg-background" contentContainerClassName="px-3 pt-safe-offset-2 pb-safe-offset-22 gap-2.5">
        <TopBar />
        <Card compact>
          <ScreenHeader icon="flask-outline" iconColor={Palette.lavender} title="Medical" subtitle="Labs, medications, conditions and visit prep" art={require('../../assets/images/art/mascot-labs.png')} />
        </Card>
        <DateBar />
        <LabRecordBanner />

        <DueBanner />

        {s.showQuick ? <LabQuickStatus onJump={sheets.open} /> : null}

        <Card compact>
          <CardHeader icon="flask-outline" title="Lab panels">
            <PillToggle values={['recent', 'trends', 'all'] as const} labels={['Recent', 'Trends', 'All']} value={s.panelMode} onChange={s.setPanelMode} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={s.showExpanded ? 'Hide expanded panels' : 'Show expanded panels'}
              onPress={() => s.setShowExpanded(!s.showExpanded)}
              className="p-1">
              <Chevron direction={s.showExpanded ? 'up' : 'down'} size={14} />
            </Pressable>
          </CardHeader>
          <View>
            {s.visiblePanels.map((v, i) => (
              <View key={v.panel.id} className={i > 0 ? 'border-t border-border' : undefined}>
                <PanelRow view={v} trends={s.panelMode === 'trends'} onPress={() => sheets.open(v.panel.id)} onPin={() => sheets.pin(v.panel.id)} onRetake={() => sheets.retake(v.panel.id)} />
              </View>
            ))}
            {s.noPanels ? <Text className="py-3 text-xs text-muted">No lab panels selected. Choose them in Settings › Choose tracked metrics.</Text> : null}
            {!s.noPanels && s.visiblePanels.length === 0 ? <Text className="py-3 text-xs text-muted">No panels with two or more tests yet.</Text> : null}
            {!s.showExpanded && s.hiddenCount > 0 ? (
              <Pressable accessibilityRole="button" onPress={() => s.setShowExpanded(true)} className="border-t border-border py-2">
                <Text className="text-xs font-semibold text-lavender">Show {s.hiddenCount} expanded panels · CBC, Thyroid, Metabolic, Vitamins, Hormones</Text>
              </Pressable>
            ) : null}
          </View>
          <AddLink label="Import lab report" icon="file-import-outline" onPress={openImport} />
          <AddLink label="Scan lab report" icon="camera-outline" onPress={openScan} />
        </Card>

        <Card compact>
          <CardHeader icon="pill" title="Medications & supplements">
            <PillToggle values={['active', 'all'] as const} labels={['Active', 'All']} value={s.medMode} onChange={s.setMedMode} />
            <Pressable accessibilityRole="button" accessibilityLabel={s.medsOpen ? 'Collapse medications' : 'Expand medications'} onPress={() => s.setMedsOpen(!s.medsOpen)} className="p-1">
              <Chevron direction={s.medsOpen ? 'up' : 'down'} size={14} />
            </Pressable>
          </CardHeader>
          {s.medsOpen && s.mentalOn ? (
            <View className="flex-row gap-2">
              <Chip label="All" selected={s.medFilter === 'all'} onPress={() => s.setMedFilter('all')} />
              <Chip label="Mental health" selected={s.medFilter === 'mental'} onPress={() => s.setMedFilter('mental')} />
            </View>
          ) : null}
          {s.medsOpen ? (
            <View>
              {s.meds.map((m, i) => (
                <View key={m.id} className={i > 0 ? 'border-t border-border' : undefined}>
                  <MedRow med={m} onPress={() => setMed(m)} />
                </View>
              ))}
              {s.meds.length === 0 ? (
                <Text className="py-2 text-xs text-muted">{s.medFilter === 'mental' ? 'No mental health medications or therapy here yet.' : s.medMode === 'active' ? 'Nothing active right now.' : 'Nothing added yet.'}</Text>
              ) : null}
            </View>
          ) : null}
          {s.medsOpen ? <AddLink label={s.mentalOn ? "Add medication, supplement or therapy" : "Add medication, supplement or treatment"} onPress={() => setMed('new')} /> : null}
        </Card>

        <Card compact>
          <CardHeader icon="heart-plus" title="Conditions">
            <PillToggle values={['active', 'all'] as const} labels={['Active', 'All']} value={s.condMode} onChange={s.setCondMode} />
            <Pressable accessibilityRole="button" accessibilityLabel={s.condOpen ? 'Collapse conditions' : 'Expand conditions'} onPress={() => s.setCondOpen(!s.condOpen)} className="p-1">
              <Chevron direction={s.condOpen ? 'up' : 'down'} size={14} />
            </Pressable>
          </CardHeader>
          {s.condOpen ? (
            <View className="flex-row flex-wrap gap-2">
              {s.conditions.map((c) => (
                <ConditionChip key={c.id} condition={c} onPress={() => setCond(c)} />
              ))}
              <Pressable accessibilityRole="button" accessibilityLabel="Add condition" onPress={() => setCond('new')} className="flex-row items-center gap-1 rounded-full border border-border px-3 py-2">
                <Icon name="plus" size={16} color={Palette.mint} />
                <Text className="text-xs font-semibold text-mint">Add</Text>
              </Pressable>
            </View>
          ) : null}
        </Card>

        {showTags ? <ConditionTagsCard profileID={s.profile.id} /> : null}

        <VisionExamsCard />

        <RemindersCard />

        <ClinicianBookCard />

        <DoctorPrepCard onOpenTopics={() => setTopicsOpen(true)} />

        <DisclaimerFooter variant="strong" reminders />
      </KeyboardAwareScrollView>

      {sheets.sheets}
      <MedSheet target={med} onClose={() => setMed(null)} />
      <ConditionSheet target={cond} onClose={() => setCond(null)} />
      <TopicsSheet open={topicsOpen} onClose={() => setTopicsOpen(false)} />
      <ReviewImportSheet open={importOpen} onClose={closeImport} />
    </>
  );
}
