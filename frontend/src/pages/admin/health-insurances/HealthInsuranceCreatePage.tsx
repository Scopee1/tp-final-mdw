import { useNavigate } from "react-router";
import { HealthInsuranceForm, useCreateHealthInsuranceMutation } from "../../../features/health-insurances";
import { getErrorMessage } from "../../../shared/api/errors";
import { Alert } from "../../../shared/components/Alert";

export function HealthInsuranceCreatePage() {
  const navigate = useNavigate();
  const [createHealthInsurance, { isLoading, error }] = useCreateHealthInsuranceMutation();

  return (
    <>
      <h1>Nueva obra social</h1>
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      <HealthInsuranceForm
        submitLabel="Crear"
        isSubmitting={isLoading}
        onCancel={() => navigate("..")}
        onSubmit={async (values) => {
          try {
            const created = await createHealthInsurance(values).unwrap();
            navigate("..", { state: { message: `"${created.name}" se creó correctamente.` } });
          } catch {
            return;
          }
        }}
      />
    </>
  );
}
