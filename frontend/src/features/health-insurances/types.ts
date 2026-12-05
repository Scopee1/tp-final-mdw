export const HEALTH_INSURANCE_TYPES = ["obra_social", "prepaga"] as const;
export type HealthInsuranceType = (typeof HEALTH_INSURANCE_TYPES)[number];

export const HEALTH_INSURANCE_TYPE_LABELS: Record<HealthInsuranceType, string> = {
  obra_social: "Obra social",
  prepaga: "Prepaga",
};

export type HealthInsuranceStatus = "active" | "inactive" | "all";

export interface HealthInsurance {
  _id: string;
  name: string;
  type: HealthInsuranceType;
  copayment: number;
  requiresAuthorization: boolean;
  agreementDate: string;
  notes: string;
  isActive: boolean;
  deactivatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HealthInsuranceInput {
  name: string;
  type: HealthInsuranceType;
  copayment: number;
  requiresAuthorization: boolean;
  agreementDate: string;
  notes?: string;
}

export interface ListHealthInsurancesParams {
  page?: number;
  limit?: number;
  search?: string;
  type?: HealthInsuranceType;
  status?: HealthInsuranceStatus;
}
