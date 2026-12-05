import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormField } from "../../shared/components/FormField";
import { healthInsuranceFormSchema, type HealthInsuranceFormValues } from "./schemas";
import { HEALTH_INSURANCE_TYPE_LABELS, HEALTH_INSURANCE_TYPES } from "./types";

interface HealthInsuranceFormProps {
  defaultValues?: HealthInsuranceFormValues;
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: (values: HealthInsuranceFormValues) => void;
  onCancel: () => void;
}

const EMPTY_VALUES: HealthInsuranceFormValues = {
  name: "",
  type: "obra_social",
  copayment: 0,
  requiresAuthorization: false,
  agreementDate: "",
  notes: "",
};

export function HealthInsuranceForm({
  defaultValues = EMPTY_VALUES,
  submitLabel,
  isSubmitting,
  onSubmit,
  onCancel,
}: HealthInsuranceFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<HealthInsuranceFormValues>({ resolver: zodResolver(healthInsuranceFormSchema), defaultValues });

  return (
    <form className="form-card" onSubmit={handleSubmit(onSubmit)} noValidate>
      <FormField label="Nombre" error={errors.name?.message} {...register("name")} />

      <div className="field">
        <label htmlFor="health-insurance-type">Tipo</label>
        <select id="health-insurance-type" aria-invalid={errors.type ? true : undefined} {...register("type")}>
          {HEALTH_INSURANCE_TYPES.map((type) => (
            <option key={type} value={type}>
              {HEALTH_INSURANCE_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
        {errors.type && <span className="field-error">{errors.type.message}</span>}
      </div>

      <div className="form-row">
        <FormField
          label="Coseguro por consulta ($)"
          type="number"
          min={0}
          step={1}
          error={errors.copayment?.message}
          {...register("copayment", { valueAsNumber: true })}
        />
        <FormField
          label="Fecha de convenio"
          type="date"
          error={errors.agreementDate?.message}
          {...register("agreementDate")}
        />
      </div>

      <label className="checkbox">
        <input type="checkbox" {...register("requiresAuthorization")} />
        Requiere autorización previa
      </label>

      <div className="field">
        <label htmlFor="health-insurance-notes">Notas</label>
        <textarea id="health-insurance-notes" rows={3} {...register("notes")} />
        {errors.notes && <span className="field-error">{errors.notes.message}</span>}
      </div>

      <div className="form-actions">
        <button type="button" className="button button-ghost" onClick={onCancel}>
          Cancelar
        </button>
        <button type="submit" className="button button-primary" disabled={isSubmitting}>
          {isSubmitting ? "Guardando..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
