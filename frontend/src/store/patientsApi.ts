import { createApi } from "@reduxjs/toolkit/query/react";
import type { Paginated } from "../types/pagination";
import type {
  Diagnosis,
  EvolutionInput,
  Patient,
  PatientInput,
  PatientListParams,
  PatientSummary,
} from "../types/patient";
import { axiosBaseQuery, cleanParams } from "./axiosBaseQuery";

export const patientsApi = createApi({
  reducerPath: "patientsApi",
  baseQuery: axiosBaseQuery,
  tagTypes: ["Patients"],
  endpoints: (build) => ({
    getPatients: build.query<Paginated<PatientSummary>, PatientListParams>({
      query: (params) => ({ url: "/patients", params: cleanParams(params) }),
      providesTags: ["Patients"],
    }),
    getPatientById: build.query<Patient, string>({
      query: (id) => ({ url: `/patients/${id}` }),
      providesTags: ["Patients"],
    }),
    createPatient: build.mutation<Patient, PatientInput>({
      query: (data) => ({ url: "/patients", method: "POST", data }),
      invalidatesTags: ["Patients"],
    }),
    updatePatient: build.mutation<
      Patient,
      { id: string; values: Partial<PatientInput> & { isActive?: boolean } }
    >({
      query: ({ id, values }) => ({ url: `/patients/${id}`, method: "PATCH", data: values }),
      invalidatesTags: ["Patients"],
    }),
    deletePatient: build.mutation<Patient | null, { id: string; hard: boolean }>({
      query: ({ id, hard }) => ({
        url: `/patients/${id}`,
        method: "DELETE",
        params: hard ? { hard: true } : {},
      }),
      invalidatesTags: ["Patients"],
    }),
    addEvolution: build.mutation<Patient, { patientId: string; evolution: EvolutionInput }>({
      query: ({ patientId, evolution }) => ({
        url: `/patients/${patientId}/evolutions`,
        method: "POST",
        data: evolution,
      }),
      invalidatesTags: ["Patients"],
    }),
    // Catalogo DSM-5 (solo lectura): se usa en el buscador de diagnosticos de la historia clinica.
    searchDiagnoses: build.query<Diagnosis[], string>({
      query: (search) => ({ url: "/diagnoses", params: cleanParams({ search }) }),
    }),
  }),
});

export const {
  useGetPatientsQuery,
  useGetPatientByIdQuery,
  useCreatePatientMutation,
  useUpdatePatientMutation,
  useDeletePatientMutation,
  useAddEvolutionMutation,
  useSearchDiagnosesQuery,
} = patientsApi;
