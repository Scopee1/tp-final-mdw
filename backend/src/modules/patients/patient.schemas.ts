import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination.js";
import { SESSION_MODALITIES } from "./patient.model.js";

const objectId = (label: string) => z.string().refine(isValidObjectId, `${label} no es un identificador válido`);
const longText = (label: string) => z.string().trim().max(2000, `${label} no puede superar 2000 caracteres`);
const DNI_PATTERN = /^\d{7,8}$/;
const PHONE_PATTERN = /^[\d\s+()-]{6,20}$/;

export const clinicalHistorySchema = z.object({
  background: longText("Los antecedentes").optional(),
  allergies: longText("Las alergias").optional(),
  currentMedication: longText("La medicación actual").optional(),
  diagnoses: z.array(objectId("El diagnóstico")).max(10, "Máximo 10 diagnósticos").optional(),
});

export const createPatientSchema = z.object({
  firstName: z.string({ error: "El nombre es obligatorio" }).trim().min(2, "El nombre debe tener al menos 2 caracteres").max(60),
  lastName: z.string({ error: "El apellido es obligatorio" }).trim().min(2, "El apellido debe tener al menos 2 caracteres").max(60),
  dni: z.string({ error: "El DNI es obligatorio" }).trim().regex(DNI_PATTERN, "El DNI debe tener 7 u 8 dígitos, sin puntos"),
  birthDate: z.coerce
    .date({ error: "La fecha de nacimiento no es válida" })
    .max(new Date(), "La fecha de nacimiento no puede ser futura")
    .min(new Date("1900-01-01"), "La fecha de nacimiento no es válida"),
  phone: z.string({ error: "El teléfono es obligatorio" }).trim().regex(PHONE_PATTERN, "El teléfono no es válido"),
  email: z.union([z.literal(""), z.email("El email no es válido")]).optional(),
  healthInsurance: objectId("La obra social").nullable().optional(),
  memberNumber: z.string().trim().max(40, "El número de afiliado no puede superar 40 caracteres").optional(),
  clinicalHistory: clinicalHistorySchema.optional(),
});

export const updatePatientSchema = createPatientSchema
  .extend({ isActive: z.boolean({ error: "isActive debe ser verdadero o falso" }) })
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: "Enviá al menos un campo para modificar" });

export const createEvolutionSchema = z.object({
  sessionDate: z.coerce
    .date({ error: "La fecha de la sesión no es válida" })
    .max(new Date(Date.now() + 24 * 60 * 60 * 1000), "La fecha de la sesión no puede ser futura"),
  durationMinutes: z
    .number({ error: "La duración debe ser un número" })
    .int("La duración debe ser un número entero")
    .min(5, "La duración mínima es de 5 minutos")
    .max(240, "La duración máxima es de 240 minutos"),
  modality: z.enum(SESSION_MODALITIES, { error: "La modalidad debe ser presencial o virtual" }),
  note: z.string({ error: "La nota es obligatoria" }).trim().min(5, "La nota debe tener al menos 5 caracteres").max(5000),
  diagnosis: objectId("El diagnóstico").nullable().default(null),
});

export const listPatientsQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(80).optional(),
  status: z.enum(["active", "inactive", "all"]).default("active"),
});

export const deletePatientQuerySchema = z.object({
  hard: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

export type CreatePatientInput = z.infer<typeof createPatientSchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;
export type CreateEvolutionInput = z.infer<typeof createEvolutionSchema>;
export type ListPatientsQuery = z.infer<typeof listPatientsQuerySchema>;
