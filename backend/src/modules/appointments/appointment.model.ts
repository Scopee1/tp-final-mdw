import { type InferSchemaType, model, Schema } from "mongoose";

export const APPOINTMENT_STATUSES = ["scheduled", "completed", "no_show", "cancelled"] as const;
export const APPOINTMENT_MODALITIES = ["presencial", "virtual"] as const;
export const APPOINTMENT_DURATIONS = [30, 45, 60, 90] as const;

const appointmentSchema = new Schema(
  {
    patient: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    durationMinutes: {
      type: Number,
      required: true,
      validate: (value: number) => (APPOINTMENT_DURATIONS as readonly number[]).includes(value),
    },
    modality: { type: String, enum: APPOINTMENT_MODALITIES, required: true },
    status: { type: String, enum: APPOINTMENT_STATUSES, required: true, default: "scheduled" },
    depositPaid: { type: Boolean, required: true, default: false },
    notes: { type: String, trim: true, default: "" },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: true },
);

appointmentSchema.index({ startsAt: 1, endsAt: 1, status: 1 });
appointmentSchema.index({ patient: 1, startsAt: -1 });

export type Appointment = InferSchemaType<typeof appointmentSchema>;
export const AppointmentModel = model("Appointment", appointmentSchema, "appointments");
