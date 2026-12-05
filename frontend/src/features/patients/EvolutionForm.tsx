import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormField } from "../../shared/components/FormField";
import { todayInputValue } from "../../shared/utils/format";
import { evolutionFormSchema, type EvolutionFormValues } from "./schemas";
import { SESSION_MODALITIES, SESSION_MODALITY_LABELS, type Diagnosis, type EvolutionInput } from "./types";

const DEFAULT_DURATION_MINUTES = 50;

interface EvolutionFormProps {
  diagnoses: Diagnosis[];
  isSubmitting: boolean;
  onSubmit: (evolution: EvolutionInput) => Promise<void>;
}

export function EvolutionForm({ diagnoses, isSubmitting, onSubmit }: EvolutionFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EvolutionFormValues>({
    resolver: zodResolver(evolutionFormSchema),
    defaultValues: {
      sessionDate: todayInputValue(),
      durationMinutes: DEFAULT_DURATION_MINUTES,
      modality: "presencial",
      note: "",
      diagnosis: diagnoses[0]?._id ?? "",
    },
  });

  async function submit(values: EvolutionFormValues) {
    try {
      await onSubmit({ ...values, diagnosis: values.diagnosis || null });
      reset({ ...values, note: "" });
    } catch {
      return;
    }
  }

  return (
    <form className="evolution-form" onSubmit={handleSubmit(submit)} noValidate>
      <div className="form-row form-row-3">
        <FormField label="Fecha de la sesión" type="date" error={errors.sessionDate?.message} {...register("sessionDate")} />
        <FormField
          label="Duración (min)"
          type="number"
          min={5}
          max={240}
          error={errors.durationMinutes?.message}
          {...register("durationMinutes", { valueAsNumber: true })}
        />
        <div className="field">
          <label htmlFor="evolution-modality">Modalidad</label>
          <select id="evolution-modality" {...register("modality")}>
            {SESSION_MODALITIES.map((modality) => (
              <option key={modality} value={modality}>
                {SESSION_MODALITY_LABELS[modality]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="evolution-diagnosis">Diagnóstico de la sesión</label>
        <select id="evolution-diagnosis" {...register("diagnosis")}>
          <option value="">Sin especificar</option>
          {diagnoses.map((diagnosis) => (
            <option key={diagnosis._id} value={diagnosis._id}>
              {diagnosis.code} · {diagnosis.name}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="evolution-note">Evolución</label>
        <textarea id="evolution-note" rows={4} aria-invalid={errors.note ? true : undefined} {...register("note")} />
        {errors.note && <span className="field-error">{errors.note.message}</span>}
      </div>
      <div className="form-actions">
        <button type="submit" className="button button-primary" disabled={isSubmitting}>
          {isSubmitting ? "Guardando..." : "Registrar evolución"}
        </button>
      </div>
    </form>
  );
}
