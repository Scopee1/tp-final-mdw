import { useNavigate, useParams } from "react-router";
import {
  HealthInsuranceForm,
  useGetHealthInsuranceQuery,
  useUpdateHealthInsuranceMutation,
} from "../../../features/health-insurances";
import { getErrorMessage } from "../../../shared/api/errors";
import { Alert } from "../../../shared/components/Alert";
import { Loader } from "../../../shared/components/Loader";
import { toDateInputValue } from "../../../shared/utils/format";

export function HealthInsuranceEditPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, error: loadError } = useGetHealthInsuranceQuery(id);
  const [updateHealthInsurance, { isLoading: isSaving, error }] = useUpdateHealthInsuranceMutation();

  if (isLoading) return <Loader />;
  if (loadError || !data) return <Alert>{getErrorMessage(loadError)}</Alert>;

  return (
    <>
      <h1>Editar {data.name}</h1>
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      <HealthInsuranceForm
        defaultValues={{
          name: data.name,
          type: data.type,
          copayment: data.copayment,
          requiresAuthorization: data.requiresAuthorization,
          agreementDate: toDateInputValue(data.agreementDate),
          notes: data.notes,
        }}
        submitLabel="Guardar cambios"
        isSubmitting={isSaving}
        onCancel={() => navigate("../..", { relative: "path" })}
        onSubmit={async (values) => {
          try {
            const updated = await updateHealthInsurance({ id, changes: values }).unwrap();
            navigate("../..", { relative: "path", state: { message: `"${updated.name}" se actualizó.` } });
          } catch {
            return;
          }
        }}
      />
    </>
  );
}
