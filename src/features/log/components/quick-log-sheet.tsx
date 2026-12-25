import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon-badge';
import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { Palette } from '@/constants/theme';
import { AddCustomMetric } from '@/features/log/components/add-custom-metric';
import { FieldRow } from '@/features/log/components/field-row';
import { MeasureCadenceCard } from '@/features/log/components/measure-cadence-card';
import { PapSummaryCard } from '@/features/log/components/pap-summary-card';
import { GroupedFields, RecordedDifference, RemoveCustom, Symmetry, TagChips, WaistHip } from '@/features/log/components/field-blocks';
import { SaveEntryButton } from '@/features/log/components/save-entry-button';
import { dayKey } from '@/lib/dates';
import { DayBadge } from '@/features/day/components/day-badge';
import { latestEntryWith, profileEntries, useDraft, useLogStore } from '@/features/log/store/log-store';
import type { FieldDef } from '@/features/log/types/log';
import { formBlocks, quickForm, type FormBlock, type QuickFormID } from '@/features/log/utils/quick-forms';
import { useActiveProfile } from '@/features/profile/store/profile-store';
import { useSelection } from '@/features/selection/store/selection-store';
import { useSettingsStore, useUIStore } from '@/features/settings/store/settings-store';
import { useNow } from '@/hooks/use-now';

type Props = {
  /** The time the entry saves at, when it is not now. Drives the past-day badge. */
  measuredAt?: string | null;
  form: QuickFormID | null;
  onClose: () => void;
  /** Called after a save; returns true when something was saved. */
  onSave: (form: QuickFormID, keys: string[]) => boolean;
  /** Custom form: closes this sheet and opens + Add Node (sheets don't stack). */
  onAddNode: () => void;
  onEditDailyForm: () => void;
};

/** One Quick Log pop-up. Save writes only this form's fields; anything typed in other forms stays in the draft. */
export function QuickLogSheet({ form, onClose, onSave, onAddNode, onEditDailyForm, measuredAt }: Props) {
  if (form === null) return null;
  return <QuickLogForm key={form} form={form} onClose={onClose} onSave={onSave} onAddNode={onAddNode} onEditDailyForm={onEditDailyForm} measuredAt={measuredAt} />;
}

function QuickLogForm({ form, onClose, onSave, onAddNode, onEditDailyForm, measuredAt }: Props & { form: QuickFormID }) {
  const profile = useActiveProfile();
  const draft = useDraft(profile.id);
  const allEntries = useLogStore((s) => s.entries);
  const customFields = useLogStore((s) => s.customFields);
  const now = useNow();
  const dailyKeys = useLogStore((s) => s.dailyForm?.[profile.id]);
  const edemaChecks = useLogStore((s) => s.edemaChecks?.[profile.id] ?? 2);
  const setEdemaChecks = useLogStore((s) => s.setEdemaChecks);
  const copyPrevious = useLogStore((s) => s.copyPrevious);
  const showSteps = useSettingsStore((s) => s.showSteps);
  const openPicker = useUIStore((s) => s.openMetricPicker);
  const sel = useSelection();
  const def = quickForm(form);
  const entries = profileEntries(allEntries, profile.id);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  // Daily, Custom and Edema are already the user's own picks; the others follow the metric selection.
  const filtered = form !== 'daily' && form !== 'custom' && form !== 'edema' && sel.active;
  const keep = (f: FieldDef) => (filtered ? sel.isOn(f.key) : true) && (f.optIn !== 'steps' || showSteps);
  const blocks = formBlocks(form, { profileID: profile.id, customFields, dailyKeys, edemaChecks })
    .map((b) => ({ ...b, fields: b.fields.filter(keep), more: b.more.filter(keep) }))
    .filter((b) => b.fields.length + b.more.length > 0);
  const keys = blocks.flatMap((b) => [...b.fields, ...b.more].map((f) => f.key));
  const hasValues = keys.some((k) => draft.values[k] !== undefined && draft.values[k] !== '') || (def.tags && draft.tags.length > 0);

  return (
    <Sheet
      open
      onClose={onClose}
      title={def.title}
      subtitle={def.subtitle}
      footer={
        <SaveEntryButton
          label={`Save ${def.title}`}
          savedLabel="Saved"
          disabled={!hasValues}
          onSave={() => {
            if (!onSave(form, keys)) return false;
            closeTimer.current = setTimeout(onClose, 1100);
            return true;
          }}
        />
      }>
      {form === 'edema' ? <EdemaNotice /> : null}
      <DayBadge dayKey={dayKey(measuredAt ?? now)} today={dayKey(now)} />
      {form === 'edema' ? <EdemaChecksCard checks={edemaChecks} onChange={(n) => setEdemaChecks(profile.id, n)} /> : null}
      <View className="flex-row flex-wrap gap-2">
        {keys.length > 0 ? <ChipButton icon="content-copy" label="Copy previous values" onPress={() => copyPrevious(profile.id, keys)} /> : null}
        {form === 'daily' ? <ChipButton icon="tune-variant" label="Edit daily form" onPress={onEditDailyForm} /> : null}
        {filtered ? (
          <ChipButton
            icon="tune-variant"
            label="Edit metrics"
            onPress={() => {
              onClose();
              openPicker();
            }}
          />
        ) : null}
      </View>
      {form === 'body' ? <MeasureCadenceCard entries={entries} profileID={profile.id} now={now} /> : null}
      {form === 'general' && keys.some((k) => k === 'pap_usage' || k === 'ahi') ? <PapSummaryCard entries={entries} now={now} /> : null}
      {blocks.length === 0 ? <Text className="text-sm text-muted">{form === 'custom' ? 'No custom metrics yet. Add one below, or use + Add Node.' : 'Nothing picked for this form yet.'}</Text> : null}
      {blocks.map((b) => (
        <BlockBody key={b.id} block={b} showTitle={blocks.length > 1} profileID={profile.id} />
      ))}
      {def.tags ? (
        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-wider text-lavender">Tags</Text>
          <TagChips draft={draft} profileID={profile.id} />
        </View>
      ) : null}
      {form === 'body' ? <AddCustomMetric profileID={profile.id} section="body" defaultCadence="Monthly" /> : null}
      {form === 'general' ? <AddCustomMetric profileID={profile.id} section="vitals" defaultCadence="Daily" /> : null}
      {form === 'mind' ? <AddCustomMetric profileID={profile.id} section="mind" defaultCadence="Daily" /> : null}
      {form === 'custom' ? (
        <View className="gap-3">
          <AddCustomMetric profileID={profile.id} section="energy" defaultCadence="Daily" />
          <Pressable
            accessibilityRole="button"
            onPress={onAddNode}
            className="flex-row items-center justify-center gap-1.5 rounded-2xl border border-dashed border-border py-3">
            <Icon name="plus" size={16} color={Palette.sky} />
            <Text className="text-sm font-medium text-accent">Add node</Text>
          </Pressable>
        </View>
      ) : null}
    </Sheet>
  );
}

