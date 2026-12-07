import type { ReactNode } from "react";
import { Link, useParams } from "react-router";
import { EvolutionForm } from "../../components/admin/EvolutionForm";
import { Alert } from "../../components/ui/Alert";
import { Loader } from "../../components/ui/Loader";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { SESSION_MODALITY_LABELS } from "../../constants/patient";
import { errorMessage, type ApiError } from "../../lib/api";
import { calculateAge, formatDate } from "../../lib/format";
import { useAddEvolutionMutation, useGetPatientByIdQuery } from "../../store/patientsApi";
import type { EvolutionInput } from "../../types/patient";

const Panel = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="flex flex-col gap-4 card">
    <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
    {children}
  </section>
);

const TextBlock = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</dt>
    <dd className="mt-1 whitespace-pre-line">
      {value || <span className="text-slate-400">Sin datos</span>}
    </dd>
  </div>
);

export const PatientDetail = () => {
  const { id = "" } = useParams();
  const { data: patient, isLoading, error } = useGetPatientByIdQuery(id);
  const [addEvolution] = useAddEvolutionMutation();

  if (isLoading) return <Loader />;
  if (!patient) return <Alert>{errorMessage(error)}</Alert>;

  const { clinicalHistory, evolutions } = patient;

  const handleAddEvolution = async (evolution: EvolutionInput): Promise<ApiError | null> => {
    const result = await addEvolution({ patientId: patient._id, evolution });
    return "error" in result ? (result.error as ApiError) : null;
  };

  return (
    <div className="flex flex-col gap-6">
      <Link to="/admin/pacientes" className="text-sm text-slate-500 hover:text-slate-900">
        ← Volver a pacientes
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            {patient.firstName} {patient.lastName}
          </h1>
          <p className="mt-1 text-slate-500">
            DNI {patient.dni} · {calculateAge(patient.birthDate)} años · {patient.phone}
            {patient.email && ` · ${patient.email}`}
          </p>
        </div>
        <Link to={`/admin/pacientes/${patient._id}/editar`} className="btn-secondary">
          Editar datos e historia clínica
        </Link>
      </header>

      {!patient.isActive && <Alert tone="info">Este paciente está dado de baja.</Alert>}

      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="Cobertura">
          <dl className="flex flex-col gap-3 text-sm">
            <TextBlock
              label="Obra social / prepaga"
              value={patient.healthInsurance?.name ?? "Particular"}
            />
            {patient.healthInsurance && (
              <TextBlock label="N.º de afiliado" value={patient.memberNumber} />
            )}
          </dl>
        </Panel>

        <Panel title="Diagnósticos">
          {clinicalHistory.diagnoses.length === 0 ? (
            <p className="text-sm text-slate-400">Sin diagnósticos cargados.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {clinicalHistory.diagnoses.map((diagnosis) => (
                <li
                  key={diagnosis._id}
                  className="rounded-full bg-teal-50 px-3 py-1 text-xs text-teal-800"
                >
                  <strong>{diagnosis.code}</strong> {diagnosis.name}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Historia clínica">
        <dl className="grid gap-4 text-sm md:grid-cols-3">
          <TextBlock label="Antecedentes" value={clinicalHistory.background} />
          <TextBlock label="Alergias" value={clinicalHistory.allergies} />
          <TextBlock label="Medicación actual" value={clinicalHistory.currentMedication} />
        </dl>
      </Panel>

      <Panel title="Nueva evolución">
        {/* key: si cambian los diagnosticos de la historia, el form se reinicia con el nuevo diagnostico por defecto */}
        <EvolutionForm
          key={clinicalHistory.diagnoses.map((diagnosis) => diagnosis._id).join()}
          diagnoses={clinicalHistory.diagnoses}
          onSubmit={handleAddEvolution}
        />
      </Panel>

      <Panel title={`Evoluciones (${evolutions.length})`}>
        {evolutions.length === 0 ? (
          <p className="text-sm text-slate-400">Todavía no hay evoluciones registradas.</p>
        ) : (
          <ol className="flex flex-col gap-5 border-l-2 border-teal-100 pl-5">
            {evolutions.map((evolution) => (
              <li key={evolution._id} className="flex flex-col gap-1.5">
                <p className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                  <strong className="text-slate-900">{formatDate(evolution.sessionDate)}</strong>
                  <span>· {SESSION_MODALITY_LABELS[evolution.modality]}</span>
                  <span>· {evolution.durationMinutes} min</span>
                  {evolution.diagnosis && (
                    <StatusBadge tone="info">{evolution.diagnosis.code}</StatusBadge>
                  )}
                </p>
                <p className="text-sm whitespace-pre-line text-slate-700">{evolution.note}</p>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
};
