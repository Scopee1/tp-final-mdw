import { z } from "zod";
import { DNI_PATTERN, PATIENT_LIMITS, PHONE_PATTERN, SESSION_MODALITIES } from "../constants/patient.constants.js";
import {
  AT_LEAST_ONE_FIELD_MESSAGE,
  atLeastOneField,
  isoDateSchema,
  objectIdSchema,
  paginationQueryFields,
  recordStatusQuerySchema,
  searchQuerySchema,
} from "./common.schema.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const longText = (label: string) =>
  z.string().trim().max(PATIENT_LIMITS.longTextMaxLength, `${label} no puede superar ${PATIENT_LIMITS.longTextMaxLength} caracteres`);

const nameSchema = (label: string) =>
  z
    .string({ error: `${label} es obligatorio` })
    .trim()
    .min(PATIENT_LIMITS.nameMinLength, `${label} debe tener al menos ${PATIENT_LIMITS.nameMinLength} caracteres`)
    .max(PATIENT_LIMITS.nameMaxLength, `${label} no puede superar ${PATIENT_LIMITS.nameMaxLength} caracteres`);

// Sin .default(): con .partial() un PATCH que no manda clinicalHistory no tiene que pisarla.
// Los valores por defecto los pone Mongoose al crear.
export const clinicalHistorySchema = z.object({
  background: longText("Los antecedentes").optional(),
  allergies: longText("Las alergias").optional(),
  currentMedication: longText("La medicación actual").optional(),
  diagnoses: z
    .array(objectIdSchema("El diagnóstico"))
    .max(PATIENT_LIMITS.maxDiagnoses, `Máximo ${PATIENT_LIMITS.maxDiagnoses} diagnósticos`)
    .optional(),
});

export const createPatientSchema = z.object({
  firstName: nameSchema("El nombre"),
  lastName: nameSchema("El apellido"),
  dni: z.string({ error: "El DNI es obligatorio" }).trim().regex(DNI_PATTERN, "El DNI debe tener 7 u 8 dígitos, sin puntos"),
  birthDate: isoDateSchema("La fecha de nacimiento no es válida (formato AAAA-MM-DD)")
    .refine((date) => date <= new Date(), "La fecha de nacimiento no puede ser futura")
    .refine((date) => date >= new Date(PATIENT_LIMITS.earliestBirthDate), "La fecha de nacimiento no es válida"),
  phone: z.string({ error: "El teléfono es obligatorio" }).trim().regex(PHONE_PATTERN, "El teléfono no es válido"),
  email: z.union([z.literal(""), z.email("El email no es válido")]).optional(),
  healthInsurance: objectIdSchema("La obra social").nullable().optional(),
  memberNumber: z
    .string()
    .trim()
    .max(PATIENT_LIMITS.memberNumberMaxLength, `El número de afiliado no puede superar ${PATIENT_LIMITS.memberNumberMaxLength} caracteres`)
    .optional(),
  clinicalHistory: clinicalHistorySchema.optional(),
});

export const updatePatientSchema = createPatientSchema
  .extend({ isActive: z.boolean({ error: "Activo debe ser true o false" }) })
  .partial()
  .refine(atLeastOneField, AT_LEAST_ONE_FIELD_MESSAGE);

export const createEvolutionSchema = z.object({
  // Un dia de margen por la diferencia horaria entre el navegador y el servidor.
  sessionDate: isoDateSchema("La fecha de la sesión no es válida").refine(
    (date) => date.getTime() <= Date.now() + DAY_MS,
    "La fecha de la sesión no puede ser futura"
  ),
  durationMinutes: z
    .number({ error: "La duración debe ser un número" })
    .int("La duración debe ser un número entero")
    .min(PATIENT_LIMITS.evolutionMinMinutes, `La duración mínima es de ${PATIENT_LIMITS.evolutionMinMinutes} minutos`)
    .max(PATIENT_LIMITS.evolutionMaxMinutes, `La duración máxima es de ${PATIENT_LIMITS.evolutionMaxMinutes} minutos`),
  modality: z.enum(SESSION_MODALITIES, { error: "La modalidad debe ser presencial o virtual" }),
  note: z
    .string({ error: "La nota es obligatoria" })
    .trim()
    .min(PATIENT_LIMITS.noteMinLength, `La nota debe tener al menos ${PATIENT_LIMITS.noteMinLength} caracteres`)
    .max(PATIENT_LIMITS.noteMaxLength, `La nota no puede superar ${PATIENT_LIMITS.noteMaxLength} caracteres`),
  diagnosis: objectIdSchema("El diagnóstico").nullable().default(null),
});

export const listPatientsSchema = z.object({
  ...paginationQueryFields,
  search: searchQuerySchema,
  status: recordStatusQuerySchema,
});

export type CreatePatientInput = z.infer<typeof createPatientSchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;
export type CreateEvolutionInput = z.infer<typeof createEvolutionSchema>;
export type ListPatientsInput = z.infer<typeof listPatientsSchema>;
