import { Schema, model, Document, Model, Types } from "mongoose";
import { HEALTH_INSURANCE_LIMITS, HEALTH_INSURANCE_TYPES, HealthInsuranceType } from "../constants/healthInsurance.constants.js";

export interface IHealthInsurance {
  name: string;
  type: HealthInsuranceType;
  copayment: number;
  requiresAuthorization: boolean;
  agreementDate: Date;
  notes: string;
  isActive: boolean;
  deactivatedAt: Date | null;
}

export interface IHealthInsuranceDocument extends IHealthInsurance, Document {
  _id: Types.ObjectId;
}

const healthInsuranceSchema = new Schema<IHealthInsuranceDocument>(
  {
    name: { type: String, required: true, trim: true, unique: true, maxlength: HEALTH_INSURANCE_LIMITS.nameMaxLength },
    type: { type: String, required: true, enum: HEALTH_INSURANCE_TYPES },
    copayment: { type: Number, required: true, min: 0, max: HEALTH_INSURANCE_LIMITS.maxCopayment },
    requiresAuthorization: { type: Boolean, required: true, default: false },
    agreementDate: { type: Date, required: true },
    notes: { type: String, trim: true, default: "", maxlength: HEALTH_INSURANCE_LIMITS.notesMaxLength },
    isActive: { type: Boolean, required: true, default: true },
    deactivatedAt: { type: Date, default: null },
  },
  // collation es + strength 2: "OSDE" y "osde" cuentan como el mismo nombre (indice unique).
  { timestamps: true, collation: { locale: "es", strength: 2 } }
);

healthInsuranceSchema.index({ isActive: 1, name: 1 });

const HealthInsurance: Model<IHealthInsuranceDocument> = model<IHealthInsuranceDocument>(
  "HealthInsurance",
  healthInsuranceSchema,
  "healthInsurances"
);

export default HealthInsurance;
