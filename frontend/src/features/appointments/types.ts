export const APPOINTMENT_STATUSES = ["scheduled", "completed", "no_show", "cancelled"] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  scheduled: "Programado",
  completed: "Atendido",
  no_show: "Ausente",
  cancelled: "Cancelado",
};

export const APPOINTMENT_MODALITIES = ["presencial", "virtual"] as const;
export type AppointmentModality = (typeof APPOINTMENT_MODALITIES)[number];

export const APPOINTMENT_MODALITY_LABELS: Record<AppointmentModality, string> = {
  presencial: "Presencial",
  virtual: "Virtual",
};

export const APPOINTMENT_DURATIONS = [30, 45, 60, 90] as const;

export const OPENING_MINUTE = 9 * 60;
export const CLOSING_MINUTE = 18 * 60;
export const WORKING_WEEKDAYS = [1, 2, 3, 4, 5];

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

export type AppointmentStatusFilter = AppointmentStatus | "active" | "all";

export interface ListAppointmentsParams {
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
