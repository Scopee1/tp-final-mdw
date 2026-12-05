import { type InferSchemaType, model, Schema } from "mongoose";

const diagnosisSchema = new Schema(
  {
    code: { type: String, required: true, trim: true, unique: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
  },
  { timestamps: false },
);

diagnosisSchema.index({ name: "text", code: "text" });

export type Diagnosis = InferSchemaType<typeof diagnosisSchema>;
export const DiagnosisModel = model("Diagnosis", diagnosisSchema, "diagnoses");
