import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { addDays, dayKey, startOfDay } from '@/lib/dates';

/**
 * Today's local calendar day (YYYY-MM-DD). Rolls over at midnight while the app is open, and
 * re-checks whenever the app comes back to the foreground (timers pause in the background).
 */
export function useToday(): string {
  const [today, setToday] = useState(() => dayKey(Date.now()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const arm = () => {
      if (timer) clearTimeout(timer);
      setToday(dayKey(Date.now()));
      const next = startOfDay(addDays(new Date(), 1)).getTime();
      timer = setTimeout(arm, Math.max(1000, next - Date.now() + 500));
    };
    arm();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') arm();
    });
    return () => {
      if (timer) clearTimeout(timer);
      sub.remove();
    };
  }, []);
  return today;
}
