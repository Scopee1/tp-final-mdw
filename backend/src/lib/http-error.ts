import { Response } from "express";

export function sendError(res: Response, status: number, message: string, details?: unknown): void {
  res.status(status).json({ success: false, error: details ? { message, details } : { message } });
}

// Error de regla de negocio que lanza un service (ej. 409 por superposicion de turnos).
// El controller lo atrapa en su try/catch y lo responde con sendError.
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

const DUPLICATE_KEY_CODE = 11000;

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: number }).code === DUPLICATE_KEY_CODE;
}

// Errores "esperables" que comparten todos los controllers. Devuelve false si no lo reconoce
// (el controller entonces loguea y responde 500).
export function handleKnownError(res: Response, error: unknown, duplicateMessage = "Ya existe un registro con ese valor"): boolean {
  if (error instanceof HttpError) {
    sendError(res, error.status, error.message);
    return true;
  }
  if (isDuplicateKeyError(error)) {
    sendError(res, 409, duplicateMessage);
    return true;
  }
  if (error instanceof Error && error.name === "ValidationError") {
    sendError(res, 400, error.message);
    return true;
  }
  return false;
}
