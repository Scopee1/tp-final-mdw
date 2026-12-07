import { z } from "zod";
import {
  DNI_PATTERN,
  PATIENT_LIMITS,
  PHONE_PATTERN,
  SESSION_MODALITIES,
} from "../constants/patient";
import { toDateInputValue, todayInputValue } from "../lib/format";
import type { Patient, PatientInput } from "../types/patient";

const longText = (label: string) =>
  z
    .string()
    .trim()
    .max(
      PATIENT_LIMITS.longTextMaxLength,
      `${label} no puede superar ${PATIENT_LIMITS.longTextMaxLength} caracteres`,
    );

const nameSchema = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} es obligatorio`)
    .min(
      PATIENT_LIMITS.nameMinLength,
      `${label} debe tener al menos ${PATIENT_LIMITS.nameMinLength} caracteres`,
    )
    .max(
      PATIENT_LIMITS.nameMaxLength,
      `${label} no puede superar ${PATIENT_LIMITS.nameMaxLength} caracteres`,
    );

// El formulario es "plano" (la historia clinica en el mismo nivel); toPatientInput lo arma como lo espera la API.
export const patientSchema = z.object({
  firstName: nameSchema("El nombre"),
  lastName: nameSchema("El apellido"),
  dni: z
    .string()
    .trim()
    .min(1, "El DNI es obligatorio")
    .regex(DNI_PATTERN, "El DNI debe tener 7 u 8 dígitos, sin puntos"),
  birthDate: z.iso
    .date({ error: "La fecha de nacimiento es obligatoria" })
    .refine((value) => value <= todayInputValue(), "La fecha de nacimiento no puede ser futura"),
  phone: z
    .string()
    .trim()
    .min(1, "El teléfono es obligatorio")
    .regex(PHONE_PATTERN, "El teléfono no es válido"),
  email: z.union([z.literal(""), z.email("El email no es válido")]),
  healthInsurance: z.string(),
  memberNumber: z
    .string()
    .trim()
    .max(
      PATIENT_LIMITS.memberNumberMaxLength,
      `El número de afiliado no puede superar ${PATIENT_LIMITS.memberNumberMaxLength} caracteres`,
    ),
  background: longText("Los antecedentes"),
  allergies: longText("Las alergias"),
  currentMedication: longText("La medicación actual"),
  diagnoses: z
    .array(z.string())
    .max(PATIENT_LIMITS.maxDiagnoses, `Máximo ${PATIENT_LIMITS.maxDiagnoses} diagnósticos`),
});

export type PatientFormValues = z.infer<typeof patientSchema>;

export const emptyPatientForm: PatientFormValues = {
  firstName: "",
  lastName: "",
  dni: "",
  birthDate: "",
  phone: "",
  email: "",
  healthInsurance: "",
  memberNumber: "",
  background: "",
  allergies: "",
  currentMedication: "",
  diagnoses: [],
};

export function toPatientFormValues(patient: Patient): PatientFormValues {
  return {
    firstName: patient.firstName,
    lastName: patient.lastName,
    dni: patient.dni,
    birthDate: toDateInputValue(patient.birthDate),
    phone: patient.phone,
    email: patient.email,
    healthInsurance: patient.healthInsurance?._id ?? "",
    memberNumber: patient.memberNumber,
    background: patient.clinicalHistory.background,
    allergies: patient.clinicalHistory.allergies,
    currentMedication: patient.clinicalHistory.currentMedication,
    diagnoses: patient.clinicalHistory.diagnoses.map((diagnosis) => diagnosis._id),
  };
}

export function toPatientInput(values: PatientFormValues): PatientInput {
  return {
    firstName: values.firstName,
    lastName: values.lastName,
    dni: values.dni,
    birthDate: values.birthDate,
    phone: values.phone,
    email: values.email,
    healthInsurance: values.healthInsurance || null,
    memberNumber: values.healthInsurance ? values.memberNumber : "",
    clinicalHistory: {
      background: values.background,
      allergies: values.allergies,
      currentMedication: values.currentMedication,
      diagnoses: values.diagnoses,
    },
  };
}

export const evolutionSchema = z.object({
  sessionDate: z.iso.date({ error: "La fecha de la sesión es obligatoria" }),
  durationMinutes: z
    .number({ error: "Ingresá la duración en minutos" })
    .int("La duración debe ser un número entero")
    .min(
      PATIENT_LIMITS.evolutionMinMinutes,
      `La duración mínima es de ${PATIENT_LIMITS.evolutionMinMinutes} minutos`,
    )
    .max(
      PATIENT_LIMITS.evolutionMaxMinutes,
      `La duración máxima es de ${PATIENT_LIMITS.evolutionMaxMinutes} minutos`,
    ),
  modality: z.enum(SESSION_MODALITIES, { error: "Elegí la modalidad" }),
  note: z
    .string()
    .trim()
    .min(1, "La nota es obligatoria")
    .min(
      PATIENT_LIMITS.noteMinLength,
      `La nota debe tener al menos ${PATIENT_LIMITS.noteMinLength} caracteres`,
    )
    .max(
      PATIENT_LIMITS.noteMaxLength,
      `La nota no puede superar ${PATIENT_LIMITS.noteMaxLength} caracteres`,
    ),
  diagnosis: z.string(),
});

export type EvolutionFormValues = z.infer<typeof evolutionSchema>;
