import type { ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { HealthInsuranceForm } from "../../components/admin/HealthInsuranceForm";
import { Alert } from "../../components/ui/Alert";
import { Loader } from "../../components/ui/Loader";
import { errorMessage, type ApiError } from "../../lib/api";
import {
  emptyHealthInsuranceForm,
  toHealthInsuranceFormValues,
  type HealthInsuranceFormValues,
} from "../../schemas/healthInsurance.schema";
import {
  useCreateHealthInsuranceMutation,
  useGetHealthInsuranceByIdQuery,
  useUpdateHealthInsuranceMutation,
} from "../../store/healthInsurancesApi";

const LIST_PATH = "/admin/obras-sociales";

const EditorShell = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
    <Link to={LIST_PATH} className="text-sm text-slate-500 hover:text-slate-900">
      ← Volver a obras sociales
    </Link>
    <h1 className="font-display text-3xl font-bold text-slate-900">{title}</h1>
    <div className="card">{children}</div>
  </div>
);

export const NewHealthInsurance = () => {
  const navigate = useNavigate();
  const [createHealthInsurance] = useCreateHealthInsuranceMutation();

  const handleSubmit = async (values: HealthInsuranceFormValues): Promise<ApiError | null> => {
    const result = await createHealthInsurance(values);
    if ("error" in result) return result.error as ApiError;
    navigate(LIST_PATH, { state: { message: `"${result.data.name}" se creó correctamente.` } });
    return null;
  };

  return (
    <EditorShell title="Nueva obra social">
      <HealthInsuranceForm
        defaultValues={emptyHealthInsuranceForm}
        submitLabel="Crear obra social"
        onSubmit={handleSubmit}
      />
    </EditorShell>
  );
};

export const EditHealthInsurance = () => {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: item, isLoading, error } = useGetHealthInsuranceByIdQuery(id);
  const [updateHealthInsurance] = useUpdateHealthInsuranceMutation();

  const handleSubmit = async (values: HealthInsuranceFormValues): Promise<ApiError | null> => {
    const result = await updateHealthInsurance({ id, values });
    if ("error" in result) return result.error as ApiError;
    navigate(LIST_PATH, { state: { message: `"${result.data.name}" se actualizó.` } });
    return null;
  };

  if (isLoading) return <Loader />;

  return (
    <EditorShell title={item ? `Editar ${item.name}` : "Editar obra social"}>
      {item ? (
        <HealthInsuranceForm
          defaultValues={toHealthInsuranceFormValues(item)}
          submitLabel="Guardar cambios"
          onSubmit={handleSubmit}
        />
      ) : (
        <Alert>{errorMessage(error)}</Alert>
      )}
    </EditorShell>
  );
};
