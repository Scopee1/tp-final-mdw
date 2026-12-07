import { useState } from "react";
import { Alert } from "../ui/Alert";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { StatusBadge } from "../ui/StatusBadge";
import { errorMessage } from "../../lib/api";
import { describeUserAgent } from "../../lib/user-agent";
import { useSession } from "../../lib/auth-client";
import {
  useGetUserSessionsQuery,
  useRevokeAllSessionsMutation,
  useRevokeSessionMutation,
} from "../../store/usersApi";
import type { AdminUser, UserSession } from "../../types/user";

const dateTimeFormatter = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "short",
  timeStyle: "short",
});
const formatDateTime = (value: string | Date) => dateTimeFormatter.format(new Date(value));

type PendingRevocation = { session: UserSession } | { all: true } | null;

// Sesiones activas de un usuario. Revocar borra la sesion de la base: con JWT (clases 4 y 5) no se
// podia, el token seguia valiendo hasta vencer. Aca el proximo pedido de ese navegador ya da 401.
export const UserSessions = ({ user }: { user: AdminUser }) => {
  const { data: current } = useSession();
  const { data: sessions = [], isLoading, error } = useGetUserSessionsQuery(user.id);
  const [revokeSession, { isLoading: isRevoking }] = useRevokeSessionMutation();
  const [revokeAllSessions, { isLoading: isRevokingAll }] = useRevokeAllSessionsMutation();
  const [pending, setPending] = useState<PendingRevocation>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const currentToken = current?.session.token;
  const isOwnUser = current?.user.id === user.id;

  const confirmRevocation = async () => {
    if (!pending) return;
    const result =
      "all" in pending
        ? await revokeAllSessions(user.id)
        : await revokeSession({ userId: user.id, sessionToken: pending.session.token });
    setPending(null);
    setActionError("error" in result ? errorMessage(result.error) : null);
  };

  if (isLoading) return <p className="text-sm text-slate-500">Cargando sesiones…</p>;
  if (error) return <Alert>{errorMessage(error)}</Alert>;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-700">
          {sessions.length === 0
            ? "Sin sesiones activas."
            : `${sessions.length} ${sessions.length === 1 ? "sesión activa" : "sesiones activas"}`}
        </p>
        {sessions.length > 0 && !isOwnUser && (
          <button
            type="button"
            className="btn-danger btn-sm"
            onClick={() => setPending({ all: true })}
          >
            Cerrar todas
          </button>
        )}
      </div>

      {actionError && <Alert>{actionError}</Alert>}

      {sessions.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {sessions.map((session) => {
            const isCurrent = session.token === currentToken;
            return (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm"
              >
                <div className="flex flex-col">
                  <span className="flex items-center gap-2 font-medium text-slate-800">
                    {describeUserAgent(session.userAgent)}
                    {isCurrent && <StatusBadge tone="info">Esta sesión</StatusBadge>}
                  </span>
                  <span className="text-xs text-slate-500">
                    Inició {formatDateTime(session.createdAt)} · vence{" "}
                    {formatDateTime(session.expiresAt)}
                    {session.ipAddress ? ` · IP ${session.ipAddress}` : ""}
                  </span>
                </div>
                {!isCurrent && (
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => setPending({ session })}
                  >
                    Revocar
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={pending && "all" in pending ? "Cerrar todas las sesiones" : "Revocar sesión"}
        confirmLabel={pending && "all" in pending ? "Cerrar todas" : "Revocar"}
        isLoading={isRevoking || isRevokingAll}
        onConfirm={confirmRevocation}
        onCancel={() => setPending(null)}
      >
        {pending && "all" in pending ? (
          <p>
            <strong>{user.name}</strong> va a quedar deslogueado en todos sus dispositivos y tendrá
            que volver a ingresar.
          </p>
        ) : (
          <p>
            La sesión de <strong>{user.name}</strong> en{" "}
            {describeUserAgent(pending?.session.userAgent)} se cierra de inmediato: su próxima
            acción le va a pedir que vuelva a ingresar.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
};
