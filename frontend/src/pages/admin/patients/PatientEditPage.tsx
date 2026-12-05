import { useNavigate, useParams } from "react-router";
import { PatientForm, useGetPatientQuery, useUpdatePatientMutation } from "../../../features/patients";
import { getErrorMessage } from "../../../shared/api/errors";
import { Alert } from "../../../shared/components/Alert";
import { Loader } from "../../../shared/components/Loader";

export function PatientEditPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: patient, isLoading, error: loadError } = useGetPatientQuery(id);
  const [updatePatient, { isLoading: isSaving, error }] = useUpdatePatientMutation();

  if (isLoading) return <Loader />;
  if (loadError || !patient) return <Alert>{getErrorMessage(loadError)}</Alert>;

  return (
    <>
      <h1>
        Editar a {patient.firstName} {patient.lastName}
      </h1>
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      <PatientForm
        patient={patient}
        submitLabel="Guardar cambios"
        isSubmitting={isSaving}
        onCancel={() => navigate("..", { relative: "path" })}
        onSubmit={async (input) => {
          try {
            await updatePatient({ id, changes: input }).unwrap();
            navigate("..", { relative: "path" });
          } catch {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
      />
    </>
  );
}
