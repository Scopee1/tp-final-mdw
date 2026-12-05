import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { ZodError, z } from "zod";
import { isProduction } from "../config/env.js";
import { HttpError } from "../utils/HttpError.js";

interface DuplicateKeyError {
  code: number;
  keyValue?: Record<string, unknown>;
}

const DUPLICATE_KEY_CODE = 11000;

function isDuplicateKeyError(error: unknown): error is DuplicateKeyError {
  return typeof error === "object" && error !== null && (error as DuplicateKeyError).code === DUPLICATE_KEY_CODE;
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof HttpError) {
    res.status(error.statusCode).json({ message: error.message, details: error.details });
    return;
  }

  if (error instanceof ZodError) {
    const { formErrors, fieldErrors } = z.flattenError(error);
    res.status(400).json({ message: formErrors[0] ?? "Datos inválidos", details: fieldErrors });
    return;
  }

  if (isDuplicateKeyError(error)) {
    const fields = Object.keys(error.keyValue ?? {}).join(", ");
    res.status(409).json({ message: `Ya existe un registro con ese valor (${fields})` });
    return;
  }

  if (error instanceof mongoose.Error.ValidationError) {
    res.status(400).json({ message: "Datos inválidos", details: Object.fromEntries(Object.entries(error.errors).map(([key, value]) => [key, [value.message]])) });
    return;
  }

  if (error instanceof SyntaxError && "body" in error) {
    res.status(400).json({ message: "El cuerpo de la petición no es un JSON válido" });
    return;
  }

  if (error instanceof mongoose.Error.CastError) {
    res.status(400).json({ message: `Identificador inválido: ${String(error.value)}` });
    return;
  }

  console.error(error);
  res.status(500).json({
    message: "Error interno del servidor",
    ...(isProduction ? {} : { error: String(error) }),
  });
}
