import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  PATIENT_LIMITS,
  SESSION_MODALITIES,
  SESSION_MODALITY_LABELS,
} from "../../constants/patient";
import type { ApiError } from "../../lib/api";
import { todayInputValue } from "../../lib/format";
import { evolutionSchema, type EvolutionFormValues } from "../../schemas/patient.schema";
import type { Diagnosis, EvolutionInput } from "../../types/patient";
import { Alert } from "../ui/Alert";
import { FormField } from "../ui/FormField";

const DEFAULT_DURATION_MINUTES = 50;

interface EvolutionFormProps {
  diagnoses: Diagnosis[];
  onSubmit: (evolution: EvolutionInput) => Promise<ApiError | null>;
}

export const EvolutionForm = ({ diagnoses, onSubmit }: EvolutionFormProps) => {
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EvolutionFormValues>({
    resolver: zodResolver(evolutionSchema),
    defaultValues: {
      sessionDate: todayInputValue(),
      durationMinutes: DEFAULT_DURATION_MINUTES,
      modality: "presencial",
      note: "",
      diagnosis: diagnoses[0]?._id ?? "",
    },
  });

  const submit = async (values: EvolutionFormValues) => {
    setServerError("");
    const apiError = await onSubmit({ ...values, diagnosis: values.diagnosis || null });
    if (apiError) {
      setServerError(apiError.message);
      return;
    }
    // Se mantienen fecha, modalidad y diagnostico: solo se limpia la nota.
    reset({ ...values, note: "" });
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-5">
      {serverError && <Alert>{serverError}</Alert>}

      <div className="grid gap-5 sm:grid-cols-3">
        <FormField
          label="Fecha de la sesión"
          htmlFor="sessionDate"
          error={errors.sessionDate?.message}
        >
          <input
            id="sessionDate"
            type="date"
            className="input"
            aria-invalid={Boolean(errors.sessionDate)}
            {...register("sessionDate")}
          />
        </FormField>
        <FormField
          label="Duración (min)"
          htmlFor="durationMinutes"
          error={errors.durationMinutes?.message}
        >
          <input
            id="durationMinutes"
            type="number"
            min={PATIENT_LIMITS.evolutionMinMinutes}
            max={PATIENT_LIMITS.evolutionMaxMinutes}
            className="input"
            aria-invalid={Boolean(errors.durationMinutes)}
            {...register("durationMinutes", { valueAsNumber: true })}
          />
        </FormField>
        <FormField label="Modalidad" htmlFor="modality" error={errors.modality?.message}>
          <select id="modality" className="input" {...register("modality")}>
            {SESSION_MODALITIES.map((modality) => (
              <option key={modality} value={modality}>
                {SESSION_MODALITY_LABELS[modality]}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField
        label="Diagnóstico de la sesión"
        htmlFor="diagnosis"
        hint="Se eligen entre los diagnósticos de la historia clínica"
      >
        <select id="diagnosis" className="input" {...register("diagnosis")}>
          <option value="">Sin especificar</option>
          {diagnoses.map((diagnosis) => (
            <option key={diagnosis._id} value={diagnosis._id}>
              {diagnosis.code} · {diagnosis.name}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Evolución" htmlFor="note" error={errors.note?.message}>
        <textarea
          id="note"
          rows={4}
          className="input"
          aria-invalid={Boolean(errors.note)}
          {...register("note")}
        />
      </FormField>

      <div>
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting ? "Guardando…" : "Registrar evolución"}
        </button>
      </div>
    </form>
  );
};
