import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Chevron } from '@/components/chevron';
import { Icon, IconBadge, type IconName } from '@/components/icon-badge';
import { PillToggle } from '@/components/pill-toggle';
import { Pressable } from '@/components/pressable';
import { ScreenHeader } from '@/components/screen-header';
import { TopBar } from '@/components/top-bar';
import { Palette } from '@/constants/theme';
import { ConditionChip } from '@/features/labs/components/condition-chip';
import { ConditionSheet } from '@/features/labs/components/condition-sheet';
import { MedRow } from '@/features/labs/components/med-row';
import { MedSheet } from '@/features/labs/components/med-sheet';
import { PanelRow } from '@/features/labs/components/panel-row';
import { PanelSheet } from '@/features/labs/components/panel-sheet';
import { ResultSheet } from '@/features/labs/components/result-sheet';
import { TopicsSheet } from '@/features/labs/components/topics-sheet';
import { useLabsScreen } from '@/features/labs/hooks/use-labs-screen';
import type { Condition, Med, PanelID } from '@/features/labs/types/labs';

function CardHeader({ icon, title, children }: { icon: IconName; title: string; children?: React.ReactNode }) {
  return (
    <View className="flex-row items-center gap-2.5">
      <IconBadge icon={icon} tint="violet" />
      <Text className="flex-1 text-base font-semibold text-foreground" numberOfLines={1}>{title}</Text>
      {children}
    </View>
  );
}

function AddLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="flex-row items-center justify-center gap-1.5 rounded-xl border border-border py-2">
      <Icon name="plus" size={16} color={Palette.mint} />
      <Text className="text-sm font-semibold text-mint">{label}</Text>
    </Pressable>
  );
}

export default function LabsScreen() {
  const s = useLabsScreen();
  const [panel, setPanel] = useState<PanelID | null>(null);
  const [adding, setAdding] = useState<PanelID | null>(null);
  const [med, setMed] = useState<Med | 'new' | null>(null);
  const [cond, setCond] = useState<Condition | 'new' | null>(null);
  const [topicsOpen, setTopicsOpen] = useState(false);

  return (
    <>
      <ScrollView className="flex-1 bg-background" contentContainerClassName="px-3 pt-safe-offset-2 pb-safe-offset-22 gap-2.5">
        <TopBar />
        <Card compact>
          <ScreenHeader icon="flask-outline" iconColor={Palette.lavender} title="Labs & Meds" subtitle="Track your results, medications, and more" art={require('../../assets/images/art/mascot-labs.png')} />
        </Card>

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
                <PanelRow view={v} trends={s.panelMode === 'trends'} onPress={() => setPanel(v.panel.id)} />
              </View>
            ))}
            {s.visiblePanels.length === 0 ? <Text className="py-3 text-xs text-muted">No panels with two or more tests yet.</Text> : null}
            {!s.showExpanded && s.hiddenCount > 0 ? (
              <Pressable accessibilityRole="button" onPress={() => s.setShowExpanded(true)} className="border-t border-border py-2">
                <Text className="text-xs font-semibold text-lavender">Show {s.hiddenCount} expanded panels · CBC, Thyroid, Metabolic, Vitamins, Hormones</Text>
              </Pressable>
            ) : null}
          </View>
        </Card>

        <Card compact>
          <CardHeader icon="pill" title="Medications & supplements">
            <PillToggle values={['active', 'all'] as const} labels={['Active', 'All']} value={s.medMode} onChange={s.setMedMode} />
            <Pressable accessibilityRole="button" accessibilityLabel={s.medsOpen ? 'Collapse medications' : 'Expand medications'} onPress={() => s.setMedsOpen(!s.medsOpen)} className="p-1">
              <Chevron direction={s.medsOpen ? 'up' : 'down'} size={14} />
            </Pressable>
          </CardHeader>
          {s.medsOpen ? (
            <View>
              {s.meds.map((m, i) => (
                <View key={m.id} className={i > 0 ? 'border-t border-border' : undefined}>
                  <MedRow med={m} onPress={() => setMed(m)} />
                </View>
              ))}
              {s.meds.length === 0 ? <Text className="py-2 text-xs text-muted">Nothing active right now.</Text> : null}
            </View>
          ) : null}
          {s.medsOpen ? <AddLink label="Add medication, supplement or treatment" onPress={() => setMed('new')} /> : null}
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

        <Card compact>
          <Pressable accessibilityRole="button" accessibilityLabel="Open topics to discuss with your doctor" onPress={() => setTopicsOpen(true)}>
            <CardHeader icon="message-text-outline" title="Topics to discuss with your doctor">
              <Chevron size={14} />
            </CardHeader>
          </Pressable>
          <View className="flex-row gap-2">
            {s.topics.slice(0, 3).map((t) => (
              <Pressable key={t.id} accessibilityRole="button" onPress={() => setTopicsOpen(true)} className="flex-1 flex-row items-center gap-2 rounded-xl bg-inset p-2.5">
                <Icon name={t.icon as IconName} size={20} color={Palette.lavender} />
                <Text className="flex-1 text-xs text-foreground" numberOfLines={3}>{t.text}</Text>
              </Pressable>
            ))}
            {s.topics.length === 0 ? (
              <Pressable accessibilityRole="button" onPress={() => setTopicsOpen(true)} className="flex-1 rounded-xl bg-inset p-3">
                <Text className="text-xs text-lavender">Add questions for your next appointment</Text>
              </Pressable>
            ) : null}
          </View>
        </Card>

        <Text className="px-2 text-center text-xs text-dim">
          Vital Ledger records and organizes your numbers. It does not diagnose or give medical advice. Reference ranges vary by lab; talk to your clinician about any result.
        </Text>
      </ScrollView>

      <PanelSheet panelID={panel} onClose={() => setPanel(null)} onAddResult={(id) => { setPanel(null); setAdding(id); }} />
      <ResultSheet panelID={adding} onClose={() => setAdding(null)} />
      <MedSheet target={med} onClose={() => setMed(null)} />
      <ConditionSheet target={cond} onClose={() => setCond(null)} />
      <TopicsSheet open={topicsOpen} onClose={() => setTopicsOpen(false)} />
    </>
  );
}
