import { z } from "zod";
import { HEALTH_INSURANCE_LIMITS, HEALTH_INSURANCE_TYPES } from "../constants/healthInsurance";
import { toDateInputValue } from "../lib/format";
import type { HealthInsurance } from "../types/healthInsurance";

export const healthInsuranceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "El nombre es obligatorio")
    .min(
      HEALTH_INSURANCE_LIMITS.nameMinLength,
      `El nombre debe tener al menos ${HEALTH_INSURANCE_LIMITS.nameMinLength} caracteres`,
    )
    .max(
      HEALTH_INSURANCE_LIMITS.nameMaxLength,
      `El nombre no puede superar ${HEALTH_INSURANCE_LIMITS.nameMaxLength} caracteres`,
    ),
  type: z.enum(HEALTH_INSURANCE_TYPES, { error: "Elegí el tipo" }),
  copayment: z
    .number({ error: "Ingresá el coseguro (0 si no tiene)" })
    .min(0, "El coseguro no puede ser negativo")
    .max(HEALTH_INSURANCE_LIMITS.maxCopayment, "El coseguro es demasiado alto"),
  requiresAuthorization: z.boolean(),
  agreementDate: z.iso.date({ error: "Ingresá la fecha de convenio" }),
  notes: z
    .string()
    .trim()
    .max(
      HEALTH_INSURANCE_LIMITS.notesMaxLength,
      `Las notas no pueden superar ${HEALTH_INSURANCE_LIMITS.notesMaxLength} caracteres`,
    ),
});

export type HealthInsuranceFormValues = z.infer<typeof healthInsuranceSchema>;

export const emptyHealthInsuranceForm: HealthInsuranceFormValues = {
  name: "",
  type: "obra_social",
  copayment: 0,
  requiresAuthorization: false,
  agreementDate: "",
  notes: "",
};

export function toHealthInsuranceFormValues(item: HealthInsurance): HealthInsuranceFormValues {
  return {
    name: item.name,
    type: item.type,
    copayment: item.copayment,
    requiresAuthorization: item.requiresAuthorization,
    agreementDate: toDateInputValue(item.agreementDate),
    notes: item.notes,
  };
}
