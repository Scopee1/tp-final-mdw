import { baseApi } from "../../shared/api/baseApi";
import type { Paginated } from "../../shared/api/types";
import type {
  Diagnosis,
  EvolutionInput,
  ListPatientsParams,
  Patient,
  PatientInput,
  PatientSummary,
} from "./types";

const LIST_TAG = { type: "Patient", id: "LIST" } as const;
const HEALTH_INSURANCE_LIST_TAG = { type: "HealthInsurance", id: "LIST" } as const;

function cleanParams(params: object) {
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ""));
}

export const patientsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    listPatients: builder.query<Paginated<PatientSummary>, ListPatientsParams>({
      query: (params) => ({ url: "/patients", params: cleanParams(params) }),
      providesTags: (result) => [LIST_TAG, ...(result?.data.map(({ _id }) => ({ type: "Patient" as const, id: _id })) ?? [])],
    }),
    getPatient: builder.query<Patient, string>({
      query: (id) => `/patients/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Patient", id }],
    }),
    createPatient: builder.mutation<Patient, PatientInput>({
      query: (body) => ({ url: "/patients", method: "POST", body }),
      invalidatesTags: [LIST_TAG],
    }),
    updatePatient: builder.mutation<Patient, { id: string; changes: Partial<PatientInput> & { isActive?: boolean } }>({
      query: ({ id, changes }) => ({ url: `/patients/${id}`, method: "PATCH", body: changes }),
      invalidatesTags: (_result, _error, { id }) => [LIST_TAG, { type: "Patient", id }],
    }),
    deletePatient: builder.mutation<Patient | null, { id: string; hard: boolean }>({
      query: ({ id, hard }) => ({ url: `/patients/${id}`, method: "DELETE", params: hard ? { hard: true } : {} }),
      invalidatesTags: (_result, _error, { id }) => [LIST_TAG, { type: "Patient", id }, HEALTH_INSURANCE_LIST_TAG],
    }),
    addEvolution: builder.mutation<Patient, { patientId: string; evolution: EvolutionInput }>({
      query: ({ patientId, evolution }) => ({ url: `/patients/${patientId}/evolutions`, method: "POST", body: evolution }),
      invalidatesTags: (_result, _error, { patientId }) => [{ type: "Patient", id: patientId }],
    }),
    searchDiagnoses: builder.query<Diagnosis[], string>({
      query: (search) => ({ url: "/diagnoses", params: cleanParams({ search }) }),
    }),
  }),
});

export const {
  useListPatientsQuery,
  useGetPatientQuery,
  useCreatePatientMutation,
  useUpdatePatientMutation,
  useDeletePatientMutation,
  useAddEvolutionMutation,
  useSearchDiagnosesQuery,
} = patientsApi;
