import { createApi } from "@reduxjs/toolkit/query/react";
import type { HealthInsuranceFormValues } from "../schemas/healthInsurance.schema";
import type { HealthInsurance, HealthInsuranceListParams } from "../types/healthInsurance";
import type { Paginated } from "../types/pagination";
import { axiosBaseQuery, cleanParams } from "./axiosBaseQuery";

export const healthInsurancesApi = createApi({
  reducerPath: "healthInsurancesApi",
  baseQuery: axiosBaseQuery,
  // Las queries "proveen" el tag y las mutations lo "invalidan" -> RTK Query vuelve a pedir solo.
  tagTypes: ["HealthInsurances"],
  endpoints: (build) => ({
    getHealthInsurances: build.query<Paginated<HealthInsurance>, HealthInsuranceListParams>({
      query: (params) => ({ url: "/health-insurances", params: cleanParams(params) }),
      providesTags: ["HealthInsurances"],
    }),
    getHealthInsuranceById: build.query<HealthInsurance, string>({
      query: (id) => ({ url: `/health-insurances/${id}` }),
      providesTags: ["HealthInsurances"],
    }),
    createHealthInsurance: build.mutation<HealthInsurance, HealthInsuranceFormValues>({
      query: (data) => ({ url: "/health-insurances", method: "POST", data }),
      invalidatesTags: ["HealthInsurances"],
    }),
    updateHealthInsurance: build.mutation<
      HealthInsurance,
      { id: string; values: Partial<HealthInsuranceFormValues> & { isActive?: boolean } }
    >({
      query: ({ id, values }) => ({
        url: `/health-insurances/${id}`,
        method: "PATCH",
        data: values,
      }),
      invalidatesTags: ["HealthInsurances"],
    }),
    // hard: false -> baja logica (isActive: false). hard: true -> baja fisica.
    deleteHealthInsurance: build.mutation<HealthInsurance | null, { id: string; hard: boolean }>({
      query: ({ id, hard }) => ({
        url: `/health-insurances/${id}`,
        method: "DELETE",
        params: hard ? { hard: true } : {},
      }),
      invalidatesTags: ["HealthInsurances"],
    }),
  }),
});

export const {
  useGetHealthInsurancesQuery,
  useGetHealthInsuranceByIdQuery,
  useCreateHealthInsuranceMutation,
  useUpdateHealthInsuranceMutation,
  useDeleteHealthInsuranceMutation,
} = healthInsurancesApi;
