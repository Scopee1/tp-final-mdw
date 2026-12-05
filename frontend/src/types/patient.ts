import type { SESSION_MODALITIES } from "../constants/patient";
import type { RecordStatus } from "./pagination";

export type SessionModality = (typeof SESSION_MODALITIES)[number];

export interface Diagnosis {
  _id: string;
  code: string;
  name: string;
  category?: string;
}

export interface HealthInsuranceSummary {
  _id: string;
  name: string;
  type?: string;
  isActive?: boolean;
}

export interface Evolution {
  _id: string;
  sessionDate: string;
  durationMinutes: number;
  modality: SessionModality;
  note: string;
  diagnosis: Diagnosis | null;
  createdAt: string;
}

export interface ClinicalHistory {
  background: string;
  allergies: string;
  currentMedication: string;
  diagnoses: Diagnosis[];
}

// Lo que devuelve el listado (sin historia clinica).
export interface PatientSummary {
  _id: string;
  firstName: string;
  lastName: string;
  dni: string;
  birthDate: string;
  phone: string;
  healthInsurance: HealthInsuranceSummary | null;
  memberNumber: string;
  isActive: boolean;
}

// Ficha completa: GET /patients/:id
export interface Patient extends PatientSummary {
  email: string;
  clinicalHistory: ClinicalHistory;
  evolutions: Evolution[];
  deactivatedAt: string | null;
  createdAt: string;
}

export interface PatientInput {
  firstName: string;
  lastName: string;
  dni: string;
  birthDate: string;
  phone: string;
  email: string;
  healthInsurance: string | null;
  memberNumber: string;
  clinicalHistory: {
    background: string;
    allergies: string;
    currentMedication: string;
    diagnoses: string[];
  };
}

export interface EvolutionInput {
  sessionDate: string;
  durationMinutes: number;
  modality: SessionModality;
  note: string;
  diagnosis: string | null;
}

export interface PatientListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: RecordStatus;
}
