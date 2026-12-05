import { useState } from "react";
import { Link, useLocation } from "react-router";
import {
  HEALTH_INSURANCE_TYPE_LABELS,
  useDeleteHealthInsuranceMutation,
  useListHealthInsurancesQuery,
  useUpdateHealthInsuranceMutation,
  type HealthInsurance,
  type HealthInsuranceStatus,
} from "../../../features/health-insurances";
import { getErrorMessage } from "../../../shared/api/errors";
import { Alert } from "../../../shared/components/Alert";
import { ConfirmDialog } from "../../../shared/components/ConfirmDialog";
import { Loader } from "../../../shared/components/Loader";
import { PaginationControls } from "../../../shared/components/PaginationControls";
import { useDebouncedValue } from "../../../shared/hooks/useDebouncedValue";
import { formatCurrency, formatDate } from "../../../shared/utils/format";

const PAGE_SIZE = 8;

type PendingDeletion = { item: HealthInsurance; hard: boolean } | null;

const STATUS_OPTIONS: { value: HealthInsuranceStatus; label: string }[] = [
  { value: "active", label: "Activas" },
  { value: "inactive", label: "Dadas de baja" },
  { value: "all", label: "Todas" },
];

export function HealthInsurancesAdminPage() {
  const location = useLocation();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<HealthInsuranceStatus>("active");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [pendingDeletion, setPendingDeletion] = useState<PendingDeletion>(null);
  const [feedback, setFeedback] = useState<string | null>((location.state as { message?: string } | null)?.message ?? null);

  const { data, isLoading, isFetching, error } = useListHealthInsurancesQuery({
    page,
    limit: PAGE_SIZE,
    status,
    search: debouncedSearch,
  });
  const [deleteHealthInsurance, deletion] = useDeleteHealthInsuranceMutation();
  const [updateHealthInsurance] = useUpdateHealthInsuranceMutation();

  async function confirmDeletion() {
    if (!pendingDeletion) return;
    const { item, hard } = pendingDeletion;
    try {
      await deleteHealthInsurance({ id: item._id, hard }).unwrap();
      setFeedback(hard ? `"${item.name}" se eliminó definitivamente.` : `"${item.name}" se dio de baja.`);
      setPendingDeletion(null);
    } catch {
      setPendingDeletion(null);
    }
  }

  async function reactivate(item: HealthInsurance) {
    await updateHealthInsurance({ id: item._id, changes: { isActive: true } }).unwrap();
    setFeedback(`"${item.name}" se reactivó.`);
  }

  return (
    <>
      <div className="page-header">
        <h1>Obras sociales y prepagas</h1>
        <Link to="nueva" className="button button-primary">
          Nueva obra social
        </Link>
      </div>

      {feedback && <Alert variant="success">{feedback}</Alert>}
      {deletion.error && <Alert>{getErrorMessage(deletion.error)}</Alert>}

      <div className="toolbar">
        <input
          type="search"
          placeholder="Buscar por nombre..."
          aria-label="Buscar por nombre"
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
            setStatus(event.target.value as HealthInsuranceStatus);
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

      {data && data.data.length === 0 && <p className="empty-state">No hay obras sociales para mostrar.</p>}

      {data && data.data.length > 0 && (
        <div className={`table-wrapper ${isFetching ? "is-fetching" : ""}`}>
          <table className="table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Tipo</th>
                <th>Coseguro</th>
                <th>Autorización</th>
                <th>Convenio</th>
                <th>Estado</th>
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {data.data.map((item) => (
                <tr key={item._id}>
                  <td>{item.name}</td>
                  <td>{HEALTH_INSURANCE_TYPE_LABELS[item.type]}</td>
                  <td>{formatCurrency(item.copayment)}</td>
                  <td>{item.requiresAuthorization ? "Sí" : "No"}</td>
                  <td>{formatDate(item.agreementDate)}</td>
                  <td>
                    <span className={`status ${item.isActive ? "status-active" : "status-inactive"}`}>
                      {item.isActive ? "Activa" : "De baja"}
                    </span>
                  </td>
                  <td className="row-actions">
                    <Link to={`${item._id}/editar`} className="button button-ghost button-small">
                      Editar
                    </Link>
                    {item.isActive ? (
                      <button
                        type="button"
                        className="button button-ghost button-small"
                        onClick={() => setPendingDeletion({ item, hard: false })}
                      >
                        Dar de baja
                      </button>
                    ) : (
                      <button type="button" className="button button-ghost button-small" onClick={() => reactivate(item)}>
                        Reactivar
                      </button>
                    )}
                    <button
                      type="button"
                      className="button button-danger button-small"
                      onClick={() => setPendingDeletion({ item, hard: true })}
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
        title={pendingDeletion?.hard ? "Eliminar definitivamente" : "Dar de baja"}
        confirmLabel={pendingDeletion?.hard ? "Eliminar" : "Dar de baja"}
        isLoading={deletion.isLoading}
        onConfirm={confirmDeletion}
        onCancel={() => setPendingDeletion(null)}
      >
        {pendingDeletion?.hard ? (
          <p>
            Vas a eliminar <strong>{pendingDeletion.item.name}</strong> de la base de datos. Esta acción no se puede
            deshacer.
          </p>
        ) : (
          <p>
            <strong>{pendingDeletion?.item.name}</strong> dejará de aparecer en la cartilla pública. Podés reactivarla
            más adelante.
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
