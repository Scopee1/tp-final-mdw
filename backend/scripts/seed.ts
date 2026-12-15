import "dotenv/config";
import mongoose from "mongoose";
import { auth, closeAuthClient } from "../src/lib/auth.js";
import { connectMongoDB, disconnectMongoDB } from "../src/config/db.js";
import { requireEnv } from "../src/lib/require-env.js";
import { addDays, addMinutes, localDateTimeToUtc, todayDateKey, isWorkingDay } from "../src/lib/schedule.js";
import Appointment from "../src/models/Appointment.js";
import Diagnosis from "../src/models/Diagnosis.js";
import HealthInsurance from "../src/models/HealthInsurance.js";
import Patient from "../src/models/Patient.js";
import type { UserRole } from "../src/types/auth.types.js";
import { DSM5_DIAGNOSES } from "./sample-diagnoses.js";
import { SAMPLE_HEALTH_INSURANCES } from "./sample-health-insurances.js";
import { SAMPLE_PATIENTS } from "./sample-patients.js";

interface SeedUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const seedUsers: SeedUser[] = [
  {
    name: "Admin Mentora",
    email: requireEnv("SEED_ADMIN_EMAIL"),
    password: requireEnv("SEED_ADMIN_PASSWORD"),
    role: "admin",
  },
  {
    name: "Usuario Mentora",
    email: requireEnv("SEED_USER_EMAIL"),
    password: requireEnv("SEED_USER_PASSWORD"),
    role: "user",
  },
];

function usersCollection() {
  return mongoose.connection.collection("user");
}

// Si el usuario ya existe, le pisa la contraseña con la del .env: asi el README y la base no se desincronizan.
async function resetPassword(userId: string, password: string): Promise<void> {
  const context = await auth.$context;
  await context.internalAdapter.updatePassword(userId, await context.password.hash(password));
}

async function ensureUser({ name, email, password, role }: SeedUser): Promise<void> {
  const existing = await usersCollection().findOne({ email });
  if (existing) {
    await resetPassword(existing._id.toString(), password);
    console.log(`[seed] ${email} already existed, password updated`);
  } else {
    await auth.api.signUpEmail({ body: { name, email, password } });
    console.log(`[seed] created ${email}`);
  }
  await usersCollection().updateOne({ email }, { $set: { role } });
  console.log(`[seed] ${email} -> role ${role}`);
}

// El catalogo se actualiza siempre (upsert por codigo): es dato de referencia, no de prueba.
async function ensureDiagnoses(): Promise<void> {
  const result = await Diagnosis.bulkWrite(
    DSM5_DIAGNOSES.map((diagnosis) => ({
      updateOne: { filter: { code: diagnosis.code }, update: { $set: diagnosis }, upsert: true },
    }))
  );
  console.log(`[seed] diagnoses: ${result.upsertedCount} created, ${result.modifiedCount} updated`);
}

async function ensureHealthInsurances(): Promise<void> {
  if ((await HealthInsurance.countDocuments()) > 0) {
    console.log("[seed] health insurances already present, skipping");
    return;
  }
  await HealthInsurance.insertMany(
    SAMPLE_HEALTH_INSURANCES.map((item) => ({ ...item, deactivatedAt: item.isActive === false ? new Date() : null }))
  );
  console.log(`[seed] inserted ${SAMPLE_HEALTH_INSURANCES.length} health insurances`);
}

