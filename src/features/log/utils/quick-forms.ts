import type { CustomField, FieldDef, SectionID } from '@/features/log/types/log';
import { sectionByID } from '@/features/log/utils/catalog';
import { customToField } from '@/features/log/utils/custom-field';

export type QuickFormID = 'daily' | 'body' | 'mind' | 'general' | 'custom';

export interface QuickFormDef {
  id: QuickFormID;
  title: string;
  subtitle: string;
  icon: string;
  tint: 'violet' | 'indigo' | 'mint';
  /** Quick tags save with this form. */
  tags: boolean;
  /** Entry section label for saved entries, where one fits. */
  section?: SectionID;
}

export const QUICK_FORMS: QuickFormDef[] = [
  { id: 'daily', title: 'Daily', subtitle: 'The fields you picked for every day', icon: 'calendar-today', tint: 'mint', tags: true },
  { id: 'body', title: 'Full Body & Tailor Audit', subtitle: 'Every body and tailoring measurement', icon: 'tape-measure', tint: 'violet', tags: false, section: 'body' },
  { id: 'mind', title: 'Mental Health', subtitle: 'Mood, anxiety, focus, motivation and notes', icon: 'head-heart-outline', tint: 'violet', tags: true, section: 'mind' },
  { id: 'general', title: 'General Health', subtitle: 'Vitals, sleep apnea & PAP, eye comfort', icon: 'heart-pulse', tint: 'indigo', tags: false },
  { id: 'custom', title: 'Custom', subtitle: 'Metrics you added yourself', icon: 'puzzle-outline', tint: 'indigo', tags: false },
];

export const quickForm = (id: QuickFormID): QuickFormDef => QUICK_FORMS.find((f) => f.id === id) ?? QUICK_FORMS[0];

/** Sections the Daily form can draw fields from. Body has its own audit and hydration lives on Nutrition. */
export const DAILY_SOURCES: SectionID[] = ['vitals', 'energy', 'wearable', 'training', 'mind', 'eyes', 'apnea'];

export const DEFAULT_DAILY_KEYS = ['weight', 'rhr', 'bp_sys', 'bp_dia', 'energy', 'mood', 'stress', 'clarity'];

export interface FormBlock {
  id: string;
  title: string;
  fields: FieldDef[];
  /** Fields behind a "More fields" toggle. */
  more: FieldDef[];
  /** Body and vision fields render in their measurement groups. */
  grouped?: boolean;
}

export interface FormContext {
  profileID: string;
  customFields: CustomField[];
  dailyKeys: string[] | undefined;
}

function sectionFields(id: SectionID, ctx: FormContext): FieldDef[] {
  const own = sectionByID(id)?.fields ?? [];
  const custom = ctx.customFields.filter((c) => c.profileID === ctx.profileID && (c.section ?? 'body') === id).map(customToField);
  return [...own, ...custom];
}

function sectionBlock(id: SectionID, title: string, ctx: FormContext, grouped = false): FormBlock {
  const all = sectionFields(id, ctx);
  return { id, title, fields: all.filter((f) => f.tier === 'core'), more: all.filter((f) => f.tier !== 'core'), grouped };
}

/** Every field the Daily form can offer, by source section, for the form picker. */
export function dailyChoices(ctx: FormContext): { id: SectionID; title: string; fields: FieldDef[] }[] {
  return DAILY_SOURCES.map((id) => ({ id, title: sectionByID(id)?.title ?? id, fields: sectionFields(id, ctx) })).filter((g) => g.fields.length > 0);
}

export function formBlocks(id: QuickFormID, ctx: FormContext): FormBlock[] {
  if (id === 'body') return [sectionBlock('body', 'Body & tailor measurements', ctx, true)];
  if (id === 'mind') return [sectionBlock('mind', 'Mental health & behavior', ctx)];
  if (id === 'general') {
    const vitals = sectionFields('vitals', ctx);
    return [
      { id: 'vitals', title: 'Core vitals', fields: vitals.filter((f) => f.tier === 'core'), more: [] },
      { id: 'vitals_x', title: 'Expanded vitals', fields: [], more: vitals.filter((f) => f.tier !== 'core') },
      sectionBlock('apnea', 'Sleep apnea & PAP', ctx),
      sectionBlock('eyes', 'Eye & vision comfort', ctx),
    ];
  }
  if (id === 'custom') {
    const fields = ctx.customFields.filter((c) => c.profileID === ctx.profileID).map(customToField);
    return [{ id: 'custom', title: 'Your custom metrics', fields, more: [] }];
  }
  const keys = ctx.dailyKeys ?? DEFAULT_DAILY_KEYS;
  const pool = new Map(dailyChoices(ctx).flatMap((g) => g.fields.map((f) => [f.key, f] as const)));
  const fields = keys.map((k) => pool.get(k)).filter((f): f is FieldDef => f !== undefined);
  return [{ id: 'daily', title: 'Your daily form', fields, more: [] }];
}

/** Every key a form can save, including the ones behind "More fields". */
export function formKeys(id: QuickFormID, ctx: FormContext): string[] {
  return formBlocks(id, ctx).flatMap((b) => [...b.fields, ...b.more].map((f) => f.key));
}
