import { Fragment, useState } from "react";
import { SearchInput } from "../../components/SearchInput";
import { UserSessions } from "../../components/admin/UserSessions";
import { Alert } from "../../components/ui/Alert";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { DataTable } from "../../components/ui/DataTable";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { ADMIN_PAGE_SIZE } from "../../constants/pagination";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useNotice } from "../../hooks/useNotice";
import { errorMessage } from "../../lib/api";
import { useSession } from "../../lib/auth-client";
import { useGetUsersQuery, useSetUserRoleMutation } from "../../store/usersApi";
import { ROLE_LABELS, USER_ROLES, type UserRole } from "../../types/auth";
import type { AdminUser } from "../../types/user";

const COLUMNS = ["Nombre", "Email", "Rol", "Registro", "Acciones"];

const registeredFormatter = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium" });

type PendingRoleChange = { user: AdminUser; role: UserRole } | null;

export const AdminUsers = () => {
  const { data: current } = useSession();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim());
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [pendingRole, setPendingRole] = useState<PendingRoleChange>(null);
  const [notice, setNotice] = useNotice();

  const { data, isLoading, isFetching, error } = useGetUsersQuery({
    page,
    limit: ADMIN_PAGE_SIZE,
    search: debouncedSearch,
  });
  const [setUserRole, { isLoading: isSavingRole }] = useSetUserRoleMutation();

  const confirmRoleChange = async () => {
    if (!pendingRole) return;
    const { user, role } = pendingRole;
    const result = await setUserRole({ userId: user.id, role });
    setPendingRole(null);
    setNotice(
      "error" in result
        ? { tone: "error", text: errorMessage(result.error) }
        : { tone: "success", text: `${user.name} ahora tiene el rol ${ROLE_LABELS[role]}.` },
    );
  };

  const users = data?.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Usuarios y sesiones"
        description="Cambiá el rol de cada cuenta y cerrá sesiones abiertas en otros dispositivos."
      />

      <div className="w-full max-w-sm">
        <SearchInput
          value={search}
          placeholder="Buscar por email"
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </div>

      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
      {error && <Alert>{errorMessage(error)}</Alert>}

      <DataTable
        columns={COLUMNS}
        isLoading={isLoading}
        isFetching={isFetching}
        isEmpty={users.length === 0}
        emptyMessage="No hay usuarios para mostrar."
      >
        {users.map((user) => {
          const role: UserRole = user.role === "admin" ? "admin" : "user";
          const isSelf = user.id === current?.user.id;
          const isExpanded = expandedUserId === user.id;
          return (
            <Fragment key={user.id}>
              <tr className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-900">
                  {user.name} {isSelf && <StatusBadge tone="info">Vos</StatusBadge>}
                </td>
                <td className="px-4 py-3">{user.email}</td>
                <td className="px-4 py-3">
                  {isSelf ? (
                    // Cambiarse el rol a uno mismo podria dejar el panel sin ningun admin (el back tambien lo impide).
                    <StatusBadge tone="success">{ROLE_LABELS[role]}</StatusBadge>
                  ) : (
                    <select
                      className="input w-auto py-1"
                      aria-label={`Rol de ${user.name}`}
                      value={role}
                      onChange={(event) =>
                        setPendingRole({ user, role: event.target.value as UserRole })
                      }
                    >
                      {USER_ROLES.map((option) => (
                        <option key={option} value={option}>
                          {ROLE_LABELS[option]}
                        </option>
                      ))}
                    </select>
                  )}
                </td>
                <td className="px-4 py-3">
                  {registeredFormatter.format(new Date(user.createdAt))}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedUserId(isExpanded ? null : user.id)}
                    >
                      {isExpanded ? "Ocultar sesiones" : "Ver sesiones"}
                    </button>
                  </div>
                </td>
              </tr>
              {isExpanded && (
                <tr>
                  <td colSpan={COLUMNS.length} className="bg-slate-50 px-4 py-4 whitespace-normal">
                    <UserSessions user={user} />
                  </td>
                </tr>
              )}
            </Fragment>
          );
        })}
      </DataTable>

      <Pagination page={page} totalPages={data?.meta.totalPages ?? 0} onPageChange={setPage} />

      <ConfirmDialog
        open={pendingRole !== null}
        title="Cambiar rol"
        confirmLabel="Cambiar rol"
        isLoading={isSavingRole}
        onConfirm={confirmRoleChange}
        onCancel={() => setPendingRole(null)}
      >
        {pendingRole?.role === "admin" ? (
          <p>
            <strong>{pendingRole.user.name}</strong> va a pasar a <strong>Profesional</strong>:
            podrá ver pacientes, historias clínicas y administrar todo el consultorio.
          </p>
        ) : (
          <p>
            <strong>{pendingRole?.user.name}</strong> va a pasar a <strong>Usuario</strong> y
            perderá el acceso al panel de administración.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
};
