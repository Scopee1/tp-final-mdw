import { z } from "zod";
import { weekdayOfKey } from "../../shared/utils/clinicTime";
import {
  APPOINTMENT_DURATIONS,
  APPOINTMENT_MODALITIES,
  APPOINTMENT_STATUSES,
  CLOSING_MINUTE,
  WORKING_WEEKDAYS,
} from "./types";

function minutesOf(time: string): number {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export const appointmentFormSchema = z
  .object({
    patient: z.string().min(1, "Elegí un paciente"),
    date: z
      .string()
      .min(1, "Elegí la fecha")
      .refine((value) => WORKING_WEEKDAYS.includes(weekdayOfKey(value)), "Se atiende de lunes a viernes"),
    time: z.string().min(1, "Elegí el horario"),
    durationMinutes: z
      .number({ error: "Elegí la duración" })
      .refine((value) => (APPOINTMENT_DURATIONS as readonly number[]).includes(value), "Duración no válida"),
    modality: z.enum(APPOINTMENT_MODALITIES, { error: "Elegí la modalidad" }),
    status: z.enum(APPOINTMENT_STATUSES),
    depositPaid: z.boolean(),
    notes: z.string().trim().max(500, "Las notas no pueden superar 500 caracteres"),
  })
  .refine((values) => !values.time || minutesOf(values.time) + values.durationMinutes <= CLOSING_MINUTE, {
    message: "El turno debe terminar antes de las 18 hs",
    path: ["time"],
  });

export type AppointmentFormValues = z.infer<typeof appointmentFormSchema>;
