export const CLINIC_UTC_OFFSET_MINUTES = -180;
export const WORKING_WEEKDAYS = [1, 2, 3, 4, 5];
export const OPENING_MINUTE = 9 * 60;
export const CLOSING_MINUTE = 18 * 60;
export const SLOT_MINUTES = 60;

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const OFFSET_MS = CLINIC_UTC_OFFSET_MINUTES * MINUTE_MS;

interface LocalParts {
  dateKey: string;
  weekday: number;
  minuteOfDay: number;
}

export function toLocalParts(date: Date): LocalParts {
  const shifted = new Date(date.getTime() + OFFSET_MS);
  return {
    dateKey: shifted.toISOString().slice(0, 10),
    weekday: shifted.getUTCDay(),
    minuteOfDay: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}

export function localDateTimeToUtc(dateKey: string, minuteOfDay: number): Date {
  return new Date(Date.parse(`${dateKey}T00:00:00Z`) + minuteOfDay * MINUTE_MS - OFFSET_MS);
}

export function addDays(dateKey: string, days: number): string {
  return new Date(Date.parse(`${dateKey}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function todayDateKey(now = new Date()): string {
  return toLocalParts(now).dateKey;
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * MINUTE_MS);
}

export function isWithinWorkingHours(startsAt: Date, durationMinutes: number): boolean {
  const { weekday, minuteOfDay } = toLocalParts(startsAt);
  return (
    WORKING_WEEKDAYS.includes(weekday) &&
    minuteOfDay >= OPENING_MINUTE &&
    minuteOfDay + durationMinutes <= CLOSING_MINUTE
  );
}

export function isWorkingDay(dateKey: string): boolean {
  return WORKING_WEEKDAYS.includes(new Date(`${dateKey}T00:00:00Z`).getUTCDay());
}

export function daySlotStarts(dateKey: string): Date[] {
  if (!isWorkingDay(dateKey)) return [];
  const starts: Date[] = [];
  for (let minute = OPENING_MINUTE; minute + SLOT_MINUTES <= CLOSING_MINUTE; minute += SLOT_MINUTES) {
    starts.push(localDateTimeToUtc(dateKey, minute));
  }
  return starts;
}
