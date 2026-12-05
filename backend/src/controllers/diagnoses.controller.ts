import { Request, Response } from "express";
import * as diagnosesService from "../services/diagnoses.service.js";
import { sendError } from "../lib/http-error.js";
import { ListDiagnosesInput } from "../schemas/diagnosis.schema.js";

export async function listDiagnoses(_req: Request, res: Response): Promise<void> {
  try {
    const input = res.locals.query as ListDiagnosesInput;
    res.status(200).json(await diagnosesService.listDiagnoses(input));
  } catch (error) {
    console.error("[diagnoses] error listing:", error);
    sendError(res, 500, "No se pudieron obtener los diagnósticos");
  }
}
