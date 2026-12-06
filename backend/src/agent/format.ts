// Fechas ya formateadas en hora del consultorio (UTC-3): el modelo no hace conversiones de zona
// horaria ni calcula dias de la semana, solo copia el texto.
import { toLocalParts } from "../lib/schedule.js";

const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

export const STATUS_LABELS: Record<string, string> = {
  scheduled: "programado",
  completed: "realizado",
  no_show: "ausente",
  cancelled: "cancelado",
};

export function formatDateKey(dateKey: string): string {
  const [year, month, day] = dateKey.split("-");
  const weekday = WEEKDAYS[new Date(`${dateKey}T00:00:00Z`).getUTCDay()];
  return `${weekday} ${day}/${month}/${year}`;
}

export function formatTime(date: Date): string {
  const { minuteOfDay } = toLocalParts(date);
  const hours = String(Math.floor(minuteOfDay / 60)).padStart(2, "0");
  const minutes = String(minuteOfDay % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function formatDateTime(date: Date): string {
  return `${formatDateKey(toLocalParts(date).dateKey)} ${formatTime(date)}`;
}

export function ageFrom(birthDate: Date, now = new Date()): number {
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
  const beforeBirthday =
    now.getUTCMonth() < birthDate.getUTCMonth() ||
    (now.getUTCMonth() === birthDate.getUTCMonth() && now.getUTCDate() < birthDate.getUTCDate());
  if (beforeBirthday) age--;
  return age;
}

// Los modelos suelen mandar null o "" en los parametros opcionales que no usan. Groq valida el
// pedido contra el JSON Schema en su servidor, por eso los opcionales de las tools son .nullish()
// y aca se descartan los vacios antes de pasarlos a los schemas de la API.
type Cleaned<T> = { [K in keyof T]?: Exclude<T[K], null> };

export function withoutNulls<T extends Record<string, unknown>>(args: T): Cleaned<T> {
  const isEmpty = (value: unknown) => value === null || value === undefined || value === "";
  return Object.fromEntries(Object.entries(args).filter(([, value]) => !isEmpty(value))) as Cleaned<T>;
}
