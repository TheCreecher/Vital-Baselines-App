import type { CommonPanelID } from '@/features/labs/types/labs';

export interface CommonPanel {
  id: CommonPanelID;
  title: string;
  short: string;
  /** Catalog marker keys a report of this name usually lists, in print order. */
  keys: string[];
  note?: string;
}

/** Reference only: which markers a named lab order usually contains. Values always live in each marker's home panel. */
export const COMMON_PANELS: CommonPanel[] = [
  {
    id: 'cmp',
    title: 'Comprehensive metabolic panel',
    short: 'CMP',
    keys: ['glucose', 'bun', 'creatinine', 'egfr', 'bun_creat', 'sodium', 'potassium', 'chloride', 'co2', 'anion_gap', 'calcium', 'protein', 'albumin', 'globulin', 'ag_ratio', 'bilirubin', 'alp', 'ast', 'alt'],
    note: 'Some labs add osmolality or an estimated creatinine clearance.',
  },
  { id: 'bmp', title: 'Basic metabolic panel', short: 'BMP', keys: ['glucose', 'bun', 'creatinine', 'egfr', 'bun_creat', 'sodium', 'potassium', 'chloride', 'co2', 'anion_gap', 'calcium'] },
  { id: 'hepatic', title: 'Hepatic function panel', short: 'Hepatic', keys: ['protein', 'albumin', 'globulin', 'ag_ratio', 'bilirubin', 'alp', 'ast', 'alt'] },
  { id: 'renal', title: 'Renal function panel', short: 'Renal', keys: ['glucose', 'bun', 'creatinine', 'egfr', 'bun_creat', 'sodium', 'potassium', 'chloride', 'co2', 'calcium', 'albumin'] },
  { id: 'lipid', title: 'Lipid panel', short: 'Lipid', keys: ['total_chol', 'hdl', 'trig', 'ldl', 'vldl', 'non_hdl', 'chol_hdl', 'ldl_hdl'] },
  { id: 'cbc', title: 'Complete blood count', short: 'CBC', keys: ['wbc', 'rbc', 'hgb', 'hct', 'mcv', 'mch', 'mchc', 'rdw', 'plt', 'mpv'] },
  {
    id: 'cbc_diff',
    title: 'CBC with differential',
    short: 'CBC w/ diff',
    keys: ['wbc', 'rbc', 'hgb', 'hct', 'mcv', 'mch', 'mchc', 'rdw', 'plt', 'mpv', 'neut_pct', 'lymph_pct', 'mono_pct', 'eos_pct', 'baso_pct', 'ig_pct', 'neut_abs', 'lymph_abs', 'mono_abs', 'eos_abs', 'baso_abs', 'ig_abs', 'nrbc_per100', 'nrbc_abs'],
  },
  { id: 'a1c', title: 'Hemoglobin A1c', short: 'A1c', keys: ['a1c', 'eag'] },
  { id: 'iron', title: 'Iron panel', short: 'Iron', keys: ['iron', 'tibc', 'ferritin'] },
  { id: 'thyroid', title: 'Thyroid panel', short: 'Thyroid', keys: ['tsh', 'ft4', 'ft3'] },
];

export function commonPanelByID(id: CommonPanelID): CommonPanel | undefined {
  return COMMON_PANELS.find((p) => p.id === id);
}

export function panelsFor(key: string): CommonPanelID[] {
  return COMMON_PANELS.filter((p) => p.keys.includes(key)).map((p) => p.id);
}
