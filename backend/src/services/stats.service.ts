import { Types } from "mongoose";
import Patient from "../models/Patient.js";
import Appointment from "../models/Appointment.js";
import { addDays, localDateTimeToUtc, todayDateKey } from "../lib/schedule.js";

const CANCELLED = "cancelled";

function nextMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, "0")}`;
}

// Turnos de un paciente: proximo turno y conteos por estado, todo resuelto en la base.
export async function getPatientAppointmentStats(patientId: string, now = new Date()) {
  const [nextAppointment, byStatus] = await Promise.all([
    Appointment.findOne({ patient: patientId, status: "scheduled", startsAt: { $gte: now } }, "startsAt modality depositPaid")
      .sort({ startsAt: 1 })
      .lean(),
    Appointment.aggregate<{ _id: string; count: number }>([
      { $match: { patient: new Types.ObjectId(patientId) } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const counts = Object.fromEntries(byStatus.map((item) => [item._id, item.count]));
  return {
    nextAppointment,
    completed: counts.completed ?? 0,
    noShow: counts.no_show ?? 0,
    cancelled: counts.cancelled ?? 0,
  };
}

// Resumen del consultorio calculado en MongoDB (countDocuments / aggregate): el agente recibe los
// numeros ya hechos en vez de traer todos los registros y contarlos el modelo (mas tokens y errores).
export async function getPracticeStats(now = new Date()) {
  const today = todayDateKey(now);
  const todayStart = localDateTimeToUtc(today, 0);
  const tomorrowStart = localDateTimeToUtc(addDays(today, 1), 0);
  const in7DaysStart = localDateTimeToUtc(addDays(today, 7), 0);
  const last30DaysStart = localDateTimeToUtc(addDays(today, -30), 0);
  const monthKey = today.slice(0, 7);
  const monthStart = localDateTimeToUtc(`${monthKey}-01`, 0);
  const nextMonthStart = localDateTimeToUtc(`${nextMonthKey(monthKey)}-01`, 0);

  const [
    activePatients,
    inactivePatients,
    patientsByHealthInsurance,
    appointmentsToday,
    appointmentsNext7Days,
    upcomingWithoutDeposit,
    monthByStatus,
    evolutionsThisMonth,
    noShowsLast30Days,
  ] = await Promise.all([
    Patient.countDocuments({ isActive: true }),
    Patient.countDocuments({ isActive: false }),
    Patient.aggregate<{ name: string | null; patients: number }>([
      { $match: { isActive: true } },
      { $group: { _id: "$healthInsurance", patients: { $sum: 1 } } },
      { $lookup: { from: "healthInsurances", localField: "_id", foreignField: "_id", as: "insurance" } },
      { $project: { _id: 0, patients: 1, name: { $ifNull: [{ $first: "$insurance.name" }, null] } } },
      { $sort: { patients: -1 } },
    ]),
    Appointment.countDocuments({ status: { $ne: CANCELLED }, startsAt: { $gte: todayStart, $lt: tomorrowStart } }),
    Appointment.countDocuments({ status: { $ne: CANCELLED }, startsAt: { $gte: todayStart, $lt: in7DaysStart } }),
    Appointment.countDocuments({ status: "scheduled", depositPaid: false, startsAt: { $gte: now } }),
    Appointment.aggregate<{ _id: string; count: number }>([
      { $match: { startsAt: { $gte: monthStart, $lt: nextMonthStart } } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Patient.aggregate<{ count: number }>([
      { $unwind: "$evolutions" },
      { $match: { "evolutions.sessionDate": { $gte: monthStart, $lt: nextMonthStart } } },
      { $count: "count" },
    ]),
    Appointment.countDocuments({ status: "no_show", startsAt: { $gte: last30DaysStart, $lt: now } }),
  ]);

  const byStatus = Object.fromEntries(monthByStatus.map((item) => [item._id, item.count]));

  return {
    today,
    patients: {
      active: activePatients,
      inactive: inactivePatients,
      byHealthInsurance: patientsByHealthInsurance.map((item) => ({
        healthInsurance: item.name ?? "Particular (sin cobertura)",
        patients: item.patients,
      })),
    },
    appointments: {
      today: appointmentsToday,
      next7Days: appointmentsNext7Days,
      upcomingWithoutDeposit,
      noShowsLast30Days,
      currentMonth: {
        month: monthKey,
        scheduled: byStatus.scheduled ?? 0,
        completed: byStatus.completed ?? 0,
        noShow: byStatus.no_show ?? 0,
        cancelled: byStatus.cancelled ?? 0,
      },
    },
    evolutionsThisMonth: evolutionsThisMonth[0]?.count ?? 0,
  };
}
