import { useNavigate, useParams } from "react-router";
import { AppointmentForm, useGetAppointmentQuery, useUpdateAppointmentMutation } from "../../../features/appointments";
import { getErrorMessage } from "../../../shared/api/errors";
import { Alert } from "../../../shared/components/Alert";
import { Loader } from "../../../shared/components/Loader";

export function AppointmentEditPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: appointment, isLoading, error: loadError } = useGetAppointmentQuery(id);
  const [updateAppointment, { isLoading: isSaving, error }] = useUpdateAppointmentMutation();

  if (isLoading) return <Loader />;
  if (loadError || !appointment) return <Alert>{getErrorMessage(loadError)}</Alert>;

  return (
    <>
      <h1>Editar turno</h1>
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      <AppointmentForm
        appointment={appointment}
        submitLabel="Guardar cambios"
        isSubmitting={isSaving}
        onCancel={() => navigate("../..", { relative: "path" })}
        onSubmit={async (input) => {
          try {
            await updateAppointment({ id, changes: input }).unwrap();
            navigate("../..", { relative: "path", state: { message: "El turno se actualizó." } });
          } catch {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
      />
    </>
  );
}
