import { Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import * as patientsService from "../services/patients.service.js";
import { handleKnownError, sendError } from "../lib/http-error.js";
import { DeleteQuery } from "../schemas/common.schema.js";
import {
  CreateEvolutionInput,
  CreatePatientInput,
  ListPatientsInput,
  UpdatePatientInput,
} from "../schemas/patient.schema.js";

const NOT_FOUND = "Paciente no encontrado";
const INVALID_ID = "El id enviado no es válido";
const DUPLICATE_DNI = "Ya existe un paciente con ese DNI";

type PatientParams = { id: string };

export async function listPatients(_req: Request, res: Response): Promise<void> {
  try {
    const input = res.locals.query as ListPatientsInput;
    res.status(200).json(await patientsService.listPatients(input));
  } catch (error) {
    console.error("[patients] error listing:", error);
    sendError(res, 500, "No se pudieron obtener los pacientes");
  }
}

export async function getPatientById(req: Request<PatientParams>, res: Response): Promise<void> {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    sendError(res, 400, INVALID_ID);
    return;
  }

  try {
    const patient = await patientsService.findPatientById(id);
    if (!patient) {
      sendError(res, 404, NOT_FOUND);
      return;
    }
    res.status(200).json(patient);
  } catch (error) {
    console.error("[patients] error fetching by id:", error);
    sendError(res, 500, "No se pudo obtener el paciente");
  }
}

export async function createPatient(req: Request<{}, {}, CreatePatientInput>, res: Response): Promise<void> {
  try {
    res.status(201).json(await patientsService.createPatient(req.body));
  } catch (error) {
    if (handleKnownError(res, error, DUPLICATE_DNI)) return;
    console.error("[patients] error creating:", error);
    sendError(res, 500, "No se pudo crear el paciente");
  }
}

export async function updatePatient(req: Request<PatientParams, {}, UpdatePatientInput>, res: Response): Promise<void> {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    sendError(res, 400, INVALID_ID);
    return;
  }

  try {
    const patient = await patientsService.updatePatient(id, req.body);
    if (!patient) {
      sendError(res, 404, NOT_FOUND);
      return;
    }
    res.status(200).json(patient);
  } catch (error) {
    if (handleKnownError(res, error, DUPLICATE_DNI)) return;
    console.error("[patients] error updating:", error);
    sendError(res, 500, "No se pudo editar el paciente");
  }
}

// DELETE /:id -> baja logica (200). DELETE /:id?hard=true -> baja fisica (204), con reglas de integridad.
export async function deletePatient(req: Request<PatientParams>, res: Response): Promise<void> {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    sendError(res, 400, INVALID_ID);
    return;
  }
  const { hard } = res.locals.query as DeleteQuery;

  try {
    const patient = hard ? await patientsService.deletePatient(id) : await patientsService.deactivatePatient(id);
    if (!patient) {
      sendError(res, 404, NOT_FOUND);
      return;
    }
    if (hard) res.status(204).send();
    else res.status(200).json(patient);
  } catch (error) {
    if (handleKnownError(res, error)) return;
    console.error("[patients] error deleting:", error);
    sendError(res, 500, "No se pudo eliminar el paciente");
  }
}

export async function addEvolution(req: Request<PatientParams, {}, CreateEvolutionInput>, res: Response): Promise<void> {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    sendError(res, 400, INVALID_ID);
    return;
  }

  try {
    const patient = await patientsService.addEvolution(id, req.body);
    if (!patient) {
      sendError(res, 404, NOT_FOUND);
      return;
    }
    res.status(201).json(patient);
  } catch (error) {
    if (handleKnownError(res, error)) return;
    console.error("[patients] error adding evolution:", error);
    sendError(res, 500, "No se pudo registrar la evolución");
  }
}
