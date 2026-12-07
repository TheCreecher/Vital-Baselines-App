import type { CustomField, FieldDef } from '@/features/log/types/log';

export function customToField(c: CustomField): FieldDef {
  const type = c.type ?? 'number';
  const isBodyLength = (c.section ?? 'body') === 'body' && type === 'number' && !c.unit;
  return {
    key: c.id,
    label: c.label,
    type,
    tier: c.tier ?? 'core',
    unitKind: isBodyLength ? 'length' : undefined,
    unit: c.unit,
    group: c.group,
    min: c.min,
    max: c.max,
    cadence: c.cadence,
  };
}
