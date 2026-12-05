import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useListPatientsQuery } from "../patients";
import { FormField } from "../../shared/components/FormField";
import { Loader } from "../../shared/components/Loader";
import { clinicDateTimeToIso, toClinicDateKey, toClinicTime } from "../../shared/utils/clinicTime";
import { appointmentFormSchema, type AppointmentFormValues } from "./schemas";
import {
  APPOINTMENT_DURATIONS,
  APPOINTMENT_MODALITIES,
  APPOINTMENT_MODALITY_LABELS,
  APPOINTMENT_STATUSES,
  APPOINTMENT_STATUS_LABELS,
  CLOSING_MINUTE,
  OPENING_MINUTE,
  type Appointment,
  type AppointmentInput,
} from "./types";

const TIME_STEP_MINUTES = 15;
const PATIENT_OPTIONS_LIMIT = 50;
const DEFAULT_DURATION = 60;

const TIME_OPTIONS = Array.from(
  { length: (CLOSING_MINUTE - OPENING_MINUTE) / TIME_STEP_MINUTES },
  (_, index) => OPENING_MINUTE + index * TIME_STEP_MINUTES,
).map((minute) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`);

interface AppointmentFormProps {
  appointment?: Appointment;
  initialDate?: string;
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: (input: AppointmentInput) => void;
  onCancel: () => void;
}

function toFormValues(appointment?: Appointment, initialDate = ""): AppointmentFormValues {
  return {
    patient: appointment?.patient._id ?? "",
    date: appointment ? toClinicDateKey(appointment.startsAt) : initialDate,
    time: appointment ? toClinicTime(appointment.startsAt) : "",
    durationMinutes: appointment?.durationMinutes ?? DEFAULT_DURATION,
    modality: appointment?.modality ?? "presencial",
    status: appointment?.status ?? "scheduled",
    depositPaid: appointment?.depositPaid ?? false,
    notes: appointment?.notes ?? "",
  };
}

function toInput({ date, time, ...values }: AppointmentFormValues): AppointmentInput {
  return { ...values, startsAt: clinicDateTimeToIso(date, time) };
}

export function AppointmentForm(props: AppointmentFormProps) {
  const { data, isLoading } = useListPatientsQuery({ limit: PATIENT_OPTIONS_LIMIT, status: "active" });
  if (isLoading) return <Loader />;
  return <AppointmentFormFields {...props} patients={data?.data ?? []} />;
}

function AppointmentFormFields({
  appointment,
  initialDate,
  submitLabel,
  isSubmitting,
  onSubmit,
  onCancel,
  patients,
}: AppointmentFormProps & { patients: { _id: string; firstName: string; lastName: string; dni: string }[] }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentFormSchema),
    defaultValues: toFormValues(appointment, initialDate),
  });

  const currentPatientMissing = appointment && !patients.some((patient) => patient._id === appointment.patient._id);

  return (
    <form className="form-card" onSubmit={handleSubmit((values) => onSubmit(toInput(values)))} noValidate>
      <div className="field">
        <label htmlFor="appointment-patient">Paciente</label>
        <select id="appointment-patient" aria-invalid={errors.patient ? true : undefined} {...register("patient")}>
          <option value="">Elegí un paciente</option>
          {currentPatientMissing && (
            <option value={appointment.patient._id}>
              {appointment.patient.lastName}, {appointment.patient.firstName} (dado de baja)
            </option>
          )}
          {patients.map((patient) => (
            <option key={patient._id} value={patient._id}>
              {patient.lastName}, {patient.firstName} · DNI {patient.dni}
            </option>
          ))}
        </select>
        {errors.patient && <span className="field-error">{errors.patient.message}</span>}
      </div>

      <div className="form-row form-row-3">
        <FormField label="Fecha" type="date" error={errors.date?.message} {...register("date")} />
        <div className="field">
          <label htmlFor="appointment-time">Horario</label>
          <select id="appointment-time" aria-invalid={errors.time ? true : undefined} {...register("time")}>
            <option value="">--:--</option>
            {TIME_OPTIONS.map((time) => (
              <option key={time} value={time}>
                {time} hs
              </option>
            ))}
          </select>
          {errors.time && <span className="field-error">{errors.time.message}</span>}
        </div>
        <div className="field">
          <label htmlFor="appointment-duration">Duración</label>
          <select id="appointment-duration" {...register("durationMinutes", { valueAsNumber: true })}>
            {APPOINTMENT_DURATIONS.map((duration) => (
              <option key={duration} value={duration}>
                {duration} min
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="appointment-modality">Modalidad</label>
          <select id="appointment-modality" {...register("modality")}>
            {APPOINTMENT_MODALITIES.map((modality) => (
              <option key={modality} value={modality}>
                {APPOINTMENT_MODALITY_LABELS[modality]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="appointment-status">Estado</label>
          <select id="appointment-status" {...register("status")}>
            {APPOINTMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {APPOINTMENT_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="checkbox">
        <input type="checkbox" {...register("depositPaid")} />
        Seña abonada
      </label>

      <div className="field">
        <label htmlFor="appointment-notes">Notas</label>
        <textarea id="appointment-notes" rows={2} {...register("notes")} />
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
