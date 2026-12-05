import type { QueryFilter } from "mongoose";
import { escapeRegex } from "../../utils/escapeRegex.js";
import { HttpError } from "../../utils/HttpError.js";
import { buildPage } from "../../utils/pagination.js";
import { AppointmentModel } from "../appointments/appointment.model.js";
import { DiagnosisModel } from "../diagnoses/diagnosis.model.js";
import { HealthInsuranceModel } from "../health-insurances/healthInsurance.model.js";
import { type Patient, PatientModel } from "./patient.model.js";
import type { CreateEvolutionInput, CreatePatientInput, ListPatientsQuery, UpdatePatientInput } from "./patient.schemas.js";

const NOT_FOUND_MESSAGE = "El paciente no existe";
const LIST_FIELDS = "firstName lastName dni birthDate phone healthInsurance memberNumber isActive createdAt";
const DETAIL_POPULATE = [
  { path: "healthInsurance", select: "name type isActive" },
  { path: "clinicalHistory.diagnoses", select: "code name" },
  { path: "evolutions.diagnosis", select: "code name" },
];

function buildFilter({ search, status }: ListPatientsQuery): QueryFilter<Patient> {
  const filter: QueryFilter<Patient> = {};
  if (status !== "all") filter.isActive = status === "active";
  if (search) {
    const pattern = { $regex: escapeRegex(search), $options: "i" };
    filter.$or = [{ firstName: pattern }, { lastName: pattern }, { dni: pattern }];
  }
  return filter;
}

async function assertReferencesExist(input: Partial<CreatePatientInput> & { diagnosis?: string | null }) {
  if (input.healthInsurance) {
    const exists = await HealthInsuranceModel.exists({ _id: input.healthInsurance, isActive: true });
    if (!exists) throw HttpError.badRequest("La obra social seleccionada no existe o está dada de baja");
  }

  const diagnosisIds = [...(input.clinicalHistory?.diagnoses ?? []), ...(input.diagnosis ? [input.diagnosis] : [])];
  if (diagnosisIds.length > 0) {
    const found = await DiagnosisModel.countDocuments({ _id: { $in: diagnosisIds } });
    if (found !== new Set(diagnosisIds).size) throw HttpError.badRequest("Alguno de los diagnósticos no existe");
  }
}

export async function listPatients(query: ListPatientsQuery) {
  const filter = buildFilter(query);
  const [items, total] = await Promise.all([
    PatientModel.find(filter, LIST_FIELDS)
      .populate("healthInsurance", "name")
      .sort({ lastName: 1, firstName: 1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    PatientModel.countDocuments(filter),
  ]);
  return buildPage(items, total, query);
}

export async function getPatient(id: string) {
  const patient = await PatientModel.findById(id).populate(DETAIL_POPULATE);
  if (!patient) throw HttpError.notFound(NOT_FOUND_MESSAGE);
  patient.evolutions.sort((a, b) => b.sessionDate.getTime() - a.sessionDate.getTime());
  return patient;
}

export async function createPatient(input: CreatePatientInput) {
  await assertReferencesExist(input);
  const patient = await PatientModel.create(input);
  return getPatient(patient.id);
}

export async function updatePatient(id: string, input: UpdatePatientInput) {
  await assertReferencesExist(input);
  const changes =
    input.isActive === undefined ? input : { ...input, deactivatedAt: input.isActive ? null : new Date() };
  const patient = await PatientModel.findByIdAndUpdate(id, changes, { runValidators: true });
  if (!patient) throw HttpError.notFound(NOT_FOUND_MESSAGE);
  return getPatient(id);
}

export function deactivatePatient(id: string) {
  return updatePatient(id, { isActive: false });
}

export async function deletePatientPermanently(id: string) {
  const patient = await PatientModel.findById(id, "evolutions");
  if (!patient) throw HttpError.notFound(NOT_FOUND_MESSAGE);
  if (patient.evolutions.length > 0) {
    throw HttpError.conflict(
      "El paciente tiene evoluciones registradas: la historia clínica no se puede borrar. Dalo de baja en su lugar.",
    );
  }
  const appointments = await AppointmentModel.countDocuments({ patient: id });
  if (appointments > 0) {
    throw HttpError.conflict(`El paciente tiene ${appointments} turno(s) registrados. Dalo de baja en su lugar.`);
  }
  await patient.deleteOne();
}

export async function addEvolution(patientId: string, input: CreateEvolutionInput) {
  await assertReferencesExist({ diagnosis: input.diagnosis });
  const patient = await PatientModel.findByIdAndUpdate(patientId, { $push: { evolutions: input } });
  if (!patient) throw HttpError.notFound(NOT_FOUND_MESSAGE);
  return getPatient(patientId);
}
