import { useState } from "react";
import { Link } from "react-router";
import { SearchInput } from "../../components/SearchInput";
import { Alert } from "../../components/ui/Alert";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { DataTable } from "../../components/ui/DataTable";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { HEALTH_INSURANCE_TYPE_LABELS } from "../../constants/healthInsurance";
import { ADMIN_PAGE_SIZE, RECORD_STATUS_OPTIONS } from "../../constants/pagination";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useNotice } from "../../hooks/useNotice";
import { errorMessage } from "../../lib/api";
import { formatCurrency, formatDate } from "../../lib/format";
import {
  useDeleteHealthInsuranceMutation,
  useGetHealthInsurancesQuery,
  useUpdateHealthInsuranceMutation,
} from "../../store/healthInsurancesApi";
import type { HealthInsurance } from "../../types/healthInsurance";
import type { RecordStatus } from "../../types/pagination";

type PendingDeletion = { item: HealthInsurance; hard: boolean } | null;

const COLUMNS = ["Nombre", "Tipo", "Coseguro", "Autorización", "Convenio", "Estado", "Acciones"];

export const AdminHealthInsurances = () => {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<RecordStatus>("active");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [pendingDeletion, setPendingDeletion] = useState<PendingDeletion>(null);
  const [notice, setNotice] = useNotice();

  const { data, isLoading, isFetching, error } = useGetHealthInsurancesQuery({
    page,
    limit: ADMIN_PAGE_SIZE,
    status,
    search: debouncedSearch,
  });
  const [deleteHealthInsurance, { isLoading: isDeleting }] = useDeleteHealthInsuranceMutation();
  const [updateHealthInsurance] = useUpdateHealthInsuranceMutation();

  const confirmDeletion = async () => {
    if (!pendingDeletion) return;
    const { item, hard } = pendingDeletion;
    const result = await deleteHealthInsurance({ id: item._id, hard });
    setPendingDeletion(null);
    setNotice(
      "error" in result
        ? { tone: "error", text: errorMessage(result.error) }
        : {
            tone: "success",
            text: hard
              ? `"${item.name}" se eliminó definitivamente.`
              : `"${item.name}" se dio de baja.`,
          },
    );
  };

  const reactivate = async (item: HealthInsurance) => {
    const result = await updateHealthInsurance({ id: item._id, values: { isActive: true } });
    setNotice(
      "error" in result
        ? { tone: "error", text: errorMessage(result.error) }
        : { tone: "success", text: `"${item.name}" se reactivó.` },
    );
  };

  const items = data?.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Obras sociales y prepagas"
        description="Las activas se muestran en la cartilla pública."
        actions={
          <Link to="/admin/obras-sociales/nueva" className="btn-primary">
            + Nueva obra social
          </Link>
        }
      />

      <div className="flex flex-wrap gap-3">
        <div className="w-full max-w-sm">
          <SearchInput
            value={search}
            placeholder="Buscar por nombre"
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
        </div>
        <select
          className="input w-auto"
          aria-label="Filtrar por estado"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as RecordStatus);
            setPage(1);
          }}
        >
          {RECORD_STATUS_OPTIONS.map((option) => (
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
        isEmpty={items.length === 0}
        emptyMessage="No hay obras sociales para mostrar."
      >
        {items.map((item) => (
          <tr key={item._id} className="hover:bg-slate-50">
            <td className="px-4 py-3 font-medium text-slate-900">{item.name}</td>
            <td className="px-4 py-3">{HEALTH_INSURANCE_TYPE_LABELS[item.type]}</td>
            <td className="px-4 py-3">{formatCurrency(item.copayment)}</td>
            <td className="px-4 py-3">{item.requiresAuthorization ? "Sí" : "No"}</td>
            <td className="px-4 py-3">{formatDate(item.agreementDate)}</td>
            <td className="px-4 py-3">
              <StatusBadge tone={item.isActive ? "success" : "neutral"}>
                {item.isActive ? "Activa" : "De baja"}
              </StatusBadge>
            </td>
            <td className="px-4 py-3">
              <div className="flex justify-end gap-2">
                <Link
                  to={`/admin/obras-sociales/${item._id}/editar`}
                  className="btn-secondary btn-sm"
                >
                  Editar
                </Link>
                {item.isActive ? (
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => setPendingDeletion({ item, hard: false })}
                  >
                    Dar de baja
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => reactivate(item)}
                  >
                    Reactivar
                  </button>
                )}
                <button
                  type="button"
                  className="btn-danger btn-sm"
                  onClick={() => setPendingDeletion({ item, hard: true })}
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
        title={pendingDeletion?.hard ? "Eliminar definitivamente" : "Dar de baja"}
        confirmLabel={pendingDeletion?.hard ? "Eliminar" : "Dar de baja"}
        isLoading={isDeleting}
        onConfirm={confirmDeletion}
        onCancel={() => setPendingDeletion(null)}
      >
        {pendingDeletion?.hard ? (
          <p>
            Vas a eliminar <strong>{pendingDeletion.item.name}</strong> de la base de datos. Solo es
            posible si ningún paciente la tiene asignada. Esta acción no se puede deshacer.
          </p>
        ) : (
          <p>
            <strong>{pendingDeletion?.item.name}</strong> dejará de aparecer en la cartilla pública.
            Podés reactivarla más adelante.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
};
