import type { BaseQueryFn } from "@reduxjs/toolkit/query/react";
import type { AxiosRequestConfig } from "axios";
import { http, toApiError, type ApiError } from "../lib/api";

// Base query compartida por todas las APIs: usa la instancia de axios (baseURL /api, mismo origen).
export const axiosBaseQuery: BaseQueryFn<AxiosRequestConfig, unknown, ApiError> = async (
  config,
) => {
  try {
    const { data } = await http.request(config);
    return { data };
  } catch (err) {
    return { error: toApiError(err) };
  }
};

// Saca los filtros vacios para no mandar ?search=&type= a la API.
export function cleanParams<T extends object>(params: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== ""),
  ) as Partial<T>;
}
