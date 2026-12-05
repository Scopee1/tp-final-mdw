import { baseApi } from "../../shared/api/baseApi";
import type { LoginRequest, RegisterRequest, Session } from "./types";

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSession: builder.query<Session | null, void>({
      query: () => "/auth/get-session",
      providesTags: ["Session"],
    }),
    login: builder.mutation<unknown, LoginRequest>({
      query: (body) => ({ url: "/auth/sign-in/email", method: "POST", body }),
      invalidatesTags: ["Session"],
    }),
    register: builder.mutation<unknown, RegisterRequest>({
      query: (body) => ({ url: "/auth/sign-up/email", method: "POST", body }),
      invalidatesTags: ["Session"],
    }),
    logout: builder.mutation<unknown, void>({
      query: () => ({ url: "/auth/sign-out", method: "POST", body: {} }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await queryFulfilled;
        dispatch(baseApi.util.resetApiState());
      },
    }),
  }),
});

export const { useGetSessionQuery, useLoginMutation, useRegisterMutation, useLogoutMutation } = authApi;
