import { useDayStore } from '@/features/day/store/day-store';
import type { SelectedDay, SelectedDayOptions } from '@/features/day/types/day';
import { useToday } from '@/hooks/use-today';
import { addDays, dayKey, localTime } from '@/lib/dates';

/** The day shared by the Date Bar on every screen. Screens without allowFuture see a planned day as today. */
export function useSelectedDay({ allowFuture = false }: SelectedDayOptions = {}): SelectedDay {
  const today = useToday();
  const raw = useDayStore((s) => s.day) ?? today;
  const store = useDayStore((s) => s.setDay);
  const key = !allowFuture && raw > today ? today : raw;
  const date = new Date(localTime(key));

  const setDay = (d: Date | string) => {
    const now = dayKey(Date.now());
    const next = typeof d === 'string' ? d : dayKey(d);
    const capped = !allowFuture && next > now ? now : next;
    store(capped === now ? null : capped);
  };

  const defaultAt = () => {
    if (key === dayKey(Date.now())) return new Date();
    const d = new Date(localTime(key));
    d.setHours(12, 0, 0, 0);
    return d;
  };

  return {
    key,
    date,
    today,
    isToday: key === today,
    isPast: key < today,
    isFuture: key > today,
    allowFuture,
    setDay,
    shift: (by) => setDay(addDays(date, by)),
    defaultAt,
  };
}

/** For event handlers and effects: noon on the Date Bar's past day, or now. Never in the future. */
export function selectedDayDefault(): Date {
  const key = useDayStore.getState().day;
  const now = new Date();
  if (key === null || key >= dayKey(now)) return now;
  const d = new Date(localTime(key));
  d.setHours(12, 0, 0, 0);
  return d;
}
