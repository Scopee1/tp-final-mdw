import { useGetSessionQuery } from "./authApi";

export function useAuth() {
  const { data, isLoading, isFetching } = useGetSessionQuery();
  const user = data?.user ?? null;

  return {
    user,
    isLoading: isLoading || (isFetching && user === null),
    isAuthenticated: user !== null,
    isAdmin: user?.role === "admin",
  };
}
