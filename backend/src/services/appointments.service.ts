import { QueryFilter } from "mongoose";
import Appointment, { IAppointmentDocument } from "../models/Appointment.js";
import Patient from "../models/Patient.js";
import { HttpError } from "../lib/http-error.js";
import { buildPage } from "../lib/pagination.js";
import {
  addDays,
  addMinutes,
  CLOSING_MINUTE,
  daySlotStarts,
  isWithinWorkingHours,
  localDateTimeToUtc,
  OPENING_MINUTE,
  SLOT_MINUTES,
  todayDateKey,
  WORKING_WEEKDAYS,
} from "../lib/schedule.js";
import {
  AvailabilityInput,
  CreateAppointmentInput,
  ListAppointmentsInput,
  UpdateAppointmentInput,
} from "../schemas/appointment.schema.js";
import { Paginated } from "../types/pagination.types.js";

const CANCELLED = "cancelled";
const PATIENT_FIELDS = "firstName lastName dni phone";

interface Schedule {
  startsAt: Date;
  durationMinutes: number;
}

async function assertPatientIsActive(patientId: string): Promise<void> {
  const exists = await Patient.exists({ _id: patientId, isActive: true });
  if (!exists) throw new HttpError(400, "El paciente no existe o está dado de baja");
}

function assertWorkingHours({ startsAt, durationMinutes }: Schedule): void {
  if (!isWithinWorkingHours(startsAt, durationMinutes)) {
    throw new HttpError(
      400,
      `El turno debe ser de lunes a viernes, entre las ${OPENING_MINUTE / 60} y las ${CLOSING_MINUTE / 60} hs`
    );
  }
}

// Dos turnos se superponen si uno empieza antes de que termine el otro (los cancelados no cuentan).
async function assertNoOverlap({ startsAt, durationMinutes }: Schedule, excludeId?: string): Promise<void> {
  const endsAt = addMinutes(startsAt, durationMinutes);
  const overlapping = await Appointment.exists({
    status: { $ne: CANCELLED },
    startsAt: { $lt: endsAt },
    endsAt: { $gt: startsAt },
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  });
  if (overlapping) throw new HttpError(409, "Ya hay un turno en ese horario");
}

function buildFilter({ from, to, status, patient }: ListAppointmentsInput): QueryFilter<IAppointmentDocument> {
  const filter: QueryFilter<IAppointmentDocument> = {};
  if (status === "active") filter.status = { $ne: CANCELLED };
  else if (status !== "all") filter.status = status;
  if (patient) filter.patient = patient;
  if (from || to) {
    filter.startsAt = {
      ...(from ? { $gte: localDateTimeToUtc(from, 0) } : {}),
      ...(to ? { $lt: localDateTimeToUtc(addDays(to, 1), 0) } : {}),
    };
  }
  return filter;
}

export async function listAppointments(input: ListAppointmentsInput): Promise<Paginated<IAppointmentDocument>> {
  const { page, limit } = input;
  const filter = buildFilter(input);

  const [data, total] = await Promise.all([
    Appointment.find(filter)
      .populate("patient", PATIENT_FIELDS)
      .sort({ startsAt: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Appointment.countDocuments(filter),
  ]);

  return buildPage(data, total, page, limit);
}

export function findAppointmentById(id: string): Promise<IAppointmentDocument | null> {
  return Appointment.findById(id).populate("patient", PATIENT_FIELDS);
}

export async function createAppointment(input: CreateAppointmentInput): Promise<IAppointmentDocument | null> {
  await assertPatientIsActive(input.patient);
  assertWorkingHours(input);
  if (input.status !== CANCELLED) await assertNoOverlap(input);

  const appointment = await Appointment.create({
    ...input,
    endsAt: addMinutes(input.startsAt, input.durationMinutes),
    cancelledAt: input.status === CANCELLED ? new Date() : null,
  });
  return findAppointmentById(appointment.id);
}

export async function updateAppointment(id: string, input: UpdateAppointmentInput): Promise<IAppointmentDocument | null> {
  const current = await Appointment.findById(id);
  if (!current) return null;

  const schedule = {
    startsAt: input.startsAt ?? current.startsAt,
    durationMinutes: input.durationMinutes ?? current.durationMinutes,
  };
  const nextStatus = input.status ?? current.status;
  const scheduleChanged = input.startsAt !== undefined || input.durationMinutes !== undefined;
  const isReactivated = current.status === CANCELLED && nextStatus !== CANCELLED;

  if (input.patient) await assertPatientIsActive(input.patient);
  if (scheduleChanged) assertWorkingHours(schedule);
  if (nextStatus !== CANCELLED && (scheduleChanged || isReactivated)) await assertNoOverlap(schedule, id);

  current.set({
    ...input,
    endsAt: addMinutes(schedule.startsAt, schedule.durationMinutes),
    cancelledAt: nextStatus === CANCELLED ? (current.cancelledAt ?? new Date()) : null,
  });
  await current.save();
  return findAppointmentById(id);
}

// Baja logica: el turno queda cancelado y libera el horario.
export function cancelAppointment(id: string): Promise<IAppointmentDocument | null> {
  return updateAppointment(id, { status: CANCELLED });
}

export function deleteAppointment(id: string): Promise<IAppointmentDocument | null> {
  return Appointment.findByIdAndDelete(id);
}

// Vista publica: solo dice si cada franja esta libre u ocupada, nunca de quien es el turno.
export async function getAvailability({ from, days }: AvailabilityInput, now = new Date()) {
  const firstDay = from ?? todayDateKey(now);
  const rangeStart = localDateTimeToUtc(firstDay, 0);
  const rangeEnd = localDateTimeToUtc(addDays(firstDay, days), 0);

  const busy = await Appointment.find(
    { status: { $ne: CANCELLED }, startsAt: { $lt: rangeEnd }, endsAt: { $gt: rangeStart } },
    "startsAt endsAt"
  ).lean();

  const isBusy = (start: Date, end: Date) => busy.some((item) => item.startsAt < end && item.endsAt > start);

  return {
    slotMinutes: SLOT_MINUTES,
    workingWeekdays: WORKING_WEEKDAYS,
    days: Array.from({ length: days }, (_, index) => {
      const date = addDays(firstDay, index);
      const slots = daySlotStarts(date).map((startsAt) => {
        const endsAt = addMinutes(startsAt, SLOT_MINUTES);
        return { startsAt, endsAt, available: startsAt > now && !isBusy(startsAt, endsAt) };
      });
      return { date, slots };
    }),
  };
}
