import { baseApi } from "../../shared/api/baseApi";
import type { Paginated } from "../../shared/api/types";
import type { HealthInsurance, HealthInsuranceInput, ListHealthInsurancesParams } from "./types";

const LIST_TAG = { type: "HealthInsurance", id: "LIST" } as const;

function cleanParams(params: ListHealthInsurancesParams) {
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ""));
}

export const healthInsurancesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    listHealthInsurances: builder.query<Paginated<HealthInsurance>, ListHealthInsurancesParams>({
      query: (params) => ({ url: "/health-insurances", params: cleanParams(params) }),
      providesTags: (result) => [
        LIST_TAG,
        ...(result?.data.map(({ _id }) => ({ type: "HealthInsurance" as const, id: _id })) ?? []),
      ],
    }),
    getHealthInsurance: builder.query<HealthInsurance, string>({
      query: (id) => `/health-insurances/${id}`,
      providesTags: (_result, _error, id) => [{ type: "HealthInsurance", id }],
    }),
    createHealthInsurance: builder.mutation<HealthInsurance, HealthInsuranceInput>({
      query: (body) => ({ url: "/health-insurances", method: "POST", body }),
      invalidatesTags: [LIST_TAG],
    }),
    updateHealthInsurance: builder.mutation<
      HealthInsurance,
      { id: string; changes: Partial<HealthInsuranceInput> & { isActive?: boolean } }
    >({
      query: ({ id, changes }) => ({ url: `/health-insurances/${id}`, method: "PATCH", body: changes }),
      invalidatesTags: (_result, _error, { id }) => [LIST_TAG, { type: "HealthInsurance", id }],
    }),
    deleteHealthInsurance: builder.mutation<HealthInsurance | null, { id: string; hard: boolean }>({
      query: ({ id, hard }) => ({ url: `/health-insurances/${id}`, method: "DELETE", params: hard ? { hard: true } : {} }),
      invalidatesTags: (_result, _error, { id }) => [LIST_TAG, { type: "HealthInsurance", id }],
    }),
  }),
});

export const {
  useListHealthInsurancesQuery,
  useGetHealthInsuranceQuery,
  useCreateHealthInsuranceMutation,
  useUpdateHealthInsuranceMutation,
  useDeleteHealthInsuranceMutation,
} = healthInsurancesApi;
