import { QueryFilter } from "mongoose";
import Patient, { IPatientDocument } from "../models/Patient.js";
import HealthInsurance from "../models/HealthInsurance.js";
import Diagnosis from "../models/Diagnosis.js";
import Appointment from "../models/Appointment.js";
import { escapeRegex } from "../lib/escape-regex.js";
import { HttpError } from "../lib/http-error.js";
import { buildPage } from "../lib/pagination.js";
import {
  CreateEvolutionInput,
  CreatePatientInput,
  ListPatientsInput,
  UpdatePatientInput,
} from "../schemas/patient.schema.js";
import { Paginated } from "../types/pagination.types.js";

const LIST_FIELDS = "firstName lastName dni birthDate phone healthInsurance memberNumber isActive createdAt";
const DETAIL_POPULATE = [
  { path: "healthInsurance", select: "name type isActive" },
  { path: "clinicalHistory.diagnoses", select: "code name" },
  { path: "evolutions.diagnosis", select: "code name" },
];

function buildFilter({ search, status }: ListPatientsInput): QueryFilter<IPatientDocument> {
  const filter: QueryFilter<IPatientDocument> = {};
  if (status !== "all") filter.isActive = status === "active";
  if (search) {
    // Cada palabra tiene que aparecer en algun campo: "Lucía Fernández" encuentra nombre + apellido.
    filter.$and = search.split(/\s+/).map((word) => {
      const pattern = { $regex: escapeRegex(word), $options: "i" };
      return { $or: [{ firstName: pattern }, { lastName: pattern }, { dni: pattern }] };
    });
  }
  return filter;
}

interface References {
  healthInsurance?: string | null;
  diagnoses?: string[];
}

// Integridad referencial: la obra social tiene que existir y estar activa; los diagnosticos, existir.
async function assertReferencesExist({ healthInsurance, diagnoses = [] }: References): Promise<void> {
  if (healthInsurance) {
    const exists = await HealthInsurance.exists({ _id: healthInsurance, isActive: true });
    if (!exists) throw new HttpError(400, "La obra social seleccionada no existe o está dada de baja");
  }

  if (diagnoses.length > 0) {
    const uniqueIds = [...new Set(diagnoses)];
    const found = await Diagnosis.countDocuments({ _id: { $in: uniqueIds } });
    if (found !== uniqueIds.length) throw new HttpError(400, "Alguno de los diagnósticos no existe");
  }
}

export async function listPatients(input: ListPatientsInput): Promise<Paginated<IPatientDocument>> {
  const { page, limit } = input;
  const filter = buildFilter(input);

  const [data, total] = await Promise.all([
    Patient.find(filter, LIST_FIELDS)
      .populate("healthInsurance", "name")
      .sort({ lastName: 1, firstName: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Patient.countDocuments(filter),
  ]);

  return buildPage(data, total, page, limit);
}

// Ficha completa: historia clinica y evoluciones (las mas recientes primero).
export async function findPatientById(id: string): Promise<IPatientDocument | null> {
  const patient = await Patient.findById(id).populate(DETAIL_POPULATE);
  patient?.evolutions.sort((a, b) => b.sessionDate.getTime() - a.sessionDate.getTime());
  return patient;
}

export async function createPatient(input: CreatePatientInput): Promise<IPatientDocument | null> {
  await assertReferencesExist({ healthInsurance: input.healthInsurance, diagnoses: input.clinicalHistory?.diagnoses });
  const patient = await Patient.create(input);
  return findPatientById(patient.id);
}

export async function updatePatient(id: string, input: UpdatePatientInput): Promise<IPatientDocument | null> {
  await assertReferencesExist({ healthInsurance: input.healthInsurance, diagnoses: input.clinicalHistory?.diagnoses });
  const changes = input.isActive === undefined ? input : { ...input, deactivatedAt: input.isActive ? null : new Date() };
  const patient = await Patient.findByIdAndUpdate(id, changes, { runValidators: true });
  return patient ? findPatientById(id) : null;
}

export function deactivatePatient(id: string): Promise<IPatientDocument | null> {
  return updatePatient(id, { isActive: false });
}

// Baja fisica: un registro clinico (evoluciones) o con turnos no se borra.
export async function deletePatient(id: string): Promise<IPatientDocument | null> {
  const patient = await Patient.findById(id, "evolutions");
  if (!patient) return null;

  if (patient.evolutions.length > 0) {
    throw new HttpError(
      409,
      "El paciente tiene evoluciones registradas: la historia clínica no se puede borrar. Dalo de baja en su lugar."
    );
  }

  const appointments = await Appointment.countDocuments({ patient: id });
  if (appointments > 0) {
    throw new HttpError(409, `El paciente tiene ${appointments} turno(s) registrados. Dalo de baja en su lugar.`);
  }

  await patient.deleteOne();
  return patient;
}

export async function addEvolution(patientId: string, input: CreateEvolutionInput): Promise<IPatientDocument | null> {
  await assertReferencesExist({ diagnoses: input.diagnosis ? [input.diagnosis] : [] });
  const patient = await Patient.findByIdAndUpdate(patientId, { $push: { evolutions: input } }, { runValidators: true });
  return patient ? findPatientById(patientId) : null;
}
