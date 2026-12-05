import { Schema, model, Document, Model, Types } from "mongoose";
import {
  APPOINTMENT_DURATIONS,
  APPOINTMENT_LIMITS,
  APPOINTMENT_MODALITIES,
  APPOINTMENT_STATUSES,
  AppointmentModality,
  AppointmentStatus,
} from "../constants/appointment.constants.js";

export interface IAppointment {
  patient: Types.ObjectId;
  startsAt: Date;
  endsAt: Date;
  durationMinutes: number;
  modality: AppointmentModality;
  status: AppointmentStatus;
  depositPaid: boolean;
  notes: string;
  cancelledAt: Date | null;
}

export interface IAppointmentDocument extends IAppointment, Document {
  _id: Types.ObjectId;
}

const appointmentSchema = new Schema<IAppointmentDocument>(
  {
    patient: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
    startsAt: { type: Date, required: true },
    // endsAt se guarda calculado (startsAt + duracion) para poder buscar superposiciones con un solo query.
    endsAt: { type: Date, required: true },
    durationMinutes: {
      type: Number,
      required: true,
      validate: {
        validator: (value: number) => (APPOINTMENT_DURATIONS as readonly number[]).includes(value),
        message: `La duración debe ser ${APPOINTMENT_DURATIONS.join(", ")} minutos`,
      },
    },
    modality: { type: String, required: true, enum: APPOINTMENT_MODALITIES },
    status: { type: String, required: true, enum: APPOINTMENT_STATUSES, default: "scheduled" },
    depositPaid: { type: Boolean, required: true, default: false },
    notes: { type: String, trim: true, default: "", maxlength: APPOINTMENT_LIMITS.notesMaxLength },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: true }
);

appointmentSchema.index({ startsAt: 1, endsAt: 1, status: 1 });
appointmentSchema.index({ patient: 1, startsAt: -1 });

const Appointment: Model<IAppointmentDocument> = model<IAppointmentDocument>(
  "Appointment",
  appointmentSchema,
  "appointments"
);

export default Appointment;
