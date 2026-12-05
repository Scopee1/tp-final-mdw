import { Link, useParams } from "react-router";
import {
  EvolutionForm,
  SESSION_MODALITY_LABELS,
  useAddEvolutionMutation,
  useGetPatientQuery,
} from "../../../features/patients";
import { getErrorMessage } from "../../../shared/api/errors";
import { Alert } from "../../../shared/components/Alert";
import { Loader } from "../../../shared/components/Loader";
import { calculateAge, formatDate } from "../../../shared/utils/format";

function TextBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-block">
      <dt>{label}</dt>
      <dd>{value || <span className="muted">Sin datos</span>}</dd>
    </div>
  );
}

export function PatientDetailPage() {
  const { id = "" } = useParams();
  const { data: patient, isLoading, error } = useGetPatientQuery(id);
  const [addEvolution, evolutionState] = useAddEvolutionMutation();

  if (isLoading) return <Loader />;
  if (error || !patient) return <Alert>{getErrorMessage(error)}</Alert>;

  const { clinicalHistory, evolutions } = patient;

  return (
    <>
      <Link to=".." relative="path" className="back-link">
        ← Pacientes
      </Link>
      <div className="page-header">
        <div>
          <h1>
            {patient.firstName} {patient.lastName}
          </h1>
          <p className="muted">
            DNI {patient.dni} · {calculateAge(patient.birthDate)} años · {patient.phone}
            {patient.email && ` · ${patient.email}`}
          </p>
        </div>
        <Link to="editar" className="button button-ghost">
          Editar datos e historia clínica
        </Link>
      </div>

      {!patient.isActive && <Alert variant="info">Este paciente está dado de baja.</Alert>}

      <div className="detail-grid">
        <section className="panel">
          <h2>Cobertura</h2>
          <dl className="definition-list">
            <TextBlock label="Obra social / prepaga" value={patient.healthInsurance?.name ?? "Particular"} />
            {patient.healthInsurance && <TextBlock label="N.º de afiliado" value={patient.memberNumber} />}
          </dl>
        </section>

        <section className="panel">
          <h2>Diagnósticos</h2>
          {clinicalHistory.diagnoses.length === 0 ? (
            <p className="muted">Sin diagnósticos cargados.</p>
          ) : (
            <ul className="tag-list">
              {clinicalHistory.diagnoses.map((diagnosis) => (
                <li key={diagnosis._id} className="tag">
                  <strong>{diagnosis.code}</strong> {diagnosis.name}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel">
        <h2>Historia clínica</h2>
        <dl className="definition-list">
          <TextBlock label="Antecedentes" value={clinicalHistory.background} />
          <TextBlock label="Alergias" value={clinicalHistory.allergies} />
          <TextBlock label="Medicación actual" value={clinicalHistory.currentMedication} />
        </dl>
      </section>

      <section className="panel">
        <h2>Nueva evolución</h2>
        {evolutionState.error && <Alert>{getErrorMessage(evolutionState.error)}</Alert>}
        <EvolutionForm
          key={clinicalHistory.diagnoses.map((diagnosis) => diagnosis._id).join()}
          diagnoses={clinicalHistory.diagnoses}
          isSubmitting={evolutionState.isLoading}
          onSubmit={async (evolution) => {
            await addEvolution({ patientId: patient._id, evolution }).unwrap();
          }}
        />
      </section>

      <section className="panel">
        <h2>Evoluciones ({evolutions.length})</h2>
        {evolutions.length === 0 ? (
          <p className="muted">Todavía no hay evoluciones registradas.</p>
        ) : (
          <ol className="timeline">
            {evolutions.map((evolution) => (
              <li key={evolution._id}>
                <p className="timeline-meta">
                  <strong>{formatDate(evolution.sessionDate)}</strong> · {SESSION_MODALITY_LABELS[evolution.modality]} ·{" "}
                  {evolution.durationMinutes} min
                  {evolution.diagnosis && (
                    <>
                      {" "}
                      · <span className="badge">{evolution.diagnosis.code}</span>
                    </>
                  )}
                </p>
                <p className="timeline-note">{evolution.note}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
