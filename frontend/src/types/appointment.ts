import type { APPOINTMENT_MODALITIES, APPOINTMENT_STATUSES } from "../constants/appointment";

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];
export type AppointmentModality = (typeof APPOINTMENT_MODALITIES)[number];
export type AppointmentStatusFilter = AppointmentStatus | "active" | "all";

export interface AppointmentPatient {
  _id: string;
  firstName: string;
  lastName: string;
  dni: string;
  phone: string;
}

export interface Appointment {
  _id: string;
  patient: AppointmentPatient;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  modality: AppointmentModality;
  status: AppointmentStatus;
  depositPaid: boolean;
  notes: string;
  cancelledAt: string | null;
}

export interface AppointmentInput {
  patient: string;
  startsAt: string;
  durationMinutes: number;
  modality: AppointmentModality;
  status: AppointmentStatus;
  depositPaid: boolean;
  notes: string;
}

export interface AppointmentListParams {
  page?: number;
  limit?: number;
  from?: string;
  to?: string;
  status?: AppointmentStatusFilter;
}

export interface AvailabilitySlot {
  startsAt: string;
  endsAt: string;
  available: boolean;
}

export interface Availability {
  slotMinutes: number;
  days: { date: string; slots: AvailabilitySlot[] }[];
}
