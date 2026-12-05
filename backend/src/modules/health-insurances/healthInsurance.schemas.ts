import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination.js";
import { HEALTH_INSURANCE_TYPES } from "./healthInsurance.model.js";

const MAX_NAME_LENGTH = 80;
const MAX_NOTES_LENGTH = 500;
const MAX_COPAYMENT = 1_000_000;

export const createHealthInsuranceSchema = z.object({
  name: z
    .string({ error: "El nombre es obligatorio" })
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(MAX_NAME_LENGTH, `El nombre no puede superar ${MAX_NAME_LENGTH} caracteres`),
  type: z.enum(HEALTH_INSURANCE_TYPES, { error: "El tipo debe ser obra_social o prepaga" }),
  copayment: z
    .number({ error: "El coseguro debe ser un número" })
    .min(0, "El coseguro no puede ser negativo")
    .max(MAX_COPAYMENT, "El coseguro es demasiado alto"),
  requiresAuthorization: z.boolean({ error: "requiresAuthorization debe ser verdadero o falso" }),
  agreementDate: z.coerce
    .date({ error: "La fecha de convenio no es válida" })
    .max(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), "La fecha de convenio es demasiado lejana"),
  notes: z.string().trim().max(MAX_NOTES_LENGTH, `Las notas no pueden superar ${MAX_NOTES_LENGTH} caracteres`).optional(),
});

export const updateHealthInsuranceSchema = createHealthInsuranceSchema
  .extend({ isActive: z.boolean({ error: "isActive debe ser verdadero o falso" }) })
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: "Enviá al menos un campo para modificar" });

export const HEALTH_INSURANCE_STATUSES = ["active", "inactive", "all"] as const;

export const listHealthInsurancesQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(80).optional(),
  type: z.enum(HEALTH_INSURANCE_TYPES).optional(),
  status: z.enum(HEALTH_INSURANCE_STATUSES).default("active"),
});

export const deleteHealthInsuranceQuerySchema = z.object({
  hard: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

export type CreateHealthInsuranceInput = z.infer<typeof createHealthInsuranceSchema>;
export type UpdateHealthInsuranceInput = z.infer<typeof updateHealthInsuranceSchema>;
export type ListHealthInsurancesQuery = z.infer<typeof listHealthInsurancesQuerySchema>;
