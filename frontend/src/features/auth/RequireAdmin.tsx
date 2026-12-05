import type { ReactNode } from "react";
import { ForbiddenPage } from "../../pages/ForbiddenPage";
import { RequireAuth } from "./RequireAuth";
import { useAuth } from "./useAuth";

function AdminOnly({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  return isAdmin ? children : <ForbiddenPage />;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <AdminOnly>{children}</AdminOnly>
    </RequireAuth>
  );
}
