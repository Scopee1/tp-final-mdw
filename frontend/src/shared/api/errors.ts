import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import type { SerializedError } from "@reduxjs/toolkit";

type ApiErrorBody = { message?: string; code?: string };

export type ApiError = FetchBaseQueryError | SerializedError | undefined;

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
