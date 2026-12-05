import type { Request, Response } from "express";
import { parseObjectId } from "../../utils/objectId.js";
import {
  createEvolutionSchema,
  createPatientSchema,
  deletePatientQuerySchema,
  listPatientsQuerySchema,
  updatePatientSchema,
} from "./patient.schemas.js";
import * as service from "./patient.service.js";

export async function list(req: Request, res: Response): Promise<void> {
  res.json(await service.listPatients(listPatientsQuerySchema.parse(req.query)));
}

export async function getById(req: Request, res: Response): Promise<void> {
  res.json(await service.getPatient(parseObjectId(req.params.id)));
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = createPatientSchema.parse(req.body);
  res.status(201).json(await service.createPatient(input));
}

export async function update(req: Request, res: Response): Promise<void> {
  const id = parseObjectId(req.params.id);
  res.json(await service.updatePatient(id, updatePatientSchema.parse(req.body)));
}

export async function remove(req: Request, res: Response): Promise<void> {
  const id = parseObjectId(req.params.id);
  const { hard } = deletePatientQuerySchema.parse(req.query);

  if (hard) {
    await service.deletePatientPermanently(id);
    res.status(204).end();
    return;
  }

  res.json(await service.deactivatePatient(id));
}

export async function addEvolution(req: Request, res: Response): Promise<void> {
  const id = parseObjectId(req.params.id);
  const input = createEvolutionSchema.parse(req.body);
  res.status(201).json(await service.addEvolution(id, input));
}
