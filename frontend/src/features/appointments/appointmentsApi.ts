import { baseApi } from "../../shared/api/baseApi";
import type { Paginated } from "../../shared/api/types";
import type { Appointment, AppointmentInput, Availability, ListAppointmentsParams } from "./types";

const LIST_TAG = { type: "Appointment", id: "LIST" } as const;
const AVAILABILITY_TAG = { type: "Availability", id: "WEEK" } as const;

function cleanParams(params: object) {
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ""));
}

export const appointmentsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAvailability: builder.query<Availability, { from: string; days: number }>({
      query: (params) => ({ url: "/appointments/availability", params }),
      providesTags: [AVAILABILITY_TAG],
    }),
    listAppointments: builder.query<Paginated<Appointment>, ListAppointmentsParams>({
      query: (params) => ({ url: "/appointments", params: cleanParams(params) }),
      providesTags: (result) => [
        LIST_TAG,
        ...(result?.data.map(({ _id }) => ({ type: "Appointment" as const, id: _id })) ?? []),
      ],
    }),
    getAppointment: builder.query<Appointment, string>({
      query: (id) => `/appointments/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Appointment", id }],
    }),
    createAppointment: builder.mutation<Appointment, AppointmentInput>({
      query: (body) => ({ url: "/appointments", method: "POST", body }),
      invalidatesTags: [LIST_TAG, AVAILABILITY_TAG],
    }),
    updateAppointment: builder.mutation<Appointment, { id: string; changes: Partial<AppointmentInput> }>({
      query: ({ id, changes }) => ({ url: `/appointments/${id}`, method: "PATCH", body: changes }),
      invalidatesTags: (_result, _error, { id }) => [LIST_TAG, AVAILABILITY_TAG, { type: "Appointment", id }],
    }),
    deleteAppointment: builder.mutation<Appointment | null, { id: string; hard: boolean }>({
      query: ({ id, hard }) => ({ url: `/appointments/${id}`, method: "DELETE", params: hard ? { hard: true } : {} }),
      invalidatesTags: (_result, _error, { id }) => [LIST_TAG, AVAILABILITY_TAG, { type: "Appointment", id }],
    }),
  }),
});

export const {
  useGetAvailabilityQuery,
  useListAppointmentsQuery,
  useGetAppointmentQuery,
  useCreateAppointmentMutation,
  useUpdateAppointmentMutation,
  useDeleteAppointmentMutation,
} = appointmentsApi;
