import { useState } from "react";
import { Link } from "react-router";
import { Alert } from "../../components/ui/Alert";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { DataTable } from "../../components/ui/DataTable";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { StatusBadge } from "../../components/ui/StatusBadge";
import {
  APPOINTMENT_MODALITY_LABELS,
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_STATUSES,
} from "../../constants/appointment";
import { ADMIN_PAGE_SIZE } from "../../constants/pagination";
import { useNotice } from "../../hooks/useNotice";
import { errorMessage } from "../../lib/api";
import { formatClinicDate, toClinicTime, todayClinicKey } from "../../lib/clinic-time";
import {
  useDeleteAppointmentMutation,
  useGetAppointmentsQuery,
  useUpdateAppointmentMutation,
} from "../../store/appointmentsApi";
import type {
  Appointment,
  AppointmentStatus,
  AppointmentStatusFilter,
} from "../../types/appointment";

type PendingDeletion = { appointment: Appointment; hard: boolean } | null;

const COLUMNS = [
  "Fecha",
  "Hora",
  "Paciente",
  "Duración",
  "Modalidad",
  "Seña",
  "Estado",
  "Acciones",
];

const STATUS_FILTERS: { value: AppointmentStatusFilter; label: string }[] = [
  { value: "active", label: "No cancelados" },
  ...APPOINTMENT_STATUSES.map((status) => ({
    value: status,
    label: APPOINTMENT_STATUS_LABELS[status],
  })),
  { value: "all", label: "Todos" },
];

const STATUS_TONES = {
  scheduled: "info",
  completed: "success",
  no_show: "warning",
  cancelled: "neutral",
} as const satisfies Record<AppointmentStatus, string>;

const describe = (appointment: Appointment) =>
  `${formatClinicDate(appointment.startsAt)} ${toClinicTime(appointment.startsAt)} hs · ${appointment.patient.lastName}, ${appointment.patient.firstName}`;

export const AdminAppointments = () => {
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState(todayClinicKey());
  const [to, setTo] = useState("");
  const [status, setStatus] = useState<AppointmentStatusFilter>("active");
  const [pendingDeletion, setPendingDeletion] = useState<PendingDeletion>(null);
  const [notice, setNotice] = useNotice();

  // refetchOnMountOrArgChange: el listado muestra datos del paciente, que se editan desde otra API.
  const { data, isLoading, isFetching, error } = useGetAppointmentsQuery(
    { page, limit: ADMIN_PAGE_SIZE, from, to, status },
    { refetchOnMountOrArgChange: true },
  );
  const [deleteAppointment, { isLoading: isDeleting }] = useDeleteAppointmentMutation();
  const [updateAppointment] = useUpdateAppointmentMutation();

  const withPageReset =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const confirmDeletion = async () => {
    if (!pendingDeletion) return;
    const { appointment, hard } = pendingDeletion;
    const result = await deleteAppointment({ id: appointment._id, hard });
    setPendingDeletion(null);
    setNotice(
      "error" in result
        ? { tone: "error", text: errorMessage(result.error) }
        : {
            tone: "success",
            text: hard
              ? "El turno se eliminó definitivamente."
              : "El turno se canceló y el horario quedó libre.",
          },
    );
  };

  // Reactivar puede fallar con 409 si mientras tanto se dio otro turno en ese horario.
  const reactivate = async (appointment: Appointment) => {
    const result = await updateAppointment({
      id: appointment._id,
      values: { status: "scheduled" },
    });
    setNotice(
      "error" in result
        ? { tone: "error", text: errorMessage(result.error) }
        : { tone: "success", text: "El turno se reactivó." },
    );
  };

  const appointments = data?.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Turnos"
        description="Lunes a viernes de 9 a 18 hs. Los turnos no cancelados ocupan la franja en el calendario público."
        actions={
          <Link to="/admin/turnos/nuevo" className="btn-primary">
            + Nuevo turno
          </Link>
        }
      />

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
          Desde
          <input
            type="date"
            className="input w-auto"
            value={from}
            onChange={(event) => withPageReset(setFrom)(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
          Hasta
          <input
            type="date"
            className="input w-auto"
            value={to}
            onChange={(event) => withPageReset(setTo)(event.target.value)}
          />
        </label>
        <select
          className="input w-auto"
          aria-label="Filtrar por estado"
          value={status}
          onChange={(event) =>
            withPageReset(setStatus)(event.target.value as AppointmentStatusFilter)
          }
        >
          {STATUS_FILTERS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
      {error && <Alert>{errorMessage(error)}</Alert>}

      <DataTable
        columns={COLUMNS}
        isLoading={isLoading}
        isFetching={isFetching}
        isEmpty={appointments.length === 0}
        emptyMessage="No hay turnos para los filtros elegidos."
      >
        {appointments.map((appointment) => (
          <tr key={appointment._id} className="hover:bg-slate-50">
            <td className="px-4 py-3 first-letter:uppercase">
              {formatClinicDate(appointment.startsAt)}
            </td>
            <td className="px-4 py-3">{toClinicTime(appointment.startsAt)} hs</td>
            <td className="px-4 py-3 font-medium">
              <Link
                to={`/admin/pacientes/${appointment.patient._id}`}
                className="text-slate-900 hover:text-teal-700"
              >
                {appointment.patient.lastName}, {appointment.patient.firstName}
              </Link>
            </td>
            <td className="px-4 py-3">{appointment.durationMinutes} min</td>
            <td className="px-4 py-3">{APPOINTMENT_MODALITY_LABELS[appointment.modality]}</td>
            <td className="px-4 py-3">{appointment.depositPaid ? "Sí" : "No"}</td>
            <td className="px-4 py-3">
              <StatusBadge tone={STATUS_TONES[appointment.status]}>
                {APPOINTMENT_STATUS_LABELS[appointment.status]}
              </StatusBadge>
            </td>
            <td className="px-4 py-3">
              <div className="flex justify-end gap-2">
                <Link
                  to={`/admin/turnos/${appointment._id}/editar`}
                  className="btn-secondary btn-sm"
                >
                  Editar
                </Link>
                {appointment.status === "cancelled" ? (
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => reactivate(appointment)}
                  >
                    Reactivar
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => setPendingDeletion({ appointment, hard: false })}
                  >
                    Cancelar turno
                  </button>
                )}
                <button
                  type="button"
                  className="btn-danger btn-sm"
                  onClick={() => setPendingDeletion({ appointment, hard: true })}
                >
                  Eliminar
                </button>
              </div>
            </td>
          </tr>
        ))}
      </DataTable>

      <Pagination page={page} totalPages={data?.meta.totalPages ?? 0} onPageChange={setPage} />

      <ConfirmDialog
        open={pendingDeletion !== null}
        title={pendingDeletion?.hard ? "Eliminar turno definitivamente" : "Cancelar turno"}
        confirmLabel={pendingDeletion?.hard ? "Eliminar" : "Cancelar turno"}
        isLoading={isDeleting}
        onConfirm={confirmDeletion}
        onCancel={() => setPendingDeletion(null)}
      >
        {pendingDeletion && (
          <>
            <p>
              <strong className="block first-letter:uppercase">
                {describe(pendingDeletion.appointment)}
              </strong>
            </p>
            <p>
              {pendingDeletion.hard
                ? "El turno se borrará de la base de datos. Esta acción no se puede deshacer."
                : "El turno quedará como cancelado en el historial y el horario se liberará en el calendario público."}
            </p>
          </>
        )}
      </ConfirmDialog>
    </div>
  );
};
