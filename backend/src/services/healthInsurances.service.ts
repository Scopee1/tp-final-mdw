import { QueryFilter } from "mongoose";
import HealthInsurance, { IHealthInsuranceDocument } from "../models/HealthInsurance.js";
import Patient from "../models/Patient.js";
import { escapeRegex } from "../lib/escape-regex.js";
import { HttpError } from "../lib/http-error.js";
import { buildPage } from "../lib/pagination.js";
import {
  CreateHealthInsuranceInput,
  ListHealthInsurancesInput,
  UpdateHealthInsuranceInput,
} from "../schemas/healthInsurance.schema.js";
import { Paginated } from "../types/pagination.types.js";

// Filtro armado campo por campo desde input validado: nunca se pasa el query crudo a Mongo.
function buildFilter({ search, type, status }: ListHealthInsurancesInput): QueryFilter<IHealthInsuranceDocument> {
  const filter: QueryFilter<IHealthInsuranceDocument> = {};
  if (status !== "all") filter.isActive = status === "active";
  if (type) filter.type = type;
  if (search) filter.name = { $regex: escapeRegex(search), $options: "i" };
  return filter;
}

export async function listHealthInsurances(input: ListHealthInsurancesInput): Promise<Paginated<IHealthInsuranceDocument>> {
  const { page, limit } = input;
  const filter = buildFilter(input);

  const [data, total] = await Promise.all([
    HealthInsurance.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    HealthInsurance.countDocuments(filter),
  ]);

  return buildPage(data, total, page, limit);
}

// Las coberturas dadas de baja solo las ve el admin.
export async function findHealthInsuranceById(id: string, includeInactive: boolean): Promise<IHealthInsuranceDocument | null> {
  const healthInsurance = await HealthInsurance.findById(id);
  if (!healthInsurance || (!healthInsurance.isActive && !includeInactive)) return null;
  return healthInsurance;
}

export function createHealthInsurance(input: CreateHealthInsuranceInput): Promise<IHealthInsuranceDocument> {
  return HealthInsurance.create(input);
}

export function updateHealthInsurance(id: string, input: UpdateHealthInsuranceInput): Promise<IHealthInsuranceDocument | null> {
  // Al cambiar isActive se registra (o se limpia) la fecha de baja.
  const changes = input.isActive === undefined ? input : { ...input, deactivatedAt: input.isActive ? null : new Date() };
  return HealthInsurance.findByIdAndUpdate(id, changes, { returnDocument: "after", runValidators: true });
}

// Baja logica: la cobertura deja de aparecer en la cartilla publica pero sigue asociada a sus pacientes.
export function deactivateHealthInsurance(id: string): Promise<IHealthInsuranceDocument | null> {
  return updateHealthInsurance(id, { isActive: false });
}

// Baja fisica: solo si ningun paciente la usa.
export async function deleteHealthInsurance(id: string): Promise<IHealthInsuranceDocument | null> {
  const patientsUsingIt = await Patient.countDocuments({ healthInsurance: id });
  if (patientsUsingIt > 0) {
    throw new HttpError(
      409,
      `No se puede eliminar: ${patientsUsingIt} paciente(s) tienen esta cobertura. Dala de baja en su lugar.`
    );
  }
  return HealthInsurance.findByIdAndDelete(id);
}
