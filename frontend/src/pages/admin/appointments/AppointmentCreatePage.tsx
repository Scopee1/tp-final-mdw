import { useNavigate } from "react-router";
import { AppointmentForm, useCreateAppointmentMutation } from "../../../features/appointments";
import { getErrorMessage } from "../../../shared/api/errors";
import { Alert } from "../../../shared/components/Alert";

export function AppointmentCreatePage() {
  const navigate = useNavigate();
  const [createAppointment, { isLoading, error }] = useCreateAppointmentMutation();

  return (
    <>
      <h1>Nuevo turno</h1>
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      <AppointmentForm
        submitLabel="Dar turno"
        isSubmitting={isLoading}
        onCancel={() => navigate("..")}
        onSubmit={async (input) => {
          try {
            await createAppointment(input).unwrap();
            navigate("..", { state: { message: "El turno se registró correctamente." } });
          } catch {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
      />
    </>
  );
}
