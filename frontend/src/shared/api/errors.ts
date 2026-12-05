import type { SerializedError } from "@reduxjs/toolkit";
import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";

type ApiErrorBody = { message?: string; code?: string; details?: Record<string, string[] | undefined> };

export type ApiError = FetchBaseQueryError | SerializedError | undefined;

const FALLBACK_MESSAGE = "Ocurrió un error inesperado. Intentá de nuevo.";

export function getErrorBody(error: ApiError): ApiErrorBody {
  if (error && "status" in error && typeof error.data === "object" && error.data !== null) {
    return error.data as ApiErrorBody;
  }
  return {};
}

export function getErrorStatus(error: ApiError): number | undefined {
  if (error && "status" in error && typeof error.status === "number") {
    return error.status;
  }
  return undefined;
}

export function getErrorMessage(error: ApiError): string {
  const { message, details } = getErrorBody(error);
  const fieldMessages = Object.values(details ?? {})
    .flat()
    .filter((value): value is string => typeof value === "string");
  return [message ?? FALLBACK_MESSAGE, ...fieldMessages].join(". ");
}