async function ensurePatients(): Promise<void> {
  if ((await Patient.countDocuments()) > 0) {
    console.log("[seed] patients already present, skipping");
    return;
  }

  const diagnosisIdByCode = new Map((await Diagnosis.find({}, "code")).map((item) => [item.code, item._id]));
  const healthInsuranceIdByName = new Map((await HealthInsurance.find({}, "name")).map((item) => [item.name, item._id]));

  await Patient.insertMany(
    SAMPLE_PATIENTS.map(({ healthInsuranceName, clinicalHistory, evolutions, ...patient }) => ({
      ...patient,
      healthInsurance: healthInsuranceName ? (healthInsuranceIdByName.get(healthInsuranceName) ?? null) : null,
      clinicalHistory: {
        background: clinicalHistory.background,
        allergies: clinicalHistory.allergies,
        currentMedication: clinicalHistory.currentMedication,
        diagnoses: clinicalHistory.diagnosisCodes.map((code) => diagnosisIdByCode.get(code)).filter(Boolean),
      },
      evolutions: evolutions.map(({ daysAgo, diagnosisCode, ...evolution }) => ({
        ...evolution,
        sessionDate: new Date(Date.now() - daysAgo * DAY_MS),
        diagnosis: diagnosisIdByCode.get(diagnosisCode) ?? null,
      })),
    }))
  );
  console.log(`[seed] inserted ${SAMPLE_PATIENTS.length} patients`);
}

function nextWorkingDays(count: number): string[] {
  const days: string[] = [];
  let date = todayDateKey();
  while (days.length < count) {
    date = addDays(date, 1);
    if (isWorkingDay(date)) days.push(date);
  }
  return days;
}

type Modality = "presencial" | "virtual";

// Turnos de ejemplo en los proximos dias habiles: [dia habil (0 = el proximo), hora, duracion, modalidad, seña].
const APPOINTMENT_PLAN: [number, number, number, Modality, boolean][] = [
  [0, 10, 45, "presencial", true],
  [0, 15, 60, "virtual", false],
  [1, 9, 60, "presencial", true],
  [1, 16, 30, "virtual", true],
  [2, 11, 30, "virtual", false],
  [3, 10, 60, "presencial", true],
  [3, 14, 45, "presencial", false],
  [5, 12, 60, "virtual", true],
  [6, 9, 90, "presencial", false],
  [7, 17, 30, "virtual", true],
];

// Para que el calendario publico muestre horarios ocupados. Si ya hay turnos a futuro no hace nada;
// si los de ejemplo quedaron en el pasado (el seed se corrio hace dias), agrega una tanda nueva.
async function ensureAppointments(): Promise<void> {
  const upcoming = await Appointment.countDocuments({ status: { $ne: "cancelled" }, startsAt: { $gt: new Date() } });
  if (upcoming > 0) {
    console.log(`[seed] ${upcoming} upcoming appointments already present, skipping`);
    return;
  }

  const patients = await Patient.find({ isActive: true }, "_id").sort({ lastName: 1 });
  if (patients.length === 0) return;

  const workingDays = nextWorkingDays(Math.max(...APPOINTMENT_PLAN.map(([day]) => day)) + 1);
  const appointments = [];
  for (const [index, [day, hour, durationMinutes, modality, depositPaid]] of APPOINTMENT_PLAN.entries()) {
    const startsAt = localDateTimeToUtc(workingDays[day]!, hour * 60);
    const endsAt = addMinutes(startsAt, durationMinutes);
    // Por si alguien ya cargo un turno en esa franja desde el panel.
    const busy = await Appointment.exists({ status: { $ne: "cancelled" }, startsAt: { $lt: endsAt }, endsAt: { $gt: startsAt } });
    if (busy) continue;
    appointments.push({
      patient: patients[index % patients.length]!._id,
      startsAt,
      endsAt,
      durationMinutes,
      modality,
      depositPaid,
    });
  }

  await Appointment.insertMany(appointments);
  console.log(`[seed] inserted ${appointments.length} upcoming appointments`);
}

async function seed(): Promise<void> {
  await connectMongoDB();
  for (const user of seedUsers) await ensureUser(user);
  await ensureDiagnoses();
  await ensureHealthInsurances();
  await ensurePatients();
  await ensureAppointments();
}

seed()
  .catch((error: unknown) => {
    console.error("[seed] failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectMongoDB();
    await closeAuthClient();
  });