function BlockBody({ block, showTitle, profileID }: { block: FormBlock; showTitle: boolean; profileID: string }) {
  const [more, setMore] = useState(block.fields.length === 0);
  const profile = useActiveProfile();
  const draft = useDraft(profileID);
  const allEntries = useLogStore((s) => s.entries);
  const setDraftValue = useLogStore((s) => s.setDraftValue);
  const entries = profileEntries(allEntries, profileID);
  const shown = more ? [...block.fields, ...block.more] : block.fields;
  const onChange = (k: string, v: number | string | undefined) => setDraftValue(profileID, k, v);

  return (
    <View className="gap-3">
      {showTitle ? <Text className="text-xs font-semibold uppercase tracking-wider text-lavender">{block.title}</Text> : null}
      {block.id === 'vitals' ? <WaistHip draft={draft} /> : null}
      {block.grouped ? (
        <GroupedFields fields={shown} draft={draft} entries={entries} profileID={profileID} units={profile.units} onChange={onChange} />
      ) : (
        shown.map((f) => (
          <View key={f.key} className="gap-1">
            <FieldRow field={f} value={draft.values[f.key]} previous={latestEntryWith(entries, profileID, f.key)} units={profile.units} onChange={(v) => onChange(f.key, v)} />
            {f.side === 'R' && f.pair ? (
              block.id === 'edema' ? <RecordedDifference pair={f.pair} draft={draft} units={profile.units} /> : <Symmetry pair={f.pair} draft={draft} units={profile.units} />
            ) : null}
            {f.key.startsWith('custom_') ? <RemoveCustom id={f.key} label={f.label} /> : null}
          </View>
        ))
      )}
      {block.more.length > 0 && block.fields.length > 0 ? (
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: more }} onPress={() => setMore(!more)} className="self-start py-1">
          <Text className="text-xs font-semibold text-lavender">{more ? 'Show fewer fields' : `More fields (${block.more.length})`}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function EdemaNotice() {
  return (
    <Card compact className="border-amber bg-amber/10 px-3">
      <View className="flex-row items-start gap-2">
        <Icon name="alert-outline" size={16} color={Palette.amber} />
        <Text className="flex-1 text-xs text-amber">
          Informational record only. Sudden, one-sided, painful, warm, or red swelling — or swelling with shortness of breath or chest pain — needs prompt medical evaluation; call 911 for emergencies.
        </Text>
      </View>
    </Card>
  );
}

function EdemaChecksCard({ checks, onChange }: { checks: number; onChange: (n: number) => void }) {
  return (
    <Card compact className="gap-2 px-3">
      <View className="gap-0.5">
        <Text className="text-sm font-semibold text-foreground">Checks per day</Text>
        <Text className="text-xs text-muted">Choose 2–5 check-ins; the slot list updates.</Text>
      </View>
      <View className="flex-row flex-wrap gap-2">
        {[2, 3, 4, 5].map((n) => (
          <Chip key={n} label={`${n}×`} tone="indigo" selected={checks === n} onPress={() => onChange(n)} />
        ))}
      </View>
    </Card>
  );
}

function ChipButton({ icon, label, onPress }: { icon: 'content-copy' | 'tune-variant'; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="flex-row items-center gap-1.5 rounded-full border border-border bg-inset px-3 py-1.5">
      <Icon name={icon} size={14} />
      <Text className="text-xs text-lavender">{label}</Text>
    </Pressable>
  );
}
