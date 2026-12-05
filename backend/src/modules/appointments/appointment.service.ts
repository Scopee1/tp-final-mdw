import type { QueryFilter } from "mongoose";
import { HttpError } from "../../utils/HttpError.js";
import { buildPage } from "../../utils/pagination.js";
import { PatientModel } from "../patients/patient.model.js";
import { type Appointment, AppointmentModel } from "./appointment.model.js";
import type {
  AvailabilityQuery,
  CreateAppointmentInput,
  ListAppointmentsQuery,
  UpdateAppointmentInput,
} from "./appointment.schemas.js";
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
} from "./schedule.js";

const NOT_FOUND_MESSAGE = "El turno no existe";
const CANCELLED = "cancelled";
const PATIENT_FIELDS = "firstName lastName dni phone";

interface Schedule {
  startsAt: Date;
  durationMinutes: number;
}

async function assertPatientIsActive(patientId: string) {
  const exists = await PatientModel.exists({ _id: patientId, isActive: true });
  if (!exists) throw HttpError.badRequest("El paciente no existe o está dado de baja");
}

function assertWorkingHours({ startsAt, durationMinutes }: Schedule) {
  if (!isWithinWorkingHours(startsAt, durationMinutes)) {
    throw HttpError.badRequest(
      `El turno debe ser de lunes a viernes, entre las ${OPENING_MINUTE / 60} y las ${CLOSING_MINUTE / 60} hs`,
    );
  }
}

async function assertNoOverlap({ startsAt, durationMinutes }: Schedule, excludeId?: string) {
  const endsAt = addMinutes(startsAt, durationMinutes);
  const overlapping = await AppointmentModel.findOne({
    status: { $ne: CANCELLED },
    startsAt: { $lt: endsAt },
    endsAt: { $gt: startsAt },
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  });
  if (overlapping) throw HttpError.conflict("Ya hay un turno en ese horario");
}

function buildFilter({ from, to, status, patient }: ListAppointmentsQuery): QueryFilter<Appointment> {
  const filter: QueryFilter<Appointment> = {};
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

export async function listAppointments(query: ListAppointmentsQuery) {
  const filter = buildFilter(query);
  const [items, total] = await Promise.all([
    AppointmentModel.find(filter)
      .populate("patient", PATIENT_FIELDS)
      .sort({ startsAt: 1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    AppointmentModel.countDocuments(filter),
  ]);
  return buildPage(items, total, query);
}

export async function getAppointment(id: string) {
  const appointment = await AppointmentModel.findById(id).populate("patient", PATIENT_FIELDS);
  if (!appointment) throw HttpError.notFound(NOT_FOUND_MESSAGE);
  return appointment;
}

export async function createAppointment(input: CreateAppointmentInput) {
  await assertPatientIsActive(input.patient);
  assertWorkingHours(input);
  if (input.status !== CANCELLED) await assertNoOverlap(input);

  const appointment = await AppointmentModel.create({
    ...input,
    endsAt: addMinutes(input.startsAt, input.durationMinutes),
    cancelledAt: input.status === CANCELLED ? new Date() : null,
  });
  return getAppointment(appointment.id);
}

export async function updateAppointment(id: string, input: UpdateAppointmentInput) {
  const current = await AppointmentModel.findById(id);
  if (!current) throw HttpError.notFound(NOT_FOUND_MESSAGE);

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
  return getAppointment(id);
}

export function cancelAppointment(id: string) {
  return updateAppointment(id, { status: CANCELLED });
}

export async function deleteAppointmentPermanently(id: string) {
  const deleted = await AppointmentModel.findByIdAndDelete(id);
  if (!deleted) throw HttpError.notFound(NOT_FOUND_MESSAGE);
}

export async function getAvailability({ from, days }: AvailabilityQuery, now = new Date()) {
  const firstDay = from ?? todayDateKey(now);
  const rangeStart = localDateTimeToUtc(firstDay, 0);
  const rangeEnd = localDateTimeToUtc(addDays(firstDay, days), 0);

  const busy = await AppointmentModel.find(
    { status: { $ne: CANCELLED }, startsAt: { $lt: rangeEnd }, endsAt: { $gt: rangeStart } },
    "startsAt endsAt",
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
