import { type InferSchemaType, model, Schema } from "mongoose";

export const SESSION_MODALITIES = ["presencial", "virtual"] as const;

const clinicalHistorySchema = new Schema(
  {
    background: { type: String, trim: true, default: "" },
    allergies: { type: String, trim: true, default: "" },
    currentMedication: { type: String, trim: true, default: "" },
    diagnoses: [{ type: Schema.Types.ObjectId, ref: "Diagnosis" }],
  },
  { _id: false },
);

const evolutionSchema = new Schema(
  {
    sessionDate: { type: Date, required: true },
    durationMinutes: { type: Number, required: true, min: 1 },
    modality: { type: String, enum: SESSION_MODALITIES, required: true },
    note: { type: String, required: true, trim: true },
    diagnosis: { type: Schema.Types.ObjectId, ref: "Diagnosis", default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

const patientSchema = new Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    dni: { type: String, required: true, trim: true, unique: true },
    birthDate: { type: Date, required: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: "" },
    healthInsurance: { type: Schema.Types.ObjectId, ref: "HealthInsurance", default: null },
    memberNumber: { type: String, trim: true, default: "" },
    clinicalHistory: { type: clinicalHistorySchema, default: () => ({}) },
    evolutions: { type: [evolutionSchema], default: [] },
    isActive: { type: Boolean, required: true, default: true },
    deactivatedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

patientSchema.index({ isActive: 1, lastName: 1, firstName: 1 });
patientSchema.index({ healthInsurance: 1 });

export type Patient = InferSchemaType<typeof patientSchema>;
export const PatientModel = model("Patient", patientSchema, "patients");
