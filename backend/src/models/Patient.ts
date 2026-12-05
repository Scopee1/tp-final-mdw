import { Schema, model, Document, Model, Types } from "mongoose";
import { PATIENT_LIMITS, SESSION_MODALITIES, SessionModality } from "../constants/patient.constants.js";

export interface IClinicalHistory {
  background: string;
  allergies: string;
  currentMedication: string;
  diagnoses: Types.ObjectId[];
}

export interface IEvolution {
  _id: Types.ObjectId;
  sessionDate: Date;
  durationMinutes: number;
  modality: SessionModality;
  note: string;
  diagnosis: Types.ObjectId | null;
  createdAt: Date;
}

export interface IPatient {
  firstName: string;
  lastName: string;
  dni: string;
  birthDate: Date;
  phone: string;
  email: string;
  healthInsurance: Types.ObjectId | null;
  memberNumber: string;
  clinicalHistory: IClinicalHistory;
  evolutions: Types.DocumentArray<IEvolution>;
  isActive: boolean;
  deactivatedAt: Date | null;
}

export interface IPatientDocument extends IPatient, Document {
  _id: Types.ObjectId;
}

// Historia clinica y evoluciones van embebidas: siempre se leen junto con el paciente.
const clinicalHistorySchema = new Schema<IClinicalHistory>(
  {
    background: { type: String, trim: true, default: "" },
    allergies: { type: String, trim: true, default: "" },
    currentMedication: { type: String, trim: true, default: "" },
    diagnoses: [{ type: Schema.Types.ObjectId, ref: "Diagnosis" }],
  },
  { _id: false }
);

const evolutionSchema = new Schema<IEvolution>(
  {
    sessionDate: { type: Date, required: true },
    durationMinutes: {
      type: Number,
      required: true,
      min: PATIENT_LIMITS.evolutionMinMinutes,
      max: PATIENT_LIMITS.evolutionMaxMinutes,
    },
    modality: { type: String, required: true, enum: SESSION_MODALITIES },
    note: { type: String, required: true, trim: true, maxlength: PATIENT_LIMITS.noteMaxLength },
    diagnosis: { type: Schema.Types.ObjectId, ref: "Diagnosis", default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const patientSchema = new Schema<IPatientDocument>(
  {
    firstName: { type: String, required: true, trim: true, maxlength: PATIENT_LIMITS.nameMaxLength },
    lastName: { type: String, required: true, trim: true, maxlength: PATIENT_LIMITS.nameMaxLength },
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
  { timestamps: true }
);

patientSchema.index({ isActive: 1, lastName: 1, firstName: 1 });
patientSchema.index({ healthInsurance: 1 });

const Patient: Model<IPatientDocument> = model<IPatientDocument>("Patient", patientSchema, "patients");

export default Patient;
