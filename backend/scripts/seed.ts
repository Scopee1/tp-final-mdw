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

// Turnos en los proximos dias habiles, para que el calendario publico muestre horarios ocupados.
async function ensureAppointments(): Promise<void> {
  if ((await Appointment.countDocuments()) > 0) {
    console.log("[seed] appointments already present, skipping");
    return;
  }

  const patients = await Patient.find({}, "_id").sort({ lastName: 1 });
  if (patients.length === 0) return;

  const [firstDay, secondDay, thirdDay] = nextWorkingDays(3);
  const plan = [
    { day: firstDay, hour: 10, durationMinutes: 45, modality: "presencial" as const, depositPaid: true },
    { day: firstDay, hour: 15, durationMinutes: 60, modality: "virtual" as const, depositPaid: false },
    { day: secondDay, hour: 9, durationMinutes: 60, modality: "presencial" as const, depositPaid: true },
    { day: thirdDay, hour: 11, durationMinutes: 30, modality: "virtual" as const, depositPaid: false },
  ];

  await Appointment.insertMany(
    plan.map(({ day, hour, durationMinutes, ...rest }, index) => {
      const startsAt = localDateTimeToUtc(day!, hour * 60);
      return {
        ...rest,
        patient: patients[index % patients.length]!._id,
        startsAt,
        durationMinutes,
        endsAt: addMinutes(startsAt, durationMinutes),
      };
    })
  );
  console.log(`[seed] inserted ${plan.length} appointments`);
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
