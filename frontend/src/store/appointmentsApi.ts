import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  Appointment,
  AppointmentInput,
  AppointmentListParams,
  Availability,
} from "../types/appointment";
import type { Paginated } from "../types/pagination";
import { axiosBaseQuery, cleanParams } from "./axiosBaseQuery";

export const appointmentsApi = createApi({
  reducerPath: "appointmentsApi",
  baseQuery: axiosBaseQuery,
  // Availability tambien se invalida: al dar o cancelar un turno, el calendario publico se actualiza.
  tagTypes: ["Appointments", "Availability"],
  endpoints: (build) => ({
    getAvailability: build.query<Availability, { from: string; days: number }>({
      query: (params) => ({ url: "/appointments/availability", params }),
      providesTags: ["Availability"],
    }),
    getAppointments: build.query<Paginated<Appointment>, AppointmentListParams>({
      query: (params) => ({ url: "/appointments", params: cleanParams(params) }),
      providesTags: ["Appointments"],
    }),
    getAppointmentById: build.query<Appointment, string>({
      query: (id) => ({ url: `/appointments/${id}` }),
      providesTags: ["Appointments"],
    }),
    createAppointment: build.mutation<Appointment, AppointmentInput>({
      query: (data) => ({ url: "/appointments", method: "POST", data }),
      invalidatesTags: ["Appointments", "Availability"],
    }),
    updateAppointment: build.mutation<
      Appointment,
      { id: string; values: Partial<AppointmentInput> }
    >({
      query: ({ id, values }) => ({ url: `/appointments/${id}`, method: "PATCH", data: values }),
      invalidatesTags: ["Appointments", "Availability"],
    }),
    // hard: false -> cancela el turno (baja logica). hard: true -> lo borra.
    deleteAppointment: build.mutation<Appointment | null, { id: string; hard: boolean }>({
      query: ({ id, hard }) => ({
        url: `/appointments/${id}`,
        method: "DELETE",
        params: hard ? { hard: true } : {},
      }),
      invalidatesTags: ["Appointments", "Availability"],
    }),
  }),
});

export const {
  useGetAvailabilityQuery,
  useGetAppointmentsQuery,
  useGetAppointmentByIdQuery,
  useCreateAppointmentMutation,
  useUpdateAppointmentMutation,
  useDeleteAppointmentMutation,
} = appointmentsApi;
