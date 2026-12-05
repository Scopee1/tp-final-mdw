import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useListHealthInsurancesQuery } from "../health-insurances";
import { FormField } from "../../shared/components/FormField";
import { Loader } from "../../shared/components/Loader";
import type { HealthInsurance } from "../health-insurances";
import { DiagnosisPicker } from "./DiagnosisPicker";
import { patientFormSchema, type PatientFormValues } from "./schemas";
import type { Diagnosis, Patient, PatientInput } from "./types";

const HEALTH_INSURANCE_OPTIONS_LIMIT = 50;

interface PatientFormProps {
  patient?: Patient;
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: (input: PatientInput) => void;
  onCancel: () => void;
}

function toFormValues(patient?: Patient): PatientFormValues {
  return {
    firstName: patient?.firstName ?? "",
    lastName: patient?.lastName ?? "",
    dni: patient?.dni ?? "",
    birthDate: patient?.birthDate.slice(0, 10) ?? "",
    phone: patient?.phone ?? "",
    email: patient?.email ?? "",
    healthInsurance: patient?.healthInsurance?._id ?? "",
    memberNumber: patient?.memberNumber ?? "",
    background: patient?.clinicalHistory.background ?? "",
    allergies: patient?.clinicalHistory.allergies ?? "",
    currentMedication: patient?.clinicalHistory.currentMedication ?? "",
    diagnoses: patient?.clinicalHistory.diagnoses.map((diagnosis) => diagnosis._id) ?? [],
  };
}

function toInput(values: PatientFormValues): PatientInput {
  return {
    firstName: values.firstName,
    lastName: values.lastName,
    dni: values.dni,
    birthDate: values.birthDate,
    phone: values.phone,
    email: values.email,
    healthInsurance: values.healthInsurance || null,
    memberNumber: values.healthInsurance ? values.memberNumber : "",
    clinicalHistory: {
      background: values.background,
      allergies: values.allergies,
      currentMedication: values.currentMedication,
      diagnoses: values.diagnoses,
    },
  };
}

export function PatientForm(props: PatientFormProps) {
  const { data, isLoading } = useListHealthInsurancesQuery({ limit: HEALTH_INSURANCE_OPTIONS_LIMIT });
  if (isLoading) return <Loader />;
  return <PatientFormFields {...props} healthInsurances={data?.data ?? []} />;
}

function PatientFormFields({
  patient,
  submitLabel,
  isSubmitting,
  onSubmit,
  onCancel,
  healthInsurances,
}: PatientFormProps & { healthInsurances: HealthInsurance[] }) {
  const [selectedDiagnoses, setSelectedDiagnoses] = useState<Diagnosis[]>(patient?.clinicalHistory.diagnoses ?? []);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PatientFormValues>({ resolver: zodResolver(patientFormSchema), defaultValues: toFormValues(patient) });

  const hasHealthInsurance = watch("healthInsurance") !== "";

  function changeDiagnoses(diagnoses: Diagnosis[]) {
    setSelectedDiagnoses(diagnoses);
    setValue("diagnoses", diagnoses.map((diagnosis) => diagnosis._id), { shouldValidate: true });
  }

  return (
    <form className="form-card form-wide" onSubmit={handleSubmit((values) => onSubmit(toInput(values)))} noValidate>
      <fieldset>
        <legend>Datos personales</legend>
        <div className="form-row">
          <FormField label="Nombre" error={errors.firstName?.message} {...register("firstName")} />
          <FormField label="Apellido" error={errors.lastName?.message} {...register("lastName")} />
        </div>
        <div className="form-row">
          <FormField label="DNI" inputMode="numeric" error={errors.dni?.message} {...register("dni")} />
          <FormField label="Fecha de nacimiento" type="date" error={errors.birthDate?.message} {...register("birthDate")} />
        </div>
        <div className="form-row">
          <FormField label="Teléfono" type="tel" error={errors.phone?.message} {...register("phone")} />
          <FormField label="Email (opcional)" type="email" error={errors.email?.message} {...register("email")} />
        </div>
      </fieldset>

      <fieldset>
        <legend>Cobertura</legend>
        <div className="form-row">
          <div className="field">
            <label htmlFor="patient-health-insurance">Obra social / prepaga</label>
            <select id="patient-health-insurance" {...register("healthInsurance")}>
              <option value="">Particular (sin cobertura)</option>
              {patient?.healthInsurance && patient.healthInsurance.isActive === false && (
                <option value={patient.healthInsurance._id}>{patient.healthInsurance.name} (dada de baja)</option>
              )}
              {healthInsurances.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
          <FormField
            label="Número de afiliado"
            disabled={!hasHealthInsurance}
            error={errors.memberNumber?.message}
            {...register("memberNumber")}
          />
        </div>
      </fieldset>

      <fieldset>
        <legend>Historia clínica</legend>
        <DiagnosisPicker selected={selectedDiagnoses} onChange={changeDiagnoses} error={errors.diagnoses?.message} />
        <div className="field">
          <label htmlFor="patient-background">Antecedentes</label>
          <textarea id="patient-background" rows={3} {...register("background")} />
          {errors.background && <span className="field-error">{errors.background.message}</span>}
        </div>
        <div className="form-row">
          <div className="field">
            <label htmlFor="patient-allergies">Alergias</label>
            <textarea id="patient-allergies" rows={2} {...register("allergies")} />
          </div>
          <div className="field">
            <label htmlFor="patient-medication">Medicación actual</label>
            <textarea id="patient-medication" rows={2} {...register("currentMedication")} />
          </div>
        </div>
      </fieldset>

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
