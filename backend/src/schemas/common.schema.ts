import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { PAGINATION, RECORD_STATUSES } from "../constants/pagination.constants.js";

export const emptyToUndefined = (value: unknown) => (value === "" ? undefined : value);

export const objectIdSchema = (label: string) =>
  z.string({ error: `${label} es obligatorio` }).refine(isValidObjectId, `${label} no es un identificador válido`);

// Solo strings ISO: z.coerce.date() aceptaba null o true y los convertia en 1970.
export const isoDateSchema = (message: string) =>
  z.union([z.iso.date(), z.iso.datetime({ offset: true })], { error: message }).transform((value) => new Date(value));

export const dateKeySchema = (label: string) => z.iso.date({ error: `${label} debe tener el formato AAAA-MM-DD` });

export const paginationQueryFields = {
  page: z.coerce.number().int().min(1).default(PAGINATION.defaultPage),
  limit: z.coerce.number().int().min(1).max(PAGINATION.maxLimit).default(PAGINATION.defaultLimit),
};

export const searchQuerySchema = z.preprocess(emptyToUndefined, z.string().trim().max(80).optional());

export const recordStatusQuerySchema = z.preprocess(emptyToUndefined, z.enum(RECORD_STATUSES).default("active"));

// DELETE /:id hace baja logica; DELETE /:id?hard=true, baja fisica.
export const deleteQuerySchema = z.object({
  hard: z.preprocess(emptyToUndefined, z.enum(["true", "false"]).default("false")).transform((value) => value === "true"),
});

export const atLeastOneField = (input: object) => Object.keys(input).length > 0;
export const AT_LEAST_ONE_FIELD_MESSAGE = "Hay que enviar al menos un campo para editar";

export type DeleteQuery = z.infer<typeof deleteQuerySchema>;
