import { z } from "zod";
import { HEALTH_INSURANCE_LIMITS, HEALTH_INSURANCE_TYPES } from "../constants/healthInsurance.constants.js";
import {
  AT_LEAST_ONE_FIELD_MESSAGE,
  atLeastOneField,
  emptyToUndefined,
  isoDateSchema,
  paginationQueryFields,
  recordStatusQuerySchema,
  searchQuerySchema,
} from "./common.schema.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const typeSchema = z.enum(HEALTH_INSURANCE_TYPES, { error: "El tipo debe ser obra_social o prepaga" });

export const createHealthInsuranceSchema = z.object({
  name: z
    .string({ error: "El nombre es obligatorio" })
    .trim()
    .min(HEALTH_INSURANCE_LIMITS.nameMinLength, `El nombre debe tener al menos ${HEALTH_INSURANCE_LIMITS.nameMinLength} caracteres`)
    .max(HEALTH_INSURANCE_LIMITS.nameMaxLength, `El nombre no puede superar ${HEALTH_INSURANCE_LIMITS.nameMaxLength} caracteres`),
  type: typeSchema,
  copayment: z
    .number({ error: "El coseguro debe ser un número" })
    .min(0, "El coseguro no puede ser negativo")
    .max(HEALTH_INSURANCE_LIMITS.maxCopayment, "El coseguro es demasiado alto"),
  requiresAuthorization: z.boolean({ error: "Requiere autorización debe ser true o false" }),
  agreementDate: isoDateSchema("La fecha de convenio no es válida (formato AAAA-MM-DD)").refine(
    (date) => date.getTime() <= Date.now() + HEALTH_INSURANCE_LIMITS.maxAgreementDaysAhead * DAY_MS,
    "La fecha de convenio es demasiado lejana"
  ),
  notes: z
    .string()
    .trim()
    .max(HEALTH_INSURANCE_LIMITS.notesMaxLength, `Las notas no pueden superar ${HEALTH_INSURANCE_LIMITS.notesMaxLength} caracteres`)
    .optional(),
});

// isActive solo en la edicion: permite reactivar una cobertura dada de baja.
export const updateHealthInsuranceSchema = createHealthInsuranceSchema
  .extend({ isActive: z.boolean({ error: "Activa debe ser true o false" }) })
  .partial()
  .refine(atLeastOneField, AT_LEAST_ONE_FIELD_MESSAGE);

export const listHealthInsurancesSchema = z.object({
  ...paginationQueryFields,
  search: searchQuerySchema,
  type: z.preprocess(emptyToUndefined, typeSchema.optional()),
  status: recordStatusQuerySchema,
});

export type CreateHealthInsuranceInput = z.infer<typeof createHealthInsuranceSchema>;
export type UpdateHealthInsuranceInput = z.infer<typeof updateHealthInsuranceSchema>;
export type ListHealthInsurancesInput = z.infer<typeof listHealthInsurancesSchema>;
