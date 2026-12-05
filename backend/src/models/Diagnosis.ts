import { Schema, model, Document, Model, Types } from "mongoose";

export interface IDiagnosis {
  code: string;
  name: string;
  category: string;
}

export interface IDiagnosisDocument extends IDiagnosis, Document {
  _id: Types.ObjectId;
}

// Catalogo DSM-5 de solo lectura: se carga con `npm run seed`.
const diagnosisSchema = new Schema<IDiagnosisDocument>({
  code: { type: String, required: true, trim: true, unique: true },
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
});

diagnosisSchema.index({ name: "text", code: "text" });

const Diagnosis: Model<IDiagnosisDocument> = model<IDiagnosisDocument>("Diagnosis", diagnosisSchema, "diagnoses");

export default Diagnosis;
