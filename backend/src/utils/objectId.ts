import { isValidObjectId } from "mongoose";
import { HttpError } from "./HttpError.js";

export function parseObjectId(value: unknown): string {
  if (typeof value !== "string" || !isValidObjectId(value)) {
    throw HttpError.badRequest(`Identificador inválido: ${String(value ?? "")}`);
  }
  return value;
}
