import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { ZodError, z } from "zod";
import { isProduction } from "../config/env.js";
import { HttpError } from "../utils/HttpError.js";

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof HttpError) {
    res.status(error.statusCode).json({ message: error.message, details: error.details });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({ message: "Datos inválidos", details: z.flattenError(error).fieldErrors });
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
