import { z } from "zod";
import { SESSION_MODALITIES } from "./types";

const longText = (label: string) => z.string().trim().max(2000, `${label} no puede superar 2000 caracteres`);

export const patientFormSchema = z.object({
  firstName: z.string().trim().min(1, "El nombre es obligatorio").min(2, "El nombre debe tener al menos 2 caracteres"),
  lastName: z.string().trim().min(1, "El apellido es obligatorio").min(2, "El apellido debe tener al menos 2 caracteres"),
  dni: z
    .string()
    .trim()
    .min(1, "El DNI es obligatorio")
    .regex(/^\d{7,8}$/, "El DNI debe tener 7 u 8 dígitos, sin puntos"),
  birthDate: z
    .string()
    .min(1, "La fecha de nacimiento es obligatoria")
    .refine((value) => new Date(value) <= new Date(), "La fecha de nacimiento no puede ser futura"),
  phone: z
    .string()
    .trim()
    .min(1, "El teléfono es obligatorio")
    .regex(/^[\d\s+()-]{6,20}$/, "El teléfono no es válido"),
  email: z.union([z.literal(""), z.email("El email no es válido")]),
  healthInsurance: z.string(),
  memberNumber: z.string().trim().max(40, "El número de afiliado no puede superar 40 caracteres"),
  background: longText("Los antecedentes"),
  allergies: longText("Las alergias"),
  currentMedication: longText("La medicación actual"),
  diagnoses: z.array(z.string()).max(10, "Máximo 10 diagnósticos"),
});

export const evolutionFormSchema = z.object({
  sessionDate: z.string().min(1, "La fecha de la sesión es obligatoria"),
  durationMinutes: z
    .number({ error: "Ingresá la duración en minutos" })
    .int("La duración debe ser un número entero")
    .min(5, "La duración mínima es de 5 minutos")
    .max(240, "La duración máxima es de 240 minutos"),
  modality: z.enum(SESSION_MODALITIES, { error: "Elegí la modalidad" }),
  note: z.string().trim().min(1, "La nota es obligatoria").min(5, "La nota debe tener al menos 5 caracteres"),
  diagnosis: z.string(),
});

export type PatientFormValues = z.infer<typeof patientFormSchema>;
export type EvolutionFormValues = z.infer<typeof evolutionFormSchema>;
