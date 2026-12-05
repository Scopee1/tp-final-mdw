import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { auth } from "./auth/auth.js";
import { env, isProduction } from "./config/env.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { notFound } from "./middlewares/notFound.js";
import { appointmentRouter } from "./modules/appointments/appointment.routes.js";
import { diagnosisRouter } from "./modules/diagnoses/diagnosis.routes.js";
import { healthInsuranceRouter } from "./modules/health-insurances/healthInsurance.routes.js";
import { patientRouter } from "./modules/patients/patient.routes.js";

export const app = express();

app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(morgan(isProduction ? "combined" : "dev"));

app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/health-insurances", healthInsuranceRouter);
app.use("/api/patients", patientRouter);
app.use("/api/diagnoses", diagnosisRouter);
app.use("/api/appointments", appointmentRouter);

app.use(notFound);
app.use(errorHandler);
