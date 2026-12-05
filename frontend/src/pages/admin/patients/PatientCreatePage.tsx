import { useNavigate } from "react-router";
import { PatientForm, useCreatePatientMutation } from "../../../features/patients";
import { getErrorMessage } from "../../../shared/api/errors";
import { Alert } from "../../../shared/components/Alert";

export function PatientCreatePage() {
  const navigate = useNavigate();
  const [createPatient, { isLoading, error }] = useCreatePatientMutation();

  return (
    <>
      <h1>Nuevo paciente</h1>
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      <PatientForm
        submitLabel="Crear paciente"
        isSubmitting={isLoading}
        onCancel={() => navigate("..")}
        onSubmit={async (input) => {
          try {
            const created = await createPatient(input).unwrap();
            navigate(`../${created._id}`, { relative: "path" });
          } catch {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
      />
    </>
  );
}
