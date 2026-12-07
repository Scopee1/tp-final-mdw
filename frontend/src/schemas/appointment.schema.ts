import { z } from "zod";
import {
  APPOINTMENT_DURATIONS,
  APPOINTMENT_MODALITIES,
  APPOINTMENT_NOTES_MAX_LENGTH,
  APPOINTMENT_STATUSES,
  CLOSING_MINUTE,
  WORKING_WEEKDAYS,
} from "../constants/appointment";
import {
  clinicDateTimeToIso,
  toClinicDateKey,
  toClinicTime,
  weekdayOfKey,
} from "../lib/clinic-time";
import type { Appointment, AppointmentInput } from "../types/appointment";

const DEFAULT_DURATION = 60;

function minutesOf(time: string): number {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

// Fecha y hora van separadas en el formulario; toAppointmentInput las une en startsAt (ISO, hora de Argentina).
export const appointmentSchema = z
  .object({
    patient: z.string().min(1, "Elegí un paciente"),
    date: z.iso
      .date({ error: "Elegí la fecha" })
      .refine(
        (value) => WORKING_WEEKDAYS.includes(weekdayOfKey(value)),
        "Se atiende de lunes a viernes",
      ),
    time: z.string().min(1, "Elegí el horario"),
    durationMinutes: z
      .number({ error: "Elegí la duración" })
      .refine(
        (value) => (APPOINTMENT_DURATIONS as readonly number[]).includes(value),
        "Duración no válida",
      ),
    modality: z.enum(APPOINTMENT_MODALITIES, { error: "Elegí la modalidad" }),
    status: z.enum(APPOINTMENT_STATUSES),
    depositPaid: z.boolean(),
    notes: z
      .string()
      .trim()
      .max(
        APPOINTMENT_NOTES_MAX_LENGTH,
        `Las notas no pueden superar ${APPOINTMENT_NOTES_MAX_LENGTH} caracteres`,
      ),
  })
  .refine(
    (values) => !values.time || minutesOf(values.time) + values.durationMinutes <= CLOSING_MINUTE,
    {
      error: "El turno debe terminar antes de las 18 hs",
      path: ["time"],
    },
  );

export type AppointmentFormValues = z.infer<typeof appointmentSchema>;

export const emptyAppointmentForm: AppointmentFormValues = {
  patient: "",
  date: "",
  time: "",
  durationMinutes: DEFAULT_DURATION,
  modality: "presencial",
  status: "scheduled",
  depositPaid: false,
  notes: "",
};

export function toAppointmentFormValues(appointment: Appointment): AppointmentFormValues {
  return {
    patient: appointment.patient._id,
    date: toClinicDateKey(appointment.startsAt),
    time: toClinicTime(appointment.startsAt),
    durationMinutes: appointment.durationMinutes,
    modality: appointment.modality,
    status: appointment.status,
    depositPaid: appointment.depositPaid,
    notes: appointment.notes,
  };
}

export function toAppointmentInput({
  date,
  time,
  ...values
}: AppointmentFormValues): AppointmentInput {
  return { ...values, startsAt: clinicDateTimeToIso(date, time) };
}
