import { QueryFilter } from "mongoose";
import Diagnosis, { IDiagnosisDocument } from "../models/Diagnosis.js";
import { escapeRegex } from "../lib/escape-regex.js";
import { ListDiagnosesInput } from "../schemas/diagnosis.schema.js";

const MAX_RESULTS = 30;

export function listDiagnoses({ search }: ListDiagnosesInput): Promise<IDiagnosisDocument[]> {
  const filter: QueryFilter<IDiagnosisDocument> = {};
  if (search) {
    const pattern = { $regex: escapeRegex(search), $options: "i" };
    filter.$or = [{ code: pattern }, { name: pattern }, { category: pattern }];
  }
  return Diagnosis.find(filter).sort({ code: 1 }).limit(MAX_RESULTS);
}
