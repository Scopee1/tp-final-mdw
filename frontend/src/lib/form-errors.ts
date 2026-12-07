import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import type { ApiError } from "./api";

// Si el back rechaza algun campo (validacion de Zod del servidor), el error se muestra en ese input.
export function applyServerErrors<T extends FieldValues>(
  apiError: ApiError,
  fields: Path<T>[],
  setError: UseFormSetError<T>,
): void {
  for (const field of fields) {
    const message = apiError.details?.[field]?.[0];
    if (message) setError(field, { type: "server", message });
  }
}
