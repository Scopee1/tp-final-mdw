import type { ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { PatientForm } from "../../components/admin/PatientForm";
import { Alert } from "../../components/ui/Alert";
import { Loader } from "../../components/ui/Loader";
import { errorMessage, type ApiError } from "../../lib/api";
import {
  emptyPatientForm,
  toPatientFormValues,
  toPatientInput,
  type PatientFormValues,
} from "../../schemas/patient.schema";
import {
  useCreatePatientMutation,
  useGetPatientByIdQuery,
  useUpdatePatientMutation,
} from "../../store/patientsApi";

const LIST_PATH = "/admin/pacientes";

const EditorShell = ({
  title,
  backTo,
  backLabel,
  children,
}: {
  title: string;
  backTo: string;
  backLabel: string;
  children: ReactNode;
}) => (
  <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
    <Link to={backTo} className="text-sm text-slate-500 hover:text-slate-900">
      ← {backLabel}
    </Link>
    <h1 className="font-display text-3xl font-bold text-slate-900">{title}</h1>
    <div className="card">{children}</div>
  </div>
);

export const NewPatient = () => {
  const navigate = useNavigate();
  const [createPatient] = useCreatePatientMutation();

  const handleSubmit = async (values: PatientFormValues): Promise<ApiError | null> => {
    const result = await createPatient(toPatientInput(values));
    if ("error" in result) return result.error as ApiError;
    navigate(`${LIST_PATH}/${result.data._id}`);
    return null;
  };

  return (
    <EditorShell title="Nuevo paciente" backTo={LIST_PATH} backLabel="Volver a pacientes">
      <PatientForm
        defaultValues={emptyPatientForm}
        submitLabel="Crear paciente"
        cancelTo={LIST_PATH}
        onSubmit={handleSubmit}
      />
    </EditorShell>
  );
};

export const EditPatient = () => {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: patient, isLoading, error } = useGetPatientByIdQuery(id);
  const [updatePatient] = useUpdatePatientMutation();
  const detailPath = `${LIST_PATH}/${id}`;

  const handleSubmit = async (values: PatientFormValues): Promise<ApiError | null> => {
    const result = await updatePatient({ id, values: toPatientInput(values) });
    if ("error" in result) return result.error as ApiError;
    navigate(detailPath);
    return null;
  };

  if (isLoading) return <Loader />;

  return (
    <EditorShell
      title={patient ? `Editar a ${patient.firstName} ${patient.lastName}` : "Editar paciente"}
      backTo={detailPath}
      backLabel="Volver a la ficha"
    >
      {patient ? (
        <PatientForm
          defaultValues={toPatientFormValues(patient)}
          initialDiagnoses={patient.clinicalHistory.diagnoses}
          currentHealthInsurance={patient.healthInsurance}
          submitLabel="Guardar cambios"
          cancelTo={detailPath}
          onSubmit={handleSubmit}
        />
      ) : (
        <Alert>{errorMessage(error)}</Alert>
      )}
    </EditorShell>
  );
};
