import type { CustomField, FieldDef, SectionID } from '@/features/log/types/log';
import { sectionByID } from '@/features/log/utils/catalog';
import { customToField } from '@/features/log/utils/custom-field';

export type QuickFormID = 'daily' | 'body' | 'edema' | 'mind' | 'general' | 'custom';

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
  { id: 'edema', title: 'Edema & Swelling', subtitle: '2–5 daily check-ins · circumference, ratings and notes', icon: 'water-outline', tint: 'indigo', tags: false, section: 'edema' },
  { id: 'mind', title: 'Mental Health', subtitle: 'Mood, anxiety, focus, motivation and notes', icon: 'head-heart-outline', tint: 'violet', tags: true, section: 'mind' },
  { id: 'general', title: 'General Health', subtitle: 'Vitals, sleep apnea & PAP, eye comfort', icon: 'heart-pulse', tint: 'indigo', tags: false },
  { id: 'custom', title: 'Custom', subtitle: 'Metrics you added yourself', icon: 'puzzle-outline', tint: 'indigo', tags: false },
];

export interface QuickHubDef {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  tint: 'violet' | 'indigo' | 'mint';
  forms: QuickFormID[];
}

/** Category hubs on the Log tab. Empty hubs are hidden, so every hub has at least one live form. */
export const QUICK_HUBS: QuickHubDef[] = [
  { id: 'daily', title: 'Quick record', subtitle: 'Daily launch and your daily form', icon: 'calendar-today', tint: 'mint', forms: ['daily'] },
  { id: 'body', title: 'Body', subtitle: 'Tailor audit and swelling check-ins', icon: 'tape-measure', tint: 'violet', forms: ['body', 'edema'] },
  { id: 'health', title: 'Health', subtitle: 'Vitals, sleep apnea & PAP, eye comfort', icon: 'heart-pulse', tint: 'indigo', forms: ['general'] },
  { id: 'mind', title: 'Mind', subtitle: 'Mood, anxiety, focus and notes', icon: 'head-heart-outline', tint: 'violet', forms: ['mind'] },
  { id: 'custom', title: 'Custom', subtitle: 'Metrics you added yourself', icon: 'puzzle-outline', tint: 'indigo', forms: ['custom'] },
];

export const quickForm = (id: QuickFormID): QuickFormDef => QUICK_FORMS.find((f) => f.id === id) ?? QUICK_FORMS[0];

/** Slot labels for the configured 2–5 daily edema check-ins. */
export function edemaSlotOptions(checks: number): string[] {
  const n = Math.min(5, Math.max(2, Math.round(checks)));
  if (n === 2) return ['Morning', 'Evening'];
  if (n === 3) return ['Morning', 'Midday', 'Evening'];
  if (n === 4) return ['Morning', 'Midday', 'Afternoon', 'Evening'];
  return ['Morning', 'Midday', 'Afternoon', 'Evening', 'Night'];
}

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
  /** How many edema check-ins a day (2–5); drives the slot list. */
  edemaChecks?: number;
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
  if (id === 'edema') {
    const own = sectionFields('edema', ctx);
    const body = sectionFields('body', ctx);
    const ownByKey = new Map(own.map((f) => [f.key, f] as const));
    const bodyByKey = new Map(body.map((f) => [f.key, f] as const));
    const slot = ownByKey.get('edema_slot');
    const fields: FieldDef[] = [
      ...(slot ? [{ ...slot, options: edemaSlotOptions(ctx.edemaChecks ?? 2) }] : []),
      ...['edema_location', 'edema_puffiness', 'edema_tightness'].map((k) => ownByKey.get(k)).filter((f): f is FieldDef => f !== undefined),
      ...['measure_method', 'ankle_l', 'ankle_r', 'calf_l', 'calf_r'].map((k) => bodyByKey.get(k)).filter((f): f is FieldDef => f !== undefined),
      ...['edema_elevation_note', 'edema_notes'].map((k) => ownByKey.get(k)).filter((f): f is FieldDef => f !== undefined),
    ];
    return [{ id: 'edema', title: 'Edema & swelling', fields, more: [] }];
  }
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
