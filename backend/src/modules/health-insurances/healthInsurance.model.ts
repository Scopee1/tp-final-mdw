import { type InferSchemaType, model, Schema } from "mongoose";

export const HEALTH_INSURANCE_TYPES = ["obra_social", "prepaga"] as const;

const healthInsuranceSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    type: { type: String, enum: HEALTH_INSURANCE_TYPES, required: true },
    copayment: { type: Number, required: true, min: 0 },
    requiresAuthorization: { type: Boolean, required: true, default: false },
    agreementDate: { type: Date, required: true },
    notes: { type: String, trim: true, default: "" },
    isActive: { type: Boolean, required: true, default: true },
    deactivatedAt: { type: Date, default: null },
  },
  { timestamps: true, collation: { locale: "es", strength: 2 } },
);

healthInsuranceSchema.index({ isActive: 1, name: 1 });

export type HealthInsurance = InferSchemaType<typeof healthInsuranceSchema>;
export const HealthInsuranceModel = model("HealthInsurance", healthInsuranceSchema, "healthInsurances");
