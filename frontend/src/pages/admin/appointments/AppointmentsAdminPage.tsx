import { useState } from "react";
import { Link, useLocation } from "react-router";
import {
  APPOINTMENT_MODALITY_LABELS,
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_STATUSES,
  useDeleteAppointmentMutation,
  useListAppointmentsQuery,
  useUpdateAppointmentMutation,
  type Appointment,
  type AppointmentStatusFilter,
} from "../../../features/appointments";
import { getErrorMessage } from "../../../shared/api/errors";
import { Alert } from "../../../shared/components/Alert";
import { ConfirmDialog } from "../../../shared/components/ConfirmDialog";
import { Loader } from "../../../shared/components/Loader";
import { PaginationControls } from "../../../shared/components/PaginationControls";
import { formatClinicDate, toClinicTime, todayClinicKey } from "../../../shared/utils/clinicTime";

const PAGE_SIZE = 10;

type PendingDeletion = { appointment: Appointment; hard: boolean } | null;

const STATUS_FILTERS: { value: AppointmentStatusFilter; label: string }[] = [
  { value: "active", label: "No cancelados" },
  ...APPOINTMENT_STATUSES.map((status) => ({ value: status, label: APPOINTMENT_STATUS_LABELS[status] })),
  { value: "all", label: "Todos" },
];

function describe(appointment: Appointment) {
  return `${formatClinicDate(appointment.startsAt)} ${toClinicTime(appointment.startsAt)} hs · ${appointment.patient.lastName}, ${appointment.patient.firstName}`;
}

export function AppointmentsAdminPage() {
  const location = useLocation();
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState(todayClinicKey());
  const [to, setTo] = useState("");
  const [status, setStatus] = useState<AppointmentStatusFilter>("active");
  const [pendingDeletion, setPendingDeletion] = useState<PendingDeletion>(null);
  const [feedback, setFeedback] = useState<string | null>((location.state as { message?: string } | null)?.message ?? null);

  const { data, isLoading, isFetching, error } = useListAppointmentsQuery({ page, limit: PAGE_SIZE, from, to, status });
  const [deleteAppointment, deletion] = useDeleteAppointmentMutation();
  const [updateAppointment, reactivation] = useUpdateAppointmentMutation();

  function resetPage<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  async function confirmDeletion() {
    if (!pendingDeletion) return;
    const { appointment, hard } = pendingDeletion;
    try {
      await deleteAppointment({ id: appointment._id, hard }).unwrap();
      setFeedback(hard ? "El turno se eliminó definitivamente." : "El turno se canceló y el horario quedó libre.");
    } catch {
      setFeedback(null);
    } finally {
      setPendingDeletion(null);
    }
  }

  async function reactivate(appointment: Appointment) {
    try {
      await updateAppointment({ id: appointment._id, changes: { status: "scheduled" } }).unwrap();
      setFeedback("El turno se reactivó.");
    } catch {
      setFeedback(null);
    }
  }

  const actionError = deletion.error ?? reactivation.error;

  return (
    <>
      <div className="page-header">
        <h1>Turnos</h1>
        <Link to="nuevo" className="button button-primary">
          Nuevo turno
        </Link>
      </div>

      {feedback && !actionError && <Alert variant="success">{feedback}</Alert>}
      {actionError && <Alert>{getErrorMessage(actionError)}</Alert>}

      <div className="toolbar">
        <label className="inline-field">
          Desde
          <input type="date" value={from} onChange={(event) => resetPage(setFrom)(event.target.value)} />
        </label>
        <label className="inline-field">
          Hasta
          <input type="date" value={to} onChange={(event) => resetPage(setTo)(event.target.value)} />
        </label>
        <select
          aria-label="Filtrar por estado"
          value={status}
          onChange={(event) => resetPage(setStatus)(event.target.value as AppointmentStatusFilter)}
        >
          {STATUS_FILTERS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {isLoading && <Loader />}
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      {data && data.data.length === 0 && <p className="empty-state">No hay turnos para los filtros elegidos.</p>}

      {data && data.data.length > 0 && (
        <div className={`table-wrapper ${isFetching ? "is-fetching" : ""}`}>
          <table className="table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Hora</th>
                <th>Paciente</th>
                <th>Duración</th>
                <th>Modalidad</th>
                <th>Seña</th>
                <th>Estado</th>
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {data.data.map((appointment) => (
                <tr key={appointment._id}>
                  <td>{formatClinicDate(appointment.startsAt)}</td>
                  <td>{toClinicTime(appointment.startsAt)} hs</td>
                  <td>
                    <Link to={`/admin/pacientes/${appointment.patient._id}`}>
                      {appointment.patient.lastName}, {appointment.patient.firstName}
                    </Link>
                  </td>
                  <td>{appointment.durationMinutes} min</td>
                  <td>{APPOINTMENT_MODALITY_LABELS[appointment.modality]}</td>
                  <td>{appointment.depositPaid ? "Sí" : "No"}</td>
                  <td>
                    <span className={`status status-${appointment.status}`}>{APPOINTMENT_STATUS_LABELS[appointment.status]}</span>
                  </td>
                  <td className="row-actions">
                    <Link to={`${appointment._id}/editar`} className="button button-ghost button-small">
                      Editar
                    </Link>
                    {appointment.status === "cancelled" ? (
                      <button type="button" className="button button-ghost button-small" onClick={() => reactivate(appointment)}>
                        Reactivar
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="button button-ghost button-small"
                        onClick={() => setPendingDeletion({ appointment, hard: false })}
                      >
                        Cancelar turno
                      </button>
                    )}
                    <button
                      type="button"
                      className="button button-danger button-small"
                      onClick={() => setPendingDeletion({ appointment, hard: true })}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && <PaginationControls pagination={data.pagination} onPageChange={setPage} />}

      <ConfirmDialog
        open={pendingDeletion !== null}
        title={pendingDeletion?.hard ? "Eliminar turno definitivamente" : "Cancelar turno"}
        confirmLabel={pendingDeletion?.hard ? "Eliminar" : "Cancelar turno"}
        isLoading={deletion.isLoading}
        onConfirm={confirmDeletion}
        onCancel={() => setPendingDeletion(null)}
      >
        {pendingDeletion && (
          <>
            <p>
              <strong>{describe(pendingDeletion.appointment)}</strong>
            </p>
            <p>
              {pendingDeletion.hard
                ? "El turno se borrará de la base de datos. Esta acción no se puede deshacer."
                : "El turno quedará como cancelado en el historial y el horario se liberará en la agenda pública."}
            </p>
          </>
        )}
      </ConfirmDialog>
    </>
  );
}
