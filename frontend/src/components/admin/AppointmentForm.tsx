import { useState } from "react";
import { useForm, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router";
import {
  APPOINTMENT_DURATIONS,
  APPOINTMENT_MODALITIES,
  APPOINTMENT_MODALITY_LABELS,
  APPOINTMENT_STATUSES,
  APPOINTMENT_STATUS_LABELS,
  CLOSING_MINUTE,
  OPENING_MINUTE,
} from "../../constants/appointment";
import { OPTIONS_LIMIT } from "../../constants/pagination";
import type { ApiError } from "../../lib/api";
import { applyServerErrors } from "../../lib/form-errors";
import { appointmentSchema, type AppointmentFormValues } from "../../schemas/appointment.schema";
import { useGetPatientsQuery } from "../../store/patientsApi";
import type { AppointmentPatient } from "../../types/appointment";
import type { PatientSummary } from "../../types/patient";
import { Alert } from "../ui/Alert";
import { FormField } from "../ui/FormField";
import { Loader } from "../ui/Loader";

const TIME_STEP_MINUTES = 15;

// Horarios de 09:00 a 17:45 cada 15 minutos.
const TIME_OPTIONS = Array.from(
  { length: (CLOSING_MINUTE - OPENING_MINUTE) / TIME_STEP_MINUTES },
  (_, index) => OPENING_MINUTE + index * TIME_STEP_MINUTES,
).map(
  (minute) =>
    `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`,
);

const FORM_FIELDS = [
  "patient",
  "durationMinutes",
  "modality",
  "status",
  "depositPaid",
  "notes",
] as Path<AppointmentFormValues>[];

interface AppointmentFormProps {
  defaultValues: AppointmentFormValues;
  // Paciente del turno que se edita: puede no estar en la lista de activos.
  currentPatient?: AppointmentPatient;
  submitLabel: string;
  onSubmit: (values: AppointmentFormValues) => Promise<ApiError | null>;
}

// Igual que en PatientForm: las opciones del <select> tienen que existir antes de montar el form.
export const AppointmentForm = (props: AppointmentFormProps) => {
  const { data, isLoading } = useGetPatientsQuery({ limit: OPTIONS_LIMIT, status: "active" });
  if (isLoading) return <Loader label="Cargando pacientes…" />;
  return <AppointmentFormFields {...props} patients={data?.data ?? []} />;
};

const AppointmentFormFields = ({
  defaultValues,
  currentPatient,
  submitLabel,
  onSubmit,
  patients,
}: AppointmentFormProps & { patients: PatientSummary[] }) => {
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AppointmentFormValues>({ resolver: zodResolver(appointmentSchema), defaultValues });

  const currentPatientMissing =
    currentPatient && !patients.some((patient) => patient._id === currentPatient._id);

  const submit = async (values: AppointmentFormValues) => {
    setServerError("");
    const apiError = await onSubmit(values);
    if (!apiError) return;
    setServerError(apiError.message);
    applyServerErrors(apiError, FORM_FIELDS, setError);
  };

  const invalid = (field: keyof AppointmentFormValues) => Boolean(errors[field]);

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-5">
      {serverError && <Alert>{serverError}</Alert>}

      <FormField label="Paciente" htmlFor="patient" error={errors.patient?.message}>
        <select
          id="patient"
          className="input"
          aria-invalid={invalid("patient")}
          {...register("patient")}
        >
          <option value="">Elegí un paciente</option>
          {currentPatientMissing && (
            <option value={currentPatient._id}>
              {currentPatient.lastName}, {currentPatient.firstName} (dado de baja)
            </option>
          )}
          {patients.map((patient) => (
            <option key={patient._id} value={patient._id}>
              {patient.lastName}, {patient.firstName} · DNI {patient.dni}
            </option>
          ))}
        </select>
      </FormField>

      <div className="grid gap-5 sm:grid-cols-3">
        <FormField label="Fecha" htmlFor="date" error={errors.date?.message}>
          <input
            id="date"
            type="date"
            className="input"
            aria-invalid={invalid("date")}
            {...register("date")}
          />
        </FormField>
        <FormField label="Horario" htmlFor="time" error={errors.time?.message}>
          <select id="time" className="input" aria-invalid={invalid("time")} {...register("time")}>
            <option value="">--:--</option>
            {TIME_OPTIONS.map((time) => (
              <option key={time} value={time}>
                {time} hs
              </option>
            ))}
          </select>
        </FormField>
        <FormField
          label="Duración"
          htmlFor="durationMinutes"
          error={errors.durationMinutes?.message}
        >
          <select
            id="durationMinutes"
            className="input"
            {...register("durationMinutes", { valueAsNumber: true })}
          >
            {APPOINTMENT_DURATIONS.map((duration) => (
              <option key={duration} value={duration}>
                {duration} min
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Modalidad" htmlFor="modality" error={errors.modality?.message}>
          <select id="modality" className="input" {...register("modality")}>
            {APPOINTMENT_MODALITIES.map((modality) => (
              <option key={modality} value={modality}>
                {APPOINTMENT_MODALITY_LABELS[modality]}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Estado" htmlFor="status" error={errors.status?.message}>
          <select id="status" className="input" {...register("status")}>
            {APPOINTMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {APPOINTMENT_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" className="size-4 accent-teal-700" {...register("depositPaid")} />
        Seña abonada
      </label>

      <FormField label="Notas" htmlFor="notes" error={errors.notes?.message} hint="Opcional">
        <textarea
          id="notes"
          rows={2}
          className="input"
          aria-invalid={invalid("notes")}
          {...register("notes")}
        />
      </FormField>

      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting ? "Guardando…" : submitLabel}
        </button>
        <Link to="/admin/turnos" className="btn-secondary">
          Cancelar
        </Link>
      </div>
    </form>
  );
};
