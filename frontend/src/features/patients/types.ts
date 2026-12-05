export const SESSION_MODALITIES = ["presencial", "virtual"] as const;
export type SessionModality = (typeof SESSION_MODALITIES)[number];

export const SESSION_MODALITY_LABELS: Record<SessionModality, string> = {
  presencial: "Presencial",
  virtual: "Virtual",
};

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

export type PatientStatus = "active" | "inactive" | "all";

export interface ListPatientsParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: PatientStatus;
}
