import type { HEALTH_INSURANCE_TYPES } from "../constants/healthInsurance";
import type { RecordStatus } from "./pagination";

export type HealthInsuranceType = (typeof HEALTH_INSURANCE_TYPES)[number];

// Misma forma que IHealthInsurance en backend/src/models/HealthInsurance.ts, con las fechas como string (JSON).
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

export interface HealthInsuranceListParams {
  page?: number;
  limit?: number;
  search?: string;
  type?: HealthInsuranceType;
  status?: RecordStatus;
}
