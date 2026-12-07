import type { ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { AppointmentForm } from "../../components/admin/AppointmentForm";
import { Alert } from "../../components/ui/Alert";
import { Loader } from "../../components/ui/Loader";
import { errorMessage, type ApiError } from "../../lib/api";
import {
  emptyAppointmentForm,
  toAppointmentFormValues,
  toAppointmentInput,
  type AppointmentFormValues,
} from "../../schemas/appointment.schema";
import {
  useCreateAppointmentMutation,
  useGetAppointmentByIdQuery,
  useUpdateAppointmentMutation,
} from "../../store/appointmentsApi";

const LIST_PATH = "/admin/turnos";

const EditorShell = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
    <Link to={LIST_PATH} className="text-sm text-slate-500 hover:text-slate-900">
      ← Volver a turnos
    </Link>
    <h1 className="font-display text-3xl font-bold text-slate-900">{title}</h1>
    <div className="card">{children}</div>
  </div>
);

export const NewAppointment = () => {
  const navigate = useNavigate();
  const [createAppointment] = useCreateAppointmentMutation();

  const handleSubmit = async (values: AppointmentFormValues): Promise<ApiError | null> => {
    const result = await createAppointment(toAppointmentInput(values));
    if ("error" in result) return result.error as ApiError;
    navigate(LIST_PATH, { state: { message: "El turno se registró correctamente." } });
    return null;
  };

  return (
    <EditorShell title="Nuevo turno">
      <AppointmentForm
        defaultValues={emptyAppointmentForm}
        submitLabel="Dar turno"
        onSubmit={handleSubmit}
      />
    </EditorShell>
  );
};

export const EditAppointment = () => {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: appointment, isLoading, error } = useGetAppointmentByIdQuery(id);
  const [updateAppointment] = useUpdateAppointmentMutation();

  const handleSubmit = async (values: AppointmentFormValues): Promise<ApiError | null> => {
    const result = await updateAppointment({ id, values: toAppointmentInput(values) });
    if ("error" in result) return result.error as ApiError;
    navigate(LIST_PATH, { state: { message: "El turno se actualizó." } });
    return null;
  };

  if (isLoading) return <Loader />;

  return (
    <EditorShell title="Editar turno">
      {appointment ? (
        <AppointmentForm
          defaultValues={toAppointmentFormValues(appointment)}
          currentPatient={appointment.patient}
          submitLabel="Guardar cambios"
          onSubmit={handleSubmit}
        />
      ) : (
        <Alert>{errorMessage(error)}</Alert>
      )}
    </EditorShell>
  );
};
