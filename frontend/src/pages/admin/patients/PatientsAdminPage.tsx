import { useState } from "react";
import { Link, useLocation } from "react-router";
import {
  useDeletePatientMutation,
  useListPatientsQuery,
  useUpdatePatientMutation,
  type PatientStatus,
  type PatientSummary,
} from "../../../features/patients";
import { getErrorMessage } from "../../../shared/api/errors";
import { Alert } from "../../../shared/components/Alert";
import { ConfirmDialog } from "../../../shared/components/ConfirmDialog";
import { Loader } from "../../../shared/components/Loader";
import { PaginationControls } from "../../../shared/components/PaginationControls";
import { useDebouncedValue } from "../../../shared/hooks/useDebouncedValue";
import { calculateAge } from "../../../shared/utils/format";

const PAGE_SIZE = 10;

type PendingDeletion = { patient: PatientSummary; hard: boolean } | null;

const STATUS_OPTIONS: { value: PatientStatus; label: string }[] = [
  { value: "active", label: "Activos" },
  { value: "inactive", label: "Dados de baja" },
  { value: "all", label: "Todos" },
];

function fullName(patient: PatientSummary) {
  return `${patient.lastName}, ${patient.firstName}`;
}

export function PatientsAdminPage() {
  const location = useLocation();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<PatientStatus>("active");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [pendingDeletion, setPendingDeletion] = useState<PendingDeletion>(null);
  const [feedback, setFeedback] = useState<string | null>((location.state as { message?: string } | null)?.message ?? null);

  const { data, isLoading, isFetching, error } = useListPatientsQuery({ page, limit: PAGE_SIZE, status, search: debouncedSearch });
  const [deletePatient, deletion] = useDeletePatientMutation();
  const [updatePatient] = useUpdatePatientMutation();

  async function confirmDeletion() {
    if (!pendingDeletion) return;
    const { patient, hard } = pendingDeletion;
    try {
      await deletePatient({ id: patient._id, hard }).unwrap();
      setFeedback(hard ? `${fullName(patient)} se eliminó definitivamente.` : `${fullName(patient)} se dio de baja.`);
    } catch {
      setFeedback(null);
    } finally {
      setPendingDeletion(null);
    }
  }

  async function reactivate(patient: PatientSummary) {
    await updatePatient({ id: patient._id, changes: { isActive: true } }).unwrap();
    setFeedback(`${fullName(patient)} se reactivó.`);
  }

  return (
    <>
      <div className="page-header">
        <h1>Pacientes</h1>
        <Link to="nuevo" className="button button-primary">
          Nuevo paciente
        </Link>
      </div>

      {feedback && !deletion.error && <Alert variant="success">{feedback}</Alert>}
      {deletion.error && <Alert>{getErrorMessage(deletion.error)}</Alert>}

      <div className="toolbar">
        <input
          type="search"
          placeholder="Buscar por nombre, apellido o DNI..."
          aria-label="Buscar pacientes"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="Filtrar por estado"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as PatientStatus);
            setPage(1);
          }}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {isLoading && <Loader />}
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      {data && data.data.length === 0 && <p className="empty-state">No hay pacientes para mostrar.</p>}

      {data && data.data.length > 0 && (
        <div className={`table-wrapper ${isFetching ? "is-fetching" : ""}`}>
          <table className="table">
            <thead>
              <tr>
                <th>Paciente</th>
                <th>DNI</th>
                <th>Edad</th>
                <th>Cobertura</th>
                <th>Teléfono</th>
                <th>Estado</th>
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {data.data.map((patient) => (
                <tr key={patient._id}>
                  <td>
                    <Link to={patient._id}>{fullName(patient)}</Link>
                  </td>
                  <td>{patient.dni}</td>
                  <td>{calculateAge(patient.birthDate)}</td>
                  <td>{patient.healthInsurance?.name ?? "Particular"}</td>
                  <td>{patient.phone}</td>
                  <td>
                    <span className={`status ${patient.isActive ? "status-active" : "status-inactive"}`}>
                      {patient.isActive ? "Activo" : "De baja"}
                    </span>
                  </td>
                  <td className="row-actions">
                    <Link to={`${patient._id}/editar`} className="button button-ghost button-small">
                      Editar
                    </Link>
                    {patient.isActive ? (
                      <button
                        type="button"
                        className="button button-ghost button-small"
                        onClick={() => setPendingDeletion({ patient, hard: false })}
                      >
                        Dar de baja
                      </button>
                    ) : (
                      <button type="button" className="button button-ghost button-small" onClick={() => reactivate(patient)}>
                        Reactivar
                      </button>
                    )}
                    <button
                      type="button"
                      className="button button-danger button-small"
                      onClick={() => setPendingDeletion({ patient, hard: true })}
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
        title={pendingDeletion?.hard ? "Eliminar paciente definitivamente" : "Dar de baja al paciente"}
        confirmLabel={pendingDeletion?.hard ? "Eliminar" : "Dar de baja"}
        isLoading={deletion.isLoading}
        onConfirm={confirmDeletion}
        onCancel={() => setPendingDeletion(null)}
      >
        {pendingDeletion?.hard ? (
          <p>
            Vas a eliminar a <strong>{fullName(pendingDeletion.patient)}</strong> de la base de datos. Solo es posible si no
            tiene evoluciones registradas. Esta acción no se puede deshacer.
          </p>
        ) : (
          <p>
            <strong>{pendingDeletion && fullName(pendingDeletion.patient)}</strong> dejará de aparecer entre los pacientes
            activos. Su historia clínica se conserva y podés reactivarlo más adelante.
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
