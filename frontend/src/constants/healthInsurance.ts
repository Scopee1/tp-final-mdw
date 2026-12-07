// Mismos valores que backend/src/constants/healthInsurance.constants.ts
export const HEALTH_INSURANCE_TYPES = ["obra_social", "prepaga"] as const;

export const HEALTH_INSURANCE_TYPE_LABELS: Record<(typeof HEALTH_INSURANCE_TYPES)[number], string> =
  {
    obra_social: "Obra social",
    prepaga: "Prepaga",
  };

export const HEALTH_INSURANCE_LIMITS = {
  nameMinLength: 2,
  nameMaxLength: 80,
  notesMaxLength: 500,
  maxCopayment: 1_000_000,
} as const;
