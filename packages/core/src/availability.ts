import type { AvailabilityWindow, IsoDate, Loan } from "./domain";

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

export interface Slot {
  window: AvailabilityWindow;
  /** Local start and end of this occurrence. */
  start: Date;
  end: Date;
}

function at(day: Date, time: string): Date {
  const [h = 0, m = 0] = time.split(":").map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
}

/**
 * The next `count` times a machine can be used, starting from `from`
 * (a slot already under way counts). Times are local to the device.
 */
export function upcomingSlots(
  windows: readonly AvailabilityWindow[],
  from: Date,
  count = 3,
): Slot[] {
  const slots: Slot[] = [];
  const day = new Date(from);
  day.setHours(0, 0, 0, 0);
  for (let i = 0; i < 8 && slots.length < count; i++) {
    const todays = windows
      .filter((w) => w.weekday === day.getDay())
      .map((w) => ({ window: w, start: at(day, w.startTime), end: at(day, w.endTime) }))
      .filter((s) => s.end > from)
      .sort((a, b) => a.start.getTime() - b.start.getTime());
    slots.push(...todays);
    day.setDate(day.getDate() + 1);
  }
  return slots.slice(0, count);
}

/** "Tuesday 18:00–21:00" */
export function describeWindow(w: AvailabilityWindow): string {
  return `${WEEKDAYS[w.weekday]} ${w.startTime}–${w.endTime}`;
}

/** An active loan past its due date. `today` is a local "YYYY-MM-DD". */
export function isOverdue(loan: Loan, today: IsoDate): boolean {
  return loan.status === "active" && !!loan.dueOn && loan.dueOn < today;
}

/** Local date as "YYYY-MM-DD". */
export function localDate(d: Date): IsoDate {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
