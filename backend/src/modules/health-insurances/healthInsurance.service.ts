import type { QueryFilter } from "mongoose";
import { escapeRegex } from "../../utils/escapeRegex.js";
import { HttpError } from "../../utils/HttpError.js";
import { buildPage } from "../../utils/pagination.js";
import { PatientModel } from "../patients/patient.model.js";
import { type HealthInsurance, HealthInsuranceModel } from "./healthInsurance.model.js";
import type {
  CreateHealthInsuranceInput,
  ListHealthInsurancesQuery,
  UpdateHealthInsuranceInput,
} from "./healthInsurance.schemas.js";

const NOT_FOUND_MESSAGE = "La obra social no existe";

function buildFilter({ search, type, status }: ListHealthInsurancesQuery): QueryFilter<HealthInsurance> {
  const filter: QueryFilter<HealthInsurance> = {};
  if (status !== "all") filter.isActive = status === "active";
  if (type) filter.type = type;
  if (search) filter.name = { $regex: escapeRegex(search), $options: "i" };
  return filter;
}

export async function listHealthInsurances(query: ListHealthInsurancesQuery) {
  const filter = buildFilter(query);
  const [items, total] = await Promise.all([
    HealthInsuranceModel.find(filter)
      .sort({ name: 1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    HealthInsuranceModel.countDocuments(filter),
  ]);
  return buildPage(items, total, query);
}

export async function getHealthInsurance(id: string, includeInactive: boolean) {
  const healthInsurance = await HealthInsuranceModel.findById(id);
  if (!healthInsurance || (!healthInsurance.isActive && !includeInactive)) {
    throw HttpError.notFound(NOT_FOUND_MESSAGE);
  }
  return healthInsurance;
}

export function createHealthInsurance(input: CreateHealthInsuranceInput) {
  return HealthInsuranceModel.create(input);
}

export async function updateHealthInsurance(id: string, input: UpdateHealthInsuranceInput) {
  const changes =
    input.isActive === undefined ? input : { ...input, deactivatedAt: input.isActive ? null : new Date() };

  const healthInsurance = await HealthInsuranceModel.findByIdAndUpdate(id, changes, {
    new: true,
    runValidators: true,
  });
  if (!healthInsurance) throw HttpError.notFound(NOT_FOUND_MESSAGE);
  return healthInsurance;
}

export async function deactivateHealthInsurance(id: string) {
  return updateHealthInsurance(id, { isActive: false });
}

export async function deleteHealthInsurancePermanently(id: string) {
  const patientsUsingIt = await PatientModel.countDocuments({ healthInsurance: id });
  if (patientsUsingIt > 0) {
    throw HttpError.conflict(
      `No se puede eliminar: ${patientsUsingIt} paciente(s) tienen esta cobertura. Dala de baja en su lugar.`,
    );
  }

  const deleted = await HealthInsuranceModel.findByIdAndDelete(id);
  if (!deleted) throw HttpError.notFound(NOT_FOUND_MESSAGE);
}
