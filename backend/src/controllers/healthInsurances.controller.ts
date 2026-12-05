import { Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import * as healthInsurancesService from "../services/healthInsurances.service.js";
import { handleKnownError, sendError } from "../lib/http-error.js";
import { isAdmin } from "../middlewares/auth.middleware.js";
import { DeleteQuery } from "../schemas/common.schema.js";
import {
  CreateHealthInsuranceInput,
  ListHealthInsurancesInput,
  UpdateHealthInsuranceInput,
} from "../schemas/healthInsurance.schema.js";

const NOT_FOUND = "Obra social no encontrada";
const INVALID_ID = "El id enviado no es válido";
const DUPLICATE_NAME = "Ya existe una obra social con ese nombre";

type HealthInsuranceParams = { id: string };

export async function listHealthInsurances(req: Request, res: Response): Promise<void> {
  const input = res.locals.query as ListHealthInsurancesInput;

  // La cartilla publica solo muestra las activas; las dadas de baja son para el admin.
  if (input.status !== "active" && !isAdmin(req)) {
    sendError(res, req.user ? 403 : 401, "Solo el administrador puede ver coberturas dadas de baja");
    return;
  }

  try {
    res.status(200).json(await healthInsurancesService.listHealthInsurances(input));
  } catch (error) {
    console.error("[health-insurances] error listing:", error);
    sendError(res, 500, "No se pudieron obtener las obras sociales");
  }
}

export async function getHealthInsuranceById(req: Request<HealthInsuranceParams>, res: Response): Promise<void> {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    sendError(res, 400, INVALID_ID);
    return;
  }

  try {
    const healthInsurance = await healthInsurancesService.findHealthInsuranceById(id, isAdmin(req));
    if (!healthInsurance) {
      sendError(res, 404, NOT_FOUND);
      return;
    }
    res.status(200).json(healthInsurance);
  } catch (error) {
    console.error("[health-insurances] error fetching by id:", error);
    sendError(res, 500, "No se pudo obtener la obra social");
  }
}

export async function createHealthInsurance(req: Request<{}, {}, CreateHealthInsuranceInput>, res: Response): Promise<void> {
  try {
    res.status(201).json(await healthInsurancesService.createHealthInsurance(req.body));
  } catch (error) {
    if (handleKnownError(res, error, DUPLICATE_NAME)) return;
    console.error("[health-insurances] error creating:", error);
    sendError(res, 500, "No se pudo crear la obra social");
  }
}

export async function updateHealthInsurance(
  req: Request<HealthInsuranceParams, {}, UpdateHealthInsuranceInput>,
  res: Response
): Promise<void> {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    sendError(res, 400, INVALID_ID);
    return;
  }

  try {
    const healthInsurance = await healthInsurancesService.updateHealthInsurance(id, req.body);
    if (!healthInsurance) {
      sendError(res, 404, NOT_FOUND);
      return;
    }
    res.status(200).json(healthInsurance);
  } catch (error) {
    if (handleKnownError(res, error, DUPLICATE_NAME)) return;
    console.error("[health-insurances] error updating:", error);
    sendError(res, 500, "No se pudo editar la obra social");
  }
}

// DELETE /:id -> baja logica (200 con la cobertura). DELETE /:id?hard=true -> baja fisica (204).
export async function deleteHealthInsurance(req: Request<HealthInsuranceParams>, res: Response): Promise<void> {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    sendError(res, 400, INVALID_ID);
    return;
  }
  const { hard } = res.locals.query as DeleteQuery;

  try {
    const healthInsurance = hard
      ? await healthInsurancesService.deleteHealthInsurance(id)
      : await healthInsurancesService.deactivateHealthInsurance(id);
    if (!healthInsurance) {
      sendError(res, 404, NOT_FOUND);
      return;
    }
    if (hard) res.status(204).send();
    else res.status(200).json(healthInsurance);
  } catch (error) {
    if (handleKnownError(res, error)) return;
    console.error("[health-insurances] error deleting:", error);
    sendError(res, 500, "No se pudo eliminar la obra social");
  }
}
