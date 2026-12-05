import { z } from "zod";
import {
  APPOINTMENT_DURATIONS,
  APPOINTMENT_LIMITS,
  APPOINTMENT_MODALITIES,
  APPOINTMENT_STATUSES,
} from "../constants/appointment.constants.js";
import {
  AT_LEAST_ONE_FIELD_MESSAGE,
  atLeastOneField,
  dateKeySchema,
  emptyToUndefined,
  objectIdSchema,
  paginationQueryFields,
} from "./common.schema.js";

const appointmentFields = {
  patient: objectIdSchema("El paciente"),
  startsAt: z
    .iso.datetime({ offset: true, error: "La fecha y hora del turno no son válidas" })
    .transform((value) => new Date(value)),
  durationMinutes: z
    .number({ error: "La duración debe ser un número" })
    .refine((value) => (APPOINTMENT_DURATIONS as readonly number[]).includes(value), {
      error: `La duración debe ser ${APPOINTMENT_DURATIONS.join(", ")} minutos`,
    }),
  modality: z.enum(APPOINTMENT_MODALITIES, { error: "La modalidad debe ser presencial o virtual" }),
  status: z.enum(APPOINTMENT_STATUSES, { error: "El estado no es válido" }),
  depositPaid: z.boolean({ error: "Seña abonada debe ser true o false" }),
  notes: z
    .string()
    .trim()
    .max(APPOINTMENT_LIMITS.notesMaxLength, `Las notas no pueden superar ${APPOINTMENT_LIMITS.notesMaxLength} caracteres`),
};

export const createAppointmentSchema = z.object({
  ...appointmentFields,
  status: appointmentFields.status.optional(),
  depositPaid: appointmentFields.depositPaid.optional(),
  notes: appointmentFields.notes.optional(),
});

export const updateAppointmentSchema = z.object(appointmentFields).partial().refine(atLeastOneField, AT_LEAST_ONE_FIELD_MESSAGE);

// "active" = todos menos los cancelados (vista por defecto de la agenda).
export const listAppointmentsSchema = z.object({
  ...paginationQueryFields,
  from: z.preprocess(emptyToUndefined, dateKeySchema("Desde").optional()),
  to: z.preprocess(emptyToUndefined, dateKeySchema("Hasta").optional()),
  status: z.preprocess(emptyToUndefined, z.enum([...APPOINTMENT_STATUSES, "active", "all"]).default("active")),
  patient: z.preprocess(emptyToUndefined, objectIdSchema("El paciente").optional()),
});

export const availabilitySchema = z.object({
  from: z.preprocess(emptyToUndefined, dateKeySchema("Desde").optional()),
  days: z.coerce
    .number()
    .int()
    .min(1)
    .max(APPOINTMENT_LIMITS.maxAvailabilityDays, `No se pueden pedir más de ${APPOINTMENT_LIMITS.maxAvailabilityDays} días`)
    .default(APPOINTMENT_LIMITS.defaultAvailabilityDays),
});

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type UpdateAppointmentInput = z.infer<typeof updateAppointmentSchema>;
export type ListAppointmentsInput = z.infer<typeof listAppointmentsSchema>;
export type AvailabilityInput = z.infer<typeof availabilitySchema>;
