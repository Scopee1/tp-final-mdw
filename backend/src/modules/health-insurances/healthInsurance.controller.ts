import type { Request, Response } from "express";
import { isAdmin } from "../../middlewares/auth.js";
import { HttpError } from "../../utils/HttpError.js";
import { parseObjectId } from "../../utils/objectId.js";
import {
  createHealthInsuranceSchema,
  deleteHealthInsuranceQuerySchema,
  listHealthInsurancesQuerySchema,
  updateHealthInsuranceSchema,
} from "./healthInsurance.schemas.js";
import * as service from "./healthInsurance.service.js";

export async function list(req: Request, res: Response): Promise<void> {
  const query = listHealthInsurancesQuerySchema.parse(req.query);
  if (query.status !== "active" && !isAdmin(req)) {
    throw req.user ? HttpError.forbidden() : HttpError.unauthorized();
  }
  res.json(await service.listHealthInsurances(query));
}

export async function getById(req: Request, res: Response): Promise<void> {
  const id = parseObjectId(req.params.id);
  res.json(await service.getHealthInsurance(id, isAdmin(req)));
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = createHealthInsuranceSchema.parse(req.body);
  res.status(201).json(await service.createHealthInsurance(input));
}

export async function update(req: Request, res: Response): Promise<void> {
  const id = parseObjectId(req.params.id);
  const input = updateHealthInsuranceSchema.parse(req.body);
  res.json(await service.updateHealthInsurance(id, input));
}

export async function remove(req: Request, res: Response): Promise<void> {
  const id = parseObjectId(req.params.id);
  const { hard } = deleteHealthInsuranceQuerySchema.parse(req.query);

  if (hard) {
    await service.deleteHealthInsurancePermanently(id);
    res.status(204).end();
    return;
  }

  res.json(await service.deactivateHealthInsurance(id));
}
