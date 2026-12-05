// El consultorio atiende en hora de Argentina, sin importar la zona horaria del navegador.
export const CLINIC_TIME_ZONE = "America/Argentina/Buenos_Aires";
export const CLINIC_UTC_OFFSET = "-03:00";

const dateKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: CLINIC_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const timeFormatter = new Intl.DateTimeFormat("es-AR", {
  timeZone: CLINIC_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dayLabelFormatter = new Intl.DateTimeFormat("es-AR", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "short",
});

const longDateFormatter = new Intl.DateTimeFormat("es-AR", {
  timeZone: CLINIC_TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const SATURDAY = 6;
const SUNDAY = 0;

export function toClinicDateKey(value: string | Date): string {
  return dateKeyFormatter.format(new Date(value));
}

export function toClinicTime(value: string | Date): string {
  return timeFormatter.format(new Date(value));
}

export function formatClinicDate(value: string | Date): string {
  return longDateFormatter.format(new Date(value));
}

export function formatDayLabel(dateKey: string): string {
  return dayLabelFormatter.format(new Date(`${dateKey}T00:00:00Z`));
}

export function clinicDateTimeToIso(dateKey: string, time: string): string {
  return new Date(`${dateKey}T${time}:00${CLINIC_UTC_OFFSET}`).toISOString();
}

export function addDaysToKey(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function weekdayOfKey(dateKey: string): number {
  return new Date(`${dateKey}T00:00:00Z`).getUTCDay();
}

export function startOfWeekKey(dateKey: string): string {
  const daysSinceMonday = (weekdayOfKey(dateKey) + 6) % 7;
  return addDaysToKey(dateKey, -daysSinceMonday);
}

export function todayClinicKey(): string {
  return toClinicDateKey(new Date());
}

// Un sabado o domingo la semana actual ya paso entera: se arranca por la siguiente.
export function firstBookableWeekKey(todayKey: string): string {
  const weekday = weekdayOfKey(todayKey);
  const isWeekend = weekday === SATURDAY || weekday === SUNDAY;
  return startOfWeekKey(isWeekend ? addDaysToKey(todayKey, 2) : todayKey);
}
