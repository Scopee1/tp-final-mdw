import { useState } from "react";
import { Link } from "react-router";
import { SearchInput } from "../../components/SearchInput";
import { Alert } from "../../components/ui/Alert";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { DataTable } from "../../components/ui/DataTable";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { ADMIN_PAGE_SIZE, RECORD_STATUS_OPTIONS } from "../../constants/pagination";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useNotice } from "../../hooks/useNotice";
import { errorMessage } from "../../lib/api";
import { calculateAge } from "../../lib/format";
import {
  useDeletePatientMutation,
  useGetPatientsQuery,
  useUpdatePatientMutation,
} from "../../store/patientsApi";
import type { RecordStatus } from "../../types/pagination";
import type { PatientSummary } from "../../types/patient";

type PendingDeletion = { patient: PatientSummary; hard: boolean } | null;

const COLUMNS = ["Paciente", "DNI", "Edad", "Cobertura", "Teléfono", "Estado", "Acciones"];

const fullName = (patient: PatientSummary) => `${patient.lastName}, ${patient.firstName}`;

export const AdminPatients = () => {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<RecordStatus>("active");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [pendingDeletion, setPendingDeletion] = useState<PendingDeletion>(null);
  const [notice, setNotice] = useNotice();

  const { data, isLoading, isFetching, error } = useGetPatientsQuery({
    page,
    limit: ADMIN_PAGE_SIZE,
    status,
    search: debouncedSearch,
  });
  const [deletePatient, { isLoading: isDeleting }] = useDeletePatientMutation();
  const [updatePatient] = useUpdatePatientMutation();

  const confirmDeletion = async () => {
    if (!pendingDeletion) return;
    const { patient, hard } = pendingDeletion;
    const result = await deletePatient({ id: patient._id, hard });
    setPendingDeletion(null);
    setNotice(
      "error" in result
        ? { tone: "error", text: errorMessage(result.error) }
        : {
            tone: "success",
            text: hard
              ? `${fullName(patient)} se eliminó definitivamente.`
              : `${fullName(patient)} se dio de baja.`,
          },
    );
  };

  const reactivate = async (patient: PatientSummary) => {
    const result = await updatePatient({ id: patient._id, values: { isActive: true } });
    setNotice(
      "error" in result
        ? { tone: "error", text: errorMessage(result.error) }
        : { tone: "success", text: `${fullName(patient)} se reactivó.` },
    );
  };

  const patients = data?.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Pacientes"
        description="Ficha, historia clínica y evoluciones de cada paciente."
        actions={
          <Link to="/admin/pacientes/nuevo" className="btn-primary">
            + Nuevo paciente
          </Link>
        }
      />

      <div className="flex flex-wrap gap-3">
        <div className="w-full max-w-sm">
          <SearchInput
            value={search}
            placeholder="Buscar por nombre, apellido o DNI"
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
        isEmpty={patients.length === 0}
        emptyMessage="No hay pacientes para mostrar."
      >
        {patients.map((patient) => (
          <tr key={patient._id} className="hover:bg-slate-50">
            <td className="px-4 py-3 font-medium">
              <Link
                to={`/admin/pacientes/${patient._id}`}
                className="text-slate-900 hover:text-teal-700"
              >
                {fullName(patient)}
              </Link>
            </td>
            <td className="px-4 py-3">{patient.dni}</td>
            <td className="px-4 py-3">{calculateAge(patient.birthDate)}</td>
            <td className="px-4 py-3">{patient.healthInsurance?.name ?? "Particular"}</td>
            <td className="px-4 py-3">{patient.phone}</td>
            <td className="px-4 py-3">
              <StatusBadge tone={patient.isActive ? "success" : "neutral"}>
                {patient.isActive ? "Activo" : "De baja"}
              </StatusBadge>
            </td>
            <td className="px-4 py-3">
              <div className="flex justify-end gap-2">
                <Link
                  to={`/admin/pacientes/${patient._id}/editar`}
                  className="btn-secondary btn-sm"
                >
                  Editar
                </Link>
                {patient.isActive ? (
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => setPendingDeletion({ patient, hard: false })}
                  >
                    Dar de baja
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => reactivate(patient)}
                  >
                    Reactivar
                  </button>
                )}
                <button
                  type="button"
                  className="btn-danger btn-sm"
                  onClick={() => setPendingDeletion({ patient, hard: true })}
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
        title={
          pendingDeletion?.hard ? "Eliminar paciente definitivamente" : "Dar de baja al paciente"
        }
        confirmLabel={pendingDeletion?.hard ? "Eliminar" : "Dar de baja"}
        isLoading={isDeleting}
        onConfirm={confirmDeletion}
        onCancel={() => setPendingDeletion(null)}
      >
        {pendingDeletion?.hard ? (
          <p>
            Vas a eliminar a <strong>{fullName(pendingDeletion.patient)}</strong> de la base de
            datos. Solo es posible si no tiene evoluciones ni turnos registrados. Esta acción no se
            puede deshacer.
          </p>
        ) : (
          <p>
            <strong>{pendingDeletion && fullName(pendingDeletion.patient)}</strong> dejará de
            aparecer entre los pacientes activos. Su historia clínica se conserva y podés
            reactivarlo más adelante.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
};
