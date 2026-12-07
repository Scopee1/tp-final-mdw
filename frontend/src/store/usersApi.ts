import { createApi, fakeBaseQuery } from "@reduxjs/toolkit/query/react";
import { authClient } from "../lib/auth-client";
import type { ApiError } from "../lib/api";
import type { AdminUser, AdminUserListParams, UserSession } from "../types/user";
import type { Paginated } from "../types/pagination";
import type { UserRole } from "../types/auth";

// Usuarios y sesiones no tienen endpoints propios: los da el plugin admin de Better Auth
// (/api/auth/admin/*), que ya verifica en el servidor que quien llama sea admin.
// Se usa RTK Query igual que en los otros recursos para tener cache e invalidacion por tags;
// como no es una llamada axios, cada endpoint usa queryFn en vez de query.

// El cliente de Better Auth no lanza errores: devuelve { data, error }. Se pasa al formato de RTK Query.
interface AuthResult<T> {
  data: T | null;
  error: { message?: string; status: number } | null;
}

function toResult<T>({ data, error }: AuthResult<T>): { data: T } | { error: ApiError } {
  if (error || data === null) {
    return {
      error: {
        status: error?.status,
        message: error?.message ?? "No se pudo completar la operación",
      },
    };
  }
  return { data };
}

export const usersApi = createApi({
  reducerPath: "usersApi",
  baseQuery: fakeBaseQuery<ApiError>(),
  tagTypes: ["Users", "Sessions"],
  endpoints: (build) => ({
    getUsers: build.query<Paginated<AdminUser>, AdminUserListParams>({
      queryFn: async ({ page, limit, search }) => {
        const result = toResult(
          await authClient.admin.listUsers({
            query: {
              limit,
              offset: (page - 1) * limit,
              sortBy: "createdAt",
              sortDirection: "desc",
              ...(search
                ? { searchField: "email", searchOperator: "contains", searchValue: search }
                : {}),
            },
          }),
        );
        if ("error" in result) return result;
        const { users, total } = result.data;
        return {
          data: {
            data: users as AdminUser[],
            meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
          },
        };
      },
      providesTags: ["Users"],
    }),
    setUserRole: build.mutation<void, { userId: string; role: UserRole }>({
      queryFn: async ({ userId, role }) => {
        const result = toResult(await authClient.admin.setRole({ userId, role }));
        return "error" in result ? result : { data: undefined };
      },
      invalidatesTags: ["Users"],
    }),
    getUserSessions: build.query<UserSession[], string>({
      queryFn: async (userId) => {
        const result = toResult(await authClient.admin.listUserSessions({ userId }));
        return "error" in result ? result : { data: result.data.sessions as UserSession[] };
      },
      providesTags: (_result, _error, userId) => [{ type: "Sessions", id: userId }],
    }),
    // Borra la sesion de la base: el proximo pedido de ese navegador ya no esta autenticado.
    revokeSession: build.mutation<void, { userId: string; sessionToken: string }>({
      queryFn: async ({ sessionToken }) => {
        const result = toResult(await authClient.admin.revokeUserSession({ sessionToken }));
        return "error" in result ? result : { data: undefined };
      },
      invalidatesTags: (_result, _error, { userId }) => [{ type: "Sessions", id: userId }],
    }),
    revokeAllSessions: build.mutation<void, string>({
      queryFn: async (userId) => {
        const result = toResult(await authClient.admin.revokeUserSessions({ userId }));
        return "error" in result ? result : { data: undefined };
      },
      invalidatesTags: (_result, _error, userId) => [{ type: "Sessions", id: userId }],
    }),
  }),
});

export const {
  useGetUsersQuery,
  useSetUserRoleMutation,
  useGetUserSessionsQuery,
  useRevokeSessionMutation,
  useRevokeAllSessionsMutation,
} = usersApi;
