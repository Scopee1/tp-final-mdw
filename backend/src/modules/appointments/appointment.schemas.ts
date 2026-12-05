import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination.js";
import { APPOINTMENT_DURATIONS, APPOINTMENT_MODALITIES, APPOINTMENT_STATUSES } from "./appointment.model.js";

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_AVAILABILITY_DAYS = 14;

const durationSchema = z
  .number({ error: "La duración debe ser un número" })
  .refine((value) => (APPOINTMENT_DURATIONS as readonly number[]).includes(value), {
    message: `La duración debe ser ${APPOINTMENT_DURATIONS.join(", ")} minutos`,
  });

const appointmentFields = {
  patient: z.string({ error: "El paciente es obligatorio" }).refine(isValidObjectId, "El paciente no es un identificador válido"),
  startsAt: z.coerce.date({ error: "La fecha y hora del turno no son válidas" }),
  durationMinutes: durationSchema,
  modality: z.enum(APPOINTMENT_MODALITIES, { error: "La modalidad debe ser presencial o virtual" }),
  status: z.enum(APPOINTMENT_STATUSES, { error: "El estado no es válido" }),
  depositPaid: z.boolean({ error: "depositPaid debe ser verdadero o falso" }),
  notes: z.string().trim().max(500, "Las notas no pueden superar 500 caracteres"),
};

export const createAppointmentSchema = z.object({
  ...appointmentFields,
  status: appointmentFields.status.optional(),
  depositPaid: appointmentFields.depositPaid.optional(),
  notes: appointmentFields.notes.optional(),
});

export const updateAppointmentSchema = z
  .object(appointmentFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: "Enviá al menos un campo para modificar" });

const dateKey = (label: string) => z.string().regex(DATE_KEY_PATTERN, `${label} debe tener el formato AAAA-MM-DD`);

export const listAppointmentsQuerySchema = paginationQuerySchema.extend({
  from: dateKey("from").optional(),
  to: dateKey("to").optional(),
  status: z.enum([...APPOINTMENT_STATUSES, "active", "all"]).default("active"),
  patient: z.string().refine(isValidObjectId, "patient no es un identificador válido").optional(),
});

export const availabilityQuerySchema = z.object({
  from: dateKey("from").optional(),
  days: z.coerce.number().int().min(1).max(MAX_AVAILABILITY_DAYS, `days no puede superar ${MAX_AVAILABILITY_DAYS}`).default(7),
});

export const deleteAppointmentQuerySchema = z.object({
  hard: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type UpdateAppointmentInput = z.infer<typeof updateAppointmentSchema>;
export type ListAppointmentsQuery = z.infer<typeof listAppointmentsQuerySchema>;
export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;
