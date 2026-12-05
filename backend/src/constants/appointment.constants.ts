export const APPOINTMENT_STATUSES = ["scheduled", "completed", "no_show", "cancelled"] as const;
export const APPOINTMENT_MODALITIES = ["presencial", "virtual"] as const;
export const APPOINTMENT_DURATIONS = [30, 45, 60, 90] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];
export type AppointmentModality = (typeof APPOINTMENT_MODALITIES)[number];

export const APPOINTMENT_LIMITS = {
  notesMaxLength: 500,
  maxAvailabilityDays: 14,
  defaultAvailabilityDays: 7,
} as const;
