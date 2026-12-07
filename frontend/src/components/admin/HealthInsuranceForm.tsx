import { useState } from "react";
import { useForm, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router";
import {
  HEALTH_INSURANCE_TYPE_LABELS,
  HEALTH_INSURANCE_TYPES,
} from "../../constants/healthInsurance";
import type { ApiError } from "../../lib/api";
import { applyServerErrors } from "../../lib/form-errors";
import {
  healthInsuranceSchema,
  type HealthInsuranceFormValues,
} from "../../schemas/healthInsurance.schema";
import { Alert } from "../ui/Alert";
import { FormField } from "../ui/FormField";

interface HealthInsuranceFormProps {
  defaultValues: HealthInsuranceFormValues;
  submitLabel: string;
  onSubmit: (values: HealthInsuranceFormValues) => Promise<ApiError | null>;
}

const FORM_FIELDS = Object.keys(healthInsuranceSchema.shape) as Path<HealthInsuranceFormValues>[];

export const HealthInsuranceForm = ({
  defaultValues,
  submitLabel,
  onSubmit,
}: HealthInsuranceFormProps) => {
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<HealthInsuranceFormValues>({
    resolver: zodResolver(healthInsuranceSchema),
    defaultValues,
  });

  const submit = async (values: HealthInsuranceFormValues) => {
    setServerError("");
    const apiError = await onSubmit(values);
    if (!apiError) return;
    setServerError(apiError.message);
    applyServerErrors(apiError, FORM_FIELDS, setError);
  };

  const invalid = (field: keyof HealthInsuranceFormValues) => Boolean(errors[field]);

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-5">
      {serverError && <Alert>{serverError}</Alert>}

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Nombre" htmlFor="name" error={errors.name?.message}>
          <input id="name" className="input" aria-invalid={invalid("name")} {...register("name")} />
        </FormField>
        <FormField label="Tipo" htmlFor="type" error={errors.type?.message}>
          <select id="type" className="input" aria-invalid={invalid("type")} {...register("type")}>
            {HEALTH_INSURANCE_TYPES.map((type) => (
              <option key={type} value={type}>
                {HEALTH_INSURANCE_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </FormField>
        <FormField
          label="Coseguro por consulta ($)"
          htmlFor="copayment"
          error={errors.copayment?.message}
          hint="0 si no tiene coseguro"
        >
          <input
            id="copayment"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            className="input"
            aria-invalid={invalid("copayment")}
            {...register("copayment", { valueAsNumber: true })}
          />
        </FormField>
        <FormField
          label="Fecha de convenio"
          htmlFor="agreementDate"
          error={errors.agreementDate?.message}
        >
          <input
            id="agreementDate"
            type="date"
            className="input"
            aria-invalid={invalid("agreementDate")}
            {...register("agreementDate")}
          />
        </FormField>
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          className="size-4 accent-teal-700"
          {...register("requiresAuthorization")}
        />
        Requiere autorización previa
      </label>

      <FormField
        label="Notas"
        htmlFor="notes"
        error={errors.notes?.message}
        hint="Opcional. Solo las ve el administrador."
      >
        <textarea
          id="notes"
          rows={3}
          className="input"
          aria-invalid={invalid("notes")}
          {...register("notes")}
        />
      </FormField>

      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting ? "Guardando…" : submitLabel}
        </button>
        <Link to="/admin/obras-sociales" className="btn-secondary">
          Cancelar
        </Link>
      </div>
    </form>
  );
};
