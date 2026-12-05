import { z } from "zod";
import { HEALTH_INSURANCE_TYPES } from "./types";

export const healthInsuranceFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "El nombre es obligatorio")
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(80, "El nombre no puede superar 80 caracteres"),
  type: z.enum(HEALTH_INSURANCE_TYPES, { error: "Elegí el tipo" }),
  copayment: z
    .number({ error: "Ingresá el coseguro (0 si no tiene)" })
    .min(0, "El coseguro no puede ser negativo")
    .max(1_000_000, "El coseguro es demasiado alto"),
  requiresAuthorization: z.boolean(),
  agreementDate: z.string().min(1, "Ingresá la fecha de convenio"),
  notes: z.string().trim().max(500, "Las notas no pueden superar 500 caracteres"),
});

export type HealthInsuranceFormValues = z.infer<typeof healthInsuranceFormSchema>;
