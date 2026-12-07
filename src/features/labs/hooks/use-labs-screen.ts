import { useState } from 'react';

import { markersFor, panelResults, useLabsStore } from '@/features/labs/store/labs-store';
import type { Condition, LabResult, Med, MarkerDef, PanelDef } from '@/features/labs/types/labs';
import { PANELS } from '@/features/labs/utils/lab-catalog';
import { useSelection } from '@/features/selection/store/selection-store';
import { readMarker, type MarkerReading } from '@/features/labs/utils/lab-display';
import { useActiveProfile, useUnits } from '@/features/profile/store/profile-store';
import { useSettingsStore } from '@/features/settings/store/settings-store';

export type PanelMode = 'recent' | 'trends' | 'all';
export type ActiveMode = 'active' | 'all';
export type MedFilter = 'all' | 'mental';

export interface PanelView {
  panel: PanelDef;
  latest?: LabResult;
  prior?: LabResult;
  count: number;
  key?: MarkerReading;
  /** The person pinned this marker; otherwise it is the panel's key marker. */
  pinned: boolean;
  /** Date of the result the shown value comes from. */
  keyDate?: string;
  /** The reading of the same marker before that one. */
  prev?: { value: number; date: string };
  retake?: string;
  markers: MarkerDef[];
  history: { t: number; v: number }[];
}

/** The marker a panel row shows: the pinned one when it still exists, else the key marker, else the first with a value. */
export function rowMarker(markers: MarkerDef[], keyMarker: string, pin: string | undefined, latest: LabResult | undefined): MarkerDef | undefined {
  return markers.find((mk) => mk.key === pin) ?? markers.find((mk) => mk.key === keyMarker) ?? markers.find((mk) => latest?.values[mk.key] !== undefined) ?? markers[0];
}

export const isActiveMed = (m: Med) => !m.stopDate || new Date(m.stopDate).getTime() > Date.now();
export const isActiveCondition = (c: Condition) => !c.resolvedAt;

export function useLabsScreen() {
  const profile = useActiveProfile();
  const units = useUnits();
  const results = useLabsStore((s) => s.results);
  const ranges = useLabsStore((s) => s.ranges?.[profile.id]);
  const custom = useLabsStore((s) => s.customMarkers);
  const meds = useLabsStore((s) => s.meds);
  const conditions = useLabsStore((s) => s.conditions);
  const topics = useLabsStore((s) => s.topics);
  const pins = useLabsStore((s) => s.pins?.[profile.id]);
  const retakes = useLabsStore((s) => s.retakes?.[profile.id]);
  const [panelMode, setPanelMode] = useState<PanelMode>('recent');
  const [showExpanded, setShowExpanded] = useState(true);
  const [medMode, setMedMode] = useState<ActiveMode>('active');
  const [condMode, setCondMode] = useState<ActiveMode>('active');
  const [medsOpen, setMedsOpen] = useState(true);
  const [medFilter, setMedFilter] = useState<MedFilter>('all');
  const mentalOn = useSettingsStore((s) => s.purposes.includes('mental'));
  const [condOpen, setCondOpen] = useState(true);
  const [importOpen, setImportOpen] = useState(false);

  const sel = useSelection();
  const views: PanelView[] = PANELS.filter((panel) => sel.isOn(`panel:${panel.id}`)).map((panel) => {
    const list = panelResults(results, profile.id, panel.id);
    const markers = markersFor(panel.id, custom, profile.id);
    const pin = pins?.[panel.id];
    const keyMarker = rowMarker(markers, panel.keyMarker, pin, list[0]);
    const withKey = keyMarker ? list.filter((r) => r.values[keyMarker.key] !== undefined) : [];
    const history = keyMarker ? withKey.map((r) => ({ t: new Date(r.date).getTime(), v: r.values[keyMarker.key] })).reverse() : [];
    return {
      panel,
      latest: list[0],
      prior: list[1],
      count: list.length,
      key: keyMarker ? readMarker(keyMarker, withKey[0], withKey[1], ranges, units) : undefined,
      pinned: keyMarker !== undefined && keyMarker.key === pin,
      keyDate: withKey[0]?.date,
      prev: keyMarker && withKey[1] ? { value: withKey[1].values[keyMarker.key], date: withKey[1].date } : undefined,
      retake: retakes?.[panel.id],
      markers,
      history,
    };
  });

  const visiblePanels = views.filter((v) => {
    if (!showExpanded && v.panel.tier === 'expanded') return false;
    if (panelMode === 'recent') return v.count > 0;
    if (panelMode === 'trends') return v.count > 1;
    return true;
  });
  const hiddenCount = views.filter((v) => v.panel.tier === 'expanded' && (panelMode === 'all' || v.count > 0)).length;

  const filter: MedFilter = mentalOn ? medFilter : 'all';
  const myMeds = meds
    .filter((m) => m.profileID === profile.id && (filter === 'all' || m.category === 'mental'))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const myConditions = conditions.filter((c) => c.profileID === profile.id);

  return {
    showQuick: sel.isOn('lab:quick'),
    noPanels: views.length === 0,
    profile,
    units,
    views,
    visiblePanels,
    panelMode,
    setPanelMode,
    showExpanded,
    setShowExpanded,
    hiddenCount,
    meds: medMode === 'active' ? myMeds.filter(isActiveMed) : myMeds,
    medMode,
    setMedMode,
    medFilter: filter,
    setMedFilter,
    mentalOn,
    medsOpen,
    setMedsOpen,
    conditions: condMode === 'active' ? myConditions.filter(isActiveCondition) : myConditions,
    condMode,
    setCondMode,
    condOpen,
    setCondOpen,
    importOpen,
    setImportOpen,
    topics: topics.filter((t) => t.profileID === profile.id),
  };
}
