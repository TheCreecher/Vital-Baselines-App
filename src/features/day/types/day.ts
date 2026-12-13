export interface DayStoreState {
  /** The picked local day (YYYY-MM-DD), or null for Today, which then follows the calendar past midnight. */
  day: string | null;
  setDay: (day: string | null) => void;
}

export interface SelectedDayOptions {
  /** Only the meal planner can go past today; everything else that is logged caps at today. */
  allowFuture?: boolean;
}

export interface SelectedDay {
  key: string;
  date: Date;
  today: string;
  isToday: boolean;
  isPast: boolean;
  isFuture: boolean;
  allowFuture: boolean;
  setDay: (d: Date | string) => void;
  shift: (by: number) => void;
  /** Noon on the selected day for a past or planned day, the current moment for today. */
  defaultAt: () => Date;
}
