import { useState, type ReactNode } from "react";
import { useForm, useWatch, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router";
import { OPTIONS_LIMIT } from "../../constants/pagination";
import type { ApiError } from "../../lib/api";
import { applyServerErrors } from "../../lib/form-errors";
import { patientSchema, type PatientFormValues } from "../../schemas/patient.schema";
import { useGetHealthInsurancesQuery } from "../../store/healthInsurancesApi";
import type { Diagnosis, HealthInsuranceSummary } from "../../types/patient";
import { Alert } from "../ui/Alert";
import { FormField } from "../ui/FormField";
import { Loader } from "../ui/Loader";
import { DiagnosisPicker } from "./DiagnosisPicker";

interface PatientFormProps {
  defaultValues: PatientFormValues;
  // Para mostrar los chips de diagnosticos y la cobertura actual aunque este dada de baja.
  initialDiagnoses?: Diagnosis[];
  currentHealthInsurance?: HealthInsuranceSummary | null;
  submitLabel: string;
  cancelTo: string;
  onSubmit: (values: PatientFormValues) => Promise<ApiError | null>;
}

const FORM_FIELDS = Object.keys(patientSchema.shape) as Path<PatientFormValues>[];

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="flex flex-col gap-5">
    <legend className="mb-4 text-sm font-semibold tracking-wide text-teal-800 uppercase">
      {title}
    </legend>
    {children}
  </fieldset>
);

// Las opciones de cobertura se cargan ANTES de montar el form: si el <select> recibe el valor por
// defecto sin sus opciones, queda en "Particular" y al guardar se borraria la cobertura.
export const PatientForm = (props: PatientFormProps) => {
  const { data, isLoading } = useGetHealthInsurancesQuery({ limit: OPTIONS_LIMIT });
  if (isLoading) return <Loader label="Cargando coberturas…" />;
  return <PatientFormFields {...props} healthInsurances={data?.data ?? []} />;
};

const PatientFormFields = ({
  defaultValues,
  initialDiagnoses = [],
  currentHealthInsurance,
  submitLabel,
  cancelTo,
  onSubmit,
  healthInsurances,
}: PatientFormProps & { healthInsurances: HealthInsuranceSummary[] }) => {
  const [serverError, setServerError] = useState("");
  const [selectedDiagnoses, setSelectedDiagnoses] = useState<Diagnosis[]>(initialDiagnoses);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<PatientFormValues>({ resolver: zodResolver(patientSchema), defaultValues });

  const hasHealthInsurance = useWatch({ control, name: "healthInsurance" }) !== "";
  const showInactiveCoverage = currentHealthInsurance?.isActive === false;

  const changeDiagnoses = (diagnoses: Diagnosis[]) => {
    setSelectedDiagnoses(diagnoses);
    setValue(
      "diagnoses",
      diagnoses.map((diagnosis) => diagnosis._id),
      { shouldValidate: true },
    );
  };

  const submit = async (values: PatientFormValues) => {
    setServerError("");
    const apiError = await onSubmit(values);
    if (!apiError) return;
    setServerError(apiError.message);
    applyServerErrors(apiError, FORM_FIELDS, setError);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const invalid = (field: keyof PatientFormValues) => Boolean(errors[field]);

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-8">
      {serverError && <Alert>{serverError}</Alert>}

      <Section title="Datos personales">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Nombre" htmlFor="firstName" error={errors.firstName?.message}>
            <input
              id="firstName"
              className="input"
              aria-invalid={invalid("firstName")}
              {...register("firstName")}
            />
          </FormField>
          <FormField label="Apellido" htmlFor="lastName" error={errors.lastName?.message}>
            <input
              id="lastName"
              className="input"
              aria-invalid={invalid("lastName")}
              {...register("lastName")}
            />
          </FormField>
          <FormField label="DNI" htmlFor="dni" error={errors.dni?.message} hint="Sin puntos">
            <input
              id="dni"
              inputMode="numeric"
              className="input"
              aria-invalid={invalid("dni")}
              {...register("dni")}
            />
          </FormField>
          <FormField
            label="Fecha de nacimiento"
            htmlFor="birthDate"
            error={errors.birthDate?.message}
          >
            <input
              id="birthDate"
              type="date"
              className="input"
              aria-invalid={invalid("birthDate")}
              {...register("birthDate")}
            />
          </FormField>
          <FormField label="Teléfono" htmlFor="phone" error={errors.phone?.message}>
            <input
              id="phone"
              type="tel"
              className="input"
              aria-invalid={invalid("phone")}
              {...register("phone")}
            />
          </FormField>
          <FormField label="Email" htmlFor="email" error={errors.email?.message} hint="Opcional">
            <input
              id="email"
              type="email"
              className="input"
              aria-invalid={invalid("email")}
              {...register("email")}
            />
          </FormField>
        </div>
      </Section>

      <Section title="Cobertura">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="Obra social / prepaga"
            htmlFor="healthInsurance"
            error={errors.healthInsurance?.message}
          >
            <select id="healthInsurance" className="input" {...register("healthInsurance")}>
              <option value="">Particular (sin cobertura)</option>
              {showInactiveCoverage && (
                <option value={currentHealthInsurance._id}>
                  {currentHealthInsurance.name} (dada de baja)
                </option>
              )}
              {healthInsurances.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            label="Número de afiliado"
            htmlFor="memberNumber"
            error={errors.memberNumber?.message}
          >
            <input
              id="memberNumber"
              className="input"
              disabled={!hasHealthInsurance}
              aria-invalid={invalid("memberNumber")}
              {...register("memberNumber")}
            />
          </FormField>
        </div>
      </Section>

      <Section title="Historia clínica">
        <DiagnosisPicker
          selected={selectedDiagnoses}
          onChange={changeDiagnoses}
          error={errors.diagnoses?.message}
        />
        <FormField label="Antecedentes" htmlFor="background" error={errors.background?.message}>
          <textarea
            id="background"
            rows={3}
            className="input"
            aria-invalid={invalid("background")}
            {...register("background")}
          />
        </FormField>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Alergias" htmlFor="allergies" error={errors.allergies?.message}>
            <textarea
              id="allergies"
              rows={2}
              className="input"
              aria-invalid={invalid("allergies")}
              {...register("allergies")}
            />
          </FormField>
          <FormField
            label="Medicación actual"
            htmlFor="currentMedication"
            error={errors.currentMedication?.message}
          >
            <textarea
              id="currentMedication"
              rows={2}
              className="input"
              aria-invalid={invalid("currentMedication")}
              {...register("currentMedication")}
            />
          </FormField>
        </div>
      </Section>

      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting ? "Guardando…" : submitLabel}
        </button>
        <Link to={cancelTo} className="btn-secondary">
          Cancelar
        </Link>
      </div>
    </form>
  );
};
