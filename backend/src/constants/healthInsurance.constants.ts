export const HEALTH_INSURANCE_TYPES = ["obra_social", "prepaga"] as const;

export type HealthInsuranceType = (typeof HEALTH_INSURANCE_TYPES)[number];

export const HEALTH_INSURANCE_LIMITS = {
  nameMinLength: 2,
  nameMaxLength: 80,
  notesMaxLength: 500,
  maxCopayment: 1_000_000,
  // La fecha de convenio puede ser a futuro (convenio firmado que arranca luego), hasta un año.
  maxAgreementDaysAhead: 365,
} as const;
