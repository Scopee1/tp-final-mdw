// Mismos valores que backend/src/constants/appointment.constants.ts y backend/src/lib/schedule.ts
export const APPOINTMENT_STATUSES = ["scheduled", "completed", "no_show", "cancelled"] as const;
export const APPOINTMENT_MODALITIES = ["presencial", "virtual"] as const;
export const APPOINTMENT_DURATIONS = [30, 45, 60, 90] as const;

export const APPOINTMENT_STATUS_LABELS: Record<(typeof APPOINTMENT_STATUSES)[number], string> = {
  scheduled: "Programado",
  completed: "Atendido",
  no_show: "Ausente",
  cancelled: "Cancelado",
};

export const APPOINTMENT_MODALITY_LABELS: Record<(typeof APPOINTMENT_MODALITIES)[number], string> =
  {
    presencial: "Presencial",
    virtual: "Virtual",
  };

export const APPOINTMENT_NOTES_MAX_LENGTH = 500;

export const OPENING_MINUTE = 9 * 60;
export const CLOSING_MINUTE = 18 * 60;
export const WORKING_WEEKDAYS = [1, 2, 3, 4, 5];
