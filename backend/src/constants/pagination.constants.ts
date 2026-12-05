export const PAGINATION = {
  defaultPage: 1,
  defaultLimit: 10,
  maxLimit: 50,
} as const;

// Para listados con filtro de alta/baja: "active" por defecto.
export const RECORD_STATUSES = ["active", "inactive", "all"] as const;
