import { z } from "zod";
import { searchQuerySchema } from "./common.schema.js";

export const listDiagnosesSchema = z.object({ search: searchQuerySchema });

export type ListDiagnosesInput = z.infer<typeof listDiagnosesSchema>;
