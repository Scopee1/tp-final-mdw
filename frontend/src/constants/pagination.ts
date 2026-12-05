export const ADMIN_PAGE_SIZE = 10;
export const DIRECTORY_PAGE_SIZE = 9;
// Para cargar las opciones de un <select> (el back acepta hasta 50 por pagina).
export const OPTIONS_LIMIT = 50;

export const RECORD_STATUS_OPTIONS = [
  { value: "active", label: "Activos" },
  { value: "inactive", label: "Dados de baja" },
  { value: "all", label: "Todos" },
] as const;
