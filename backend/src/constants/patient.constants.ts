export const SESSION_MODALITIES = ["presencial", "virtual"] as const;

export type SessionModality = (typeof SESSION_MODALITIES)[number];

export const PATIENT_LIMITS = {
  nameMinLength: 2,
  nameMaxLength: 60,
  longTextMaxLength: 2000,
  memberNumberMaxLength: 40,
  maxDiagnoses: 10,
  earliestBirthDate: "1900-01-01",
  evolutionMinMinutes: 5,
  evolutionMaxMinutes: 240,
  noteMinLength: 5,
  noteMaxLength: 5000,
} as const;

export const DNI_PATTERN = /^\d{7,8}$/;
export const PHONE_PATTERN = /^[\d\s+()-]{6,20}$/;
